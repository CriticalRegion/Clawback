// Proof pack lifecycle shared by POST /api/packs/checkout, GET /api/packs/:id (poll) and POST /api/creem/webhook.
import type { Participant, ProofPack, PackContents, Win } from "@/contracts/types";
import { applyMustKeeps, buildScript, getSources } from "@/lib/evidence";
import { emit, getStore } from "@/lib/store";

/** request_id sent to CREEM: the pack id, prefixed "gift:" for a pay-forward redeem (DECISIONS 10:36). */
export const requestIdFor = (pack: ProofPack): string => (pack.creem.discountCode ? `gift:${pack.id}` : pack.id);
export const packIdFromRequestId = (requestId: string): string => requestId.replace(/^gift:/, "");

/** Public base for CREEM's success_url. CREEM rejects IP hosts ("URL must be valid, e.g., http://localhost"),
 *  so a local 127.0.0.1 base is sent as localhost (same machine). */
export function baseUrl(): string {
  const base = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001").replace(/\/+$/, "");
  return base.replace(/^(https?:\/\/)127\.0\.0\.1(?=[:/]|$)/, "$1localhost");
}

// ───────── module state on globalThis (survives HMR; one Node process, like lib/store) ─────────
interface CreemState {
  /** Webhook event ids already handled (CREEM retries at 30 s, 5 min, 30 min, 6 h). */
  seenEvents: Set<string>;
  /** Packs being marked paid right now (webhook and poll can race). */
  marking: Set<string>;
  /** Our pay-forward redeem log: discount code (upper-case) → pack ids paid with it. Source of redeemCount. */
  redeemLog: Map<string, Set<string>>;
  /** packId → last time we polled CREEM for it (rate limit for GET /api/packs/:id). */
  lastPoll: Map<string, number>;
  /** packId → when its CREEM checkout was created (ProofPack has no createdAt): starts the 10 s webhook grace. */
  createdAt: Map<string, number>;
}
const g = globalThis as unknown as { __clawbackCreem?: CreemState };
export const creemState: CreemState = (g.__clawbackCreem ??= {
  seenEvents: new Set(), marking: new Set(), redeemLog: new Map(), lastPoll: new Map(), createdAt: new Map(),
});

// ───────── pack contents ─────────

/**
 * What the paid pack holds, all from lib/evidence so it matches what the phone showed before checkout:
 * the script and mailto from buildScript (lib/evidence/script.ts is the only contact table), the kept offers
 * from applyMustKeeps (the same call the must-keep chips screen made), the sources the gap was proven on.
 */
export async function buildPackContents(p: Participant): Promise<PackContents> {
  const [all, { script, mailto }, { kept }] = await Promise.all([
    getSources(p.planKey),
    buildScript(p.planKey, p.gap),
    applyMustKeeps(p.planKey, p.mustKeeps),
  ]);
  const proven = all.filter((s) => p.gap.sourceIds.includes(s.id));
  return { sources: proven.length ? proven : all, script, mailto, keptOffers: kept }; // getSources puts the operator's own page first
}

/** What GET /api/packs/:id returns: contents only once paid (pack-pending.json has contents: null). */
export async function packForResponse(pack: ProofPack): Promise<ProofPack> {
  if (pack.status !== "paid") return { ...pack, contents: null };
  if (pack.contents) return pack;
  const p = await getStore().getParticipant(pack.participantId);
  return p ? { ...pack, contents: await buildPackContents(p) } : pack;
}

// ───────── paid ─────────

/** The win whose pay-forward carries this discount code (not "the latest win on the plan": several can be live). */
async function winForCode(roomId: string, code: string): Promise<Win | null> {
  const store = getStore();
  const room = await store.getRoom(roomId);
  for (const dot of room.dots) {
    if (dot.kind !== "win" || !dot.winId) continue;
    const win = await store.getWin(dot.winId);
    if (win?.payForward?.code.toUpperCase() === code) return win;
  }
  return null;
}

export interface PaidVia {
  via: "webhook" | "poll";
  checkoutId: string | null;
  orderId: string | null;
  signatureVerified: boolean;
  /** CREEM's discount id from the webhook object, if any (shown on the redeem event). */
  discountId?: string | null;
}

/**
 * Marks a pack paid exactly once: fills contents, sets the participant to "paid", emits pack.paid
 * (or payforward.redeemed for a gift, ticking the win's redeemCount from our webhook log).
 * Returns the updated pack; `changed` is false when it was already paid (replay / webhook-poll race).
 */
export async function markPackPaid(packId: string, how: PaidVia): Promise<{ pack: ProofPack | null; changed: boolean }> {
  if (creemState.marking.has(packId)) return { pack: await getStore().getPack(packId), changed: false };
  creemState.marking.add(packId);
  try {
    const store = getStore();
    const pack = await store.getPack(packId);
    if (!pack || pack.status !== "pending") return { pack, changed: false };
    const participant = await store.getParticipant(pack.participantId);

    pack.status = "paid";
    pack.paidAt = new Date().toISOString();
    pack.creem = {
      ...pack.creem,
      checkoutId: how.checkoutId ?? pack.creem.checkoutId,
      orderId: how.orderId ?? pack.creem.orderId,
      signatureVerified: how.signatureVerified,
      via: how.via,
    };
    pack.contents = participant ? await buildPackContents(participant) : null;
    await store.savePack(pack);
    if (!participant) return { pack, changed: true };

    if (participant.state !== "won") participant.state = "paid";
    participant.packId = pack.id;
    await store.saveParticipant(participant);

    const checkoutId = pack.creem.checkoutId ?? pack.id;
    if (pack.creem.discountCode) {
      const code = pack.creem.discountCode.toUpperCase();
      const log = creemState.redeemLog.get(code) ?? new Set<string>();
      log.add(pack.id);
      creemState.redeemLog.set(code, log);
      const redeemCount = log.size;

      const win = await winForCode(participant.roomId, code);
      let discountId = how.discountId ?? null;
      if (win?.payForward) {
        win.payForward = { ...win.payForward, redeemCount, redeemCountSource: "webhook_log" };
        discountId ??= win.payForward.creemDiscountId;
        await store.saveWin(win); // no owner arg: the recorded owner is kept
      }
      await emit({
        roomId: participant.roomId, type: "payforward.redeemed", participantId: participant.id,
        text: `${participant.label} redeemed the pay-forward`,
        amountCents: pack.priceCents,
        creem: { kind: "redeem", id: discountId ?? code, redeemCount },
      });
    } else {
      await emit({
        roomId: participant.roomId, type: "pack.paid", participantId: participant.id,
        text: how.signatureVerified ? "Fee paid ✓ signature verified" : "Fee paid ✓ confirmed by CREEM",
        amountCents: pack.priceCents,
        creem: { kind: how.via === "webhook" ? "webhook" : "checkout", id: checkoutId, signatureVerified: how.signatureVerified },
      });
    }
    return { pack, changed: true };
  } finally {
    creemState.marking.delete(packId);
  }
}

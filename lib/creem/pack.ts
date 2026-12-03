// Proof pack lifecycle shared by POST /api/packs/checkout, GET /api/packs/:id (poll) and POST /api/creem/webhook.
import type { Participant, ProofPack, PackContents, Win } from "@/contracts/types";
import { applyMustKeeps, buildScript, getSources } from "@/lib/evidence";
import { operatorContactUrl } from "@/lib/evidence/script";
import { emit, getStore } from "@/lib/store";
import { productId } from "@/lib/creem/client";
import { getOrCreateProduct } from "@/lib/creem/products";

/** request_id sent to CREEM: the pack id, prefixed "gift:" for a pay-forward redeem (DECISIONS 10:36). */
export const requestIdFor = (pack: ProofPack): string => (pack.creem.discountCode ? `gift:${pack.id}` : pack.id);
export const packIdFromRequestId = (requestId: string): string => requestId.replace(/^gift:/, "");

/** Public base for CREEM's success_url. CREEM rejects IP hosts ("URL must be valid, e.g., http://localhost"),
 *  so a local 127.0.0.1 base is sent as localhost (same machine). */
export function baseUrl(): string {
  const base = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001").replace(/\/+$/, "");
  return base.replace(/^(https?:\/\/)127\.0\.0\.1(?=[:/]|$)/, "$1localhost");
}

/**
 * Which CREEM product a checkout buys and how it is priced. A priced pack gets its own CREEM product at its real
 * price (no override); a pay-forward redeem keeps the shared product its discount is scoped to
 * (lib/creem/discounts.ts applies_to_products), and any CREEM failure falls back to shared product + custom_price.
 */
export async function resolveCheckoutProduct(
  priceCents: number, opts: { discounted: boolean },
): Promise<{ productId: string; ownProductId?: string; customPrice?: number }> {
  if (!opts.discounted) {
    const own = await getOrCreateProduct(priceCents);
    if (own) return { productId: own, ownProductId: own };
  }
  return { productId: productId(), ...(opts.discounted ? {} : { customPrice: priceCents }) };
}

// ───────── per-process state on globalThis (survives HMR). On Vercel these are best effort per instance:
// the durable guards are in lib/store (pack status, pay-forward redeem log, the markPackPaid lock). ─────────
interface CreemState {
  /** Webhook event ids already handled (CREEM retries at 30 s, 5 min, 30 min, 6 h). */
  seenEvents: Set<string>;
  /** packId → last time we polled CREEM for it (rate limit for GET /api/packs/:id). */
  lastPoll: Map<string, number>;
  /** packId → when its CREEM checkout was created (ProofPack has no createdAt): starts the 4 s webhook grace. */
  createdAt: Map<string, number>;
  /** packId → last time we asked CREEM for the customer portal link (retry at most every 30 s). */
  portalTried: Map<string, number>;
}
const g = globalThis as unknown as { __clawbackCreem?: CreemState };
export const creemState: CreemState = (g.__clawbackCreem ??= {
  seenEvents: new Set(), lastPoll: new Map(), createdAt: new Map(), portalTried: new Map(),
});

// ───────── pack contents ─────────

/**
 * What the paid pack holds, all from lib/evidence so it matches what the phone showed before checkout:
 * the script and mailto from buildScript (lib/evidence/script.ts is the only contact table), the kept offers
 * from applyMustKeeps (the same call the must-keep chips screen made), the sources the gap was proven on.
 */
export async function buildPackContents(p: Participant): Promise<PackContents> {
  const all = await getSources(p.planKey);
  const proven = all.filter((s) => p.gap.sourceIds.includes(s.id));
  const sources = proven.length ? proven : all; // getSources puts the operator's own page first
  try {
    const [{ script, scriptLocal, mailto }, { kept }] = await Promise.all([
      buildScript(p.planKey, p.gap),
      applyMustKeeps(p.planKey, p.mustKeeps),
    ]);
    return { sources, script, ...(scriptLocal ? { scriptLocal } : {}), mailto, keptOffers: kept };
  } catch (err) {
    // A paid pack must never throw on the webhook/poll path: ship a plain script from the gap numbers and sources.
    console.error(`[pack] buildScript/applyMustKeeps failed for ${p.planKey}, using fallback script`, err);
    return { sources, ...fallbackScript(p, sources), keptOffers: [] };
  }
}

// STAND-IN fallback: plain text from the gap's integer cents and the source urls; no invented e-mail, contact page only.
function fallbackScript(p: Participant, sources: PackContents["sources"]): { script: string; mailto: string } {
  const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
  const g = p.gap;
  const op = sources[0]?.operatorId;
  const script = [
    "Hello,",
    "",
    `I pay ${eur(g.youPayCents)} a month. You sell the same plan to new customers for ${eur(g.newCustomerPriceCents)} a month for ${g.months} months:`,
    ...sources.map((s) => `- ${s.host}: ${s.url}`),
    "",
    "Please match it for my plan. Thank you.",
  ].join("\n");
  return { script, mailto: op ? operatorContactUrl(op) : "" };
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
// The ladder's dots only cover one plan (the room's focus plan by default), so ask for the redeemer's plan: a gift is
// always for the same plan as the win that paid for it.
async function winForCode(roomId: string, planKey: string, code: string): Promise<Win | null> {
  const store = getStore();
  const room = await store.getRoom(roomId, { plan: planKey });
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
  customerId?: string | null;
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
  const store = getStore();
  // Webhook and poll can race, on one server or on two serverless instances: one lock holder marks, the other just reads.
  const release = await store.tryLock(`markpaid:${packId}`);
  if (!release) return { pack: await store.getPack(packId), changed: false };
  try {
    const pack = await store.getPack(packId);
    if (!pack || pack.status !== "pending") return { pack, changed: false };
    const participant = await store.getParticipant(pack.participantId);

    pack.status = "paid";
    pack.paidAt = new Date().toISOString();
    pack.creem = {
      ...pack.creem,
      checkoutId: how.checkoutId ?? pack.creem.checkoutId,
      orderId: how.orderId ?? pack.creem.orderId,
      ...(how.customerId ? { customerId: how.customerId } : {}),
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
      const redeemCount = await store.recordRedeem(code, pack.id); // distinct packs: a replay does not double count

      const win = await winForCode(participant.roomId, participant.planKey, code);
      let discountId = how.discountId ?? null;
      if (win?.payForward) {
        win.payForward = { ...win.payForward, redeemCount, redeemCountSource: "webhook_log" };
        discountId ??= win.payForward.creemDiscountId;
        await store.saveWin(win); // no owner arg: the recorded owner is kept
      }
      await emit({
        roomId: participant.roomId, type: "payforward.redeemed", participantId: participant.id,
        text: `${participant.label} redeemed the gift: proof paid forward`,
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
    await release();
  }
}

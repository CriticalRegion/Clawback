// Proof pack lifecycle shared by POST /api/packs/checkout, GET /api/packs/:id (poll) and POST /api/creem/webhook.
import type { OfferCheck, OperatorId, Participant, PriceSource, ProofPack, PackContents } from "@/contracts/types";
import { getSources } from "@/lib/evidence";
import { emit, eur, getStore, operatorName } from "@/lib/store";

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

// PLACEHOLDER (contracts/README "the operator email are placeholders"): operator contact points for the mailto.
// Replace with verified addresses; null email → the contact page is used instead of a mailto.
const CONTACTS: Record<OperatorId, { email: string | null; url: string }> = {
  dna: { email: "asiakaspalvelu@dna.fi", url: "https://www.dna.fi/asiakaspalvelu" },
  elisa: { email: null, url: "https://elisa.fi/asiakaspalvelu/" },
  telia: { email: null, url: "https://www.telia.fi/asiakastuki" },
  telekom: { email: null, url: "https://www.telekom.de/kontakt" },
  vodafone: { email: null, url: "https://www.vodafone.de/hilfe/kontakt.html" },
  o2: { email: null, url: "https://www.o2online.de/service/kontakt/" },
};

/** encodeURIComponent plus ! ' ( ) * so the mailto matches pack-paid.json byte for byte. */
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

function sourceDate(s: PriceSource): string {
  if (!s.publishedAt) return "date not stated";
  return new Date(s.publishedAt).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Helsinki",
  });
}

/** Must-keeps applied to one offer (DECISIONS 11:06: eu_data_60gb means euDataGb >= 60; not stated = not proven kept). */
function checkOffer(s: PriceSource, p: Participant): OfferCheck {
  let failed: OfferCheck["failed"] = null;
  for (const mk of p.mustKeeps) {
    if (mk === "eu_data_60gb" && !(s.terms.euDataGb !== null && s.terms.euDataGb >= 60)) {
      failed = { mustKeep: mk, clause: s.verbatim.euDataGb ?? "EU data not stated" };
    } else if (mk === "no_contract" && s.terms.bindingMonths !== 0) {
      failed = { mustKeep: mk, clause: s.verbatim.bindingMonths ?? "contract length not stated" };
    }
    if (failed) break;
  }
  return {
    sourceId: s.id, planName: s.terms.planName ?? p.planKey, operatorId: s.operatorId,
    priceCents: s.terms.campaignPriceCents, kept: failed === null, failed,
  };
}

/**
 * STAND-IN for EvidenceLib.buildScript / applyMustKeeps (lib/evidence has neither yet; t2-mustkeep-live owns them).
 * Built here from the same cached sources the gap was proven on; switch to lib/evidence when it exports them.
 */
export async function buildPackContents(p: Participant): Promise<PackContents> {
  const all = await getSources(p.planKey);
  const proven = all.filter((s) => p.gap.sourceIds.includes(s.id));
  const sources = proven.length ? proven : all; // getSources already puts the operator's own page first
  const op = operatorName(p.planKey);
  const planName = sources.find((s) => s.terms.planName)?.terms.planName ?? p.planKey;
  const months = p.gap.months ? ` for ${p.gap.months} months` : "";

  const lines = sources.map((s) =>
    `- ${s.host}${s.isOperatorOwn ? " (your own price page)" : ""}, ${sourceDate(s)}: ${s.url}`);
  const script = [
    `Hello ${op},`,
    "",
    `I'm on ${planName} and pay ${eur(p.youPayCents)} a month. Today you sell the same plan to new customers for ${eur(p.gap.newCustomerPriceCents)} a month${months}:`,
    ...lines,
    "",
    "Please match it for my plan. Thank you.",
  ].join("\n");

  const contact = CONTACTS[p.planKey.split(":")[1] as OperatorId] ?? null;
  const subject = `Please match your new-customer price for ${planName}`;
  const mailto = contact?.email
    ? `mailto:${contact.email}?subject=${enc(subject)}&body=${enc(script)}`
    : contact?.url ?? sources[0]?.url ?? "";

  const own = sources.find((s) => s.isOperatorOwn) ?? sources[0];
  const keptOffers = own ? [checkOffer(own, p)].filter((o) => o.kept) : [];
  return { sources, script, mailto, keptOffers };
}

/** What GET /api/packs/:id returns: contents only once paid (pack-pending.json has contents: null). */
export async function packForResponse(pack: ProofPack): Promise<ProofPack> {
  if (pack.status !== "paid") return { ...pack, contents: null };
  if (pack.contents) return pack;
  const p = await getStore().getParticipant(pack.participantId);
  return p ? { ...pack, contents: await buildPackContents(p) } : pack;
}

// ───────── paid ─────────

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

      const win = await store.latestPayForwardWin(participant.planKey, participant.roomId);
      let discountId = how.discountId ?? null;
      if (win?.payForward && win.payForward.code.toUpperCase() === code) {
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

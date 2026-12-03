// Evidence from the Keenable cache (data/cache/evidence.json, rebuilt by scripts/refresh-cache.ts).
// Implements the cache half of EvidenceLib (contracts/api.ts); mustkeeps, live check and script are t2-mustkeep-live.
import type { EvidenceLib, PlansResponse } from "@/contracts/api";
import type { Gap, OperatorId, PlanKey, PlanOption, PriceSource } from "@/contracts/types";
import cache from "@/data/cache/evidence.json";
import { priceDate } from "@/lib/evidence/dates";

const all = cache.sources as unknown as PriceSource[];
export const refreshedAt: string = cache.refreshedAt;

export const ALLOWED_HOSTS = ["dna.fi", "elisa.fi", "telia.fi", "teleoperaattori.fi", "puhelinliittymat.fi", "telekom.de", "teltarif.de"];
const NAMES: Record<OperatorId, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };
const TYPICAL = new Set(["FI:dna:huoleton-plus-5g-400m", "DE:telekom:magentamobil-m"]);

/** Operator's own page first, then by host. */
export async function getSources(planKey: PlanKey): Promise<PriceSource[]> {
  return structuredClone(all.filter((s) => s.planKey === planKey && ALLOWED_HOSTS.includes(s.host)))
    .sort((a, b) => Number(b.isOperatorOwn) - Number(a.isOperatorOwn) || a.host.localeCompare(b.host));
}

export async function listPlans(country?: "FI" | "DE"): Promise<PlanOption[]> {
  const keys = [...new Set(all.map((s) => s.planKey))].filter((k) => !country || k.startsWith(country));
  const plans = await Promise.all(keys.map(async (planKey): Promise<PlanOption> => {
    const sources = await getSources(planKey);
    const first = sources[0];
    return {
      planKey, operatorId: first.operatorId, planName: first.terms.planName ?? planKey,
      country: planKey.startsWith("DE") ? "DE" : "FI",
      listPriceCents: sources.find((s) => s.terms.priceAfterCents !== null)?.terms.priceAfterCents ?? null,
      typical: TYPICAL.has(planKey),
    };
  }));
  return plans.sort((a, b) => Number(b.typical) - Number(a.typical) || b.country.localeCompare(a.country) || a.planKey.localeCompare(b.planKey));
}

export async function plansResponse(country?: "FI" | "DE"): Promise<PlansResponse> {
  return { plans: await listPlans(country), refreshedAt, mode: "REPLAY" };
}

/** The quote must literally contain the price we show. */
function quoted(s: PriceSource, cents: number): boolean {
  const q = s.verbatim.campaignPriceCents ?? "";
  const text = (cents / 100).toFixed(2);
  return q.includes(text.replace(".", ",")) || q.includes(text) || (cents % 100 === 0 && q.includes(`${cents / 100} €`));
}

/**
 * Proof needs a recent page: published at most 60 days before we read it, and not in the future. The operator's own
 * price page is edited in place (dna.fi still carries 16 Jun 2025), so there our live read is what dates the price;
 * the wall and the message call that date "read", never "published".
 */
export function isFresh(s: PriceSource): boolean {
  if (s.isOperatorOwn) return true;
  return s.publishedAt !== null && !priceDate(s).read;
}

/**
 * New-customer price = the operator's own campaign price if we have a fresh one, else the one most hosts state.
 * proven only when ≥2 allowlisted hosts with fresh pages quote that same price and the campaign length is stated;
 * otherwise nothing is claimed.
 */
export async function computeGap(planKey: PlanKey, youPayCents: number): Promise<Gap> {
  const withPrice = (await getSources(planKey))
    .filter((s) => isFresh(s) && s.terms.campaignPriceCents !== null && quoted(s, s.terms.campaignPriceCents));
  const hosts = (cents: number) => new Set(withPrice.filter((s) => s.terms.campaignPriceCents === cents).map((s) => s.host)).size;
  const best = withPrice.find((s) => s.isOperatorOwn)
    ?? [...withPrice].sort((a, b) => hosts(b.terms.campaignPriceCents!) - hosts(a.terms.campaignPriceCents!))[0];
  const price = best?.terms.campaignPriceCents ?? null;
  const agreeing = price === null ? [] : withPrice.filter((s) => s.terms.campaignPriceCents === price);
  const stated = agreeing.find((s) => s.terms.campaignMonths !== null)?.terms.campaignMonths ?? 0;

  const proven = price !== null && hosts(price) >= 2 && stated > 0;
  const months = proven ? stated : 0;
  const monthly = proven ? Math.max(0, youPayCents - price) : 0;
  const total = monthly * months;
  const name = NAMES[planKey.split(":")[1] as OperatorId] ?? "Your operator";
  const headline = !proven
    ? `Not enough dated proof of a new-customer price for this ${name} plan`
    : monthly === 0
      ? `No gap found: you pay no more than ${name} charges new customers today`
      : `${name} sells your exact plan to new customers for €${(monthly / 100).toFixed(2)} less a month today`;

  return {
    // Unproven: newCustomerPriceCents is a placeholder equal to what you pay (the type has no null).
    planKey, youPayCents, newCustomerPriceCents: proven ? price : youPayCents, monthlyGapCents: monthly, months,
    totalGapCents: total, packPriceCents: Math.max(100, Math.round(total * 0.2)),
    sourceIds: agreeing.map((s) => s.id), proven, headline,
  };
}

export const evidenceCache: Pick<EvidenceLib, "listPlans" | "getSources" | "computeGap"> = { listPlans, getSources, computeGap };

// The rest of EvidenceLib (contracts/api.ts), so the backend imports everything from here.
export { applyMustKeeps } from "@/lib/evidence/mustkeep";
export { liveCheck } from "@/lib/evidence/live";
export { buildScript } from "@/lib/evidence/script";

// Must-keeps: which offers survive "keep 60 GB EU data" / "no contract", each knock-out quoted from the page.
// Decision (board, 3 Dec): when hosts disagree on whether an offer passes, the field counts as "not stated"
// and both quotes are shown.
import type { MustKeepId, OfferCheck, PlanKey, PlanTerms, PriceSource } from "@/contracts/types";
import { getSources, isFresh, listPlans } from "@/lib/evidence";
import { glossClause } from "@/lib/evidence/english";

const RULES: Record<MustKeepId, { field: "euDataGb" | "bindingMonths"; label: string; passes: (v: number) => boolean }> = {
  eu_data_60gb: { field: "euDataGb", label: "EU data", passes: (v) => v >= 60 },
  no_contract: { field: "bindingMonths", label: "Contract term", passes: (v) => v === 0 },
};

export const isMustKeep = (v: unknown): v is MustKeepId => typeof v === "string" && Object.hasOwn(RULES, v);

type Broken = NonNullable<OfferCheck["failed"]>;

const WHAT: Record<MustKeepId, string> = { eu_data_60gb: "EU data", no_contract: "the contract" };
const failReason = (mustKeep: MustKeepId, v: number): string =>
  mustKeep === "eu_data_60gb" ? `Only ${v} GB EU data` : `${v}-month contract`;

/** null when the offer keeps it; otherwise the clause to show (with English glosses). Unstated never counts as kept. */
function broken(sources: PriceSource[], mustKeep: MustKeepId): Omit<Broken, "mustKeep"> | null {
  const { field, label, passes } = RULES[mustKeep];
  const stated = sources.filter((s) => s.terms[field] !== null && s.verbatim[field as keyof PlanTerms]);
  if (stated.length === 0) {
    return { clause: `${label} not stated`, english: `${label} not stated`, reason: `${mustKeep === "eu_data_60gb" ? "EU data" : "Contract term"} not stated`, quotes: [] };
  }
  const failing = stated.filter((s) => !passes(s.terms[field]!));
  if (failing.length === 0) return null;
  const q = (s: PriceSource) => ({ host: s.host, text: s.verbatim[field]!.replace(/\*\*/g, ""), english: glossClause(s.verbatim[field]!) });
  const quote = (s: PriceSource) => `${s.host}: "${q(s).text}"`;
  const gloss = (s: PriceSource) => `${s.host}: "${q(s).english}"`;
  const passing = stated.find((s) => passes(s.terms[field]!));
  return passing
    ? {
      clause: `Pages disagree. ${quote(failing[0])} vs ${quote(passing)}`, english: `Pages disagree. ${gloss(failing[0])} vs ${gloss(passing)}`,
      reason: `Pages disagree on ${WHAT[mustKeep]}`, quotes: [q(failing[0]), q(passing)],
    }
    : { clause: quote(failing[0]), english: gloss(failing[0]), reason: failReason(mustKeep, failing[0].terms[field]!), quotes: [q(failing[0])] };
}

const priceOf = (sources: PriceSource[]): number | null =>
  (sources.find((s) => isFresh(s) && s.terms.campaignPriceCents !== null)
    ?? sources.find((s) => s.terms.campaignPriceCents !== null))?.terms.campaignPriceCents
  ?? sources.find((s) => s.terms.priceAfterCents !== null)?.terms.priceAfterCents ?? null;

/**
 * Candidate offers: your plan at its new-customer price, your operator's nearest cheaper plan, and the other
 * operators' plans at the same speed that cost no more.
 */
async function candidates(planKey: PlanKey): Promise<PriceSource[][]> {
  const country = planKey.startsWith("DE") ? "DE" : "FI";
  const offers = await Promise.all((await listPlans(country)).map(async (p) => {
    const sources = await getSources(p.planKey);
    return { planKey: p.planKey, operatorId: p.operatorId, sources, price: priceOf(sources), speed: sources.find((s) => s.terms.speedMbps !== null)?.terms.speedMbps ?? null };
  }));
  const own = offers.find((o) => o.planKey === planKey);
  if (!own || own.price === null) return [];
  const cheaper = offers.filter((o) => o.price !== null && o.planKey !== planKey && o.price <= own.price!);
  const sameOperator = cheaper.filter((o) => o.operatorId === own.operatorId).sort((a, b) => b.price! - a.price!).slice(0, 1);
  const others = cheaper.filter((o) => o.operatorId !== own.operatorId && own.speed !== null && o.speed === own.speed);
  return [own, ...sameOperator, ...others].map((o) => o.sources);
}

export async function applyMustKeeps(planKey: PlanKey, mustKeeps: MustKeepId[]): Promise<{ kept: OfferCheck[]; dropped: OfferCheck[] }> {
  const checks = (await candidates(planKey)).map((sources): OfferCheck => {
    let failed: OfferCheck["failed"] = null;
    for (const mustKeep of mustKeeps) {
      const b = broken(sources, mustKeep);
      if (b) { failed = { mustKeep, ...b }; break; }
    }
    const first = sources[0];
    return {
      sourceId: first.id, planName: first.terms.planName ?? first.planKey, operatorId: first.operatorId,
      priceCents: priceOf(sources), kept: failed === null, failed,
    };
  });
  return { kept: checks.filter((c) => c.kept), dropped: checks.filter((c) => !c.kept) };
}

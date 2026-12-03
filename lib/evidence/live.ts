// The one live Keenable call shown on stage. Any failure falls back to the cached source, still labelled REPLAY.
import type { PlanKey, PriceSource } from "@/contracts/types";
import { getSources } from "@/lib/evidence";
import { fetchPages } from "@/lib/evidence/keenable";
import { parserFor, planKeyFor } from "@/lib/evidence/parse";

export async function liveCheck(planKey: PlanKey): Promise<PriceSource> {
  const sources = await getSources(planKey);
  // teleoperaattori.fi reads reliably and states every term; otherwise the first cached source.
  const cached = sources.find((s) => s.host === "teleoperaattori.fi") ?? sources[0];
  if (!cached) throw new Error(`no cached evidence for ${planKey}`);
  const started = Date.now();
  try {
    const { pages, latencyMs } = await fetchPages([cached.url], undefined, 12_000);
    const content = pages[0]?.content ?? "";
    const country = planKey.startsWith("DE") ? "DE" : "FI";
    const plan = parserFor(cached.url, cached.operatorId, cached.terms.planName ?? "")(content)
      .find((p) => planKeyFor(country, p.operatorId, p.planName) === planKey);
    if (!plan || (plan.terms.campaignPriceCents === null && plan.terms.priceAfterCents === null)) throw new Error("plan not read");
    return { ...cached, terms: plan.terms, verbatim: plan.verbatim, fetchedAt: new Date().toISOString(), mode: "LIVE", latencyMs };
  } catch (e) {
    console.warn(`live check fell back to cache for ${planKey}:`, e instanceof Error ? e.message : e);
    return { ...cached, mode: "REPLAY", latencyMs: Date.now() - started };
  }
}

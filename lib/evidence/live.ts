// Live Keenable reads. Any failure falls back to the cached source, labelled REPLAY; nothing is ever labelled LIVE
// unless the number shown came from this request's own fetch.
import type { Gap, KeenableStats, OperatorId, PlanKey, PriceSource } from "@/contracts/types";
import { gapFrom, getSources, refreshedAt } from "@/lib/evidence";
import { glossVerbatim } from "@/lib/evidence/english";
import { fetchPages, search, type FetchedPage, type SearchHit } from "@/lib/evidence/keenable";
import { parserFor, planKeyFor } from "@/lib/evidence/parse";

/** The one live Keenable call the wall's "live check" button runs (POST /api/evidence/live). */
export async function liveCheck(planKey: PlanKey): Promise<PriceSource> {
  const sources = await getSources(planKey);
  // teleoperaattori.fi reads reliably and states every term; otherwise the first cached source.
  const cached = sources.find((s) => s.host === "teleoperaattori.fi") ?? sources[0];
  if (!cached) throw new Error(`no cached evidence for ${planKey}`);
  const started = Date.now();
  try {
    const { pages, latencyMs } = await fetchPages([cached.url], undefined, 12_000);
    const live = readSource(cached, pages[0], latencyMs, null);
    if (!live) throw new Error("plan not read");
    return live;
  } catch (e) {
    console.warn(`live check fell back to cache for ${planKey}:`, e instanceof Error ? e.message : e);
    return { ...cached, mode: "REPLAY", latencyMs: Date.now() - started };
  }
}

/** A cached source re-read from a live page, or null when the page doesn't state this plan's price. */
function readSource(cached: PriceSource, page: FetchedPage | undefined, latencyMs: number, publishedAt: string | null): PriceSource | null {
  const content = page?.content;
  if (!content) return null;
  const country = cached.planKey.startsWith("DE") ? "DE" : "FI";
  const plan = parserFor(cached.url, cached.operatorId, cached.terms.planName ?? "")(content)
    .find((p) => planKeyFor(country, p.operatorId, p.planName) === cached.planKey);
  if (!plan || (plan.terms.campaignPriceCents === null && plan.terms.priceAfterCents === null)) return null;
  // The parsers quote by construction; check anyway, a quote that isn't on the page is never shown.
  if (Object.values(plan.verbatim).some((q) => q && !content.includes(q))) return null;
  return {
    ...cached, terms: plan.terms, verbatim: plan.verbatim, english: glossVerbatim(plan.verbatim),
    publishedAt: publishedAt ?? cached.publishedAt, fetchedAt: new Date().toISOString(), mode: "LIVE", latencyMs,
  };
}

// ───────────────────────── The join's live check ─────────────────────────

const NAMES: Record<OperatorId, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };
const SEARCH_SITES = { FI: ["puhelinliittymat.fi", "teleoperaattori.fi"], DE: ["teltarif.de"] } as const;
/** Asked next to the page markdown; the numbers we show still come from the deterministic parsers. */
const SCHEMA = {
  type: "object",
  properties: {
    campaignPrice: { type: ["number", "null"] }, campaignMonths: { type: ["integer", "null"] }, priceAfter: { type: ["number", "null"] },
  },
};
/** The join answers within this; a slower read lands afterwards as a wall event. */
export const JOIN_BUDGET_MS = 2_800;
/** How long a late read may still run after the join answered. */
const LATE_LIMIT_MS = 9_000;

const bare = (url: string) => url.replace("://www.", "://").replace(/\/$/, "");
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" });
const replayTag = () => `cached proof (REPLAY ${hhmm(refreshedAt)})`;

export interface LiveRead {
  ok: boolean;
  error: string | null;
  searched: number;
  fetched: number;
  latencyMs: number;
  live: PriceSource[];   // cached sources re-read from this read's pages
}

/**
 * Search the plan on the comparison sites and re-read every cached page for it, each URL in its own call, all in
 * parallel. After `budgetMs`, `now` is built from whatever has landed (a slow dna.fi doesn't hold up the others);
 * `all` resolves when every call is done (null if that already happened). Never rejects.
 */
export async function readLive(planKey: PlanKey, budgetMs = JOIN_BUDGET_MS, limitMs = LATE_LIMIT_MS): Promise<{ now: LiveRead; all: Promise<LiveRead> | null }> {
  const started = Date.now();
  const cached = await getSources(planKey);
  const country = planKey.startsWith("DE") ? "DE" : "FI";
  const first = cached[0];
  if (!first) return { now: { ok: false, error: "no cached evidence", searched: 0, fetched: 0, latencyMs: 0, live: [] }, all: null };
  const query = `${NAMES[first.operatorId]} ${first.terms.planName ?? ""}`.trim();
  const urls = [...new Set(cached.map((s) => s.url))].slice(0, 4);

  const pages: { url: string; page: FetchedPage; at: number }[] = [];
  const hits: SearchHit[] = [];
  const errors: unknown[] = [];
  const jobs = [
    ...urls.map((url) => fetchPages([url], SCHEMA, limitMs)
      .then((r) => { for (const page of r.pages) if (page.content) pages.push({ url, page, at: Date.now() - started }); })
      .catch((e) => { errors.push(e); })),
    ...SEARCH_SITES[country].map((site) => search(query, site, undefined, limitMs)
      .then((h) => { hits.push(...h); })
      .catch((e) => { errors.push(e); })),
  ];
  const allDone = Promise.all(jobs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finished = await Promise.race([
    allDone.then(() => true),
    new Promise<false>((resolve) => { timer = setTimeout(() => resolve(false), budgetMs); }),
  ]);
  clearTimeout(timer);

  const build = (complete: boolean): LiveRead => {
    const got = [...pages];
    // Latency = when the last page we use landed (the read itself), not the budget we waited.
    const latencyMs = got.length ? Math.max(...got.map((p) => p.at)) : Date.now() - started;
    const dates = new Map(hits.filter((h) => h.published_at).map((h) => [bare(h.url), h.published_at!]));
    const searched = new Set(hits.map((h) => bare(h.url))).size;
    const live = cached
      .map((s) => readSource(s, got.find((p) => p.url === s.url)?.page, latencyMs, dates.get(bare(s.url)) ?? null))
      .filter((s): s is PriceSource => s !== null);
    if (got.length === 0) {
      const e = errors.find((x) => x instanceof Error && x.name !== "TimeoutError" && x.name !== "AbortError");
      const error = !complete ? "timeout" : e instanceof Error ? e.message.slice(0, 200) : errors.length ? "timeout" : "no pages";
      return { ok: false, error, searched, fetched: 0, latencyMs, live };
    }
    return { ok: true, error: null, searched, fetched: got.length, latencyMs, live };
  };
  return { now: build(finished), all: finished ? null : allDone.then(() => build(true)) };
}

/** The gap and its Keenable label from a live read: live pages replace their cached copies, same proof rules. */
export async function gapWithLive(planKey: PlanKey, youPayCents: number, read: LiveRead): Promise<{ gap: Gap; keenable: KeenableStats }> {
  const cached = await getSources(planKey);
  const cacheGap = gapFrom(cached, planKey, youPayCents);
  const counts = { searched: read.searched, fetched: read.fetched, parsed: read.live.length, latencyMs: read.latencyMs };
  const replay = (text: string, note?: string): { gap: Gap; keenable: KeenableStats } => ({
    gap: cacheGap, keenable: { mode: "REPLAY", ...counts, cachedAt: refreshedAt, text, liveSourceIds: [], ...(note && { note }) },
  });
  if (!read.ok) {
    return replay(read.error === "timeout"
      ? `Keenable slower than ${secs(JOIN_BUDGET_MS)}: ${replayTag()}`
      : `Keenable unreachable: ${replayTag()}`);
  }
  const stats = `Keenable: ${read.searched} pages searched, ${read.fetched} fetched, ${secs(read.latencyMs)}`;
  if (read.live.length === 0) return replay(`${stats}; plan not read live, ${replayTag()}`);

  const byId = new Map(read.live.map((s) => [s.id, s]));
  const merged = cached.map((s) => byId.get(s.id) ?? s);
  const liveGap = gapFrom(merged, planKey, youPayCents);
  const liveIds = read.live.map((s) => s.id);
  const euro = (c: number) => `€${(c / 100).toFixed(2)}`;

  if (!liveGap.proven) {
    // The live pages no longer back the cached price: keep the cached proof, labelled REPLAY, and say why.
    if (cacheGap.proven) {
      return replay(`${stats}; live pages did not confirm ${euro(cacheGap.newCustomerPriceCents)}, ${replayTag()}`,
        `Live pages did not confirm the cached ${euro(cacheGap.newCustomerPriceCents)}: showing the cached proof`);
    }
    // Neither proves a gap: no live page stated a price we use, so this is not LIVE.
    return replay(`${stats}; no proven gap, ${replayTag()}`);
  }
  // LIVE only when a page read now states the price the gap uses.
  const readNow = liveGap.sourceIds.some((id) => byId.get(id)?.terms.campaignPriceCents === liveGap.newCustomerPriceCents);
  const changed = cacheGap.proven && (cacheGap.newCustomerPriceCents !== liveGap.newCustomerPriceCents || cacheGap.months !== liveGap.months);
  const note = changed
    ? `Live pages say ${euro(liveGap.newCustomerPriceCents)} for ${liveGap.months} months; the cache said ${euro(cacheGap.newCustomerPriceCents)} for ${cacheGap.months}: showing the live price`
    : undefined;
  return {
    gap: liveGap,
    keenable: {
      mode: readNow ? "LIVE" : "REPLAY", ...counts, cachedAt: readNow ? null : refreshedAt,
      text: readNow ? stats : `${stats}; ${replayTag()}`, liveSourceIds: liveIds, ...(note && { note }),
    },
  };
}

/** What a join gets when it doesn't read live (saved-prices join, or live reads switched off). */
export async function gapFromCache(planKey: PlanKey, youPayCents: number, why: string): Promise<{ gap: Gap; keenable: KeenableStats }> {
  return {
    gap: gapFrom(await getSources(planKey), planKey, youPayCents),
    keenable: { mode: "REPLAY", searched: 0, fetched: 0, parsed: 0, latencyMs: 0, cachedAt: refreshedAt, text: `${why}: ${replayTag()}`, liveSourceIds: [] },
  };
}

/**
 * The join's evidence: a live read with a JOIN_BUDGET_MS budget. The gap comes from the cache plus the pages that
 * landed in time. `late` resolves with the full read when some calls were still running (for a wall event only).
 */
export async function joinEvidence(planKey: PlanKey, youPayCents: number): Promise<{
  gap: Gap; keenable: KeenableStats; late: Promise<LiveRead> | null;
}> {
  const { now, all } = await readLive(planKey);
  return { ...(await gapWithLive(planKey, youPayCents, now)), late: all };
}

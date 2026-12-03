// Any product's best price across FI/EU shops, read through Keenable. Every offer quotes the page text its price came
// from. LIVE = this request's own Keenable fetch read the page; everything else (Keenable's index snippet, the seed
// read, an earlier read in this process) is REPLAY with the time that text was read. Never rejects.
import type { DealOffer, DealsResponse } from "@/contracts/types";
import { search, type SearchHit } from "@/lib/evidence/keenable";
import { extractPrice } from "@/lib/deals/extract";
import seed from "@/lib/deals/seed.json";

/** Shops and comparison sites searched, FI first. One site-scoped search each, all in parallel. */
export const SITES = [
  "verkkokauppa.com", "gigantti.fi", "power.fi", "jimms.fi", "prisma.fi", "hinta.fi", "amazon.de", "idealo.de",
] as const;
/** The whole answer (search + fetch) lands within this unless the caller asks for longer. */
export const DEALS_BUDGET_MS = 4_000;
const SEARCH_LIMIT_MS = 2_500;
const MAX_FETCH = 6;
/** Late fetches keep running this long after we answered, to refresh the in-memory REPLAY cache. */
const LATE_LIMIT_MS = 20_000;

const NOT_PRODUCT = /\/(?:reviews?|questions|arvostelut|kysymykset|compare|search|haku|s|brand|merkki|kampanjat?|c|category|kategoria)\/|[?&]q=|\/(?:Info|Pages|Product\/List)\//i;
/** Product-page URL shapes (shop products, comparison product pages): tried before anything else from that shop. */
const PRODUCT = /\/(?:product|tuotteet|p|dp|Product\/Show)\/|\/p-\d+|hinta\.fi\/\d+\/|idealo\.[a-z]+\/preisvergleich\/(?:OffersOfProduct|Liste)\//i;
const ACCESSORY = /\b(?:case|cover|kuori|suojakuori|suojalasi|suojakalvo|screen protector|panzerglas|hülle|kotelo|laturi|charger|kaapeli|cable|adapter|suodatin|filter|ersatz|varaosa|tarvike|accessor|zubehör|replacement|korvaava|yhteensopiva|compatible|kompatibel|teline|holder|grip|strap|skin)\b/i;

const compact = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const tokens = (q: string) => q.toLowerCase().split(/[^a-z0-9]+/i).filter(Boolean).map(compact).filter(Boolean);
const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const queryKey = (q: string) => tokens(q).join(" ");
/** decodeURIComponent throws on a stray "%" in a result URL: fall back to the raw URL instead of a 500. */
const safeDecode = (u: string) => { try { return decodeURIComponent(u); } catch { return u; } };

/** True when the hit names every query word (spaces/hyphens ignored: "128 GB" = "128GB") and isn't an accessory. */
function relevant(query: string, title: string, url: string): boolean {
  const hay = compact(`${title} ${safeDecode(url)}`);
  if (!tokens(query).every((t) => hay.includes(t))) return false;
  const q = query.toLowerCase();
  return !(ACCESSORY.test(title) && !ACCESSORY.test(q));
}

// ───────────────────────── Keenable fetch (own call: per-URL, live read, never throws) ─────────────────────────

interface Page { url: string; title?: string; content?: string }
async function fetchOne(url: string, timeoutMs: number): Promise<Page | null> {
  const key = process.env.KEENABLE_API_KEY;
  const headers: Record<string, string> = { "Content-Type": "application/json", "X-Keenable-Title": "clawback" };
  if (key) headers["X-API-Key"] = key;
  const base = process.env.KEENABLE_BASE_URL || "https://api.keenable.ai/v1";
  const res = await fetch(`${base}/fetch${key ? "" : "/public"}`, {
    method: "POST", headers, signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ urls: [url], retrieval: { max_age_hours: 0 } }),
  });
  if (!res.ok) throw new Error(`keenable fetch ${res.status}`);
  const data = (await res.json()) as { results?: Page[] };
  const page = data.results?.[0];
  return page?.content ? page : null;
}

// ───────────────────────── Offers ─────────────────────────

function offerFrom(text: string, base: { shop: string; title: string; url: string; readAt: string; mode: DealOffer["mode"] }): DealOffer | null {
  const got = extractPrice(text);
  if (!got || !text.includes(got.quote)) return null;
  const discountPct = got.wasCents ? Math.round(((got.wasCents - got.priceCents) / got.wasCents) * 100) : undefined;
  return {
    ...base, priceCents: got.priceCents, quote: got.quote,
    ...(got.wasCents && discountPct && discountPct > 0 && discountPct < 90 ? { wasCents: got.wasCents, discountPct } : {}),
  };
}

/** Offers read by earlier requests in this process (REPLAY), keyed by query. */
const memory = new Map<string, DealOffer[]>();
const seedOffers = (q: string): DealOffer[] =>
  ((seed as { queries?: Record<string, DealOffer[]> }).queries?.[queryKey(q)] ?? []).map((o) => ({ ...o, mode: "REPLAY" as const }));

function remember(q: string, offers: DealOffer[]) {
  const k = queryKey(q);
  const byUrl = new Map((memory.get(k) ?? []).map((o) => [o.url, o]));
  for (const o of offers) byUrl.set(o.url, { ...o, mode: "REPLAY" });
  memory.set(k, [...byUrl.values()]);
}

/** One offer per shop, cheapest-first; drops prices far below the rest (an accessory that slipped through). */
function finalize(offers: DealOffer[]): DealOffer[] {
  const rank = (o: DealOffer) => (o.mode === "LIVE" ? 0 : 1);
  const perShop = new Map<string, DealOffer>();
  for (const o of [...offers].sort((a, b) => rank(a) - rank(b) || b.readAt.localeCompare(a.readAt))) {
    if (!perShop.has(o.shop)) perShop.set(o.shop, o);
  }
  let list = [...perShop.values()].sort((a, b) => a.priceCents - b.priceCents);
  if (list.length >= 3) {
    const median = list[Math.floor(list.length / 2)].priceCents;
    list = list.filter((o) => o.priceCents >= median * 0.4 && o.priceCents <= median * 2.5);
  }
  return list;
}

const eur = (c: number) => `€${(c / 100).toFixed(2)}`;
/** Comparison sites: their price is the lowest one they list across shops. */
const COMPARISON = new Set(["hinta.fi", "hintaopas.fi", "idealo.de", "idealo.fi"]);
const at = (o: DealOffer) => (COMPARISON.has(o.shop) ? `${o.shop} (lowest it lists)` : o.shop);

function bestOf(offers: DealOffer[], priceCents?: number): DealsResponse["best"] {
  if (offers.length === 0) return null;
  const [top, next] = offers;
  const live = offers.filter((o) => o.mode === "LIVE").length;
  const pool = live === offers.length ? `${offers.length} shops read now`
    : live === 0 ? `${offers.length} shops (cached reads)` : `${offers.length} shops (${live} read now, ${offers.length - live} cached)`;
  const parts = [`Cheapest of ${pool}: ${eur(top.priceCents)} at ${at(top)}`];
  if (next) parts.push(next.priceCents > top.priceCents ? `${eur(next.priceCents - top.priceCents)} below the next (${next.shop})` : `tied with ${next.shop}`);
  if (priceCents && priceCents > top.priceCents) parts.push(`${eur(priceCents - top.priceCents)} less than the ${eur(priceCents)} you paid`);
  return { index: 0, why: `${parts.join(", ")}.` };
}

export interface FindOptions { budgetMs?: number }

export async function findDeals(query: string, priceCents?: number, opts: FindOptions = {}): Promise<DealsResponse> {
  const started = Date.now();
  const budgetMs = opts.budgetMs ?? DEALS_BUDGET_MS;
  const deadline = started + budgetMs;
  const left = () => Math.max(0, deadline - Date.now());

  // 1. Site-scoped searches in parallel; use whatever answered by the search limit.
  const hits: SearchHit[] = [];
  const searches = SITES.map((site) => search(query, site, undefined, Math.min(SEARCH_LIMIT_MS, budgetMs))
    .then((h) => { hits.push(...h); }).catch(() => {}));
  await Promise.race([Promise.all(searches), new Promise((r) => setTimeout(r, Math.min(SEARCH_LIMIT_MS, budgetMs)))]);
  const found = [...hits];

  // 2. Best product page per shop.
  const perShop = new Map<string, SearchHit & { snippet?: string; acquired_at?: string }>();
  const ordered = [...found].sort((a, b) => Number(PRODUCT.test(b.url)) - Number(PRODUCT.test(a.url)));
  for (const h of ordered as (SearchHit & { snippet?: string; acquired_at?: string })[]) {
    const shop = hostOf(h.url);
    if (!shop || perShop.has(shop) || NOT_PRODUCT.test(h.url) || !relevant(query, h.title ?? "", h.url)) continue;
    perShop.set(shop, h);
  }
  const targets = [...perShop.values()].slice(0, MAX_FETCH);

  // Keenable's index snippet as a REPLAY offer (readAt = when Keenable acquired it).
  const snippetOffers = targets.flatMap((h) => {
    if (!h.snippet) return [];
    const o = offerFrom(h.snippet, {
      shop: hostOf(h.url), title: h.title ?? query, url: h.url, mode: "REPLAY",
      readAt: h.acquired_at ?? h.published_at ?? new Date(started).toISOString(),
    });
    return o ? [o] : [];
  });

  // 3. Fetch every target in parallel, each its own call; answer at the deadline with whatever landed.
  const live: DealOffer[] = [];
  let fetched = 0;
  let lastAt = 0;
  const fetches = targets.map((h) => fetchOne(h.url, LATE_LIMIT_MS)
    .then((page) => {
      if (!page?.content) return;
      fetched++;
      const o = offerFrom(page.content, {
        shop: hostOf(h.url), title: (page.title || h.title || query).trim(), url: h.url,
        readAt: new Date().toISOString(), mode: "LIVE",
      });
      if (o) { live.push(o); lastAt = Date.now() - started; }
    }).catch(() => {}));
  const all = Promise.all(fetches);
  await Promise.race([all, new Promise((r) => setTimeout(r, left()))]);
  const liveNow = [...live];
  const fetchedNow = fetched;
  // Late reads refresh the in-memory cache (served as REPLAY next time); never awaited by this request.
  all.then(() => { if (live.length) remember(query, live); }).catch(() => {});
  if (liveNow.length) remember(query, liveNow);

  const fallback = [...(memory.get(queryKey(query)) ?? []), ...seedOffers(query), ...snippetOffers]
    .filter((o) => !liveNow.some((l) => l.shop === o.shop));
  const offers = finalize([...liveNow, ...fallback.map((o) => ({ ...o, mode: "REPLAY" as const }))]);
  return {
    query,
    offers,
    best: bestOf(offers, priceCents),
    keenable: { searched: new Set(found.map((h) => h.url)).size, fetched: fetchedNow, latencyMs: liveNow.length ? lastAt : Date.now() - started },
  };
}

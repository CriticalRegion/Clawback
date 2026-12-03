// "Type anything you pay for": Keenable searches the web for it, reads up to 5 result pages live, Claude names each
// page's price with a quote, and plain code keeps only quotes found word for word on the page with the price inside.
// Same-period comparison only (month ↔ year ×12; a one-off price is never compared with a monthly one). Never rejects.
import { claudeRead } from "@/lib/anything/claude";
import { mockFetch, mockSearch } from "@/lib/anything/mock";
import { amountsIn, foreignQuote, namesQuery, norm, periodIn, queryTokens, regexRead, verified, type Period } from "@/lib/anything/verify";

export type { Period };
export interface AnythingOffer {
  host: string; url: string; productName: string; priceCents: number; period: Period | null; quote: string;
  readAt: string; mode: "LIVE" | "REPLAY"; reader: "claude" | "code";
  /** The verified quote (or the product name read from it) says it is a student / education price. */
  student?: boolean;
}
export interface AnythingResult {
  query: string; offers: AnythingOffer[]; searched: number; fetched: number; ms: number; mock?: true;
  /** The caller said they are a student: student pages were searched too, and a student price ranks first. */
  student?: true;
}
export interface AnythingAnswer extends AnythingResult {
  period: Period; youPayCents?: number;
  /** Index into offers of the cheapest one in your period, and its price in your period. */
  best: { index: number; priceCentsInYourPeriod: number } | null;
  gapCents?: number; gapPerYearCents?: number;
}

const SEARCH_MS = 2_500;
const FETCH_BUDGET_MS = 5_000;
const MAX_PAGES = 5;

interface Hit { url: string; title?: string; snippet?: string; acquired_at?: string; published_at?: string }
interface Page { url: string; title?: string; content?: string }

const base = () => process.env.KEENABLE_BASE_URL || "https://api.keenable.ai/v1";
async function keenable<T>(path: "search" | "fetch", body: unknown, timeoutMs: number): Promise<T> {
  const key = process.env.KEENABLE_API_KEY;
  const headers: Record<string, string> = { "Content-Type": "application/json", "X-Keenable-Title": "clawback" };
  if (key) headers["X-API-Key"] = key;
  const res = await fetch(`${base()}/${path}${key ? "" : "/public"}`, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`keenable ${path} ${res.status}`);
  return (await res.json()) as T;
}
const mocked = () => process.env.ANYTHING_MOCK_KEENABLE === "1" && process.env.NODE_ENV !== "production";
async function searchWeb(q: string): Promise<Hit[]> {
  if (mocked()) return mockSearch(q);
  return (await keenable<{ results?: Hit[] }>("search", { query: q, max_results: 10 }, SEARCH_MS)).results ?? [];
}
async function fetchPage(url: string): Promise<Page | null> {
  if (mocked()) return mockFetch(url);
  const d = await keenable<{ results?: Page[] }>("fetch", { urls: [url], retrieval: { max_age_hours: 0 } }, FETCH_BUDGET_MS);
  return d.results?.[0]?.content ? d.results[0] : null;
}

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const compact = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** A student price says so in its own words (English, Finnish, Swedish). */
// Word starts only, Unicode-aware (\b fails before "É"): Student, opiskelijoille, Étudiants, estudiantes, education, .edu.
export const STUDENT_RE = /(?:^|[^\p{L}\p{N}])(studen|opiskelij|studerand|[ée]tudiant|estudiant|education|edu(?![\p{L}]))/iu;
const tagStudent = (o: AnythingOffer): AnythingOffer => (STUDENT_RE.test(`${o.quote} ${o.productName}`) ? { ...o, student: true } : o);

/** One page's text → a verified offer, or null. Claude first; the regex reader when Claude is off or fails the check. */
async function readPage(query: string, want: Period, text: string, meta: { url: string; title?: string; readAt: string; mode: "LIVE" | "REPLAY" }): Promise<AnythingOffer | null> {
  const tokens = queryTokens(query.replace(/ \(student price\)$/, ""));
  const base = { host: hostOf(meta.url), url: meta.url, readAt: meta.readAt, mode: meta.mode };
  const c = await claudeRead(query, text, tokens);
  if (c && (c.currency === "EUR" || c.currency === "€")) {
    const cents = Math.round(c.price * 100);
    const quote = norm(c.quote);
    // Same checks as the regex reader: verbatim on the page, price inside, and the quote names what was asked for.
    if (cents >= 50 && cents < 10_000_000 && verified(quote, text, cents) && namesQuery(tokens, quote, base.host) && !foreignQuote(quote)) {
      // The model's period only stands when the quote doesn't say otherwise.
      const said = periodIn(quote);
      const period = said ?? c.period;
      return { ...base, productName: c.productName, priceCents: cents, period, quote, reader: "claude" };
    }
  }
  const student = / \(student price\)$/.test(query);
  const r = regexRead(text, query.replace(/ \(student price\)$/, ""), want, base.host, { student });
  if (r && verified(r.quote, text, r.priceCents) && namesQuery(tokens, r.quote, base.host)) {
    return { ...base, productName: (meta.title || query).trim().slice(0, 120), priceCents: r.priceCents, period: r.period, quote: norm(r.quote), reader: "code" };
  }
  return null;
}

export async function findAnything(query: string, want: Period, student = false): Promise<AnythingResult> {
  const started = Date.now();
  // 1. Searches in parallel: "<query> hinta" (Finnish pages) and the plain query; a student also gets "<query> student" first.
  const qs = student ? [`${query} student`, `${query} hinta`, query] : [`${query} hinta`, query];
  const lists = await Promise.all(qs.map((q) => searchWeb(q).catch(() => [] as Hit[])));
  const toks = queryTokens(query);
  const seen = new Set<string>(), hosts = new Set<string>();
  const targets: Hit[] = [];
  // Interleave both lists, one page per host, only hits that name a query word.
  for (let i = 0; i < 10 && targets.length < MAX_PAGES; i++) {
    for (const list of lists) {
      const h = list[i];
      if (!h || seen.has(h.url) || targets.length >= MAX_PAGES) continue;
      seen.add(h.url);
      const host = hostOf(h.url);
      if (!host || hosts.has(host)) continue;
      const hay = compact(`${h.title ?? ""} ${h.url} ${h.snippet ?? ""}`);
      if (toks.length && !toks.some((t) => hay.includes(t))) continue;
      hosts.add(host);
      targets.push(h);
    }
  }
  const searched = new Set(lists.flat().map((h) => h.url)).size;

  // 2. Fetch every target in parallel; hard budget. Pages not read in time fall back to Keenable's own snippet (REPLAY).
  const pages = new Map<string, { page: Page; readAt: string }>();
  const fetches = targets.map((h) => fetchPage(h.url).then((p) => { if (p?.content) pages.set(h.url, { page: p, readAt: new Date().toISOString() }); }).catch(() => {}));
  await Promise.race([Promise.all(fetches), sleep(FETCH_BUDGET_MS)]);
  const fetched = pages.size;

  // 3. Read every page in parallel (Claude has its own 6 s timeout). A student asks the reader for the student price.
  const readAs = student ? `${query} (student price)` : query;
  const reads = await Promise.all(targets.map(async (h) => {
    const got = pages.get(h.url);
    if (got) {
      const live = await readPage(readAs, want, got.page.content!, { url: h.url, title: got.page.title || h.title, readAt: got.readAt, mode: "LIVE" });
      if (live) return live;
    }
    if (h.snippet) return readPage(readAs, want, h.snippet, { url: h.url, title: h.title, readAt: h.acquired_at ?? h.published_at ?? new Date(started).toISOString(), mode: "REPLAY" });
    return null;
  }));
  const offers = reads.filter((o): o is AnythingOffer => o !== null && amountsIn(o.quote).includes(o.priceCents)).map(tagStudent);
  return { query, offers, searched, fetched, ms: Date.now() - started, ...(student ? { student: true as const } : {}), ...(mocked() ? { mock: true as const } : {}) };
}

/** A price in `from` period expressed in `to` period, or null when they can't be compared. */
export function inPeriod(cents: number, from: Period | null, to: Period): number | null {
  if (from === to) return cents;
  if (from === "month" && to === "year") return cents * 12;
  if (from === "year" && to === "month") return Math.round(cents / 12);
  return null;
}

/** Ranks offers (comparable first, cheapest first) and works out the gap against what you pay. */
// Like for like: the gap is only ever measured against an offer for the same thing a Finnish customer can buy.
// Every word of the query must appear on the offer (so "Spotify Premium" never matches "Spotify Free"); plan variants
// the query didn't ask for (family, duo, trial, business…) are out; student prices only for a student; and a page on
// another country's domain (.fr, .de…) is a different market. Other offers stay listed, after the comparable ones.
const VARIANTS = ["family", "perhe", "duo", "trial", "kokeilu", "business", "yritys", "kids", "lapsi", "senior", "refurbished", "kunnostettu", "used", "kaytetty"];
const FOREIGN_TLD = /\.(?!fi$|eu$)[a-z]{2}$/;
export function comparable(o: AnythingOffer, query: string, student = false): boolean {
  if ((o.student || STUDENT_RE.test(`${o.productName} ${o.quote}`)) && !student) return false;
  // Finnish market only: a .fi site, or a page that says it is the Finnish one (/fi/, fi-fi, en-fi…).
  const host = o.host.toLowerCase();
  if (FOREIGN_TLD.test(host)) return false;
  if (!/\.fi$/.test(host) && !/[/_.-](fi|fi-fi|en-fi|fi_fi|en_fi)([/_.?#-]|$)/i.test(o.url)) return false;
  const hay = compact(`${o.productName} ${o.quote} ${o.url}`);
  const toks = queryTokens(query);
  if (!toks.every((t) => hay.includes(t))) return false;
  const name = compact(`${o.productName} ${o.quote}`);
  return !VARIANTS.some((v) => name.includes(v) && !toks.includes(v));
}

export function answer(r: AnythingResult, period: Period, youPayCents?: number): AnythingAnswer {
  const key = (o: AnythingOffer) => inPeriod(o.priceCents, o.period, period);
  const same = (o: AnythingOffer) => comparable(o, r.query, !!r.student);
  const offers = [...r.offers].sort((a, b) => {
    if (same(a) !== same(b)) return same(a) ? -1 : 1;
    const ka = key(a), kb = key(b);
    if (ka === null && kb === null) return a.priceCents - b.priceCents;
    if (ka === null) return 1;
    if (kb === null) return -1;
    // A student sees the cheapest student price first; anyone else sees prices they can get, student prices last.
    if (!!a.student !== !!b.student) return (r.student ? a.student : !a.student) ? -1 : 1;
    return ka - kb || (a.mode === "LIVE" ? -1 : 1);
  });
  const top = offers[0], topCents = top ? key(top) : null;
  const best = top && topCents !== null && same(top) ? { index: 0, priceCentsInYourPeriod: topCents } : null;
  const out: AnythingAnswer = { ...r, offers, period, best, ...(youPayCents ? { youPayCents } : {}) };
  if (best && youPayCents && youPayCents > best.priceCentsInYourPeriod) {
    out.gapCents = youPayCents - best.priceCentsInYourPeriod;
    if (period !== "once") out.gapPerYearCents = period === "month" ? out.gapCents * 12 : out.gapCents;
  }
  return out;
}

import type { DealsRequest } from "@/contracts/types";
import { findDeals } from "@/lib/deals";
import { answer, findAnything, type AnythingResult } from "@/lib/anything";
import type { DealsResponse } from "@/contracts/types";
import { errorResponse, readJson } from "@/lib/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/deals {query, priceCents?, budgetMs?}: any product's best price across FI/EU shops, read through Keenable.
// Answers within ~4 s: pages read in time are LIVE, the rest come from earlier reads labelled REPLAY.
// Each call costs 8 Keenable searches + up to 8 fetches: cache answers per query for 60 s and cap callers at 10 calls a minute.
const CACHE_MS = 60_000, RATE = 10, WINDOW_MS = 60_000;
const cache = new Map<string, { at: number; body: unknown }>();
// The Anything engine also calls Claude: cap it per process per hour, like /api/anything; past the cap, shops only.
const ANY_HOURLY_CAP = 300;
let anyHour = { start: Date.now(), n: 0 };
function anyBudget(): boolean {
  if (Date.now() - anyHour.start > 3_600_000) anyHour = { start: Date.now(), n: 0 };
  return ++anyHour.n <= ANY_HOURLY_CAP;
}
const hits = new Map<string, number[]>();
function limited(req: Request): boolean {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > RATE;
}

export async function POST(req: Request) {
  if (limited(req)) return errorResponse(429, "too many deal searches: try again in a minute", "bad_request");
  const body = await readJson<DealsRequest & { budgetMs?: number }>(req);
  const query = typeof body?.query === "string" ? body.query.trim().replace(/\s+/g, " ") : "";
  if (query.length < 2 || query.length > 120) return errorResponse(400, "send {query: \"Dyson V15\"} (2-120 characters)", "bad_request");
  const priceCents = typeof body?.priceCents === "number" && body.priceCents > 0 ? Math.round(body.priceCents) : undefined;
  const budgetMs = typeof body?.budgetMs === "number" ? Math.min(Math.max(body.budgetMs, 1_000), 8_000) : undefined;
  const key = `${query.toLowerCase()}|${priceCents ?? ""}|${budgetMs ?? ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return Response.json(hit.body, { headers: { "x-deals-cache": "hit" } });
  // Services ("Netflix", "phone plan") and goods both: run the Anything engine (verbatim prices read by Claude/code) next to
  // the shop search, and answer with Anything's offers when it found any; the shop search is the fallback.
  const [deals, any] = await Promise.all([
    findDeals(query, priceCents, { budgetMs }),
    anyBudget() ? findAnything(query, "month").catch(() => null) : Promise.resolve(null),
  ]);
  const result = any && !any.mock && any.offers.length ? fromAnything(any) : deals;
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), body: result });
  return Response.json(result);
}

function fromAnything(r: AnythingResult): DealsResponse {
  const a = answer(r, "month");
  const per = (p: string | null) => (p === "month" ? " (per month)" : p === "year" ? " (per year)" : "");
  const offers = a.offers.map((o) => ({
    shop: o.host, title: `${o.productName}${per(o.period)}`, url: o.url, priceCents: o.priceCents,
    quote: o.quote, readAt: o.readAt, mode: o.mode,
  }));
  const b = a.best ? offers[a.best.index] : null;
  return {
    query: r.query, offers,
    best: a.best && b ? { index: a.best.index, why: `Cheapest of ${offers.length} read now: €${(b.priceCents / 100).toFixed(2)} at ${b.shop}${per(a.offers[a.best.index].period)}.` } : null,
    keenable: { searched: r.searched, fetched: r.fetched, latencyMs: r.ms },
  };
}

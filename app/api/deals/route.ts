import type { DealsRequest } from "@/contracts/types";
import { findDeals } from "@/lib/deals";
import { errorResponse, readJson } from "@/lib/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/deals {query, priceCents?, budgetMs?}: any product's best price across FI/EU shops, read through Keenable.
// Answers within ~4 s: pages read in time are LIVE, the rest come from earlier reads labelled REPLAY.
// Each call costs 8 Keenable searches + up to 8 fetches: cache answers per query for 60 s and cap callers at 10 calls a minute.
const CACHE_MS = 60_000, RATE = 10, WINDOW_MS = 60_000;
const cache = new Map<string, { at: number; body: unknown }>();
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
  const result = await findDeals(query, priceCents, { budgetMs });
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), body: result });
  return Response.json(result);
}

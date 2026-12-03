import { answer, findAnything, type AnythingResult, type Period } from "@/lib/anything";
import { errorResponse, readJson } from "@/lib/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/anything {query, youPayCents?, period?}: whatever you pay for → who sells it for less today, read with Keenable,
// every price a verbatim quote checked in code. Each call costs 2 Keenable searches + up to 5 fetches + up to 5 Claude
// reads: answers per query are cached 60 s, callers capped at 10 a minute, the whole process at 300 an hour.
// Never fetches a URL from the request body; only URLs Keenable's search returned.
const CACHE_MS = 60_000, RATE = 10, WINDOW_MS = 60_000, HOURLY_CAP = 300;
const cache = new Map<string, { at: number; body: AnythingResult }>();
const hits = new Map<string, number[]>();
let hour = { start: Date.now(), n: 0 };
function limited(req: Request): boolean {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > RATE;
}

export async function POST(req: Request) {
  if (limited(req)) return errorResponse(429, "too many searches: try again in a minute", "bad_request");
  const body = await readJson<{ query?: unknown; youPayCents?: unknown; period?: unknown }>(req);
  const query = typeof body?.query === "string" ? body.query.trim().replace(/\s+/g, " ") : "";
  if (query.length < 2 || query.length > 120) return errorResponse(400, "send {query: \"Netflix\"} (2-120 characters)", "bad_request");
  const period: Period = body?.period === "year" || body?.period === "once" ? body.period : "month";
  const you = typeof body?.youPayCents === "number" && Number.isFinite(body.youPayCents) && body.youPayCents > 0 && body.youPayCents < 10_000_000
    ? Math.round(body.youPayCents) : undefined;
  const key = `${query.toLowerCase()}|${period}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return Response.json(answer(hit.body, period, you), { headers: { "x-anything-cache": "hit" } });
  if (Date.now() - hour.start > 3_600_000) hour = { start: Date.now(), n: 0 };
  if (++hour.n > HOURLY_CAP) return errorResponse(429, "the live search budget for this hour is used up: try again later", "bad_request");
  const result = await findAnything(query, period);
  // Keenable busy (hourly cap, timeout): say so, and don't cache it, so the next try reads again.
  if (result.searchFailed) return errorResponse(503, "Keenable is busy right now: nothing was read, try again in a minute", "keenable_error");
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), body: result });
  return Response.json(answer(result, period, you));
}

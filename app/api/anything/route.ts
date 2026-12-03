import { answer, findAnything, type AnythingResult, type Period } from "@/lib/anything";
import { limited, overHourlyCap } from "@/lib/anything/limit";
import { errorResponse, readJson } from "@/lib/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/anything {query, youPayCents?, period?}: whatever you pay for → who sells it for less today, read with Keenable,
// every price a verbatim quote checked in code. Each call costs 2 Keenable searches + up to 5 fetches + up to 5 Claude
// reads: answers per query are cached 10 minutes (every offer shows its read time; scripts/anything-warm.mjs fills it before a demo), callers capped at 10 a minute, the whole process at 300 an hour (lib/anything/limit.ts, shared with /api/photo).
// Never fetches a URL from the request body; only URLs Keenable's search returned.
const CACHE_MS = 10 * 60_000;
const cache = new Map<string, { at: number; body: AnythingResult }>();

export async function POST(req: Request) {
  if (limited(req)) return errorResponse(429, "too many searches: try again in a minute", "bad_request");
  const body = await readJson<{ query?: unknown; youPayCents?: unknown; period?: unknown; student?: unknown }>(req);
  const student = body?.student === true;
  const query = typeof body?.query === "string" ? body.query.trim().replace(/\s+/g, " ") : "";
  if (query.length < 2 || query.length > 120) return errorResponse(400, "send {query: \"Netflix\"} (2-120 characters)", "bad_request");
  const period: Period = body?.period === "year" || body?.period === "once" ? body.period : "month";
  const you = typeof body?.youPayCents === "number" && Number.isFinite(body.youPayCents) && body.youPayCents > 0 && body.youPayCents < 10_000_000
    ? Math.round(body.youPayCents) : undefined;
  const key = `${query.toLowerCase()}|${period}|${student ? "s" : ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return Response.json(answer(hit.body, period, you), { headers: { "x-anything-cache": "hit" } });
  if (overHourlyCap()) return errorResponse(429, "the live search budget for this hour is used up: try again later", "bad_request");
  const result = await findAnything(query, period, student);
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), body: result });
  return Response.json(answer(result, period, you));
}

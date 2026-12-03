// Next.js route handler: GET /api/health -> {"ok", "mode", "checks": [{"name", "ok", "ms", "detail"}]} (503 when not ok)
// Public route: each run calls CREEM, Keenable and Anthropic with our keys, so one result serves every caller for 30 s
// (a judge refreshing it can't burn quota). ?fresh=1 with the admin token skips the cache.
import { runHealth } from "./client";
import { adminGuard } from "@/lib/admin";

const TTL_MS = 30_000;
type Health = Awaited<ReturnType<typeof runHealth>>;
let cached: { at: number; h: Promise<Health> } | null = null;

export async function GET(req: Request) {
  const fresh = new URL(req.url).searchParams.get("fresh") === "1" && adminGuard(req) === null;
  if (fresh || !cached || Date.now() - cached.at > TTL_MS) {
    const h = runHealth();
    cached = { at: Date.now(), h };
    h.catch(() => { cached = null; });
  }
  const h = await cached.h;
  return Response.json(h, { status: h.ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}

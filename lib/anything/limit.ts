// One limiter for /api/anything and /api/photo, so both spend the same counters: 10 calls a minute per caller in total,
// at most 5 of them photos, and 300 live searches an hour for the whole process. Kept on globalThis so every route
// bundle in this process sees the same numbers.
const WINDOW_MS = 60_000, RATE = 10, PHOTO_RATE = 5, HOURLY_CAP = 300;
interface Counters { hits: Map<string, { t: number; photo: boolean }[]>; hour: { start: number; n: number } }
const g = globalThis as typeof globalThis & { __anythingLimit?: Counters };
const c: Counters = (g.__anythingLimit ??= { hits: new Map(), hour: { start: Date.now(), n: 0 } });

/** Counts this call for the caller's IP; true when the caller is over the per-minute limit. */
export function limited(req: Request, kind: "anything" | "photo" = "anything"): boolean {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now(), recent = (c.hits.get(ip) ?? []).filter((h) => now - h.t < WINDOW_MS);
  recent.push({ t: now, photo: kind === "photo" }); c.hits.set(ip, recent);
  if (c.hits.size > 5_000) c.hits.clear();
  return recent.length > RATE || (kind === "photo" && recent.filter((h) => h.photo).length > PHOTO_RATE);
}

/** Counts one live search against the hourly budget; true when the budget is used up. */
export function overHourlyCap(): boolean {
  if (Date.now() - c.hour.start > 3_600_000) c.hour = { start: Date.now(), n: 0 };
  return ++c.hour.n > HOURLY_CAP;
}

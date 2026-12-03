// Thin Keenable client. With KEENABLE_API_KEY it uses the keyed endpoints; without it, the keyless /public ones.
// KEENABLE_BASE_URL overrides the API base (e.g. an unreachable one to rehearse the REPLAY fallback).
const base = () => process.env.KEENABLE_BASE_URL || "https://api.keenable.ai/v1";

export interface SearchHit { url: string; title?: string; published_at?: string }
export interface FetchedPage {
  url: string;
  title?: string;
  content?: string;
  published_at?: string;
  stale?: boolean;
  structured?: unknown;
  error?: { code: string; message?: string };
}

async function call<T>(path: "search" | "fetch", body: unknown, timeoutMs: number): Promise<{ data: T; latencyMs: number }> {
  const key = process.env.KEENABLE_API_KEY;
  const headers: Record<string, string> = { "Content-Type": "application/json", "X-Keenable-Title": "clawback" };
  if (key) headers["X-API-Key"] = key;
  const started = Date.now();
  const res = await fetch(`${base()}/${path}${key ? "" : "/public"}`, {
    method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`keenable ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return { data: (await res.json()) as T, latencyMs: Date.now() - started };
}

export async function search(query: string, site: string, publishedAfter?: string, timeoutMs = 30_000): Promise<SearchHit[]> {
  const { data } = await call<{ results?: SearchHit[] }>(
    "search", { query, site, ...(publishedAfter ? { published_after: publishedAfter } : {}), max_results: 20 }, timeoutMs);
  return data.results ?? [];
}

/** Live read (max_age_hours 0). `schema` adds a structured answer next to the page markdown. */
export async function fetchPages(urls: string[], schema?: object, timeoutMs = 90_000): Promise<{ pages: FetchedPage[]; latencyMs: number }> {
  const body = { urls, retrieval: { max_age_hours: 0 }, ...(schema ? { content: { schema } } : {}) };
  const { data, latencyMs } = await call<{ results?: FetchedPage[] }>("fetch", body, timeoutMs);
  return { pages: data.results ?? [], latencyMs };
}

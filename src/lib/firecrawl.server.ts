const GATEWAY = "https://connector-gateway.lovable.dev/firecrawl/v2";

export type WebPage = { url: string; title: string; text: string };

export async function webSearch(query: string, opts: { limit?: number; country?: string; withContent?: boolean } = {}): Promise<WebPage[]> {
  const lovable = process.env["LOVABLE_API_KEY"];
  const key = process.env["FIRECRAWL_API_KEY"];
  if (!lovable || !key) throw new Error("Live price reading isn't set up yet.");
  const body: Record<string, unknown> = { query, limit: opts.limit ?? 6, timeout: 12000 };
  if (opts.country) body["country"] = opts.country;
  if (opts.withContent !== false) body["scrapeOptions"] = { formats: ["markdown"], onlyMainContent: true, maxAge: 86400000 };
  const res = await fetch(`${GATEWAY}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": key },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error("Firecrawl search failed", res.status, await res.text());
    throw new Error("We couldn't reach the shops right now. Please try again in a minute.");
  }
  const json = (await res.json()) as { data?: { web?: Array<{ url?: string; title?: string; description?: string; markdown?: string }> } };
  return (json.data?.web ?? [])
    .filter((r) => r.url)
    .map((r) => ({ url: r.url!, title: r.title ?? "", text: (r.markdown || r.description || "").slice(0, 5000) }));
}

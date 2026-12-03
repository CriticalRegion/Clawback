import { NextResponse } from "next/server";
import data from "@/data/more/energy.json";

// "Check live" for /more/energy: ONE re-read of the selected offer's official price page (6 s), then plain code checks
// that every cached quote is still on it. 30 s cache per option. No model, nothing else at runtime.
export const runtime = "nodejs";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const cache = new Map<string, { at: number; body: unknown }>();

/** Same text extraction as scripts/more/energy.mjs. */
function pageText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&euro;/g, "€")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&shy;|­/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function GET() {
  return NextResponse.json({ mode: "REPLAY", ...data });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { optionId?: unknown };
  const o = data.offers.find((x) => x.id === body.optionId);
  if (!o) return NextResponse.json({ ok: false, error: "unknown optionId" }, { status: 400 });
  const hit = cache.get(o.id);
  if (hit && Date.now() - hit.at < 30_000) return NextResponse.json(hit.body);
  const t0 = Date.now();
  try {
    const res = await fetch(o.url, { headers: { "user-agent": UA, "accept-language": "fi-FI,fi;q=0.9" }, signal: AbortSignal.timeout(6_000), cache: "no-store" });
    if (!res.ok) return NextResponse.json({ ok: false, error: `status ${res.status}`, readAt: data.readAt });
    const text = pageText(await res.text());
    const same = o.quotes.every((q) => text.includes(q));
    const out = { ok: true, same, latencyMs: Date.now() - t0, url: o.url, readAt: new Date().toISOString() };
    cache.set(o.id, { at: Date.now(), body: out });
    return NextResponse.json(out);
  } catch (e) {
    console.warn("more/energy live read failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "live read failed", readAt: data.readAt });
  }
}

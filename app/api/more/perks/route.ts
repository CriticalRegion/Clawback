import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { fetchPages } from "@/lib/evidence/keenable";

// POST {optionId}: ONE live Keenable fetch of the option's price page (6 s), then plain code checks that the same
// quote (and number) is still on the page. No model, no other runtime Keenable calls.
export const runtime = "nodejs";
const cache = new Map<string, { at: number; body: unknown }>();
const norm = (s: string) => s.replace(/\s+/g, " ").trim();

// GET: the cached read (REPLAY), exactly data/more/perks.json: {generatedAt, options[], also[]}.
export async function GET() {
  const data = JSON.parse(await readFile(path.join(process.cwd(), "data/more/perks.json"), "utf8"));
  return NextResponse.json(data, { headers: { "cache-control": "public, max-age=60" } });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { optionId?: string };
  const data = JSON.parse(await readFile(path.join(process.cwd(), "data/more/perks.json"), "utf8"));
  const opt = (data.options as { id: string; live: { url: string; quote: string; number: string | null } | null }[]).find((o) => o.id === body.optionId);
  if (!opt?.live) return NextResponse.json({ ok: false, error: "unknown option" }, { status: 400 });
  const hit = cache.get(opt.id);
  if (hit && Date.now() - hit.at < 30_000) return NextResponse.json(hit.body);
  try {
    const { pages, latencyMs } = await fetchPages([opt.live.url], undefined, 6000);
    const text = norm(pages[0]?.content ?? "");
    if (!text) return NextResponse.json({ ok: false, error: "empty read" });
    const sameQuote = text.includes(norm(opt.live.quote));
    const sameNumber = opt.live.number ? text.includes(opt.live.number) : sameQuote;
    const body = { ok: true, latencyMs, sameQuote, sameNumber, readAt: new Date().toISOString(), url: opt.live.url };
    cache.set(opt.id, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (e) {
    console.warn("more/perks live read failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "live read failed" });
  }
}

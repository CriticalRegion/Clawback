import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { fetchPages } from "@/lib/evidence/keenable";

// GET: the cached read (REPLAY), exactly data/more/big-buys.json.
// POST {optionId}: ONE live Keenable fetch of the cheapest shop page for that item (6 s), then plain code checks that the
// same number is still on the page. No model, no other runtime Keenable calls.
export const runtime = "nodejs";
const cache = new Map<string, { at: number; body: unknown }>();
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const file = () => path.join(process.cwd(), "data/more/big-buys.json");

export async function GET() {
  return NextResponse.json(JSON.parse(await readFile(file(), "utf8")), { headers: { "cache-control": "public, max-age=60" } });
}

type Src = { url: string; host: string; quote: string; number: string; priceCents: number; comparison?: boolean };

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { optionId?: string };
  const data = JSON.parse(await readFile(file(), "utf8")) as { items: { id: string; shops: (Src & { ok?: boolean })[] }[] };
  const item = data.items.find((i) => i.id === body.optionId);
  const src = item?.shops.find((s) => s.ok !== false && s.number && !s.comparison);
  if (!item || !src) return NextResponse.json({ ok: false, error: "unknown item" }, { status: 400 });
  const hit = cache.get(item.id);
  if (hit && Date.now() - hit.at < 30_000) return NextResponse.json(hit.body);
  try {
    const { pages, latencyMs } = await fetchPages([src.url], undefined, 6000);
    const text = norm(pages[0]?.content ?? "");
    if (!text) return NextResponse.json({ ok: false, error: "empty read" });
    const same = text.includes(src.number);
    const out = { ok: true, host: src.host, url: src.url, latencyMs, same, number: src.number, priceCents: src.priceCents, readAt: new Date().toISOString() };
    cache.set(item.id, { at: Date.now(), body: out });
    return NextResponse.json(out);
  } catch (e) {
    console.warn("more/big-buys live read failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "live read failed" });
  }
}

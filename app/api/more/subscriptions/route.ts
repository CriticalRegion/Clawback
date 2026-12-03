import { NextResponse } from "next/server";
import data from "@/data/more/subscriptions.json";
import { fetchPages } from "@/lib/evidence/keenable";

// "Check live" for /more/subscriptions: re-reads ONE official price page for the selected subscription with Keenable
// (6 s budget) and checks that the cached quote, with its price, is still on the page. Anything else → REPLAY.
const norm = (s: string) => s.replace(/[#*]/g, "").replace(/\s+/g, " ").trim();

interface Src { url: string; quotes: string[] }
interface Sub { id: string; youPay: { source: string; price: string }; sources: Record<string, Src> }

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { optionId?: unknown };
  const sub = (data.subs as unknown as Sub[]).find((s) => s.id === body.optionId);
  if (!sub) return NextResponse.json({ error: "unknown optionId" }, { status: 400 });
  const src = sub.sources[sub.youPay.source];
  const quote = src.quotes.find((q) => q.includes(sub.youPay.price)) ?? src.quotes[0];
  try {
    const { pages, latencyMs } = await fetchPages([src.url], undefined, 6_000);
    const text = norm(pages[0]?.content ?? "");
    if (!text) return NextResponse.json({ mode: "REPLAY", reason: "empty", readAt: data.readAt });
    const still = text.includes(norm(quote));
    const priceSeen = text.includes(sub.youPay.price);
    return NextResponse.json({ mode: "LIVE", latencyMs, still, priceSeen, price: sub.youPay.price, url: src.url });
  } catch (e) {
    const name = (e as Error)?.name;
    const reason = name === "TimeoutError" || name === "AbortError" ? "timeout" : /\b429\b/.test(String((e as Error)?.message)) ? "busy" : "error";
    return NextResponse.json({ mode: "REPLAY", reason, readAt: data.readAt });
  }
}

/** The cached reads (REPLAY) for any front end: { readAt, since, subs: [...] }, each sub with its sources and quotes. */
export function GET() {
  return NextResponse.json({ mode: "REPLAY", ...data });
}

// Reads the sticker (manufacturer list price, Finland) and today's shop prices for each item with Keenable fetch,
// checks that every quoted number really appears in the fetched text, and writes data/more/big-buys.json.
// Run: node scripts/more/big-buys.mjs   (uses KEENABLE_API_KEY from .env.local if present, else the keyless public endpoint)
import fs from "node:fs";
import path from "node:path";

try {
  for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const base = process.env.KEENABLE_BASE_URL || "https://api.keenable.ai/v1";
const key = process.env.KEENABLE_API_KEY;

async function read(url) {
  const t0 = Date.now();
  let res;
  for (let i = 0; i < 6; i++) {
    res = await fetch(`${base}/fetch${key ? "" : "/public"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Keenable-Title": "clawback", ...(key ? { "X-API-Key": key } : {}) },
      body: JSON.stringify({ urls: [url], retrieval: { max_age_hours: 0 } }),
      signal: AbortSignal.timeout(60_000),
    });
    if (res.status !== 429) break;
    await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
  }
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  const p = (await res.json()).results?.[0];
  if (!p?.content) throw new Error("no content");
  return { text: p.content.replace(/\s+/g, " "), publishedAt: p.published_at ?? null, latencyMs: Date.now() - t0, readAt: new Date().toISOString() };
}

const cents = (s) => {
  const n = s.replace(/[\s ]/g, "").replace(",", ".");
  return Math.round(parseFloat(n) * 100);
};
const host = (u) => new URL(u).hostname.replace(/^www\./, "");

const ITEMS = [
  {
    id: "sony-wh-1000xm5-black",
    name: "Sony WH-1000XM5 headphones, black",
    variant: "WH-1000XM5 (black, EAN 4548736132580)",
    query: "Sony WH-1000XM5",
    sticker: { url: "https://sony.fi/electronics/pantakuulokkeet/wh-1000xm5/specifications", re: /(WH-1000XM5 SVH \*\*(\d+,\d\d) €\*\* \(sis\. ALV\))/, label: "Sony Finland recommended retail price (SVH, VAT incl.)" },
    shops: [
      { url: "https://power.fi/tv-ja-audio/kuulokkeet/langattomat-kuulokkeet/sony-wh-1000xm5-langattomat-vastamelukuulokkeet-musta/p-1478246/o-1093092", re: /(Sony WH-1000XM5 langattomat vastamelukuulokkeet, musta[^$]{0,160}?Price: (\d+) EUR)/ },
      { url: "https://gigantti.fi/product/tv-aani-ja-alykoti/kuulokkeet-ja-tarvikkeet/kuulokkeet/sony-wh-1000xm5-langattomat-around-ear-kuulokkeet-mustakovakuorinen/459129", re: /(Brand: Sony Price: (\d+) EUR SKU: 459129)/ },
      { url: "https://hintaopas.fi/product.php?p=6219512", comparison: true, re: /(halvin hinta juuri nyt on (\d+,\d\d) €)/ },
      { url: "https://verkkokauppa.com/fi/product/790012/Sony-WH-1000XM5-vastamelukuulokkeet-musta", re: /(Kampanjahinta (\d+,\d\d) \(sis\. alv 25,5 %\) on voimassa \d+\.\d+\.\d{4} klo \d\d\.\d\d asti)/ },
    ],
  },
  {
    id: "sony-wh-1000xm6-black",
    name: "Sony WH-1000XM6 headphones, black",
    variant: "WH-1000XM6 (black, EAN 4548736162617)",
    query: "Sony WH-1000XM6",
    sticker: { url: "https://sony.fi/electronics/pantakuulokkeet/wh-1000xm6/specifications", re: /(WH1000XM6P\.CE7 Vaaleanpunainen SVH (\d+,\d\d)€ \(sis\. ALV\))/, label: "Sony Finland recommended retail price (SVH, VAT incl.)" },
    shops: [
      { url: "https://power.fi/tv-ja-audio/kuulokkeet/langattomat-kuulokkeet/sony-wh-1000xm6-langattomat-vastamelukuulokkeet-musta/p-4091500", re: /(Brand: Sony Price: (\d+) EUR SKU: 4091500)/ },
      { url: "https://gigantti.fi/product/tv-aani-ja-alykoti/kuulokkeet-ja-tarvikkeet/kuulokkeet/sony-wh-1000xm6-langattomat-around-ear-kuulokkeet-musta/921132", re: /(Brand: Sony Price: (\d+) EUR SKU: 921132)/ },
      { url: "https://hintaopas.fi/product.php?p=13508897", comparison: true, re: /(halvin hinta juuri nyt on (\d+,\d\d) €)/ },
      { url: "https://verkkokauppa.com/fi/product/986497/Sony-WH-1000XM6-vastamelukuulokkeet-musta", re: /(Hinta (\d+,\d\d) €)/ },
    ],
  },
];

async function readOne(src, kind) {
  try {
    let r, m;
    for (let i = 0; i < 3; i++) {
      r = await read(src.url);
      m = r.text.match(src.re);
      if (m) break;
    }
    if (!m) return { ok: false, url: src.url, host: host(src.url), why: "price text not found on page" };
    const quote = m[1].slice(0, 200);
    const numText = m[2];
    if (!quote.includes(numText)) return { ok: false, url: src.url, host: host(src.url), why: "number not in quote" };
    return { ok: true, comparison: !!src.comparison, url: src.url, host: host(src.url), quote, priceCents: cents(numText), number: numText, readAt: r.readAt, latencyMs: r.latencyMs, pageDate: r.publishedAt, kind };
  } catch (e) {
    return { ok: false, url: src.url, host: host(src.url), why: String(e.message ?? e) };
  }
}

const out = { builtAt: new Date().toISOString(), items: [] };
for (const it of ITEMS) {
  const sticker = await readOne(it.sticker, "sticker");
  const shops = [];
  for (const s of it.shops) shops.push(await readOne(s, "shop"));
  for (const s of [sticker, ...shops]) console.log(it.id, s.host, s.ok ? s.priceCents : `FAIL ${s.why}`);
  const good = shops.filter((s) => s.ok).sort((a, b) => a.priceCents - b.priceCents);
  // proof counts only shop pages for the exact variant; a comparison page covers all colours, so it is shown but not counted
  const exact = good.filter((s) => !s.comparison);
  // proven = the lowest price that at least two different hosts sell at or below
  let proven = null;
  if (sticker.ok && exact.length >= 2) {
    const second = exact[1].priceCents; // the 2nd-cheapest host: both hosts are at or below this
    const hosts = exact.filter((s) => s.priceCents <= second).map((s) => s.host);
    if (second < sticker.priceCents) proven = { priceCents: second, savingCents: sticker.priceCents - second, hosts: [...new Set(hosts)] };
  }
  const lowest = good[0] ?? null; // cheapest single read, proven or not (may be a comparison page)
  out.items.push({ lowest: lowest && { host: lowest.host, priceCents: lowest.priceCents, sources: exact.filter((g) => g.priceCents <= lowest.priceCents).length, comparison: !!lowest.comparison }, id: it.id, name: it.name, variant: it.variant, query: it.query, stickerLabel: it.sticker.label, sticker, shops: good.concat(shops.filter((s) => !s.ok)), proven });
}
fs.mkdirSync("data/more", { recursive: true });
fs.writeFileSync(path.join("data/more", "big-buys.json"), JSON.stringify(out, null, 1) + "\n");
console.log("wrote data/more/big-buys.json");

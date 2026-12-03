#!/usr/bin/env node
// Warms the 60 s answer cache of POST /api/anything for the 4 stage queries (the "Try:" chips + iPhone), right before
// a demo. Run it < 60 s before the box is shown:  node scripts/anything-warm.mjs [base-url]
// Default base: https://clawback-theta.vercel.app. Costs per query: 2 Keenable searches + ≤5 fetches + ≤5 Claude reads.
// The cache is per server instance: on Vercel a warm call usually, not always, lands on the instance the judge hits.
const base = (process.argv[2] || process.env.ANYTHING_BASE || "https://clawback-theta.vercel.app").replace(/\/$/, "");
const QUERIES = [
  { query: "Netflix", period: "month", youPayCents: 1399 },
  { query: "Spotify Premium", period: "month", youPayCents: 1299 },
  { query: "Dyson V15", period: "once", youPayCents: 69900 },
  { query: "iPhone 15 128GB", period: "once", youPayCents: 89900 },
];
const eur = (c) => `€${(c / 100).toFixed(2)}`;
let bad = 0;
for (const q of QUERIES) {
  const t0 = Date.now();
  try {
    const r = await fetch(`${base}/api/anything`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q), signal: AbortSignal.timeout(30_000),
    });
    const ms = Date.now() - t0;
    if (!r.ok) { bad++; console.log(`✗ ${q.query}: HTTP ${r.status} ${(await r.text()).slice(0, 120)} (${ms} ms)`); continue; }
    const d = await r.json();
    const top = d.best ? d.offers[d.best.index] : d.offers[0];
    const cache = r.headers.get("x-anything-cache") === "hit" ? "cache hit" : "fresh";
    if (!d.offers.length) bad++;
    console.log(`${d.offers.length ? "✓" : "✗"} ${q.query}: ${d.offers.length} offers, ${cache}, ${ms} ms` +
      (top ? ` · best ${top.host} ${eur(top.priceCents)}${top.period && top.period !== "once" ? "/" + top.period : ""} [${top.reader}, ${top.mode}] "${top.quote.slice(0, 80)}"` : ""));
  } catch (e) {
    bad++;
    console.log(`✗ ${q.query}: ${e instanceof Error ? e.name : "error"} after ${Date.now() - t0} ms`);
  }
}
console.log(bad ? `${bad} of ${QUERIES.length} not warm: check them before the demo` : `all ${QUERIES.length} warm for 60 s from now`);
process.exit(bad ? 1 : 0);

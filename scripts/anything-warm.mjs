#!/usr/bin/env node
// Warms the 10-minute answer cache of POST /api/anything on the LIVE site for the 6 stage queries, so the first judge
// query answers from cache in < 1 s instead of ~8 s. Run it at 18:10 EET (≤ 10 min before the box is shown):
//   node scripts/anything-warm.mjs [base-url]      (default https://clawback-theta.vercel.app)
// Each fresh query costs 2-4 Keenable searches + ≤5 fetches + ≤5 Claude reads; sequential, 6 calls < the 10/min/IP limit.
// The cache lives in server memory: on Vercel a warm call usually, not always, lands on the instance the judge hits.
// Run it twice: the second pass should say "cache hit" for all 6.
const base = (process.argv[2] || process.env.ANYTHING_BASE || "https://clawback-theta.vercel.app").replace(/\/$/, "");
const QUERIES = [
  { query: "Netflix", period: "month", youPayCents: 1399 },
  { query: "Spotify Premium", period: "month", youPayCents: 1299 },
  { query: "Spotify Premium", period: "month", youPayCents: 1299, student: true },
  { query: "Dyson V15", period: "once", youPayCents: 69900 },
  { query: "Adobe Creative Cloud", period: "month", youPayCents: 6999, student: true },
  { query: "iPhone 15", period: "once", youPayCents: 89900 },
];
const eur = (c) => `€${(c / 100).toFixed(2)}`;
const name = (q) => `${q.query}${q.student ? " (student)" : ""}`;
let bad = 0;
for (const q of QUERIES) {
  const t0 = Date.now();
  try {
    const r = await fetch(`${base}/api/anything`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q), signal: AbortSignal.timeout(30_000),
    });
    const ms = Date.now() - t0;
    if (!r.ok) { bad++; console.log(`✗ ${name(q)}: HTTP ${r.status} ${(await r.text()).slice(0, 120)} (${ms} ms)`); continue; }
    const d = await r.json();
    const top = d.best ? d.offers[d.best.index] : d.offers[0];
    const cache = r.headers.get("x-anything-cache") === "hit" ? "cache hit" : "fresh";
    if (!d.offers.length) bad++;
    console.log(`${d.offers.length ? "✓" : "✗"} ${name(q)}: ${d.offers.length} offers, ${cache}, ${ms} ms` +
      (top ? ` · best ${top.host} ${eur(top.priceCents)}${top.period && top.period !== "once" ? "/" + top.period : ""} [${top.reader}, ${top.mode}] "${top.quote.slice(0, 80)}"` : ""));
  } catch (e) {
    bad++;
    console.log(`✗ ${name(q)}: ${e instanceof Error ? e.name : "error"} after ${Date.now() - t0} ms`);
  }
}
console.log(bad ? `${bad} of ${QUERIES.length} not warm: check them before the demo` : `all ${QUERIES.length} warm for 10 min from now`);
process.exit(bad ? 1 : 0);

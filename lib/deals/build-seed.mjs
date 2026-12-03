// Rebuilds lib/deals/seed.json (the REPLAY fallback) from long live reads through a running dev server:
//   npx next dev -p 3081 &  node lib/deals/build-seed.mjs http://127.0.0.1:3081
// Only offers read LIVE in that run are kept; they are always served as REPLAY with their own readAt.
import { readFileSync, writeFileSync } from "node:fs";

const base = process.argv[2] || "http://127.0.0.1:3000";
const QUERIES = ["iPhone 15 128GB", "Dyson V15", "Nintendo Switch OLED"];
const key = (q) => q.toLowerCase().split(/[^a-z0-9]+/i).filter(Boolean).join(" ");
const file = new URL("./seed.json", import.meta.url);
const old = JSON.parse(readFileSync(file, "utf8"));
const queries = { ...(old.queries || {}) };

for (const q of QUERIES) {
  const res = await fetch(`${base}/api/deals`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q, budgetMs: 20000 }),
  });
  const r = await res.json();
  const live = (r.offers || []).filter((o) => o.mode === "LIVE");
  console.log(`${q}: ${live.length} live of ${(r.offers || []).length}; ${r.best?.why ?? "no best"}`);
  // Shops read now replace their old seed offer; shops not read this time keep theirs (with their older readAt).
  const keep = (queries[key(q)] || []).filter((o) => !live.some((l) => l.shop === o.shop));
  if (live.length) queries[key(q)] = [...live.map((o) => ({ ...o, mode: "REPLAY" })), ...keep];
}
writeFileSync(file, JSON.stringify({ note: old.note, builtAt: new Date().toISOString(), queries }, null, 2) + "\n");

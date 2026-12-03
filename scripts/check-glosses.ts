/**
 * Every quoted clause in data/cache/evidence.json has an English gloss with no Finnish left in it.
 * Run: npx tsx scripts/check-glosses.ts   (-v prints every clause and its gloss)
 */
import cache from "../data/cache/evidence.json";
import { glossClause, UNTRANSLATED } from "../lib/evidence/english";

const seen = new Set<string>();
const bad: string[] = [];
for (const s of cache.sources) {
  for (const quote of Object.values(s.verbatim as Record<string, string>)) {
    if (seen.has(quote)) continue;
    seen.add(quote);
    const gloss = glossClause(quote);
    if (process.argv.includes("-v")) console.log(`${JSON.stringify(quote)}\n  → ${gloss}`);
    if (UNTRANSLATED.test(gloss)) bad.push(`${JSON.stringify(quote)} → ${gloss}`);
  }
}
console.log(`${seen.size} clauses glossed, ${bad.length} with Finnish left`);
if (bad.length) { console.log(bad.join("\n")); process.exit(1); }

// The "type anything" readers against real page text (no network).   Run: npx tsx lib/anything/verify.test.ts
// Fixtures in lib/anything/fixtures.json are excerpts of the pages Keenable fetched for the 4 stage queries
// (captured 3 Dec 2026 17:26 EET with keyless Keenable: 4 queries, 8 searches + 4 batched fetches), plus a few hand-written false-match cases.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { amountsIn, namesQuery, queryTokens, regexRead, verified, type Period } from "@/lib/anything/verify";

interface Case {
  name: string; query: string; want: Period; host: string; text: string; student?: boolean;
  /** Expected pick, or null when the page must yield no offer. */
  expect: { priceCents: number; period: Period | null; quoteHas?: string } | null;
}

const HAND: Case[] = [
  { name: "add-on is not Netflix", query: "Netflix", want: "month", host: "example.fi",
    text: "Netflix lisäjäsen 4,99 €/kk\nLisätietoja palvelusta", expect: null },
  { name: "tier with ads loses to the plain plan", query: "Netflix", want: "month", host: "netflix.com",
    text: "Standard mainoksilla 7,99 €/kk\nStandard 13,99 €/kk\nPremium 20,99 €/kk\nLisäjäsen 4,99 €/kk", expect: { priceCents: 1399, period: "month" } },
  { name: "alkaen is a starting price", query: "Spotify Premium", want: "month", host: "example.fi",
    text: "Spotify Premium alkaen 6,99 €/kk", expect: null },
  { name: "instalment is not the one-off price", query: "iPhone 15 128GB", want: "once", host: "shop.example",
    text: "Apple iPhone 15 128GB (musta)\n899,00 €\ntai 37,46 €/kk 24 kk", expect: { priceCents: 89900, period: "once", quoteHas: "iPhone 15 128GB" } },
  { name: "price line borrows its heading", query: "Dyson V15", want: "once", host: "shop.example",
    text: "Dyson V15 Detect Absolute\nHinta nyt 549,00 €\nToimitus 0 €", expect: { priceCents: 54900, period: "once", quoteHas: "Dyson V15" } },
  { name: "per-unit price is never the price", query: "Dyson V15", want: "once", host: "shop.example",
    text: "Dyson V15 suodatin 12,90 €/kpl", expect: null },
  { name: "company money is not a price", query: "Netflix", want: "once", host: "en.wikipedia.org",
    text: "The company announced plans to acquire Next Games in March 2022 for €65 million as part of Netflix's expansions into gaming.", expect: null },
  { name: "student mode prefers the student plan", query: "Spotify Premium", want: "month", host: "spotify.com", student: true,
    text: "Premium Individual\n11,99 €/kk\nPremium Student\n6,99 €/kk", expect: { priceCents: 699, period: "month", quoteHas: "Student" } },
  { name: "without student mode the student plan ranks last", query: "Spotify Premium", want: "month", host: "spotify.com",
    text: "Premium Student\n6,99 €/kk\nPremium Individual\n11,99 €/kk", expect: { priceCents: 1199, period: "month", quoteHas: "Individual" } },
  { name: "other model is not the query", query: "Dyson V15", want: "once", host: "shop.example",
    text: "Dyson V12 Detect Slim 449,00 €", expect: null },
];

const file = path.join(__dirname, "fixtures.json");
const REAL: Case[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];

let pass = 0, fail = 0;
for (const c of [...HAND, ...REAL]) {
  try {
    const got = regexRead(c.text, c.query, c.want, c.host, { student: c.student });
    if (c.expect === null) {
      assert.equal(got, null, `expected no offer, got ${JSON.stringify(got)}`);
    } else {
      assert.ok(got, "expected an offer, got none");
      assert.equal(got.priceCents, c.expect.priceCents, `price; quote "${got.quote}"`);
      assert.equal(got.period, c.expect.period, "period");
      if (c.expect.quoteHas) assert.ok(got.quote.includes(c.expect.quoteHas), `quote "${got.quote}" lacks "${c.expect.quoteHas}"`);
      // What readPage checks before an offer is shown.
      assert.ok(verified(got.quote, c.text, got.priceCents), "quote not verbatim with the price inside");
      assert.ok(namesQuery(queryTokens(c.query), got.quote, c.host), "quote doesn't name the query");
      assert.ok(amountsIn(got.quote).includes(got.priceCents), "price not in quote");
    }
    pass++;
    console.log(`ok   ${c.name}`);
  } catch (e) {
    fail++;
    console.log(`FAIL ${c.name}: ${e instanceof Error ? e.message : e}`);
  }
}
console.log(`${pass} passed, ${fail} failed (${HAND.length} hand-written, ${REAL.length} from real pages)`);
process.exit(fail ? 1 : 0);

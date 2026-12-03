// Reads each electricity seller's OWN price page and writes data/more/energy.json.
// Every offer is kept only if each of its verbatim quotes is in the page text we just read AND its c/kWh and €/month
// figures sit inside those quotes. Anything that fails is dropped (printed as DROP), never patched by hand.
// Read: a plain HTTPS GET of the official page (browser user agent). Keenable's keyless endpoints were capped when this
// was built, so the JSON says via: "direct" and the page labels it "read from the official page", not "with Keenable".
// Run: node scripts/more/energy.mjs
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** HTML → the visible text, one space between words (what a person reads on the page). */
export function pageText(html) {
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

const PAGES = {
  oomi: { seller: "Oomi", url: "https://www.oomi.fi/sahko/sahkosopimukset/" },
  helen: { seller: "Helen", url: "https://www.helen.fi/sahko/sahkosopimus" },
};

// kind "default" = the open-ended (toistaiseksi voimassa oleva) price a customer lands on and stays on;
// kind "new" = a fixed-term contract sold to anyone signing today. freeMonths = months with a 0,00 €/kk base fee.
const OFFERS = [
  {
    id: "oomi-vakaa", page: "oomi", kind: "default", product: "Oomi Vakaa", term: "Open-ended (toistaiseksi voimassa)",
    c: "13,90", base: "4,96", freeMonths: 0,
    quotes: [
      "Oomi Vakaa Toistaiseksi voimassa oleva sähkösopimus Kiinteä hinta ilman sitoutumista määräaikaisuuteen",
      "Mahdollisesta hinnanmuutoksesta ilmoitetaan 1 kk etukäteen Energia 13,90 c/kWh Perusmaksu 4,96 €/kk",
    ],
  },
  {
    id: "helen-vaivaton", page: "helen", kind: "default", product: "Helen Perussähkö Vaivaton", term: "Open-ended (toistaiseksi voimassa)",
    c: "13,55", base: "5,99", freeMonths: 0, rises: "15,55",
    quotes: [
      "Perussähkö Vaivaton Kesto: Toistaiseksi voimassa Helppo ja vakaa sähkösopimus Sopimus on voimassa toistaiseksi",
      "1.1.2027 alkaen energiahinta 15,55 c/kWh 13,55 snt/kWh Perusmaksu 5,99 €/kk",
    ],
  },
  {
    id: "oomi-kiintea-24", page: "oomi", kind: "new", product: "Oomi Kiinteä 24 kk", term: "Fixed for 24 months, first 4 months no base fee",
    c: "10,09", base: "5,90", freeMonths: 4,
    quotes: [
      "Oomi Kiinteä 24 kk 4 kk ilmainen perusmaksu Määräaikainen sähkösopimus",
      "Energia 10,09 c/kWh Perusmaksu 0,00 €/kk ensimmäiset 4 kk, jonka jälkeen 5,90 €/kk",
    ],
  },
  {
    id: "oomi-kiintea-12", page: "oomi", kind: "new", product: "Oomi Kiinteä 12 kk", term: "Fixed for 12 months",
    c: "11,29", base: "5,90", freeMonths: 0,
    quotes: ["Oomi Kiinteä 12 kk Määräaikainen sähkösopimus Kiinteähintainen koko sopimuskauden ajan Sopii sinulle, joka haluat ennakoida sähkölaskujesi suuruutta Energia 11,29 c/kWh Perusmaksu 5,90 €/kk"],
  },
  {
    id: "helen-perus-24", page: "helen", kind: "new", product: "Helen Määräaikainen Perussähkö, 2 years", term: "Fixed for 24 months",
    c: "10,65", base: "5,99", freeMonths: 0,
    quotes: ["Määräaikainen sähkösopimus 2 vuodeksi Kiinteä hinta koko sopimuskauden ajalle Valitse halutessasi sähkön alkuperäksi alkuperävarmennettu Uusiutuva tai Ydinvoima 10,65 snt/kWh Perusmaksu 5,99 €/kk"],
  },
  {
    id: "helen-perus-12", page: "helen", kind: "new", product: "Helen Määräaikainen Perussähkö, 1 year", term: "Fixed for 12 months",
    c: "12,07", base: "5,99", freeMonths: 0,
    quotes: ["Määräaikainen sähkösopimus 1 vuodeksi Kiinteä hinta koko sopimuskauden ajalle Valitse halutessasi sähkön alkuperäksi alkuperävarmennettu Uusiutuva tai Ydinvoima 12,07 snt/kWh Perusmaksu 5,99 €/kk"],
  },
];

// The seller's own words on what happens to a loyal customer at the end of a fixed term (kept only if verbatim).
const RULES = [
  {
    page: "helen",
    quote: "Ellet uusi määräaikaista sähkösopimusta, tilauksesi jatkuu toistaiseksi voimassaolevana julkisen hinnaston mukaisesti.",
    en: "If you don't renew a fixed-term contract, it continues as an open-ended contract at the public price list.",
  },
];

/** Yearly cost in cents at `kwh`: energy + 12 base fees (minus the free months). */
const yearCents = (o, kwh) => Math.round(kwh * Number(o.c.replace(",", ".")) + (12 - o.freeMonths) * Number(o.base.replace(",", ".")) * 100);

async function main() {
  const texts = {};
  const reads = {};
  for (const [k, p] of Object.entries(PAGES)) {
    const t0 = Date.now();
    const res = await fetch(p.url, { headers: { "user-agent": UA, "accept-language": "fi-FI,fi;q=0.9" }, signal: AbortSignal.timeout(20_000) });
    const html = res.ok ? await res.text() : "";
    texts[k] = pageText(html);
    reads[k] = { seller: p.seller, url: p.url, host: new URL(p.url).host, status: res.status, readAt: new Date().toISOString(), ms: Date.now() - t0, via: "direct", chars: texts[k].length };
    console.log(`read ${p.url} ${res.status} ${texts[k].length} chars`);
  }

  const offers = [];
  for (const o of OFFERS) {
    const text = texts[o.page];
    const missing = o.quotes.filter((q) => !text.includes(q));
    const joined = o.quotes.join(" ");
    const numsOk = joined.includes(o.c) && joined.includes(o.base) && (!o.rises || joined.includes(o.rises));
    const tooLong = o.quotes.some((q) => q.length > 200);
    // Multi-part quotes must sit close together on the page (same product card).
    const near = o.quotes.length < 2 || (() => {
      const idx = o.quotes.map((q) => text.indexOf(q));
      return Math.max(...idx) - Math.min(...idx) < 400;
    })();
    if (missing.length || !numsOk || tooLong || !near) {
      console.log(`DROP ${o.id}: ${missing.length ? "quote not on page" : !numsOk ? "number not in quote" : tooLong ? "quote > 200 chars" : "quotes far apart"}`);
      continue;
    }
    const r = reads[o.page];
    offers.push({ ...o, seller: r.seller, url: r.url, host: r.host, readAt: r.readAt, cents5000: yearCents(o, 5000) });
    console.log(`keep ${o.id}: ${o.c} c/kWh + ${o.base} €/kk → €${(yearCents(o, 5000) / 100).toFixed(2)} at 5,000 kWh`);
  }
  const rules = RULES.filter((r) => texts[r.page].includes(r.quote)).map((r) => ({ ...r, seller: reads[r.page].seller, url: reads[r.page].url, readAt: reads[r.page].readAt }));

  const out = { category: "energy", readAt: new Date().toISOString(), via: "direct", pages: reads, offers, rules };
  writeFileSync(resolve(ROOT, "data/more/energy.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote data/more/energy.json: ${offers.length} offers, ${new Set(offers.map((o) => o.seller)).size} sellers`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

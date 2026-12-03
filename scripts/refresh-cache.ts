/**
 * Rebuilds data/cache/evidence.json from live Keenable calls on the allowlisted hosts.
 * Run: npx tsx scripts/refresh-cache.ts   (KEENABLE_API_KEY optional: without it the keyless endpoints are used)
 */
import { writeFileSync } from "node:fs";
import type { PriceSource } from "../contracts/types";
import { fetchPages, search, type FetchedPage } from "../lib/evidence/keenable";
import {
  parseDnaOwn, parsePuhelinliittymat, parseTelekomPriceList, parseTeleoperaattori, parseTeliaShop, parseTeltarif, planKeyFor,
  type ParsedPlan,
} from "../lib/evidence/parse";
import { glossClause, UNTRANSLATED } from "../lib/evidence/english";

/** Operators' own pages: listed first, and their price counts as proof whatever the page's date says. */
const OPERATOR_OWN = ["dna.fi", "telia.fi", "telekom.de"];

interface Target { url: string; country: "FI" | "DE"; parse: (page: string) => ParsedPlan[] }

const PL = "https://puhelinliittymat.fi/operaattorit";
const fi = (url: string, parse: Target["parse"]): Target => ({ url, country: "FI", parse });
const de = (url: string, parse: Target["parse"]): Target => ({ url, country: "DE", parse });

const fixed: Target[] = [
  fi("https://www.dna.fi/liittymat-ja-palvelut/puhe", parseDnaOwn),
  fi("https://teleoperaattori.fi/puhelinliittymat", parseTeleoperaattori),
  // Telia's own shop page for Rehti 5G 400M (states today's new-customer price only).
  // Not added: Elisa's own switch page (elisa.fi/kauppa/liittymanvaihto) prices other plans on a 12-month fixed contract.
  fi("https://kauppa.telia.fi/yksityisille/tuotteet/liittyma.aspx?Plan=400M&Subscription=Voice", parseTeliaShop),
  de("https://www.telekom.de/agb/downloads/56627.pdf", parseTelekomPriceList),
  de("https://www.teltarif.de/a/tmobile/magentamobil-m.html", (p) => parseTeltarif(p, "telekom", "MagentaMobil M", "MagentaMobil M")),
  de("https://www.teltarif.de/a/vodafone/gigamobil-m-06-2026.html", (p) => parseTeltarif(p, "vodafone", "GigaMobil M", "GigaMobil M")),
  de("https://www.teltarif.de/a/o2/mobile-m-06-2026.html", (p) => parseTeltarif(p, "o2", "Mobile M", "O2 Mobile M")),
];

const SCHEMA = {
  type: "object",
  properties: {
    plans: {
      type: "array",
      items: {
        type: "object",
        properties: {
          planName: { type: ["string", "null"] }, campaignPrice: { type: ["number", "null"] },
          campaignMonths: { type: ["integer", "null"] }, priceAfter: { type: ["number", "null"] },
          bindingMonths: { type: ["integer", "null"] }, euDataGb: { type: ["number", "null"] }, speedMbps: { type: ["number", "null"] },
        },
      },
    },
  },
};

// The registrable domain: kauppa.telia.fi and www.dna.fi count as telia.fi and dna.fi on the allowlist.
const hostOf = (url: string) => new URL(url).hostname.split(".").slice(-2).join(".");
const bare = (url: string) => url.replace("://www.", "://").replace(/\/$/, "");

async function main() {
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);

  // 1. Search each host: publish dates, and the phone-plan pages puhelinliittymat.fi currently has.
  const published = new Map<string, string>();
  const queries: [string, string][] = [
    ["puhelinliittymä hinta kk", "teleoperaattori.fi"], ["DNA Huoleton puhelinliittymä", "puhelinliittymat.fi"],
    ["Elisa Huoleton puhelinliittymä", "puhelinliittymat.fi"], ["Telia Rehti puhelinliittymä", "puhelinliittymat.fi"],
    ["DNA puhelinliittymä hinta", "dna.fi"], ["MagentaMobil M Preis", "teltarif.de"], ["Preisliste Mobilfunktarife", "telekom.de"],
  ];
  for (const [q, site] of queries) {
    for (const hit of await search(q, site, since)) if (hit.published_at) published.set(bare(hit.url), hit.published_at);
  }

  // 2. The operator listing pages on puhelinliittymat.fi link to every plan page.
  const lists = await fetchPages(["dna", "elisa", "telia"].map((o) => `${PL}/${o}`));
  const planUrls = new Set<string>();
  for (const page of lists.pages) {
    for (const m of (page.content ?? "").matchAll(/\]\((https:\/\/puhelinliittymat\.fi\/operaattorit\/(?:dna|elisa|telia)\/[a-z0-9-]+)\)/g)) {
      if (!/laajakaista|netti|prepaid|kello|juniori/.test(m[1])) planUrls.add(m[1]);
    }
  }
  const targets = [...fixed, ...[...planUrls].map((u) => fi(u, parsePuhelinliittymat))];

  // 3. Live fetch with content.schema, in batches of 5; the parsers keep only quotable numbers.
  const sources: PriceSource[] = [];
  const failed: string[] = [];
  for (let i = 0; i < targets.length; i += 5) {
    const batch = targets.slice(i, i + 5);
    const { pages, latencyMs } = await fetchPages(batch.map((t) => t.url), SCHEMA);
    for (const [n, target] of batch.entries()) {
      let page: FetchedPage | undefined = pages[n];
      // dna.fi serves two layouts, one without plan sections: ask again until we get one we can read.
      for (let retry = 0; retry < 4 && target.parse(page?.content ?? "").length === 0; retry++) {
        page = (await fetchPages([target.url], SCHEMA)).pages[0];
      }
      if (!page?.content) { failed.push(`${target.url} ${page?.error?.code ?? "no content"}`); continue; }
      const host = hostOf(target.url);
      const fetchedAt = new Date().toISOString();
      const plans = target.parse(page.content);
      if (plans.length === 0) failed.push(`${target.url} nothing parsed`);
      for (const p of plans) {
        // Every quote must be an exact substring of what Keenable returned.
        for (const [field, quote] of Object.entries(p.verbatim)) {
          if (!page.content.includes(quote)) throw new Error(`quote not on page: ${target.url} ${field}`);
        }
        if (p.terms.campaignPriceCents === null && p.terms.priceAfterCents === null) continue;
        const planKey = planKeyFor(target.country, p.operatorId, p.planName);
        const id = `src_${host.split(".")[0]}_${planKey.split(":").slice(1).join("_")}`;
        if (sources.some((s) => s.id === id)) continue;
        sources.push({
          id, planKey, operatorId: p.operatorId, host, url: target.url, title: page.title ?? null,
          publishedAt: published.get(bare(target.url)) ?? page.published_at ?? null, fetchedAt,
          isOperatorOwn: OPERATOR_OWN.includes(host),
          terms: p.terms, verbatim: p.verbatim, mode: "REPLAY", latencyMs, keenableCall: "fetch",
        });
      }
    }
  }

  const keys = (c: string) => new Set(sources.filter((s) => s.planKey.startsWith(c)).map((s) => s.planKey)).size;
  console.log(`sources ${sources.length}, plans FI ${keys("FI")}, DE ${keys("DE")}`);
  if (failed.length) console.log("not read:\n  " + failed.join("\n  "));
  const hero = sources.some((s) => s.host === "dna.fi" && s.planKey === "FI:dna:huoleton-plus-5g-400m");
  if (keys("FI") < 15 || keys("DE") < 3 || !hero) throw new Error("too few plans read, or DNA's own page missing: cache left unchanged");
  // Every quote shown to a judge gets an English gloss (lib/evidence/english.ts): extend the table before caching.
  const unglossed = sources.flatMap((s) => Object.values(s.verbatim)).filter((q) => q && UNTRANSLATED.test(glossClause(q)));
  if (unglossed.length) throw new Error(`no English gloss for: ${JSON.stringify([...new Set(unglossed)])}: cache left unchanged`);
  writeFileSync("data/cache/evidence.json", JSON.stringify({ refreshedAt: new Date().toISOString(), sources }, null, 1) + "\n");
}

main().catch((e) => { console.error(e); process.exit(1); });

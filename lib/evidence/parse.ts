// Deterministic readers for the allowlisted pages. Every number comes with the exact page substring that holds it;
// a number we cannot quote stays null ("not stated"). No model is involved in what a judge sees.
import type { OperatorId, PlanTerms } from "@/contracts/types";

export interface ParsedPlan {
  operatorId: OperatorId;
  planName: string;
  terms: PlanTerms;
  verbatim: Partial<Record<keyof PlanTerms, string>>;
}

type NumField = Exclude<keyof PlanTerms, "planName">;

const OPERATORS: Record<string, OperatorId> = { DNA: "dna", Elisa: "elisa", Telia: "telia" };
const PRICE = String.raw`(\d{1,3}(?:,\d{2})?)\s*€`;

export const cents = (s: string) => Math.round(parseFloat(s.replace(",", ".")) * 100);

function blank(operatorId: OperatorId, planName: string): ParsedPlan {
  return {
    operatorId, planName,
    terms: { planName, campaignPriceCents: null, campaignMonths: null, priceAfterCents: null, bindingMonths: null, euDataGb: null, speedMbps: null },
    verbatim: {},
  };
}

/** Reads one field: the first match of `re` in `text`; the whole match is the quote. */
function take(p: ParsedPlan, field: NumField, text: string, re: RegExp, value: (m: RegExpMatchArray) => number = (m) => Number(m[1])) {
  if (p.terms[field] !== null) return;
  const m = text.match(re);
  if (!m) return;
  p.terms[field] = value(m);
  p.verbatim[field] = m[0];
}

const price = (m: RegExpMatchArray) => cents(m[1]);

/** teleoperaattori.fi/puhelinliittymat: one block per plan. */
export function parseTeleoperaattori(page: string): ParsedPlan[] {
  const out = new Map<string, ParsedPlan>();
  for (const block of page.split(/\n(?=- )/)) {
    const head = block.match(/\n\s*(DNA|Elisa|Telia)\s*\n\s*### ([^\n]+)/);
    if (!head) continue;
    const p = blank(OPERATORS[head[1]], head[2].trim());
    take(p, "speedMbps", block, /\*\*(\d+)\*\* Mbit\/s/);
    take(p, "euDataGb", block, /EU-data (\d+) Gt/);
    take(p, "bindingMonths", block, /Ei määräaikaa/i, () => 0);
    take(p, "bindingMonths", block, /(\d+) kk määräaika/);
    const campaign = new RegExp(String.raw`Ensimmäiset (\d+) kk ${PRICE}/kk, sitten ${PRICE}/kk`);
    take(p, "campaignMonths", block, campaign);
    take(p, "campaignPriceCents", block, campaign, (m) => cents(m[2]));
    take(p, "priceAfterCents", block, campaign, (m) => cents(m[3]));
    take(p, "priceAfterCents", block, new RegExp(String.raw`\| Kuukausimaksu \| ${PRICE}/kk \|`), price);
    if (!out.has(p.planName)) out.set(p.planName, p);
  }
  return [...out.values()];
}

/** dna.fi/liittymat-ja-palvelut/puhe: "### DNA <plan>" sections. */
export function parseDnaOwn(page: string): ParsedPlan[] {
  const out: ParsedPlan[] = [];
  for (const section of page.split(/\n(?=##+ )/)) {
    const head = section.match(/^### DNA (Huoleton[^\n]+)/);
    if (!head) continue;
    const p = blank("dna", head[1].trim());
    take(p, "speedMbps", section, /Netin maksiminopeus (\d+) Mbit\/s/);
    take(p, "euDataGb", section, /EU Data (\d+) Gt\/kk/);
    take(p, "bindingMonths", section, /Ei määräaikaa/i, () => 0);
    const campaign = new RegExp(String.raw`${PRICE}/kk/(\d+) kk`);
    take(p, "campaignPriceCents", section, campaign, price);
    take(p, "campaignMonths", section, campaign, (m) => Number(m[2]));
    take(p, "priceAfterCents", section, new RegExp(String.raw`Jatkossa ${PRICE}/kk`), price);
    if (p.terms.campaignPriceCents === null) take(p, "priceAfterCents", section, new RegExp(String.raw`\n${PRICE}/kk`), price);
    out.push(p);
  }
  return out;
}

/** puhelinliittymat.fi/operaattorit/<op>/<plan>: one plan per page (spec list + prose). */
export function parsePuhelinliittymat(page: string): ParsedPlan[] {
  const head = page.match(/^# (DNA|Elisa|Telia) ([^\n]+)/m);
  if (!head) return [];
  const p = blank(OPERATORS[head[1]], head[2].trim());
  // Drop the "other plans of this operator" cards so their prices are never read as this plan's.
  const own = page.replace(/\n## Muut [^\n]*liittymät[\s\S]*?(?=\n#{1,2} )/, "");
  take(p, "speedMbps", own, /\*\*Nopeus\*\* (\d+) Mbit\/s/);
  take(p, "euDataGb", own, /\*\*EU-roaming\*\* (\d+) GB\/kk/);
  take(p, "bindingMonths", own, /\*\*Sopimus\*\* Ei määräaikaa/, () => 0);
  take(p, "bindingMonths", own, /\*\*Sopimus\*\*[^\n]*?(\d+) kk/);
  // The page words its campaign several ways; try the most structured first.
  const first = new RegExp(String.raw`Ensimmäiset (\d+) kk:? ${PRICE}/kk`);
  take(p, "campaignMonths", own, first);
  take(p, "campaignPriceCents", own, first, (m) => cents(m[2]));
  for (const re of [
    new RegExp(String.raw`[Kk]ampanjahinta(?:na)? ${PRICE}/kk[^.]*?(\d+) kuukau[^.]*`),
    new RegExp(String.raw`${PRICE}/kk on ensimmäisen (\d+) kuukauden kampanjahinta`),
  ]) {
    take(p, "campaignPriceCents", own, re, price);
    take(p, "campaignMonths", own, re, (m) => Number(m[2]));
  }
  // No campaign wording: the headline price is still what a new customer is quoted today (length not stated).
  take(p, "campaignPriceCents", own, new RegExp(String.raw`(?:Hinta|Kuukausihinta(?: on)?|Hintaan) ${PRICE}/kk`), price);
  for (const re of [
    new RegExp(String.raw`kuukaudesta eteenpäin:? ${PRICE}/kk`),
    /(?:[Ss]en jälkeen|minkä jälkeen)[^.]*?nousee (\d{1,3},\d{2})(?: €\/kk| euroon)/,
  ]) take(p, "priceAfterCents", own, re, price);
  return [p];
}

/** kauppa.telia.fi plan page (Telia's own shop): "# Rehti 5G 400M" then the price new customers pay today.
 *  The page states no campaign length or later price: those stay null ("not stated"). */
export function parseTeliaShop(page: string): ParsedPlan[] {
  const head = page.match(/^# (Rehti [^\n]+)\n\s*\n\s*(\d{1,3},\d{2}) €\/kk/m);
  if (!head) return [];
  const p = blank("telia", head[1].trim());
  p.terms.campaignPriceCents = cents(head[2]);
  p.verbatim.campaignPriceCents = head[0].trim();
  take(p, "euDataGb", page, /Muissa EU\/ETA-maissa netin käyttömäärä on rajattu (\d+) Gt\/kk/);
  take(p, "speedMbps", page, /jopa (\d+) Mbit\/s maksiminopeudella/);
  return [p];
}

/** teltarif.de/a/…: the tariff table row "| <plan> | <features> | <Grundgebühr> |". List price only. */
export function parseTeltarif(page: string, operatorId: OperatorId, pageName: string, planName: string): ParsedPlan[] {
  const row = page.match(new RegExp(String.raw`\| ${pageName} \| ([^|\n]+) \| (\d+,\d{2}) \|`));
  if (!row) return [];
  const p = blank(operatorId, planName);
  p.terms.priceAfterCents = cents(row[2]);
  p.verbatim.priceAfterCents = row[0];
  take(p, "speedMbps", row[0], /(\d+) MBit\/s/);
  return [p];
}

/** telekom.de price list PDF: "Monatlicher Grundpreis ohne Smartphone" row, columns XS S M L XL. */
export function parseTelekomPriceList(page: string): ParsedPlan[] {
  const row = page.match(/Monatlicher Grundpreis ohne\s+Smartphone\s+(\d+,\d{2}) (\d+,\d{2}) (\d+,\d{2}) (\d+,\d{2}) (\d+,\d{2})/);
  if (!row) return [];
  const p = blank("telekom", "MagentaMobil M");
  p.terms.priceAfterCents = cents(row[3]);
  p.verbatim.priceAfterCents = row[0];
  return [p];
}

const SLUG_ALIASES: Record<string, string> = { "FI:elisa:huoleton-5g-plus-400m": "FI:elisa:5g-plus-400m", "DE:o2:o2-mobile-m": "DE:o2:mobile-m" };

/** `${country}:${operator}:${plan-slug}`: the same plan name on two hosts gives the same key. */
export function planKeyFor(country: "FI" | "DE", operatorId: OperatorId, planName: string): string {
  const slug = planName.toLowerCase().replace(/liittymäturva/g, "").replace(/5g\+/g, "5g-plus").replace(/\./g, "")
    .replace(/ä/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const key = `${country}:${operatorId}:${slug}`;
  return SLUG_ALIASES[key] ?? key;
}

/** The reader for a cached source's page; used by the live check. */
export function parserFor(url: string, operatorId: OperatorId, planName: string): (page: string) => ParsedPlan[] {
  if (url.includes("teleoperaattori.fi")) return parseTeleoperaattori;
  if (url.includes("puhelinliittymat.fi")) return parsePuhelinliittymat;
  if (url.includes("dna.fi")) return parseDnaOwn;
  if (url.includes("telia.fi")) return parseTeliaShop;
  if (url.includes("telekom.de")) return parseTelekomPriceList;
  const pageName = operatorId === "o2" ? "Mobile M" : planName;
  return (page) => parseTeltarif(page, operatorId, pageName, planName);
}

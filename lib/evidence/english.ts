// English glosses for the clauses we quote from Finnish (and German) price pages. Deterministic: an ordered
// phrase table, no model. The verbatim quote stays the proof; the gloss only helps a non-Finnish reader.
// Every clause in data/cache/evidence.json is covered (scripts/refresh-cache.ts fails on an unglossed one).
import type { PlanTerms, PriceSource } from "@/contracts/types";

const money = (euros: string, cents?: string) => `€${euros}${cents ? `.${cents}` : ""}`;

/** Order matters: longer, more specific phrases first. `$e` placeholders are filled by the money rules. */
const PHRASES: [RegExp, string | ((...m: string[]) => string)][] = [
  // Finnish: prices and terms
  [/(\d{1,3})(?:,(\d{2}))?\s*€\/kk\/(\d+) kk/g, (_, e, c, n) => `${money(e, c)}/month for ${n} months`],
  [/Ensimmäiset (\d+) kk:?/gi, (_, n) => `first ${n} months:`],
  [/, sitten/g, ", then"],
  [/(\d+) kk määräaika/gi, (_, n) => `${n}-month fixed term`],
  [/Määräaika (\d+) kk/gi, (_, n) => `${n}-month fixed term`],
  [/Sopimus:? Ei määräaikaa/gi, "contract: no fixed term"],
  [/Ei määräaikaa/gi, "no fixed-term contract"],
  [/Netin maksiminopeus/gi, "maximum data speed"],
  [/Muissa EU\/ETA-maissa netin käyttömäärä on rajattu (\d+) Gt\/kk/gi, (_, n) => `in other EU/EEA countries data use is capped at ${n} GB a month`],
  [/jopa (\d+) Mbit\/s maksiminopeudella/gi, (_, n) => `up to ${n} Mbit/s maximum speed`],
  [/EU[ -]Data (\d+) Gt\/kk/gi, (_, n) => `${n} GB EU data a month`],
  [/EU[ -]data (\d+) Gt/gi, (_, n) => `${n} GB EU data`],
  [/EU-roaming (\d+) GB\/kk/gi, (_, n) => `EU roaming ${n} GB a month`],
  [/Nopeus/g, "speed"],
  [/Sopimus/g, "contract:"],
  [/minkä jälkeen kuukausihinta nousee/gi, "after which the monthly price rises to"],
  [/minkä jälkeen kuukausimaksu nousee/gi, "after which the monthly fee rises to"],
  [/Sen jälkeen listahinta nousee/gi, "after that the list price rises to"],
  [/Kuukausimaksu/gi, "monthly fee"],
  [/Kuukausihinta on/gi, "the monthly price is"],
  [/Kuukausihinta/gi, "monthly price"],
  [/Kampanjahinta(?:na)?/gi, "the campaign price"],
  [/on voimassa (\d+) kuukautta/gi, (_, n) => `is valid for ${n} months`],
  [/minkä jälkeen hinta voi muuttua/gi, "after which the price may change"],
  [/on sidottu (\d+) kuukauden tarjousjaksoon/gi, (_, n) => `is tied to a ${n}-month offer period`],
  [/(?:Sen jälkeen|minkä jälkeen)/gi, "after that"],
  [/kuukaudesta eteenpäin:?/gi, "from that month on:"],
  [/Jatkossa/gi, "thereafter"],
  [/Hintaan/g, "for"],
  [/Hinta/g, "price"],
  [/(\d{1,3}),(\d{2}) euroon/g, (_, e, c) => money(e, c)],
  // German: Telekom price list and teltarif rows
  [/Monatlicher Grundpreis ohne Smartphone/gi, "monthly base price without a smartphone (XS, S, M, L, XL):"],
  [/nur noch für Bestandskunden/gi, "existing customers only"],
  [/Vierfach-Flatrate/gi, "four-way flat rate"],
  [/Dreifachflat/gi, "three-way flat rate"],
  [/Highspeed-Volumen/gi, "high-speed data"],
  [/(\d+) GB Internet/gi, (_, n) => `${n} GB data`],
  [/Vertrag/g, "contract"],
  [/MBit\/s/g, "Mbit/s"],
  // Money left over: "34,99 €/kk", "60 €/kk", bare "49,95" in a price row
  [/(\d{1,3})(?:,(\d{2}))?\s*€\/kk/g, (_, e, c) => `${money(e, c)}/month`],
  [/(\d{1,3}),(\d{2})\s*€/g, (_, e, c) => money(e, c)],
  [/(^|[\s|(])(\d{1,3}),(\d{2})(?=$|[\s|)])/g, (_, pre, e, c) => `${pre}${money(e, c)}`],
  [/\/kk/g, " a month"],
];

/** Finnish words that must never survive into a gloss (used by the cache check). */
export const UNTRANSLATED = /[äöå]|\b(?:kk|kuukau\w*|hinta|sitten|jälkeen|määräai\w*|sopimus|nopeus|nousee|euroon)\b/i;

/** "34,99 €/kk/12 kk" → "€34.99/month for 12 months". Markdown table pipes and bold are dropped. */
export function glossClause(quote: string): string {
  let s = quote.replace(/\*\*/g, "").replace(/^\s*#+ ([^\n]+)\n\s*/, "$1: ").replace(/^\s*#+ /gm, "").replace(/\s*\|\s*/g, " | ").replace(/^[\s|]+|[\s|]+$/g, "").replace(/\s+/g, " ");
  for (const [re, to] of PHRASES) s = s.replace(re, to as never);
  s = s.replace(/ \| /g, ": ").replace(/:\s*:/g, ":").replace(/\s+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** English for every quoted field of a source (same keys as `verbatim`). */
export function glossVerbatim(verbatim: PriceSource["verbatim"]): Partial<Record<keyof PlanTerms, string>> {
  const out: Partial<Record<keyof PlanTerms, string>> = {};
  for (const [field, quote] of Object.entries(verbatim) as [keyof PlanTerms, string | undefined][]) {
    if (quote) out[field] = glossClause(quote);
  }
  return out;
}

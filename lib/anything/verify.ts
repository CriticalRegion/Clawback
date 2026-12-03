// Plain-code checks for "type anything": the quote must be on the page word for word, and the price must be in the quote.
// Also the regex fallback reader used when Claude is unavailable. Never trusts a model's number on its own.
import { parseEuro } from "@/lib/deals/extract";

export type Period = "month" | "year" | "once";

/** Whitespace-normalized (NBSP and thin spaces too), so a line break in the page still matches a space in the quote. */
export const norm = (s: string) => s.replace(/[\s   ]+/g, " ").trim();

const NUM = /\d{1,3}(?:[ .,  ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?/g;
/** Every euro amount written in a quote, in cents. */
export function amountsIn(quote: string): number[] {
  const out: number[] = [];
  for (const m of quote.matchAll(NUM)) {
    const c = parseEuro(m[0]);
    if (c !== null) out.push(c);
  }
  return out;
}

const EUR = /€|\beur\b|\beuroa?\b|\beuros\b/i;
const MONTH = /\/\s*(?:kk|kuukausi|kuu|mo|month|mth|mon)\b|\bkuukaudessa\b|\bper month\b|\ba month\b|\bmonthly\b|\b(?:kk|kuukausimaksu|month)\b|€\/kk|\bpar mois\b|\/\s*mois\b|\bpro monat\b|\bi månaden\b/i;
const YEAR = /\/\s*(?:v|vuosi|yr|year|vuodessa)\b|\bvuodessa\b|\bper year\b|\ba year\b|\byearly\b|\bannual(?:ly)?\b|\bvuosimaksu\b/i;

/** The period a quote itself states, or null when it states none (or both). */
export function periodIn(quote: string): Period | null {
  const m = MONTH.test(quote), y = YEAR.test(quote);
  return m && !y ? "month" : y && !m ? "year" : null;
}

/** True when `quote` is on the page (whitespace-normalized), names euros, and contains `priceCents`. */
export function verified(quote: string, pageText: string, priceCents: number): boolean {
  const q = norm(quote);
  if (q.length < 3 || q.length > 240) return false;
  if (!norm(pageText).includes(q)) return false;
  if (!EUR.test(q)) return false;
  return amountsIn(q).includes(priceCents);
}

const PRICE = /(?:€|EUR)\s?(\d{1,3}(?:[ ., ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?!\d)|(?<![\d.,])(\d{1,3}(?:[ . ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s?(?:€|EUR\b|euroa\b|e\/kk)/g;
/** Words just before a number that make it not the product's price: savings, delivery, the old price. */
const NOT_PRICE_BEFORE = /(?:save|säästä|säästät|toimitus|delivery|shipping|alennus|discount|ovh\.?|normaalihinta|was|-)\s*:?\s*$/i;
/** "alkaen 6,99 €", "from €6.99", "6,99 € alkaen": a starting price, not this product's price. */
const FROM_BEFORE = /(?:alkaen|alk\.|from|starting at|starts at|jopa)\s*:?\s*(?:€\s?)?$/i;
const FROM_AFTER = /^\s*(?:\/\s*(?:kk|kuukausi|mo|month)\.?\s*)?(?:alkaen|alk\.|\+|and up|onwards)/i;
/** "€65 million", "2 mrd €": company money in a news story, not a price. */
const BIG_AFTER = /^\s*(?:€|eur|euroa)?\s*(?:million|millions|miljoona\w*|milj\.?|billion|miljardi\w*|mrd|bn|m\b|k\b)/i;
/** The quote is about another country's price (no Finland in it): a Finnish customer can't get it. */
const FOREIGN = /\b(?:France|Frankreich|Ranska|Sverige|Sweden|Ruotsi|Deutschland|Germany|Saksa|Ireland|Irlanti|USA|United States|UK|United Kingdom|España|Spain|Italia|Italy|Nederland|Netherlands|Österreich|Austria|Belgique|Belgium|Hrvatska|Croatia)\b/;
const FINLAND = /\b(?:Suomi|Suomessa|Finland|Finnish)\b/i;
/** True when the quote prices it for another country and doesn't mention Finland. */
export const foreignQuote = (quote: string) => FOREIGN.test(quote) && !FINLAND.test(quote);
/** A price per unit, minute, GB, day...: never the price of the thing. */
const PER_UNIT_AFTER = /^\s*(?:\/|per\s|a\s)\s*(?:kg|g|l|kpl|pcs|unit|gb|mb|min|minuutti|minute|sms|kwh|h|tunti|hour|day|päivä|vrk|viikko|week|käyttäjä|user)\b/i;
/** The line or sentence talks about an add-on, accessory or fee, not the thing itself. */
const ADDON = /lisäjäsen|extra member|add-?on|lisäpalvelu|lisäosa|lisävaruste|accessor|tarvike|toimitusmaksu|delivery fee|shipping|asennus|installation|pantti|deposit|takuu|warranty|vakuutus|insurance|lahjakortti|gift card|käsittelymaksu|avausmaksu|setup fee/i;
/** Tier and variant words: when the quote has one the query doesn't, it is probably another product or plan. */
const TIERS = ["pro", "max", "plus", "ultra", "mini", "lite", "student", "students", "opiskelija", "family", "perhe", "duo", "mainoksilla", "ads", "basic", "perus", "refurbished", "kunnostettu", "käytetty", "used", "kids", "lapset"];
const STUDENT_WORDS = /\b(?:students?|opiskelij\w*|studerande|education|edu)\b/i;
/** A period written right after the price: "/kk", " €/month", " a month", " kuukaudessa". */
const PERIOD_AFTER_MONTH = /^\s*(?:€|eur|euroa)?\s*(?:\/\s*(?:kk|kuukausi|kuu|mo|month|mth|mon|mois|monat|mån)\b|per\s+(?:month|kk)\b|a\s+month\b|kuukaudessa\b|monthly\b|\/kuukausi|par\s+mois\b|pro\s+monat\b|i\s+månaden\b)/i;
const PERIOD_AFTER_YEAR = /^\s*(?:€|eur|euroa)?\s*(?:\/\s*(?:v|vuosi|yr|year|vuodessa)\b|per\s+year\b|a\s+year\b|vuodessa\b|yearly\b|annually\b)/i;

const compact = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
export const queryTokens = (q: string) => q.toLowerCase().split(/[^a-z0-9äöå]+/i).map(compact).filter((t) => t.length >= 2);

/** How many of the query's tokens `hay` names (the host counts: "Standard 13,99 €/kk" on netflix.com is Netflix's). */
export function tokensNamed(tokens: string[], hay: string): number {
  // Link targets and bare URLs don't name anything: "[Kauppaan](https://hinta.fi/…/apple-iphone-15)" is not the product.
  const c = compact(hay.replace(/\]\([^)]*\)/g, "]").replace(/https?:\/\/\S+/g, " "));
  return tokens.filter((t) => c.includes(t)).length;
}
/** The quote names what was asked for: every token for 1-2 token queries, all but one for longer ones. */
export function namesQuery(tokens: string[], quote: string, host = ""): boolean {
  if (!tokens.length) return true;
  const need = tokens.length <= 2 ? tokens.length : tokens.length - 1;
  return tokensNamed(tokens, `${host} ${quote}`) >= need;
}
/** Tier/variant words in the quote that the query doesn't have ("Pro", "Student", "with ads"...). */
export function extraTiers(query: string, quote: string): number {
  const q = new Set(query.toLowerCase().split(/[^a-z0-9äöå]+/i));
  const words = new Set(quote.toLowerCase().split(/[^a-z0-9äöå]+/i));
  return TIERS.filter((t) => words.has(t) && !q.has(t)).length;
}

/** The sentence (or line) around a match, ≤ 200 chars, always a substring of `text`. */
function sentenceAt(text: string, start: number, end: number): { a: number; b: number } {
  const dot = text.lastIndexOf(". ", start - 1);
  let a = Math.max(text.lastIndexOf("\n", start) + 1, dot >= 0 ? dot + 2 : 0, text.lastIndexOf("|", start) + 1);
  if (start - a > 100) a = start - 80;
  const rest = text.slice(end);
  const stop = rest.search(/\n|\. |\s\|/);
  let b = stop < 0 ? text.length : end + stop + (rest[stop] === "." ? 1 : 0);
  if (b - end > 100) b = end + 80;
  return { a, b };
}

/** When the price's own line doesn't name the product, start the quote at the nearest line above that does (≤ 2 lines up). */
function withHeading(text: string, a: number, b: number, tokens: string[]): number {
  let at = a;
  for (let k = 0; k < 2 && at > 0; k++) {
    const prevEnd = text.lastIndexOf("\n", at - 1);
    if (prevEnd < 0) break;
    const prevStart = text.lastIndexOf("\n", prevEnd - 1) + 1;
    const line = text.slice(prevStart, prevEnd);
    if (b - prevStart > 220) break;
    if (/\d\s?(?:€|eur\b|euroa\b)|€\s?\d/i.test(line)) break; // another price's line: not our heading
    if (tokensNamed(tokens, line) > 0) return prevStart;
    at = prevStart;
  }
  return a;
}

export interface RegexOffer { priceCents: number; period: Period | null; quote: string }

/**
 * Regex fallback: every euro price on the page that is the price of what was asked for (not an add-on, per-unit,
 * "from"/"alkaen" or old price), quoted with its sentence (plus the product's heading line when the sentence lacks it).
 * Picks the one naming the query best, without extra tier words, in the asked-for period, first on the page.
 */
export function regexRead(text: string, query: string, want: Period, host = "", opts: { student?: boolean } = {}): RegexOffer | null {
  const toks = queryTokens(query);
  const found: (RegexOffer & { score: number; i: number })[] = [];
  for (const m of text.matchAll(PRICE)) {
    let cents = parseEuro(m[1] ?? m[2] ?? "");
    const start = m.index ?? 0, end = start + m[0].length;
    const before = text.slice(Math.max(0, start - 24), start), after = text.slice(end, end + 30);
    // "10,99–19,99 euroa": a range's lower end is the price you could pay.
    const range = text.slice(Math.max(0, start - 14), start).match(/(\d+[.,]\d{1,2}|\d+)\s?[–—-]\s?$/);
    if (range) cents = parseEuro(range[1]) ?? cents;
    else if (NOT_PRICE_BEFORE.test(before)) continue;
    if (cents === null || cents < 100) continue;
    if (FROM_BEFORE.test(before) || FROM_AFTER.test(after) || PER_UNIT_AFTER.test(after) || BIG_AFTER.test(after)) continue;
    const sent = sentenceAt(text, start, end), b = sent.b;
    let a = sent.a;
    if (!namesQuery(toks, text.slice(a, b), host)) a = withHeading(text, a, b, toks);
    const quote = text.slice(a, b).trim();
    // The quote itself must name what was asked for (else "Extra member 4,99 €" passes for Netflix).
    if (!namesQuery(toks, quote, host)) continue;
    if (ADDON.test(text.slice(Math.max(a, start - 60), Math.min(b, end + 30)))) continue;
    if (foreignQuote(quote)) continue;
    const prices = amountsIn(quote).length;
    const period: Period | null = /e\/kk/i.test(m[0]) || PERIOD_AFTER_MONTH.test(after) ? "month"
      : PERIOD_AFTER_YEAR.test(after) ? "year"
      : prices === 1 ? periodIn(quote) : null;
    // A monthly figure when you paid once is an instalment, not the price.
    if (want === "once" && period === "month") continue;
    const p = period ?? (want === "once" ? "once" : null);
    // You pay monthly or yearly: a price that states no period can't be compared, so it isn't an offer.
    if (p === null) continue;
    // A student wants the student price: no penalty for saying so, a bonus instead.
    const isStudent = STUDENT_WORDS.test(quote);
    const tiers = extraTiers(opts.student ? `${query} student students opiskelija` : query, quote);
    const score = tokensNamed(toks, `${host} ${quote}`) * 2 - tiers * 3 + (p === want ? 2 : p === null ? 0 : 1) + (opts.student && isStudent ? 4 : 0);
    found.push({ priceCents: cents, period: p, quote, score, i: found.length });
    if (found.length > 60) break;
  }
  found.sort((x, y) => y.score - x.score || x.i - y.i);
  const f = found[0];
  return f ? { priceCents: f.priceCents, period: f.period, quote: f.quote } : null;
}

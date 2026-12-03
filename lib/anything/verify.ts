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
const MONTH = /\/\s*(?:kk|kuukausi|kuu|mo|month|mth|mon)\b|\bkuukaudessa\b|\bper month\b|\ba month\b|\bmonthly\b|\b(?:kk|kuukausimaksu|month)\b|€\/kk/i;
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

const PRICE = /(?:€|EUR)\s?(\d{1,3}(?:[ ., ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?!\d)|(?<![\d.,])(\d{1,3}(?:[ . ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s?(?:€|EUR\b|euroa\b|e\/kk)/g;
const NOT_PRICE_BEFORE = /(?:save|säästä|säästät|toimitus|delivery|shipping|alennus|discount|ovh\.?|normaalihinta|was|-)\s*:?\s*$/i;

const compact = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
export const queryTokens = (q: string) => q.toLowerCase().split(/[^a-z0-9äöå]+/i).map(compact).filter((t) => t.length >= 2);

/** The sentence (or line) around a match, ≤ 200 chars, always a substring of `text`. */
function sentenceAt(text: string, start: number, end: number): string {
  const dot = text.lastIndexOf(". ", start - 1);
  let a = Math.max(text.lastIndexOf("\n", start) + 1, dot >= 0 ? dot + 2 : 0, text.lastIndexOf("|", start) + 1);
  if (start - a > 100) a = start - 80;
  const rest = text.slice(end);
  const stop = rest.search(/\n|\. |\s\|/);
  let b = stop < 0 ? text.length : end + stop + (rest[stop] === "." ? 1 : 0);
  if (b - end > 100) b = end + 80;
  return text.slice(a, b).trim();
}

/** Regex fallback: the first euro price near a query word (preferring the asked-for period), quoted with its sentence. */
export function regexRead(text: string, query: string, want: Period): { priceCents: number; period: Period | null; quote: string } | null {
  const toks = queryTokens(query);
  const found: { priceCents: number; period: Period | null; quote: string }[] = [];
  for (const m of text.matchAll(PRICE)) {
    let cents = parseEuro(m[1] ?? m[2] ?? "");
    const start = m.index ?? 0, end = start + m[0].length;
    // "10,99–19,99 euroa": a range's lower end is the price you could pay.
    const range = text.slice(Math.max(0, start - 14), start).match(/(\d+[.,]\d{1,2}|\d+)\s?[–—-]\s?$/);
    if (range) cents = parseEuro(range[1]) ?? cents;
    else if (NOT_PRICE_BEFORE.test(text.slice(Math.max(0, start - 20), start))) continue;
    if (cents === null || cents < 100) continue;
    const quote = sentenceAt(text, start, end);
    // The sentence itself must name what was asked for (else "Extra member 4,99 €" passes for Netflix).
    if (toks.length && !toks.some((t) => compact(quote).includes(t))) continue;
    const period = periodIn(text.slice(end, end + 24)) ?? periodIn(quote);
    found.push({ priceCents: cents, period: period ?? (want === "once" ? "once" : null), quote });
    if (found.length > 40) break;
  }
  return found.find((f) => f.period === want) ?? found.find((f) => f.period !== null) ?? null;
}

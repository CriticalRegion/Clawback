// Code-only price extraction from a page's markdown: every number we return is quoted verbatim from the text.
// Handles "549,00 €", "1 099,00 €", "€636.65", "Price: 549 EUR", "1.099,00 €" and the page's "regular price".

const NUM = String.raw`\d{1,3}(?:[ .,  ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const EURO = new RegExp(String.raw`(?:€|EUR)\s?(${NUM})(?![\d])|(?<![\d.,])(${NUM})\s?(?:€|EUR\b|euroa\b)`, "g");
/** Words just before a price that make it the product's price (FI/EN/DE/SV). */
const PRICE_KEY = /\b(?:price now|price|hinta nyt|halvin hinta|hinta|alkaen|from|jetzt|preis|pris|nu|nyt|tarjous)\s*:?\s*[*_]*\s*$/i;
/** Words just before a price that make it the old price. */
const WAS_KEY = /\b(?:regular price|normal price|normaalihinta|norm\.?\s*hinta|ovh\.?|uvp|statt|vorher|alkuperäinen hinta|aiemmin|ennen|was|ord\.? pris)\s*:?\s*[*_~]*\s*$/i;
/** Prices that aren't the product's price: savings, delivery, instalments. */
const NOT_PRICE_BEFORE = /(?:save|säästä|säästät|spare|sparen|toimitus|delivery|shipping|versand|frakt|rahti|alennus|discount|-)\s*:?\s*[*_]*\s*$/i;
const NOT_PRICE_AFTER = /^\s*(?:\/\s*(?:kk|kuukausi|mo|month|monat|mån)|x\s*\d|kuukaudessa|per month|\/kpl)/i;

export interface Extracted { priceCents: number; wasCents?: number; quote: string }

export function parseEuro(raw: string): number | null {
  const s = raw.replace(/[\s  ]/g, "");
  let n: number;
  const lastComma = s.lastIndexOf(","), lastDot = s.lastIndexOf(".");
  const dec = Math.max(lastComma, lastDot);
  if (dec >= 0 && s.length - dec - 1 <= 2) {
    n = Number(s.slice(0, dec).replace(/[.,]/g, "") + "." + s.slice(dec + 1));
  } else {
    n = Number(s.replace(/[.,]/g, ""));
  }
  return Number.isFinite(n) && n > 0 && n < 100_000 ? Math.round(n * 100) : null;
}

interface Hit { cents: number; start: number; end: number; before: string; after: string }

function hits(text: string): Hit[] {
  const out: Hit[] = [];
  for (const m of text.matchAll(EURO)) {
    const cents = parseEuro(m[1] ?? m[2] ?? "");
    if (cents === null || cents < 100) continue;
    const start = m.index ?? 0, end = start + m[0].length;
    out.push({ cents, start, end, before: text.slice(Math.max(0, start - 40), start), after: text.slice(end, end + 20) });
  }
  return out;
}

/** The line around a match, trimmed, at most ~160 chars: always a substring of `text`. */
function quoteAt(text: string, start: number, end: number): string {
  let a = text.lastIndexOf("\n", start) + 1;
  let b = text.indexOf("\n", end);
  if (b < 0) b = text.length;
  if (start - a > 60) {
    a = start - 40;
    const cut = Math.max(text.lastIndexOf(")", start), text.lastIndexOf("]", start), text.lastIndexOf("|", start));
    if (cut >= a) a = cut + 1;
  }
  if (b - start > 100) b = Math.min(b, end + 60);
  // Stop at the next table cell or link after the price: the quote is the price phrase, not the row.
  const stop = text.slice(end, b).search(/\s\||\]\(/);
  if (stop >= 0) b = end + stop;
  return text.slice(a, b).trim();
}

/** The product's price on a page (and its old price when the page states one), or null when none is clear. */
export function extractPrice(text: string): Extracted | null {
  const all = hits(text).filter((h) => !NOT_PRICE_AFTER.test(h.after));
  const usable = all.filter((h) => !NOT_PRICE_BEFORE.test(h.before) && !WAS_KEY.test(h.before));
  // No labelled price: take the first one near the top of the page, never one inside a review or a quote.
  const lineOf = (h: Hit) => quoteAt(text, h.start, h.end);
  const main = usable.find((h) => PRICE_KEY.test(h.before))
    ?? usable.find((h) => h.start < 3_000 && !/read more|review|arvostel|bewert|["“”]/i.test(lineOf(h)));
  if (!main) return null;
  // The old price: a "regular price"-style label near the main price, or a "Save X €" next to it.
  let wasCents: number | undefined;
  let quoteEnd = main.end;
  const near = all.filter((h) => h !== main && Math.abs(h.start - main.start) < 200);
  const was = near.find((h) => WAS_KEY.test(h.before) && h.cents > main.cents);
  if (was) { wasCents = was.cents; if (was.start > main.start) quoteEnd = Math.max(quoteEnd, was.end); }
  else {
    const save = near.find((h) => /(?:save|säästä|säästät|sparen|spare)\s*:?\s*$/i.test(h.before));
    if (save && save.cents < main.cents) wasCents = main.cents + save.cents;
  }
  const quote = quoteAt(text, main.start, quoteEnd);
  return { priceCents: main.cents, ...(wasCents && { wasCents }), quote };
}

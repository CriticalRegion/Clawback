// Which date vouches for a price, and whether a page counts as proof (pure, safe in client components).
//
// A page counts as proof when it was published at most STALE_DAYS before we read it: an old third-party
// page can carry an outdated price. The exception is the operator's own price page: it is edited in place
// (DNA's says 16 Jun 2025 while showing today's campaign), so what we read on it today IS the operator's
// price today. For it the date we show is the day we read it, labelled "read".
import type { PriceSource } from "@/contracts/types";

export const STALE_DAYS = 60;

type Dated = Pick<PriceSource, "publishedAt" | "fetchedAt" | "isOperatorOwn">;

export interface PriceDate {
  /** null → the page states no date (and it is not the operator's own page) */
  iso: string | null;
  /** true → this is when we read the page (fetchedAt), not when it was published */
  read: boolean;
}

function recent(s: Dated): boolean {
  if (!s.publishedAt) return false;
  const pub = Date.parse(s.publishedAt);
  const got = Date.parse(s.fetchedAt);
  // A date more than a day after our read is wrong (a day of slack for time zones).
  return Number.isFinite(pub) && Number.isFinite(got) && got - pub <= STALE_DAYS * 86_400_000 && pub - got <= 86_400_000;
}

/** Counts towards a proven gap: a recent page, or the operator's own price page read by us. */
export function countsAsProof(s: Dated): boolean {
  return recent(s) || s.isOperatorOwn;
}

export function priceDate(s: Dated): PriceDate {
  if (recent(s)) return { iso: s.publishedAt, read: false };
  if (s.isOperatorOwn) return { iso: s.fetchedAt, read: true };
  return { iso: s.publishedAt, read: false };
}

/** The date wording on wall and phone: "29 Nov", or "dated 16 Jun 2025, read 3 Dec" for an old operator page. */
export function dateLabel(s: Dated, format: (iso: string) => string): string {
  const pd = priceDate(s);
  if (!pd.iso) return "date not stated";
  if (!pd.read) return format(pd.iso);
  return `${s.publishedAt ? `dated ${format(s.publishedAt)}, ` : ""}read ${format(pd.iso)}`;
}

/** True when the page carries a date older than the price we read on it (a quiet note, never the headline). */
export function pageDateIsOld(s: Dated): boolean {
  return Boolean(s.publishedAt) && priceDate(s).read;
}

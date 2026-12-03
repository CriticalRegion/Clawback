// Which date vouches for a price (pure, safe to import from client components).
//
// Keenable's published date is the page's own date. A price page that is edited in place (DNA's own
// page says 16 Jun 2025 while showing today's campaign) would look stale, although we read the price on
// it today. So: when the page date is more than STALE_DAYS older than our read, or missing, the date we
// show is the day we read it, labelled "read". Otherwise the publish date stands.
import type { PriceSource } from "@/contracts/types";

export const STALE_DAYS = 60;

export interface PriceDate {
  iso: string;
  /** true → this is when we read the page (fetchedAt), not when it was published */
  read: boolean;
}

export function priceDate(s: Pick<PriceSource, "publishedAt" | "fetchedAt">): PriceDate {
  if (s.publishedAt) {
    const pub = Date.parse(s.publishedAt);
    const got = Date.parse(s.fetchedAt);
    // A date more than a day after our read is wrong (a day of slack for time zones).
    if (Number.isFinite(pub) && Number.isFinite(got) && got - pub <= STALE_DAYS * 86_400_000 && pub - got <= 86_400_000) {
      return { iso: s.publishedAt, read: false };
    }
  }
  return { iso: s.fetchedAt, read: true };
}

/** The date wording every screen uses: "29 Nov", "read 3 Dec", or "dated 16 Jun 2025, read 3 Dec" for an old page. */
export function dateLabel(s: Pick<PriceSource, "publishedAt" | "fetchedAt">, format: (iso: string) => string): string {
  const pd = priceDate(s);
  if (!pd.read) return format(pd.iso);
  return `${s.publishedAt ? `dated ${format(s.publishedAt)}, ` : ""}read ${format(pd.iso)}`;
}

/** True when the page carries a date older than the price it shows (worth a quiet note, never the headline). */
export function pageDateIsOld(s: Pick<PriceSource, "publishedAt" | "fetchedAt">): boolean {
  return Boolean(s.publishedAt) && priceDate(s).read;
}

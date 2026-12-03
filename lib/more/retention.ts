/**
 * "What do you pay?" for one subscription in data/more/subscriptions.json:
 * the gap to the cheapest official price we read, and a short retention
 * message built only from facts in that JSON (prices with URL + read date,
 * dated posts). Nothing here invents a price or a discount.
 */

export type Currency = "EUR" | "USD";

/** The slice of a subscription (data/more/subscriptions.json → subs[]) this file reads. */
export interface RetentionSub {
  id: string;
  name: string;
  youPay: { source: string; price: string; currency: Currency; label: string; cents: number };
  options: {
    id: string;
    label: string;
    source: string;
    price: string;
    currency: Currency;
    when: string;
    cents: number;
    eachCents: number;
    perPeople: number;
    savingPerYearCents: number | null;
    uncounted?: boolean;
  }[];
  reports: { source: string; got: string; short?: string; offer: boolean }[];
  flow: { path: string; steps: string[]; say: string[]; cancelUrl?: string };
  sources: Record<
    string,
    { url: string; host: string; kind: "official" | "report"; publishedAt: string | null; readAt: string }
  >;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-03T14:18:58Z" → "3 Dec 2026". */
export function day(iso: string | null): string | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : null;
}

/** 1299 → "€12.99"; whole dollars stay "$20" like the page (we never convert). */
export function money(cents: number, currency: Currency): string {
  const v = cents / 100;
  const s = currency === "USD" && cents % 100 === 0 ? v.toFixed(0) : v.toFixed(2);
  return currency === "USD" ? `$${s}` : `€${s}`;
}

/** 1299 → "12,99" for the input (Finnish phones type a comma). */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** "12,99", "12.99", "€12,99/kk", "$20 a month" → cents; null if it isn't a monthly price. */
export function parseCents(input: string): number | null {
  const s = input
    .replace(/[€$]|eur\w*|usd|\/\s*(kk|mo|month|monat)\w*|(a|per)\s+month/gi, "")
    .replace(/\s+/g, "")
    .replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(parseFloat(s) * 100);
  return cents >= 100 ? cents : null;
}

/** A price on the company's own page that is lower than what the user typed. */
export interface Cheaper {
  label: string;
  cents: number;
  currency: Currency;
  when: string | null;
  url: string;
  host: string;
  readDay: string;
  /** True when it is the regular list price of the plan the user already has. */
  samePlan: boolean;
}

export interface Gap {
  payCents: number;
  cheaper: Cheaper | null;
  perYearCents: number;
  /** "(€20.00 − €7.49) × 12" */
  formula: string;
  /** The lowest official price we read, for the "you already pay less" case. */
  lowest: Cheaper | null;
}

function official(sub: RetentionSub, sourceId: string) {
  const s = sub.sources[sourceId];
  return s && s.kind === "official" ? s : null;
}

/** Every official price we counted, plus the plan's own list price. Uncounted promos stay out. */
function officialPrices(sub: RetentionSub): Cheaper[] {
  const out: Cheaper[] = [];
  const list = official(sub, sub.youPay.source);
  if (list)
    out.push({
      label: `${sub.name} at the list price`,
      cents: sub.youPay.cents,
      currency: sub.youPay.currency,
      when: null,
      url: list.url,
      host: list.host,
      readDay: day(list.readAt) ?? "",
      samePlan: true,
    });
  for (const o of sub.options) {
    if (o.uncounted || o.savingPerYearCents == null) continue;
    const s = official(sub, o.source);
    if (!s) continue;
    out.push({
      label: o.label,
      cents: o.eachCents,
      currency: o.currency,
      when: o.when,
      url: s.url,
      host: s.host,
      readDay: day(s.readAt) ?? "",
      samePlan: false,
    });
  }
  return out.filter((p) => p.currency === sub.youPay.currency);
}

export function gap(sub: RetentionSub, payCents: number): Gap {
  const prices = officialPrices(sub).sort((a, b) => a.cents - b.cents);
  const lowest = prices[0] ?? null;
  const cheaper = lowest && lowest.cents < payCents ? lowest : null;
  const cur = sub.youPay.currency;
  return {
    payCents,
    cheaper,
    lowest,
    perYearCents: cheaper ? (payCents - cheaper.cents) * 12 : 0,
    formula: cheaper ? `(${money(payCents, cur)} − ${money(cheaper.cents, cur)}) × 12` : "",
  };
}

/** Dated posts that report an offer, newest first. */
export function offerReports(sub: RetentionSub) {
  return sub.reports
    .filter((r) => r.offer)
    .map((r) => ({ r, s: sub.sources[r.source] }))
    .filter((x) => x.s && x.s.kind === "report" && day(x.s.publishedAt))
    .sort((a, b) => (b.s.publishedAt ?? "").localeCompare(a.s.publishedAt ?? ""));
}

/** "reddit.com/r/photoshop" from a report URL, else the host. */
function where(s: { url: string; host: string }): string {
  const r = s.url.match(/\/r\/[^/]+/)?.[0];
  return r ? `${s.host}${r}` : s.host;
}

/** The message, at most 5 lines, polite, English, only facts from the JSON. */
export function retentionMessage(sub: RetentionSub, g: Gap): string[] {
  const cur = sub.youPay.currency;
  const lines = [`Hi, I'd like to cancel my ${sub.name}. I pay ${money(g.payCents, cur)} a month.`];
  const c = g.cheaper;
  if (c)
    lines.push(
      c.samePlan
        ? `Your own page lists ${sub.name} at ${money(c.cents, cur)} a month (${c.url}, read ${c.readDay}).`
        : `Your own page lists ${c.label} at ${money(c.cents, cur)} a month (${c.url}, read ${c.readDay}).`,
    );
  const reps = offerReports(sub);
  if (reps.length) {
    const what = [...new Set(reps.map((x) => x.r.short ?? x.r.got))].slice(0, 2).join(" or ");
    const cites = reps
      .slice(0, 2)
      .map((x) => `${where(x.s)}, ${day(x.s.publishedAt)}`)
      .join("; ");
    lines.push(`Others report being offered ${what} when they went to cancel (${cites}).`);
  }
  if (c)
    lines.push(
      c.samePlan
        ? "Before I go, could you bring my price down to that, or tell me what you can offer on my account?"
        : `Before I go, could you move me to ${c.label} at that price, or tell me what you can offer on my account?`,
    );
  else lines.push("Before I go, is there an offer you can make on my account?");
  lines.push("Thank you.");
  return lines;
}

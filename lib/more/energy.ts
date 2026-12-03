/**
 * Electricity (sähkösopimus) math for /more/energy, from data/more/energy.json only: yearly cost at your kWh, the gap
 * to the cheapest verified new-customer offer, and an "ask for the new-customer price" message built from those facts.
 * Nothing here invents a price: every figure is a verbatim, code-checked quote from the seller's own page.
 */

export interface EnergyOffer {
  id: string;
  seller: string;
  product: string;
  kind: "default" | "new";
  term: string;
  /** "13,90" c/kWh and "4,96" €/month, exactly as printed on the page. */
  c: string;
  base: string;
  freeMonths: number;
  rises?: string;
  quotes: string[];
  url: string;
  host: string;
  readAt: string;
}

export interface EnergyData {
  readAt: string;
  via: string;
  offers: EnergyOffer[];
  rules: { seller: string; quote: string; en: string; url: string; readAt: string }[];
}

export const KWH_CHIPS = [
  { kwh: 2000, label: "2,000", hint: "small flat" },
  { kwh: 5000, label: "5,000", hint: "flat" },
  { kwh: 18000, label: "18,000", hint: "electric-heated house" },
] as const;

/** "13,90" → 13.9; "13.9" → 13.9; junk → null. */
export function num(s: string): number | null {
  const t = s.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/** First-year cost in cents: kWh × c/kWh + base fee × months that are not free. */
export function yearCents(cPerKwh: number, baseEur: number, kwh: number, freeMonths = 0): number {
  return Math.round(kwh * cPerKwh + (12 - freeMonths) * baseEur * 100);
}

export const offerYear = (o: EnergyOffer, kwh: number) => yearCents(num(o.c) ?? 0, num(o.base) ?? 0, kwh, o.freeMonths);

/** Verified new-customer offers, cheapest first at this kWh. */
export function newOffers(d: EnergyData, kwh: number): EnergyOffer[] {
  return d.offers.filter((o) => o.kind === "new").sort((a, b) => offerYear(a, kwh) - offerYear(b, kwh));
}

/** € with two decimals, "€202.82"; whole euros "€203" when `round`. */
export function eur(cents: number, round = false): string {
  return round ? `€${Math.round(cents / 100).toLocaleString("en-GB")}` : `€${(cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "3 Dec 16:58" in Helsinki time. */
export function stamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}

/** The headline for the /more card: Oomi-or-Helen default contract vs the cheapest new-customer offer at 5,000 kWh,
 *  the biggest such gap, or null when the data can't support it. */
export function headlineGap(d: EnergyData, kwh = 5000): { cents: number; from: EnergyOffer; to: EnergyOffer } | null {
  const best = newOffers(d, kwh)[0];
  if (!best) return null;
  const gaps = d.offers
    .filter((o) => o.kind === "default")
    .map((o) => ({ cents: offerYear(o, kwh) - offerYear(best, kwh), from: o, to: best }))
    .filter((g) => g.cents > 0)
    .sort((a, b) => b.cents - a.cents);
  return gaps[0] ?? null;
}

/** "Ask for the new-customer price": a short message to your current seller, English then Finnish. */
export function askMessage(o: { seller: string | null; c: string; base: string; kwh: number; target: EnergyOffer; gapCents: number }): { en: string; fi: string } {
  const seller = o.seller ?? o.target.seller;
  const day = stamp(o.target.readAt).split(" ").slice(0, 2).join(" ");
  const en = [
    `Hello ${seller},`,
    `I pay ${o.c} c/kWh + ${o.base} €/month for electricity and use about ${o.kwh.toLocaleString("en-GB")} kWh a year.`,
    `${o.target.seller}'s own page (${o.target.url}, read ${day}) sells ${o.target.product} to new customers at ${o.target.c} c/kWh + ${o.target.base} €/month${o.target.freeMonths ? ` (first ${o.target.freeMonths} months no base fee)` : ""}.`,
    `That is about ${eur(o.gapCents, true)} a year less than I pay. Please move me to that price, or tell me what you can offer an existing customer. Otherwise I will switch.`,
  ].join("\n");
  const fi = [
    `Hei ${seller},`,
    `maksan sähköstä ${o.c} c/kWh + ${o.base} €/kk ja kulutan noin ${o.kwh.toLocaleString("fi-FI")} kWh vuodessa.`,
    `${o.target.seller} myy sivullaan (${o.target.url}) uusille asiakkaille sopimusta ${o.target.product} hintaan ${o.target.c} c/kWh + ${o.target.base} €/kk.`,
    `Se on noin ${Math.round(o.gapCents / 100)} € vuodessa vähemmän kuin maksan nyt. Voitteko siirtää minut samaan hintaan tai kertoa, mitä tarjoatte nykyiselle asiakkaalle? Muuten vaihdan myyjää.`,
  ].join("\n");
  return { en, fi };
}

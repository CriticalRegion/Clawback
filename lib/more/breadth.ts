import perks from "@/data/more/perks.json";
import subs from "@/data/more/subscriptions.json";
import buys from "@/data/more/big-buys.json";
import energyJson from "@/data/more/energy.json";
import { headlineGap, type EnergyData } from "@/lib/more/energy";

// The /more headline figures, computed once from data/more/*.json at build time. app/more/page.tsx (the cards) and the
// wall's "Same engine, other prices" strip both read these, so the projector can never show a number /more doesn't.
// Server-only: importing this from a client component would ship the three JSON files to the browser.

/** Perks: the sum the perks page leads with (official € prices only; US$-converted perks stay out of the total). */
export const perksYear = perks.options
  .filter((o) => o.annualEur != null && !o.annualApprox)
  .reduce((a, o) => a + (o.annualEur ?? 0), 0);

/** Subscriptions: the biggest yearly saving (savingPerYearCents = what you pay minus the cheaper option, x12) with an
 *  official € price, worded like the subscriptions page hero ("a year less"), never a bare price. */
export const subsBest = subs.subs
  .flatMap((s) => s.options.map((o) => ({ name: s.name.split(" ")[0], cur: o.currency, cents: o.savingPerYearCents })))
  .filter((o) => o.cur === "EUR" && typeof o.cents === "number" && o.cents > 0)
  .sort((a, b) => (b.cents ?? 0) - (a.cents ?? 0))[0];

/** Big buys: the big-buys page's own hero, the sum of proven savings (two shops at or below, same model). */
export const buysSaved = buys.items.reduce((a, i) => a + (i.proven?.savingCents ?? 0), 0);

/** Electricity: the biggest yearly gap at 5,000 kWh from a verified open-ended (default) price to the cheapest verified
 *  new-customer offer, both quoted from the sellers' own pages (read directly, not with Keenable). */
export const energy = energyJson as unknown as EnergyData;
export const energyGap = headlineGap(energy, 5000);

export const euros = (cents: number) => (cents % 100 === 0 ? `€${cents / 100}` : `€${(cents / 100).toFixed(2)}`);

/** "3 Dec 16:15" in Helsinki time, as on every other screen. */
export function readStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}

/** One line of the wall strip: "Subscriptions · €685.92 a year less on Adobe · Read with Keenable · 3 Dec 16:20". */
export interface BreadthItem {
  title: string;
  value: string;
  unit: string;
  /** "3 Dec 16:20" (Helsinki), when the page's sources were read. */
  readAt: string;
  /** How they were read, when not with Keenable ("Read from the sellers' own pages"). */
  via?: string;
}

/** The verified /more figures for the wall, in /more's card order; a category whose data has no figure is left out. */
export function breadthItems(): BreadthItem[] {
  const out: BreadthItem[] = [];
  if (subsBest) out.push({ title: "Subscriptions", value: `€${((subsBest.cents ?? 0) / 100).toFixed(2)}`, unit: `a year less on ${subsBest.name}`, readAt: readStamp(subs.readAt) });
  if (buysSaved > 0) out.push({ title: "Big purchases", value: euros(buysSaved), unit: "less than the sticker", readAt: readStamp(buys.builtAt) });
  if (energyGap) out.push({ title: "Electricity", value: `€${Math.round(energyGap.cents / 100)}`, unit: "a year at 5,000 kWh", readAt: readStamp(energyJson.readAt), via: "Read from the sellers' own pages" });
  if (perksYear > 0) out.push({ title: "Perks", value: `€${Math.round(perksYear)}`, unit: "a year as a student", readAt: readStamp(perks.generatedAt) });
  return out;
}

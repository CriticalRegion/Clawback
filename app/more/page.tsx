import Link from "next/link";
import AnythingBox from "@/components/more/AnythingBox";
import perks from "@/data/more/perks.json";
import subs from "@/data/more/subscriptions.json";
import buys from "@/data/more/big-buys.json";
import energy from "@/data/more/energy.json";
import { headlineGap, type EnergyData } from "@/lib/more/energy";

// Beyond phone plans: the same engine (Keenable proves a price is real, CREEM turns the proof into a price, a win pays
// the next person's proof forward) on three more kinds of price. Each page is one worked example read with Keenable
// today; packs for these are not on sale yet, and every page says so.

/** Perks headline, read from the JSON at build time: the same sum the perks page leads with (official € prices only;
 *  US$-converted perks stay out of the total). */
const perksYear = perks.options
  .filter((o) => o.annualEur != null && !o.annualApprox)
  .reduce((a, o) => a + (o.annualEur ?? 0), 0);

/** Subscriptions headline: the biggest yearly saving (savingPerYearCents = what you pay minus the cheaper option, x12) with
 *  an official € price, worded like the subscriptions page hero ("a year less"), never a bare price. */
const subsBest = subs.subs
  .flatMap((s) => s.options.map((o) => ({ name: s.name.split(" ")[0], cur: o.currency, cents: o.savingPerYearCents })))
  .filter((o) => o.cur === "EUR" && typeof o.cents === "number" && o.cents > 0)
  .sort((a, b) => (b.cents ?? 0) - (a.cents ?? 0))[0];

/** "3 Dec 16:15" in Helsinki time, as on every other screen (GapCard's readStamp lives in a client module). */
function readStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}

/** Big buys headline: the big-buys page's own hero, the sum of proven savings (two shops at or below, same model). */
const buysSaved = buys.items.reduce((a, i) => a + (i.proven?.savingCents ?? 0), 0);
/** Electricity headline: the biggest yearly gap at 5,000 kWh from a verified open-ended (default) price to the cheapest
 *  verified new-customer offer, both quoted from the sellers' own pages. */
const energyGap = headlineGap(energy as unknown as EnergyData, 5000);
const euros = (cents: number) => (cents % 100 === 0 ? `€${cents / 100}` : `€${(cents / 100).toFixed(2)}`);

type Card = {
  href: string;
  kicker: string;
  title: string;
  line: string;
  /** The headline gold figure, only when a page's own data carries one ("€180", " a year"). */
  figure?: { value: string; unit: string };
  /** When Keenable read the page's sources (from its JSON). */
  readAt?: string;
  next?: boolean;
};

const CARDS: Card[] = [
  {
    href: "/join?room=rehearsal",
    kicker: "On sale now",
    title: "Your phone plan",
    line: "What new customers pay for your exact plan, from the operator's own dated pages.",
  },
  {
    href: "/more/subscriptions",
    kicker: "Secret menu",
    title: "Your subscriptions",
    line: "Cheaper plans and retention offers people actually got, with the post and the date.",
    readAt: subs.readAt,
    figure: subsBest ? { value: `€${((subsBest.cents ?? 0) / 100).toFixed(2)}`, unit: `a year less on ${subsBest.name}` } : undefined,
  },
  {
    href: "/more/big-buys",
    kicker: "Paid what?",
    title: "Big purchases",
    line: "Search any product: live prices from shops, read with Keenable.",
    readAt: buys.builtAt,
    figure: buysSaved > 0 ? { value: euros(buysSaved), unit: "less than the sticker" } : undefined,
  },
  {
    href: "/more/energy",
    kicker: "Sähkösopimus",
    title: "Your electricity contract",
    line: `What ${[...new Set(energy.offers.map((o) => o.seller))].join(" and ")} sell new customers for, from their own price pages.`,
    figure: energyGap ? { value: `€${Math.round(energyGap.cents / 100)}`, unit: "a year at 5,000 kWh" } : undefined,
  },
  {
    href: "/more/perks",
    kicker: "Free with your…",
    title: "Perks you already have",
    line: "What your student email already gets you, from the official pages.",
    readAt: perks.generatedAt,
    figure: perksYear > 0 ? { value: `€${Math.round(perksYear)}`, unit: "a year" } : undefined,
  },
];

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-text-3" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CardBody({ c, dim }: { c: Card; dim?: boolean }) {
  return (
    <>
      <span className="text-small text-text-3">
        {c.kicker}
        {dim && " · next"}
      </span>
      <span className={`mt-1 block text-body font-medium ${dim ? "text-text-2" : "text-text"}`}>{c.title}</span>
      {c.figure && (
        <span className="mt-2 flex items-baseline gap-2">
          <span className="font-figure text-title font-medium text-win">{c.figure.value}</span>
          <span className="font-text text-small text-text-2">{c.figure.unit}</span>
        </span>
      )}
      <span className={`mt-1 block text-small ${dim ? "text-text-3" : "text-text-2"}`}>{c.line}</span>
      {c.readAt && readStamp(c.readAt) && (
        <span className="mt-2 block text-meta text-text-3">Read with Keenable &middot; {readStamp(c.readAt)}</span>
      )}
    </>
  );
}

export default function More() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 py-12 sm:px-8">
      <Link href="/" className={`inline-flex min-h-11 items-center self-start text-body text-text-2 ${FOCUS}`}>
        Clawback
      </Link>
      <h1 className="mt-8 text-head font-medium text-text">
        Phone plans first. <span className="text-text-2">The same engine works on any price someone else pays less for.</span>
      </h1>
      <p className="mt-4 max-w-[60ch] text-body text-text-2">
        Keenable proves a price is real, with a link and a date. On phone plans, CREEM then sells you the proof pack, and
        every win pays the next person&apos;s proof forward.
      </p>
      <p className="mt-4 rounded-control border border-line px-4 py-3 text-small text-text-2">
        Preview: the pages below run the same price check on other prices, read with Keenable or straight from the official page, as each page says. Proof packs for them are not on sale yet.
      </p>

      <div className="mt-8">
        <AnythingBox />
      </div>

      <ul className="mt-8 flex flex-col gap-3">
        {CARDS.map((c) => (
          <li key={c.href}>
            {c.next ? (
              <div className="rounded-sheet border border-dashed border-line px-5 py-4" aria-label={`${c.title}: next`}>
                <CardBody c={c} dim />
              </div>
            ) : (
              <Link href={c.href} className={`flex items-center gap-4 rounded-sheet border border-line px-5 py-4 ${FOCUS}`}>
                <span className="min-w-0 flex-1">
                  <CardBody c={c} />
                </span>
                <Chevron />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

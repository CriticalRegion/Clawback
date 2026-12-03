import Link from "next/link";
import AnythingBox from "@/components/more/AnythingBox";
import perks from "@/data/more/perks.json";
import subs from "@/data/more/subscriptions.json";
import buys from "@/data/more/big-buys.json";
import { buysSaved, energy, energyGap, euros, perksYear, readStamp, subsBest } from "@/lib/more/breadth";

// Beyond phone plans: the same engine (Keenable proves a price is real, CREEM turns the proof into a price, a win pays
// the next person's proof forward) on more kinds of price. Each page is one worked example, read with Keenable or
// straight from the official page (each page says which); packs for these are not on sale yet, and every page says so.
// The headline figures live in lib/more/breadth.ts (the wall's "Same engine, other prices" strip shows the same ones).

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
    kicker: "Electricity contract",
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

      <div className="mt-8">
        <AnythingBox />
      </div>
    </main>
  );
}

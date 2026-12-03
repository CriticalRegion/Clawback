import Link from "next/link";

// Beyond phone plans: the same engine (Keenable proves a price is real, CREEM turns the proof into a price, a win pays
// the next person's proof forward) on three more kinds of price. Each page is one worked example read with Keenable
// today; packs for these are not on sale yet, and every page says so.
const CARDS = [
  {
    href: "/more/subscriptions",
    kicker: "Secret menu",
    title: "Your subscriptions",
    line: "Retention and hidden plans other people actually got, with the post, the date and the words that worked.",
  },
  {
    href: "/more/big-buys",
    kicker: "Paid what?",
    title: "Big purchases",
    line: "The sticker price next to what the same thing sells for today, read from dated pages before you pay.",
  },
  {
    href: "/more/perks",
    kicker: "Free with your…",
    title: "Perks you already have",
    line: "What your student email, card or plan already gives you for free, from the official pages.",
  },
] as const;

export default function More() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 py-12 sm:px-8">
      <Link href="/" className="text-body text-text-2">
        Clawback
      </Link>
      <h1 className="mt-8 text-head font-medium text-text">
        Phone plans first. <span className="text-text-2">The same engine works on any price someone else pays less for.</span>
      </h1>
      <p className="mt-4 max-w-[60ch] text-body text-text-2">
        Keenable proves the price is real, with a link and a date. CREEM turns the proof into a price, and every win pays
        the next person&apos;s proof forward. Three previews, each one real example read with Keenable.
      </p>

      <ul className="mt-8 flex flex-col gap-3">
        {CARDS.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className="block rounded-sheet border border-line px-5 py-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
            >
              <span className="text-small text-text-3">{c.kicker}</span>
              <span className="mt-1 block text-body font-medium text-text">{c.title}</span>
              <span className="mt-1 block text-small text-text-2">{c.line}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-small text-text-3">
        Preview: these pages show what Keenable read today. Proof packs for them are not on sale yet; phone plans are.
      </p>
    </main>
  );
}

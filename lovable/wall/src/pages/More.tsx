import { Link } from "react-router-dom";
import { Arrow, H1, Page } from "@/components/ui";

const CARDS = [
  { to: "/join", title: "Phone plans", line: "Is a new customer paying less than you?" },
  { to: "/more/subscriptions", title: "Subscriptions", line: "What to ask before you cancel" },
  { to: "/more/perks", title: "Student perks", line: "Discounts your university email already unlocks" },
  { to: "/deals", title: "Big purchases", line: "Who sells the exact model cheapest today" },
];

export default function More() {
  return (
    <Page back={{ to: "/", label: "Home" }}>
      <H1>The same proof, beyond phone plans</H1>
      {CARDS.map((c) => (
        <Link key={c.to} to={c.to} className="glass flex min-h-[96px] items-center gap-4 p-5 text-[var(--text)] no-underline">
          <span className="flex-1"><span className="block text-[20px] font-medium">{c.title}</span><span className="mt-1 block text-[15px] text-[var(--text-2)]">{c.line}</span></span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full" style={{ background: "var(--surface-2)" }}><Arrow /></span>
        </Link>
      ))}
      <p className="text-[14px] text-[var(--text-3)]">Previews read with Keenable. Packs for subscriptions and perks are not on sale yet.</p>
    </Page>
  );
}

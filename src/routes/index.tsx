import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { QrToScan } from "@/components/app/QrToScan";
import { money, monthly, useLocal, type Currency, type SavedCheck, type Subscription } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Clawback · Did you pay too much?" },
    { name: "description", content: "Check any product across shops, scan prices in store, track subscriptions and find discounts, with proof from the shop's own page." },
    { property: "og:title", content: "Clawback · Did you pay too much?" },
    { property: "og:description", content: "Live prices from real shop pages, with the quote to prove it." },
  ] }),
  component: Dashboard,
});

const EXAMPLES = ["Red Bull 250ml", "AirPods Pro 2", "Dyson V15", "Nintendo Switch 2"];

function Dashboard() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [checks] = useLocal<SavedCheck[]>("clawback.checks", []);
  const [subs] = useLocal<Subscription[]>("clawback.subs", []);
  const [currency] = useLocal<Currency>("clawback.currency", "EUR");
  const saved = checks.filter((c) => c.currency === currency && c.used && Date.now() - new Date(c.at).getTime() < 30 * 86400000).reduce((a, c) => a + c.saved, 0);
  const subTotal = subs.reduce((a, s) => a + monthly(s), 0);
  const search = (term: string) => term.trim().length >= 2 && nav({ to: "/deals", search: { q: term.trim() } });

  const tools = [
    { to: "/scan", title: "Scan in store", text: "Photo, shelf price, verdict.", stat: "Open" },
    { to: "/subscriptions", title: "Subscriptions", text: "What renews, and what you barely use.", stat: subs.length ? `${money(subTotal, currency)}/mo` : "Add yours" },
    { to: "/perks", title: "Student & NHS", text: "UNiDAYS, Student Beans, Blue Light Card.", stat: "Search" },
    { to: "/join", title: "Phone plan", text: "Do new customers pay less than you?", stat: "Check" },
  ] as const;

  return (
    <>
      <section className="mb-10">
        <h1 className="max-w-3xl text-6xl md:text-8xl">Did you pay too much? <span className="text-primary">Claw it back.</span></h1>
        <p className="mt-4 max-w-xl text-muted-foreground">Type anything you bought or want to buy. We read the shops selling it right now and show you the cheapest, with their own words as proof.</p>
        <form onSubmit={(e) => { e.preventDefault(); search(q); }} className="mt-6 flex max-w-2xl border border-input focus-within:border-primary">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What did you buy?" aria-label="Product"
            className="h-14 min-w-0 flex-1 bg-transparent px-4 text-lg outline-none" />
          <button className="flex items-center gap-2 bg-primary px-6 font-medium text-primary-foreground"><Search className="size-4" /><span className="hidden sm:inline">Check price</span></button>
        </form>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>Try:</span>
          {EXAMPLES.map((e) => <button key={e} onClick={() => search(e)} className="underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-primary">{e}</button>)}
        </div>
      </section>

      <div className="grid gap-px overflow-hidden border border-border bg-border md:grid-cols-[1fr_2fr]">
        <Link to="/savings" className="bg-background p-6 hover:bg-card">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Saved · last 30 days</p>
          <p className="mt-2 text-5xl tabular-nums text-success">{money(saved, currency)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{checks.length} check{checks.length === 1 ? "" : "s"} run</p>
        </Link>
        <div className="bg-background p-6">
          <div className="mb-2 flex items-center justify-between"><p className="text-xs uppercase tracking-widest text-muted-foreground">Recent checks</p><Link to="/savings" className="text-sm text-primary hover:underline">See all</Link></div>
          {checks.length === 0 ? <p className="text-sm text-muted-foreground">Your price checks will show up here.</p> : (
            <ul className="divide-y divide-border">
              {checks.slice(0, 4).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link to="/deals" search={{ q: c.product }} className="truncate hover:underline">{c.product}</Link>
                  <span className={`tabular-nums ${c.saved > 0 ? "text-warning" : "text-muted-foreground"}`}>{c.saved > 0 ? `${money(c.saved, c.currency)} too much` : c.cheapest != null ? `from ${money(c.cheapest, c.currency)}` : "no match"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {tools.map(({ to, title, text, stat }, i) => (
          <Link key={to} to={to} className="group flex flex-col bg-background p-5 hover:bg-card">
            <span className="text-xs tabular-nums text-muted-foreground">0{i + 1}</span>
            <h2 className="mt-3 text-3xl group-hover:text-primary">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            <span className="mt-4 text-sm text-primary">{stat} →</span>
          </Link>
        ))}
      </div>

      <div className="mt-6"><QrToScan /></div>
    </>
  );
}

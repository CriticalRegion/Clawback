import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2, Plus, BellRing } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/AppShell";
import { monthly, money, useLocal, type Currency, type Subscription } from "@/lib/store";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({ meta: [
    { title: "Subscriptions · Clawback" },
    { name: "description", content: "See what your streaming, gyms and apps cost a month and a year, and which ones you barely use." },
    { property: "og:title", content: "Subscriptions · Clawback" },
    { property: "og:description", content: "Track subscription costs and renewals." },
  ] }),
  component: Subs,
});

const daysUntil = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);

function Subs() {
  const [subs, setSubs] = useLocal<Subscription[]>("clawback.subs", []);
  const [currency] = useLocal<Currency>("clawback.currency", "EUR");
  const [f, setF] = useState({ name: "", price: "", cycle: "month" as Subscription["cycle"], renews: "", usage: "often" as Subscription["usage"] });
  const total = subs.reduce((a, s) => a + monthly(s), 0);
  const unused = subs.filter((s) => s.usage === "rarely");
  const add = () => {
    const price = parseFloat(f.price.replace(",", "."));
    if (!f.name.trim() || !(price > 0)) return;
    setSubs((p) => [...p, { id: crypto.randomUUID(), name: f.name.trim(), price, cycle: f.cycle, renews: f.renews, usage: f.usage }]);
    setF({ ...f, name: "", price: "", renews: "" });
  };
  const field = "h-11 rounded-md border border-input bg-background px-3 outline-none focus:border-primary";
  return (
    <>
      <PageHeader title="Subscriptions" subtitle="Everything that renews, in one place. Saved on this device." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Panel><p className="text-sm text-muted-foreground">Per month</p><p className="font-display text-3xl font-semibold">{money(total, currency)}</p></Panel>
        <Panel><p className="text-sm text-muted-foreground">Per year</p><p className="font-display text-3xl font-semibold">{money(total * 12, currency)}</p></Panel>
        <Panel><p className="text-sm text-muted-foreground">Barely used</p><p className="font-display text-3xl font-semibold text-warning">{money(unused.reduce((a, s) => a + monthly(s), 0) * 12, currency)}<span className="text-base text-muted-foreground"> /yr</span></p></Panel>
      </div>
      <Panel className="mb-6">
        <form onSubmit={(e) => { e.preventDefault(); add(); }} className="grid gap-3 md:grid-cols-[1.5fr_1fr_auto_1fr_auto_auto]">
          <input className={field} placeholder="Netflix" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Name" />
          <input className={field} placeholder="Price" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} aria-label="Price" />
          <select className={field} value={f.cycle} onChange={(e) => setF({ ...f, cycle: e.target.value as Subscription["cycle"] })} aria-label="Billing"><option value="month">/ month</option><option value="year">/ year</option></select>
          <input className={field} type="date" value={f.renews} onChange={(e) => setF({ ...f, renews: e.target.value })} aria-label="Next renewal" />
          <select className={field} value={f.usage} onChange={(e) => setF({ ...f, usage: e.target.value as Subscription["usage"] })} aria-label="How often you use it"><option value="often">Use often</option><option value="sometimes">Sometimes</option><option value="rarely">Rarely</option></select>
          <button className="flex h-11 items-center justify-center gap-1 rounded-md bg-primary px-4 font-medium text-primary-foreground"><Plus className="size-4" />Add</button>
        </form>
      </Panel>
      {subs.length === 0 ? <p className="text-muted-foreground">No subscriptions yet. Add your first one above.</p> : (
        <ul className="space-y-2">
          {[...subs].sort((a, b) => (a.renews || "9") .localeCompare(b.renews || "9")).map((s) => {
            const d = s.renews ? daysUntil(s.renews) : null;
            return (
              <li key={s.id} className="flex items-center gap-4 rounded-md border border-border bg-card p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{s.name} {s.usage === "rarely" && <span className="ml-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs text-warning">barely used</span>}</p>
                  <p className="text-sm text-muted-foreground">{money(s.price, currency)} / {s.cycle}{d != null && <> · {d < 0 ? "renewal date passed" : d === 0 ? "renews today" : `renews in ${d} days`}</>}</p>
                </div>
                {d != null && d >= 0 && d <= 7 && <BellRing className="size-4 text-warning" aria-label="Renews soon" />}
                <button onClick={() => setSubs((p) => p.filter((x) => x.id !== s.id))} aria-label={`Remove ${s.name}`} className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground"><Trash2 className="size-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

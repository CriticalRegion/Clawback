import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/AppShell";
import { money, useLocal, type SavedCheck } from "@/lib/store";

export const Route = createFileRoute("/savings")({
  head: () => ({ meta: [
    { title: "Your savings · Clawback" },
    { name: "description", content: "Every price you checked and how much you could claw back." },
    { property: "og:title", content: "Your savings · Clawback" },
    { property: "og:description", content: "Your price check history and savings." },
  ] }),
  component: Savings,
});

function Savings() {
  const [checks, setChecks] = useLocal<SavedCheck[]>("clawback.checks", []);
  const month = checks.filter((c) => Date.now() - new Date(c.at).getTime() < 30 * 86400000);
  const byCur = month.filter((c) => c.used).reduce<Record<string, number>>((a, c) => ({ ...a, [c.currency]: (a[c.currency] ?? 0) + c.saved }), {});
  return (
    <>
      <PageHeader title="Your savings" subtitle="Every check you ran, saved on this device." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Panel><p className="text-sm text-muted-foreground">Saved in the last 30 days (deals you used)</p><p className="font-display text-3xl font-semibold text-success">{Object.keys(byCur).length ? Object.entries(byCur).map(([c, n]) => money(n, c)).join(" + ") : "€0.00"}</p></Panel>
        <Panel><p className="text-sm text-muted-foreground">Checks run</p><p className="font-display text-3xl font-semibold">{checks.length}</p></Panel>
      </div>
      {checks.length === 0 ? <p className="text-muted-foreground">No checks yet. <Link to="/deals" className="text-primary hover:underline">Run your first price check</Link>.</p> : (
        <ul className="space-y-2">
          {checks.map((c) => (
            <li key={c.id} className="flex items-center gap-4 rounded-md border border-border bg-card p-4">
              <div className="min-w-0 flex-1">
                <Link to="/deals" search={{ q: c.product }} className="font-medium hover:underline">{c.product}</Link>
                <p className="text-sm text-muted-foreground">{new Date(c.at).toLocaleDateString()} · {c.paid != null ? `paid ${money(c.paid, c.currency)}` : "no price given"}{c.cheapest != null && ` · cheapest ${money(c.cheapest, c.currency)}`}</p>
              </div>
              {c.saved > 0 && (
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={Boolean(c.used)} onChange={() => setChecks((p) => p.map((x) => (x.id === c.id ? { ...x, used: !x.used } : x)))} className="size-4 accent-[var(--primary)]" />
                  <span className={c.used ? "tabular-nums text-success" : "tabular-nums text-muted-foreground"}>{c.used ? "Used" : "I used this"} · {money(c.saved, c.currency)}</span>
                </label>
              )}
              <button onClick={() => setChecks((p) => p.filter((x) => x.id !== c.id))} aria-label="Remove" className="rounded-lg p-2 text-muted-foreground hover:bg-accent"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

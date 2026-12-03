import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PageHeader } from "@/components/app/AppShell";
import { ErrorBox, Loading } from "@/components/app/Loading";
import { Findings } from "@/components/app/Findings";
import { checkPlan, type ResearchResult } from "@/lib/research.functions";

export const Route = createFileRoute("/join")({
  head: () => ({ meta: [
    { title: "Phone plan check · Clawback" },
    { name: "description", content: "New customers often pay less for the same plan. See the operator's own prices and ask for the same deal." },
    { property: "og:title", content: "Phone plan check · Clawback" },
    { property: "og:description", content: "Check your phone plan against new-customer prices." },
  ] }),
  component: Join,
});

function Join() {
  const fn = useServerFn(checkPlan);
  const [f, setF] = useState({ operator: "", monthly: "", data: "" });
  const [r, setR] = useState<ResearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState("");
  const go = async () => {
    const m = parseFloat(f.monthly.replace(",", ".").replace(/[^0-9.]/g, ""));
    if (f.operator.trim().length < 2) { setHint("Enter your operator, e.g. Vodafone."); return; }
    if (!(m > 0)) { setHint("Enter what you pay per month, e.g. 15."); return; }
    setHint("");
    setLoading(true); setR(null);
    try { setR(await fn({ data: { operator: f.operator.trim(), monthly: m, data: f.data.trim() } })); }
    catch { setR({ ok: false, error: "Couldn't finish the check. Try again." }); }
    finally { setLoading(false); }
  };
  const field = "h-12 rounded-md border border-input bg-background px-4 outline-none focus:border-primary";
  return (
    <>
      <PageHeader title="Phone plan check" subtitle="Loyal customers often pay more than new ones. Compare your plan with what your operator offers today." />
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="grid gap-3 rounded-md border border-border bg-card p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
        <input className={field} placeholder="Operator, e.g. Vodafone" value={f.operator} onChange={(e) => setF({ ...f, operator: e.target.value })} aria-label="Operator" />
        <input className={field} placeholder="You pay per month" inputMode="decimal" value={f.monthly} onChange={(e) => setF({ ...f, monthly: e.target.value })} aria-label="Monthly price" />
        <input className={field} placeholder="Data, e.g. 50GB" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} aria-label="Data allowance" />
        <button disabled={loading} className="h-12 rounded-md bg-primary px-6 font-medium text-primary-foreground disabled:opacity-50">Check my plan</button>
      </form>
      {hint && <p className="mt-3 text-sm text-warning">{hint}</p>}
      <div className="mt-6">{loading && <Loading text="Reading the operator's price pages…" />}{r && !r.ok && <ErrorBox text={r.error} onRetry={go} />}{r?.ok && <Findings r={r} />}</div>
    </>
  );
}

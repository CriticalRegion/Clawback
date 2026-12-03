import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PageHeader } from "@/components/app/AppShell";
import { ErrorBox, Loading } from "@/components/app/Loading";
import { Findings } from "@/components/app/Findings";
import { findPerks, type ResearchResult } from "@/lib/research.functions";

export const Route = createFileRoute("/perks")({
  head: () => ({ meta: [
    { title: "Student & NHS discounts · Clawback" },
    { name: "description", content: "Find student, NHS, teacher and forces discounts for the brand you want." },
    { property: "og:title", content: "Student & NHS discounts · Clawback" },
    { property: "og:description", content: "Discounts for students, NHS, teachers and forces." },
  ] }),
  component: Perks,
});

const STATUSES = [
  { id: "student", label: "Student" }, { id: "nhs", label: "NHS / key worker" }, { id: "teacher", label: "Teacher" }, { id: "forces", label: "Forces" },
] as const;

function Perks() {
  const fn = useServerFn(findPerks);
  const [status, setStatus] = useState<(typeof STATUSES)[number]["id"]>("student");
  const [brand, setBrand] = useState("");
  const [r, setR] = useState<ResearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const go = async () => {
    if (brand.trim().length < 2) return;
    setLoading(true); setR(null);
    try { setR(await fn({ data: { brand: brand.trim(), status } })); }
    catch { setR({ ok: false, error: "Couldn't finish the search. Try again." }); }
    finally { setLoading(false); }
  };
  return (
    <>
      <PageHeader title="Student & NHS discounts" subtitle="Pick who you are, name a brand, and we'll search the discount programmes for you." />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STATUSES.map((s) => (
          <button key={s.id} onClick={() => setStatus(s.id)} className={`rounded-md border p-4 text-left text-sm font-medium transition-colors ${status === s.id ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40"}`}>{s.label}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="flex gap-2 rounded-md border border-border bg-card p-4">
        <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Brand, e.g. Apple, ASOS, Spotify" aria-label="Brand" className="h-12 min-w-0 flex-1 rounded-md border border-input bg-background px-4 outline-none focus:border-primary" />
        <button disabled={loading || brand.trim().length < 2} className="h-12 rounded-md bg-primary px-6 font-medium text-primary-foreground disabled:opacity-50">Find</button>
      </form>
      <div className="mt-6">{loading && <Loading text="Searching discount programmes…" />}{r && !r.ok && <ErrorBox text={r.error} onRetry={go} />}{r?.ok && <Findings r={r} />}</div>
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/app/AppShell";
import { CurrencyPicker } from "@/components/app/CurrencyPicker";
import { ErrorBox, Loading } from "@/components/app/Loading";
import { OfferList, VerdictCard } from "@/components/app/PriceResults";
import { usePriceCheck } from "@/hooks/use-price-check";
import { UsedToggle } from "@/components/app/UsedToggle";
import { useLocal, type Currency } from "@/lib/store";

export const Route = createFileRoute("/deals")({
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Price check · Clawback" },
    { name: "description", content: "Compare any product across shops, cheapest first, with the shop's own words as proof." },
    { property: "og:title", content: "Price check · Clawback" },
    { property: "og:description", content: "Compare any product across shops, cheapest first." },
  ] }),
  component: Deals,
});

function Deals() {
  const { q } = Route.useSearch();
  const [product, setProduct] = useState(q ?? "");
  const [paid, setPaid] = useState("");
  const [currency, setCurrency] = useLocal<Currency>("clawback.currency", "EUR");
  const { result, loading, run, last, toggleUsed } = usePriceCheck();
  const go = () => {
    const p = paid.trim() ? parseFloat(paid.replace(",", ".")) : null;
    if (product.trim().length < 2) return;
    run(product.trim(), p != null && p > 0 ? p : null, currency);
  };
  return (
    <>
      <PageHeader title="Price check" subtitle="Type what you bought or want to buy. Add the size for exact matches, like 'Red Bull 250ml' or 'orange juice 1 litre'." />
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="grid gap-3 rounded-md border border-border bg-card p-4 md:grid-cols-[1fr_auto_auto_auto]">
        <input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="Product, e.g. AirPods Pro 2" aria-label="Product"
          className="h-12 rounded-md border border-input bg-background px-4 outline-none focus:border-primary" />
        <input value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" placeholder="What you paid" aria-label="What you paid"
          className="h-12 rounded-md border border-input bg-background px-4 outline-none focus:border-primary md:w-40" />
        <div className="flex items-center"><CurrencyPicker value={currency} onChange={setCurrency} /></div>
        <button disabled={loading || product.trim().length < 2} className="flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 font-medium text-primary-foreground transition-opacity disabled:opacity-50">
          <Search className="size-4" />Check price
        </button>
      </form>
      <div className="mt-6 space-y-4">
        {loading && <Loading text="Reading shop pages… this takes a few seconds." />}
        {result && !result.ok && <ErrorBox text={result.error} onRetry={go} />}
        {result?.ok && <><VerdictCard r={result} /><UsedToggle check={last} onToggle={toggleUsed} /><OfferList r={result} /></>}
      </div>
    </>
  );
}

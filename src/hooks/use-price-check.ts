import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { checkPrice, type PriceResult } from "@/lib/prices.functions";
import { useLocal, type Currency, type SavedCheck } from "@/lib/store";

export function usePriceCheck() {
  const fn = useServerFn(checkPrice);
  const [result, setResult] = useState<PriceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useLocal<SavedCheck[]>("clawback.checks", []);
  const [lastId, setLastId] = useState<string | null>(null);

  async function run(product: string, paid: number | null, currency: Currency) {
    setLoading(true);
    setResult(null);
    try {
      const r = await fn({ data: { product, paid, currency } });
      setResult(r);
      if (r.ok) {
        const cheapest = r.matches[0];
        const id = crypto.randomUUID();
        setLastId(id);
        setHistory((h) => [{ id, used: false, product, paid, cheapest: cheapest?.price ?? null, currency, saved: r.verdict === "overpaid" ? r.overpaidBy : 0, at: r.checkedAt, ...(cheapest ? { url: cheapest.url } : {}) }, ...h].slice(0, 100));
      }
    } catch (e) {
      console.error(e);
      setResult({ ok: false, error: "We couldn't finish the check. Check your connection and try again." });
    } finally {
      setLoading(false);
    }
  }
  const last = history.find((h) => h.id === lastId) ?? null;
  const toggleUsed = () => lastId && setHistory((h) => h.map((c) => (c.id === lastId ? { ...c, used: !c.used } : c)));
  return { result, loading, run, reset: () => setResult(null), last, toggleUsed };
}

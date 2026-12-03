import { useCallback, useEffect, useState } from "react";

export type Currency = "EUR" | "GBP" | "USD";
export const SYMBOL: Record<Currency, string> = { EUR: "€", GBP: "£", USD: "$" };
export const money = (n: number, c: string) => `${SYMBOL[c as Currency] ?? ""}${n.toFixed(2)}`;

export type Subscription = { id: string; name: string; price: number; cycle: "month" | "year"; renews: string; usage: "often" | "sometimes" | "rarely" };
export type SavedCheck = { id: string; product: string; paid: number | null; cheapest: number | null; currency: string; saved: number; at: string; url?: string; used?: boolean };

/** Browser-saved state. Reads after mount so the server render and first paint match. */
export function useLocal<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch { /* ignore corrupt data */ }
    setReady(true);
  }, [key]);
  const set = useCallback((next: T | ((p: T) => T)) => {
    setValue((prev) => {
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full */ }
      return v;
    });
  }, [key]);
  return [value, set, ready] as const;
}

export const monthly = (s: Subscription) => (s.cycle === "year" ? s.price / 12 : s.price);

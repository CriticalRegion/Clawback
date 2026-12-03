import { useEffect, useRef, useState } from "react";
import type { RoomState } from "@/lib/types";
import { euros } from "./ladderLayout";

/** Counts up to the new value (~900 ms); jumps straight there under reduced motion. */
export function useTicker(target: number, ms = 900, delayMs = 0, easeInOut = false) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || from.current === target) {
      from.current = target;
      setShown(target);
      return;
    }
    const start = performance.now() + delayMs;
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - start) / ms));
      const e = easeInOut ? (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) : 1 - Math.pow(1 - k, 3);
      setShown(Math.round(a + (target - a) * e));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, delayMs, easeInOut]);
  return shown;
}

function Figure({ label, figure, suffix, color, size }: { label: string; figure: string | null; suffix?: string; color: string; size: string }) {
  return (
    <div className="glass flex min-w-0 flex-col justify-between gap-2" style={{ padding: "1.1vw 1.5vw" }}>
      <div style={{ fontSize: "var(--wall-body)", lineHeight: 1.25, color: "var(--text-2)" }}>{label}</div>
      <div className="font-figure whitespace-nowrap" style={{ fontSize: size, lineHeight: 1, color, letterSpacing: "-0.02em" }}>
        {figure ?? " "}
        {figure && suffix && <span style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-body)", color: "var(--text-2)", letterSpacing: 0 }}>{suffix}</span>}
      </div>
    </div>
  );
}

/** Loyalty tax in this room €X/year · Clawed back €X · Proof paid forward N. `null` = loading. */
export default function Counters({ counters, clawing = false }: { counters: RoomState["counters"] | null; clawing?: boolean }) {
  const tax = useTicker(counters?.loyaltyTaxYearCents ?? 0);
  // During THE CLAW, "Clawed back" streams while the dot is carried (1150-2350 ms of 3400).
  const back = useTicker(counters?.clawedBackCents ?? 0, clawing ? 1200 : 900, clawing ? 1150 : 0, clawing);
  const fwd = useTicker(counters?.paidForwardCount ?? 0, 600);
  const on = counters !== null;
  return (
    <div className="grid h-full items-stretch gap-[1.25vw]" style={{ gridTemplateColumns: "minmax(0, 40fr) minmax(0, 33fr) minmax(0, 27fr)" }}>
      <Figure label="Loyalty tax in this room" figure={on ? euros(tax, { whole: true }) : null} suffix=" a year" color="var(--you)" size="var(--wall-figure)" />
      <Figure label="Clawed back" figure={on ? euros(back, { whole: true }) : null} color="var(--win)" size="var(--wall-figure)" />
      <Figure label="Proof paid forward" figure={on ? String(fwd) : null} color="var(--text)" size="var(--wall-figure)" />
    </div>
  );
}

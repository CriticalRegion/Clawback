"use client";
import { useEffect, useRef, useState } from "react";
import type { RoomState } from "@/contracts/types";
import { euros } from "./ladderLayout";

/** Counts up to the new value (~900 ms); jumps straight there under reduced motion. */
export function useTicker(target: number, ms = 900) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || from.current === target) {
      from.current = target;
      setShown(target);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      setShown(Math.round(a + (target - a) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}

function Figure({ label, figure, suffix, color, size }: { label: string; figure: string | null; suffix?: string; color: string; size: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div style={{ fontSize: "var(--wall-body)", lineHeight: 1.3, color: "var(--text-2)" }}>{label}</div>
      <div className="font-figure whitespace-nowrap" style={{ fontFamily: "var(--font-figure)", fontSize: size, lineHeight: 1, color }}>
        {figure ?? " "}
        {figure && suffix && (
          <span style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-body)", color: "var(--text-2)" }}>{suffix}</span>
        )}
      </div>
    </div>
  );
}

/** The counters band (DESIGN.md): three bare figures in a row, uneven widths, no boxes. `null` = loading. */
export default function Counters({ counters }: { counters: RoomState["counters"] | null }) {
  const tax = useTicker(counters?.loyaltyTaxYearCents ?? 0);
  const back = useTicker(counters?.clawedBackCents ?? 0, 3400); // counts up with THE CLAW
  const fwd = useTicker(counters?.paidForwardCount ?? 0, 600);
  const on = counters !== null;
  return (
    <div className="grid items-start gap-[3vw]" style={{ gridTemplateColumns: "minmax(0, 40fr) minmax(0, 34fr) minmax(0, 26fr)" }}>
      <Figure label="Loyalty tax in this room" figure={on ? euros(tax, { whole: true }) : null} suffix=" a year" color="var(--you)" size="var(--wall-figure)" />
      <Figure label="Clawed back" figure={on ? euros(back, { whole: true }) : null} color="var(--win)" size="var(--wall-figure)" />
      <Figure label="Proof paid forward" figure={on ? String(fwd) : null} color="var(--text)" size="var(--wall-figure-s)" />
    </div>
  );
}

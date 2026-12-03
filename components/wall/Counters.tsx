"use client";
import { useEffect, useRef, useState } from "react";
import type { RoomState } from "@/contracts/types";
import { euros } from "./ladderLayout";

/** Counts up to the new value (~900 ms); jumps straight there under reduced motion. */
export function useTicker(target: number, ms = 900, delayMs = 0, easeInOut = false) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
export default function Counters({ counters, clawing = false, empty = false, columns = "minmax(0, 64fr) minmax(0, 36fr)" }: { counters: RoomState["counters"] | null; clawing?: boolean; empty?: boolean; columns?: string }) {
  const tax = useTicker(counters?.loyaltyTaxYearCents ?? 0);
  // During THE CLAW, "Clawed back" streams while the dot is carried (1150-2350 ms of 3400).
  const back = useTicker(counters?.clawedBackCents ?? 0, clawing ? 1200 : 900, clawing ? 1150 : 0, clawing);
  const fwd = useTicker(counters?.paidForwardCount ?? 0, 600);
  const on = counters !== null;
  // Before anyone joins: an invitation instead of three zeros (a red "€0 a year" reads like an alarm).
  if (empty && on && counters.clawedBackCents === 0 && counters.paidForwardCount === 0) {
    return (
      <div className="flex min-w-0 flex-col gap-3">
        <div style={{ fontSize: "var(--wall-body)", lineHeight: 1.3, color: "var(--text-2)" }}>Loyalty tax in this room</div>
        <div style={{ fontSize: "var(--wall-figure-s)", lineHeight: 1.05, color: "var(--text)", fontWeight: 500 }}>What does staying loyal cost you?</div>
        <div style={{ fontSize: "var(--wall-body)", lineHeight: 1.3, color: "var(--text-2)" }}>Scan the code, pick your plan and type what you pay.</div>
      </div>
    );
  }
  return (
    // Same columns as the ladder | rail below (64/36, or 76/24 once the rail narrows), so every edge lines up.
    <div className="grid items-start gap-[2vw]" style={{ gridTemplateColumns: columns, transition: "grid-template-columns 600ms var(--ease-out)" }}>
      <div className="grid items-start gap-[2vw]" style={{ gridTemplateColumns: "minmax(0, 55fr) minmax(0, 45fr)" }}>
        <Figure label="Loyalty tax in this room" figure={on ? euros(tax, { whole: true }) : null} suffix=" a year" color="var(--you)" size="var(--wall-figure)" />
        <Figure label="Clawed back" figure={on ? euros(back, { whole: true }) : null} color="var(--win)" size="var(--wall-figure)" />
      </div>
      <Figure label="Proof paid forward" figure={on ? String(fwd) : null} color="var(--text)" size="var(--wall-figure-s)" />
    </div>
  );
}

// Pure layout for the wall's price ladder: euro cents -> y position, and label placement
// that never overlaps on a projector. No React, no D3 import, so it is easy to test.
import type { Dot } from "@/contracts/types";

export interface LadderDomain {
  minCents: number;
  maxCents: number;
}

/** Axis range with headroom: the cheapest dot sits near the bottom, the most expensive near the top. */
export function ladderDomain(dots: Pick<Dot, "priceCents">[], fallback: LadderDomain = { minCents: 2000, maxCents: 5000 }): LadderDomain {
  if (dots.length === 0) return fallback;
  const prices = dots.map((d) => d.priceCents);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const span = Math.max(hi - lo, 600); // at least €6 of axis so a €6 gap is clearly visible
  const pad = Math.round(span * 0.35);
  // Snap to whole euros so the axis ticks read cleanly from the back row.
  return {
    minCents: Math.floor((lo - pad) / 100) * 100,
    maxCents: Math.ceil((hi + pad) / 100) * 100,
  };
}

/** Linear map: higher price = higher on screen (smaller y). */
export function yForCents(cents: number, d: LadderDomain, top: number, bottom: number): number {
  const t = (cents - d.minCents) / Math.max(1, d.maxCents - d.minCents);
  return bottom - t * (bottom - top);
}

/** Whole-euro ticks, at most `maxTicks`, on a 1/2/5 step. */
export function ladderTicks(d: LadderDomain, maxTicks = 6): number[] {
  const spanEur = (d.maxCents - d.minCents) / 100;
  const steps = [1, 2, 5, 10, 20, 50];
  const step = steps.find((s) => spanEur / s <= maxTicks) ?? 100;
  const first = Math.ceil(d.minCents / 100 / step) * step;
  const out: number[] = [];
  for (let e = first; e * 100 <= d.maxCents; e += step) out.push(e * 100);
  return out;
}

export interface PlacedDot<T extends Dot = Dot> {
  dot: T;
  y: number;        // dot centre
  labelY: number;   // label baseline, nudged so labels never overlap
  lane: number;     // dots at the same price fan out sideways: 0, 1, -1, 2, -2, ...
}

/** Places dots on the axis. Same-price dots fan out into lanes; labels are spread at least `minGap` px apart. */
export function placeDots<T extends Dot>(dots: T[], d: LadderDomain, top: number, bottom: number, minGap = 34): PlacedDot<T>[] {
  const byPrice = new Map<number, number>();
  const placed = dots
    .map((dot) => {
      const seen = byPrice.get(dot.priceCents) ?? 0;
      byPrice.set(dot.priceCents, seen + 1);
      const lane = seen === 0 ? 0 : seen % 2 === 1 ? (seen + 1) / 2 : -seen / 2;
      const y = yForCents(dot.priceCents, d, top, bottom);
      return { dot, y, labelY: y, lane };
    })
    .sort((a, b) => a.y - b.y);
  // Push labels down so consecutive labels keep minGap; then pull back up if they ran off the bottom.
  for (let i = 1; i < placed.length; i++) {
    if (placed[i].labelY - placed[i - 1].labelY < minGap) placed[i].labelY = placed[i - 1].labelY + minGap;
  }
  const overflow = placed.length ? placed[placed.length - 1].labelY - bottom : 0;
  if (overflow > 0) for (const p of placed) p.labelY -= overflow;
  return placed;
}

/** "€34.99" with a thin space-free format readable on a projector. */
export function euros(cents: number | null | undefined, opts: { whole?: boolean } = {}): string {
  if (cents === null || cents === undefined) return "not stated";
  const v = cents / 100;
  return opts.whole ? `€${Math.round(v).toLocaleString("en-IE")}` : `€${v.toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

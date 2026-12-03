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
  const pad = Math.max(100, Math.round(span * 0.12)); // tight: the prices use the height, not empty axis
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
export function euros(cents: number | null | undefined, opts: { whole?: boolean; trim?: boolean } = {}): string {
  if (cents === null || cents === undefined) return "not stated";
  const v = cents / 100;
  if (opts.trim && cents % 100 === 0) return `€${v.toLocaleString("en-IE")}`; // €6, but €6.50 keeps its cents
  return opts.whole ? `€${Math.round(v).toLocaleString("en-IE")}` : `€${v.toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ---- Column widths, label boxes and caption placement (pure, so the wall never has to guess) ----

export type ColKind = "web" | "you" | "win";

/** CSS clamp() for the wall type tokens, in px, for a viewport `vw` px wide (mirrors --wall-meta / --wall-body). */
export const metaPx = (vw: number) => Math.min(32, Math.max(16, vw * 0.0125));
export const bodyPx = (vw: number) => Math.min(40, Math.max(21, vw * 0.01667));

/** Rough text width: proportional face ~0.54em per glyph, monospace 0.62em. */
export const textW = (s: string, px: number, mono = false) => s.length * px * (mono ? 0.62 : 0.54);

/**
 * Horizontal step from each column to the one before it (index 0 = 0). Every kind has a wanted step and a floor;
 * all steps shrink together from "wanted" toward "floor" until the row fits `avail`, so no kind is squeezed first.
 * `webLabelW` is the widest web label: two staggered web columns need at least half of it each.
 */
export function columnPitches(kinds: ColKind[], avail: number, webLabelW: number): number[] {
  const want: Record<ColKind, number> = { web: webLabelW + 24, you: 120, win: 300 };
  const min: Record<ColKind, number> = { web: webLabelW / 2 + 12, you: 78, win: 200 };
  const total = (t: number) => kinds.slice(1).reduce((a, k) => a + min[k] + (want[k] - min[k]) * t, 0);
  let t = 1;
  if (total(1) > avail) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (total(m) <= avail) lo = m; else hi = m; }
    t = lo;
  }
  const shrink = total(0) > avail ? avail / total(0) : 1; // floors themselves do not fit: squeeze everything evenly
  return kinds.map((k, i) => (i === 0 ? 0 : (min[k] + (want[k] - min[k]) * t) * shrink));
}

export interface Box { x0: number; y0: number; x1: number; y1: number }
export const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const overlapArea = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/**
 * Where the gap caption ("€6 a month / €72 over 12 months") goes: the first spot that touches nothing else.
 * Preference: right of the red line, then left of it; at each of several heights (halfway down the line, just above the
 * fair-price rung, just under the red dot, just under the rung). If every spot is taken, the one with least overlap.
 */
export function placeCaption(a: {
  gapX: number; topY: number; rungY: number; w: number; h: number; ascent: number;
  minX: number; maxX: number; obstacles: Box[];
}): { x: number; y: number; right: boolean } {
  const { gapX, topY, rungY, w, h, ascent, minX, maxX, obstacles } = a;
  const mid = (topY + rungY) / 2;
  const ys = [mid, rungY - h - 8 + ascent, topY + 40 + ascent, rungY + 14 + ascent, rungY + 14 + ascent + h, topY - h - 8 + ascent];
  let best: { x: number; y: number; right: boolean; cost: number } | null = null;
  for (const y of ys) {
    for (const right of [true, false]) {
      const x = right ? gapX + 26 : gapX - 26;
      const box: Box = right ? { x0: x, x1: x + w, y0: y - ascent, y1: y - ascent + h } : { x0: x - w, x1: x, y0: y - ascent, y1: y - ascent + h };
      if (box.x0 < minX || box.x1 > maxX) continue;
      const cost = obstacles.reduce((s, o) => s + overlapArea(box, o), 0);
      if (cost === 0) return { x, y, right };
      if (!best || cost < best.cost) best = { x, y, right, cost };
    }
  }
  return best ?? { x: gapX + 26, y: mid, right: true };
}

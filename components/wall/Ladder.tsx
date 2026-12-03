"use client";
import { useEffect, useRef, useState } from "react";
import type { Dot } from "@/contracts/types";
import { euros, ladderDomain, ladderTicks, yForCents } from "./ladderLayout";

// The price ladder (DESIGN.md, Screen 1). y = €/month. x = columns: web sources first (operator's own
// leftmost), then one column per participant, then wins. Shapes carry meaning as well as colour:
// white hollow ring = dated web price, red disc = you, gold disc + seal ring = verified win.

// The SVG is sized in real pixels (ResizeObserver), so wall font tokens render at their true size.

const KIND_RANK: Record<Dot["kind"], number> = { web: 0, you: 1, win: 2 };
/** A participant's own win: their dot turns gold in a person's column (same width as their red dot, so the claw lands
 *  where it stood), placed after the people still paying, where its label to the right has room. */
const ownWin = (d: Dot) => d.kind === "win" && Boolean(d.participantId);
const column = (d: Dot): Dot["kind"] => (ownWin(d) ? "you" : d.kind);
const rank = (d: Dot) => (ownWin(d) ? 1.5 : KIND_RANK[d.kind]);

export interface GapInfo {
  dotId: string;            // the newest red dot
  fairPriceCents: number;   // new-customer price
  monthlyGapCents: number;
  totalGapCents: number;
  months: number;
}

export interface LadderGeometry {
  yFor: (cents: number) => number;
  xFor: (dotId: string) => number | null;
  /** Where the claw parks: over the newest red dot, else over the empty space where the next price lands. */
  parkX: number;
}

export interface LadderProps {
  dots: Dot[];
  operatorOwnSourceIds?: Set<string>;
  gap?: GapInfo | null;
  /** The newest Keenable read that really was live: that host's dot gets a cyan ring and "live 0.5 s". */
  liveRead?: { host: string; latencyMs: number } | null;
  hiddenDotIds?: Set<string>;
  selectedId?: string | null;
  fadedDotIds?: Set<string>;
  emptyHint?: string | null;
  /** What new customers pay today (the operator's own page): written large on its rung. */
  fairPriceCents?: number | null;
  /** Extra prices the axis must include (the claw's grab price). */
  domainExtraCents?: number[];
  onSelect?: (dot: Dot) => void;
  children?: (g: LadderGeometry) => React.ReactNode;
}

/** "dna.fi · 3 Dec" → two lines; "Teammate (written offer received 09:41)" → "Teammate" / "written offer received 09:41". */
function splitLabel(label: string): [string, string] {
  const paren = label.match(/^(.*?)\s*\((.*)\)\s*$/);
  if (paren) return [paren[1], paren[2]];
  const [a, ...rest] = label.split(" · ");
  return [a, rest.join(" ")];
}

export default function Ladder(props: LadderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="h-full w-full">
      {size && size.w > 0 && size.h > 0 && <LadderSvg {...props} w={size.w} h={size.h} />}
    </div>
  );
}

function LadderSvg({ dots, fairPriceCents, domainExtraCents, operatorOwnSourceIds, gap, liveRead, hiddenDotIds, selectedId, fadedDotIds, emptyHint, onSelect, children, w: LADDER_W, h: LADDER_H }: LadderProps & { w: number; h: number }) {
  const TOP = 130; // the parked claw hangs above the highest rung
  const BOTTOM = LADDER_H - 130; // two label lines under the lowest dot
  const AXIS_X = 90;
  const FIRST_COL = AXIS_X + 110;
  const LAST_COL = LADDER_W - 220; // room for the gap caption right of the newest red dot
  const ordered = [...dots].sort((a, b) => {
    const k = rank(a) - rank(b);
    if (k !== 0) return k;
    if (a.kind !== "web" || b.kind !== "web") return 0; // people keep their join order
    const ownA = a.sourceId && operatorOwnSourceIds?.has(a.sourceId) ? 0 : 1;
    const ownB = b.sourceId && operatorOwnSourceIds?.has(b.sourceId) ? 0 : 1;
    return ownA - ownB;
  });
  const extra = (domainExtraCents ?? []).filter((c) => Number.isFinite(c));
  const domain = ladderDomain(extra.length && dots.length ? [...dots, ...extra.map((c) => ({ ...dots[0], priceCents: c }))] : dots);
  const ticks = ladderTicks(domain);
  const yFor = (c: number) => yForCents(c, domain, TOP, BOTTOM);
  // Column widths by kind (web labels are hostnames, the longest), scaled down to fit; if they still
  // crowd, every other web label drops two lines so hostnames never overlap.
  const WANT: Record<Dot["kind"], number> = { web: 230, you: 120, win: 300 };
  const raw = ordered.map((d) => WANT[column(d)]);
  const total = raw.slice(1).reduce((a, b) => a + b, 0);
  const scale = Math.min(1, (LAST_COL - FIRST_COL) / Math.max(1, total));
  const xs: number[] = [];
  ordered.forEach((_, i) => xs.push(i === 0 ? FIRST_COL : xs[i - 1] + raw[i] * scale));
  const xById = new Map(ordered.map((d, i) => [d.id, xs[i]] as const));
  const stagger = scale < 0.85;
  const webIndex = new Map(ordered.filter((d) => d.kind === "web").map((d, i) => [d.id, i] as const));
  const xFor = (id: string) => xById.get(id) ?? null;
  const isLive = (d: Dot) => Boolean(liveRead) && d.label.split(" · ")[0] === liveRead!.host;
  const youDots = ordered.filter((d) => d.kind === "you");
  const youCount = youDots.length;
  const youGroups: Dot[][] = [];
  for (const d of youDots) {
    const last = youGroups[youGroups.length - 1];
    if (last && last[0].priceCents === d.priceCents) last.push(d);
    else youGroups.push([d]);
  }

  const gapDot0 = gap ? ordered.find((d) => d.id === gap.dotId) ?? null : null;
  const parkX = (gapDot0 && xById.get(gapDot0.id)) ?? (xs.length ? Math.min(LAST_COL, xs[xs.length - 1] + 260) : (FIRST_COL + LAST_COL) / 2);
  const gapDot = gap ? ordered.find((d) => d.id === gap.dotId) ?? null : null;
  const gapX = gapDot ? xFor(gapDot.id) : null;
  // Gap caption: right of the red line when it fits (~0.62em per monospace glyph at wall-body), else left.
  const nextX = gapX === null ? LADDER_W : Math.min(LADDER_W, ...ordered.map((d) => xById.get(d.id)!).filter((x) => x > gapX + 1).map((x) => x - 40));
  const capRight = gapX !== null && gapX + 26 + 270 <= nextX;
  const capX = gapX === null ? 0 : capRight ? gapX + 26 : gapX - 26;
  // Its place: halfway down the red line, unless another dot sits under the two lines there (people at different
  // prices); then just above the fair-price rung, then just under the red dot, then slid left past those dots.
  const cap = (() => {
    const mid = gapDot && gap ? (yFor(gapDot.priceCents) + yFor(gap.fairPriceCents)) / 2 : 0;
    if (!gap || !gapDot || gapX === null) return { x: capX, y: mid };
    const top = yFor(gapDot.priceCents), rung = yFor(gap.fairPriceCents);
    const hits = (x: number, y: number) => {
      const [x0, x1] = capRight ? [x, x + 270] : [x - 270, x];
      return ordered.filter((d) => {
        if (d.id === gapDot.id || hiddenDotIds?.has(d.id)) return false;
        const dx = xById.get(d.id)!, dy = yFor(d.priceCents);
        return dx + 30 > x0 && dx - 30 < x1 && dy + 30 > y - 34 && dy - 30 < y + 48;
      });
    };
    const y = [mid, rung - 56, top + 64].find((c) => hits(capX, c).length === 0);
    if (y !== undefined) return { x: capX, y };
    if (!capRight) {
      const slid = Math.min(...hits(capX, mid).map((d) => xById.get(d.id)!)) - 44;
      if (slid - 270 > AXIS_X && hits(slid, mid).length === 0) return { x: slid, y: mid };
    }
    return { x: capX, y: mid };
  })();

  return (
    <svg width={LADDER_W} height={LADDER_H} viewBox={`0 0 ${LADDER_W} ${LADDER_H}`} className="block" style={{ overflow: "visible" }} role="img" aria-label="Price ladder, euros per month">
      {/* rungs */}
      {ticks.map((c) => (
        <g key={c}>
          <line x1={AXIS_X} x2={LADDER_W} y1={yFor(c)} y2={yFor(c)} stroke="var(--line)" strokeWidth={1} />
          <text x={AXIS_X - 18} y={yFor(c) + 9} textAnchor="end" fill="var(--text-3)" style={{ fontSize: "var(--wall-meta)", fontFamily: "var(--font-figure)" }}>
            €{c / 100}
          </text>
        </g>
      ))}

      {/* the gap: dashed white rung at the fair price across to the newest red dot, red line down to it */}
      {gap && gapDot && gapX !== null && gap.monthlyGapCents > 0 && (
        <g>
          <line x1={FIRST_COL - 40} x2={gapX} y1={yFor(gap.fairPriceCents)} y2={yFor(gap.fairPriceCents)} stroke="var(--web)" strokeWidth={2} strokeDasharray="8 8" />
          <line x1={gapX} x2={gapX} y1={yFor(gapDot.priceCents) + 20} y2={yFor(gap.fairPriceCents)} stroke="var(--you)" strokeWidth={4} />
          <text x={cap.x} textAnchor={capRight ? "start" : "end"} y={cap.y} style={{ fontFamily: "var(--font-figure)" }}>
            <tspan fill="var(--you)" style={{ fontSize: "var(--wall-body)" }}>{euros(gap.monthlyGapCents)} a month</tspan>
            <tspan x={cap.x} dy="1.4em" fill="var(--you)" style={{ fontSize: "var(--wall-meta)" }}>
              {euros(gap.totalGapCents, { whole: true })} over {gap.months} months
            </tspan>
          </text>
        </g>
      )}

      {/* the price new customers pay, written on its rung */}
      {fairPriceCents != null && (
        <text x={AXIS_X + 24} y={yFor(fairPriceCents) - 46} fill="var(--web)" style={{ fontSize: "var(--wall-title)", fontFamily: "var(--font-text)" }}>
          New customers pay <tspan style={{ fontFamily: "var(--font-figure)" }}>{euros(fairPriceCents)}</tspan>
        </text>
      )}

      {/* dots */}
      {ordered.map((d) => {
        if (hiddenDotIds?.has(d.id)) return null;
        const x = xFor(d.id)!;
        const y = yFor(d.priceCents);
        const tappable = Boolean(onSelect && (d.sourceId || d.winId || d.participantId));
        const [l1, l2] = splitLabel(d.label);
        const faded = fadedDotIds?.has(d.id);
        return (
          <g
            key={d.id}
            opacity={faded ? 0.4 : 1}
            style={{ cursor: tappable ? "pointer" : "default", transition: "opacity var(--dur-fade) var(--ease-out)" }}
            onClick={tappable ? () => onSelect?.(d) : undefined}
            role={tappable ? "button" : undefined}
            aria-label={`${d.label}, ${euros(d.priceCents)}`}
          >
            {selectedId === d.id && <circle cx={x} cy={y} r={38} fill="none" stroke="var(--scan)" strokeWidth={3} />}
            {d.kind === "web" && <circle cx={x} cy={y} r={14} fill="var(--ink)" stroke="var(--web)" strokeWidth={4} />}
            {d.kind === "web" && isLive(d) && <circle cx={x} cy={y} r={24} fill="none" stroke="var(--scan)" strokeWidth={3} />}
            {d.kind === "you" && <circle cx={x} cy={y} r={18} fill="var(--you)" />}
            {d.kind === "win" && (
              <>
                <circle cx={x} cy={y} r={28} fill="none" stroke="var(--win)" strokeWidth={3} />
                <circle cx={x} cy={y} r={18} fill="var(--win)" />
              </>
            )}
            {d.kind === "you" && (d.id === gap?.dotId || youCount === 1) && (
              <text x={x + 30} y={y + 9} fill="var(--you)" style={{ fontSize: "var(--wall-body)", fontFamily: "var(--font-figure)" }}>
                {euros(d.priceCents)}
              </text>
            )}
            {ownWin(d) && (
              <text x={x + 36} y={y + 9} fill="var(--win)" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }}>
                <tspan x={x + 36}>{l1}</tspan>
                {l2 && <tspan x={x + 36} dy="1.25em" fill="var(--text-3)">{l2}</tspan>}
              </text>
            )}
            {d.kind !== "you" && !ownWin(d) && <text x={x} y={y + 54 + (stagger && (webIndex.get(d.id) ?? 0) % 2 === 1 ? 56 : 0)} textAnchor="middle" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }} fill={d.kind === "web" ? "var(--text-2)" : "var(--win)"}>
              {d.kind === "win" ? (
                <>
                  <tspan x={x}>{l1}</tspan>
                  {l2 && <tspan x={x} dy="1.25em">{l2}</tspan>}
                </>
              ) : (
                <>
                  <tspan x={x}>{l1}</tspan>
                  {/* "dated 16 Jun 2025, read 3 Dec" takes two lines: on one it runs into the axis ticks */}
                  {l2 && l2.split(/(?<=,) /).map((line) => <tspan key={line} x={x} dy="1.25em" fill="var(--text-3)">{line}</tspan>)}
                  {isLive(d) && liveRead && <tspan x={x} dy="1.25em" fill="var(--scan)" style={{ fontFamily: "var(--font-figure)" }}>live {(liveRead.latencyMs / 1000).toFixed(1)} s</tspan>}
                </>
              )}
            </text>}
          </g>
        );
      })}

      {/* red dots at the same price share one name label above the group */}
      {youGroups.map((g) => {
        if (g.every((d) => hiddenDotIds?.has(d.id))) return null;
        const xs = g.map((d) => xFor(d.id)!);
        const names = g.map((d) => d.label);
        const text = names.length <= 2 ? names.join(", ") : `${names[0]} + ${names.length - 1} more`;
        return (
          <text key={g[0].id} x={(Math.min(...xs) + Math.max(...xs)) / 2} y={yFor(g[0].priceCents) - 34} textAnchor="middle" fill="var(--you)" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }}>
            {text}
          </text>
        );
      })}

      {emptyHint && (
        <text x={parkX} y={TOP + 30} textAnchor="middle" fill="var(--text-2)" style={{ fontSize: "var(--wall-body)", fontFamily: "var(--font-text)" }}>
          {emptyHint}
        </text>
      )}
      {children?.({ yFor, xFor, parkX })}
    </svg>
  );
}

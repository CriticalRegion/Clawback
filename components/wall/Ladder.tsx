"use client";
import { useEffect, useRef, useState } from "react";
import type { Dot } from "@/contracts/types";
import { bodyPx, columnPitches, euros, ladderDomain, ladderTicks, metaPx, overlap, placeCaption, textW, yForCents, type Box, type ColKind } from "./ladderLayout";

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
  parkY: number;
}

export interface LadderProps {
  dots: Dot[];
  operatorOwnSourceIds?: Set<string>;
  gap?: GapInfo | null;
  /** The newest Keenable read that really was live: that host's dot gets a cyan ring (the LIVE tag is on Check live and show-your-work). */
  liveRead?: { host: string; latencyMs: number } | null;
  hiddenDotIds?: Set<string>;
  selectedId?: string | null;
  fadedDotIds?: Set<string>;
  emptyHint?: string | null;
  /** Per web source: the page's own date when it differs from the day we read it ("page dated 29 Nov"). */
  pageDates?: Map<string, string | null>;
  /** One line for every white ring: "Web prices, read 3 Dec by Keenable". */
  readNote?: string | null;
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

function LadderSvg({ dots, pageDates, readNote, fairPriceCents, domainExtraCents, operatorOwnSourceIds, gap, liveRead, hiddenDotIds, selectedId, fadedDotIds, emptyHint, onSelect, children, w: LADDER_W, h: LADDER_H }: LadderProps & { w: number; h: number }) {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1600;
  const META = metaPx(vw), BODY = bodyPx(vw), LH = META * 1.25;
  const TOP = Math.round(Math.max(META * 5.4, 112)); // the legend and the parked claw sit above the highest rung
  // The win the claw last landed on keeps its own column after the claw ends (it must not vanish into "+N more wins").
  const pinnedWin = useRef<string | null>(null);
  for (const id of hiddenDotIds ?? []) if (dots.some((d) => d.id === id && d.kind === "win")) pinnedWin.current = id;
  const AXIS_X = 90;
  const FIRST_COL = AXIS_X + 110;
  // room right of the last dot for the winner's label ("Judge 1 · €72 back" runs ~230 px at 1920) or the gap caption
  const winLabelW = Math.max(0, ...dots.filter((d) => ownWin(d) && !hiddenDotIds?.has(d.id)).map((d) => { const [a, b] = splitLabel(d.label); return Math.max(textW(a, META), textW(b, META)); }));
  const LAST_COL = LADDER_W - Math.max(220, winLabelW + 46 + 16);
  const ordered = [...dots].sort((a, b) => {
    const k = rank(a) - rank(b);
    if (k !== 0) return k;
    if (a.kind !== "web" || b.kind !== "web") return 0; // people keep their join order
    const ownA = a.sourceId && operatorOwnSourceIds?.has(a.sourceId) ? 0 : 1;
    const ownB = b.sourceId && operatorOwnSourceIds?.has(b.sourceId) ? 0 : 1;
    return ownA - ownB;
  });
  const isLive = (d: Dot) => Boolean(liveRead) && d.label.split(" · ")[0] === liveRead!.host;
  // Web labels: the hostname, then the page's own date only when it differs from the day we read it (the read date is
  // said once, in the legend). The live read is marked by its cyan ring and the Check live chip, not a third line.
  const webLines = (d: Dot): { t: string; c: string; mono?: boolean }[] => {
    const [l1, l2] = splitLabel(d.label);
    const page = d.sourceId && pageDates ? pageDates.get(d.sourceId) ?? null : l2 || null;
    return [{ t: l1, c: "var(--text)" }, ...(page ? [{ t: page, c: "var(--text-2)" }] : [])];
  };
  const lineW = (l: { t: string; mono?: boolean }) => textW(l.t, META, l.mono);
  const webDots = ordered.filter((d) => d.kind === "web");
  const webLabelW = Math.max(120, ...webDots.flatMap((d) => webLines(d).map(lineW)));
  const kinds: ColKind[] = ordered.map(column);
  // A person's own wins at one price share one label right of the last of them ("2 wins · €144 back"), and the next
  // column steps far enough right to clear it, so two wins at one price never print on top of each other.
  const ownWinLabel = new Map<string, [string, string]>();
  for (let i = 0; i < ordered.length; i++) {
    if (!ownWin(ordered[i])) continue;
    let j = i;
    while (j + 1 < ordered.length && ownWin(ordered[j + 1]) && ordered[j + 1].priceCents === ordered[i].priceCents) j++;
    const run = ordered.slice(i, j + 1).map((d) => splitLabel(d.label));
    if (run.length === 1) ownWinLabel.set(ordered[j].id, run[0]);
    else {
      const back = run.reduce((a, [l]) => a + Number(l.match(/€(\d+)\s*back/)?.[1] ?? 0), 0);
      const sub = run.every(([, l2]) => l2 === run[0][1]) ? run[0][1] : "";
      ownWinLabel.set(ordered[j].id, [`${run.length} wins${back ? ` · €${back} back` : ""}`, sub]);
    }
    i = j;
  }
  // A gold dot's label runs to its right, so the next column must start past it (else two wins side by side collide).
  const winGap = winLabelW + 46 + 30;
  const winBump = (i: number) => (i > 0 && ownWinLabel.has(ordered[i - 1].id) ? 1 : 0);
  const winExtra = kinds.reduce((a, _, i) => a + winBump(i) * Math.max(0, winGap - 120), 0);
  const pitches = columnPitches(kinds, LAST_COL - FIRST_COL - winExtra, webLabelW).map((p, i) => (winBump(i) ? Math.max(p, winGap) : p));
  const xs: number[] = [];
  ordered.forEach((_, i) => xs.push(i === 0 ? FIRST_COL : xs[i - 1] + pitches[i]));
  const youDots = ordered.filter((d) => d.kind === "you");
  const youCount = youDots.length;
  const winDots = ordered.filter((d) => d.kind === "win");
  const webMinP = webLabelW / 2 + 12;
  // The roomy layout (one column per dot) is used while it fits; a crowded room switches to the folded layout below.
  const roomy = winDots.length <= 3 && xs.every((x) => x <= LAST_COL + 1)
    && pitches.every((p, i) => i === 0 || (kinds[i] === "web" ? p >= webMinP - 1 : p >= 60));
  let xById: Map<string, number>;
  let webPitch: number;
  const youGroups: Dot[][] = [];
  let fold: { x: number; priceCents: number; n: number } | null = null;
  if (roomy) {
    xById = new Map(ordered.map((d, i) => [d.id, xs[i]] as const));
    webPitch = Math.min(...pitches.filter((_, i) => i > 0 && kinds[i] === "web"), Infinity);
    for (const d of youDots) {
      const last = youGroups[youGroups.length - 1];
      if (last && last[0].priceCents === d.priceCents) last.push(d);
      else youGroups.push([d]);
    }
  } else {
    // Crowded: web columns keep a floor wide enough for staggered labels, at most 3 gold wins get their own column
    // (the one being clawed and the newest), the rest fold into one "+N more wins" dot, and red dots at one price pile
    // into a few columns under one "+N more" label. Everything stays between FIRST_COL and LAST_COL.
    const avail = LAST_COL - FIRST_COL;
    const nWeb = webDots.length;
    const must = new Set([pinnedWin.current, selectedId, ...(hiddenDotIds ?? [])].filter(Boolean) as string[]);
    const winPitchAfter = (d: Dot) => (ownWin(d) ? winGap : Math.max(...splitLabel(d.label).map((t) => textW(t, META))) / 2 + 76);
    // the fold's label sits centred under its dot, so the next win only has to clear half of it
    // ...and the next win's label: half of it when centred under its dot (a teammate's win), none when it runs right
    const foldW = (n: number, next?: Dot) => Math.max(95, textW(`+${n} more wins`, META) / 2 + 24 + (next && !ownWin(next) ? Math.max(...splitLabel(next.label).map((t) => textW(t, META))) / 2 : 22));
    // the gap's red dot comes last among the reds; its price runs to the right, so the step after it clears that
    const gapPriceW = gap && youDots.some((d) => d.id === gap.dotId) ? 30 + textW(euros(youDots.find((d) => d.id === gap.dotId)!.priceCents), BODY, true) + 12 : 0;
    const gapDrop = gap && winDots.length ? Math.abs((youDots.find((d) => d.id === gap.dotId)?.priceCents ?? 0) - winDots[winDots.length - 1].priceCents) : 0;
    const toWins = youDots.length ? (gapPriceW && gapDrop < 500 ? Math.max(70, gapPriceW) : 70) : 100;
    const groups = new Map<number, Dot[]>();
    for (const d of youDots) groups.set(d.priceCents, [...(groups.get(d.priceCents) ?? []), d]);
    const hasGap = (g: Dot[]) => g.some((d) => d.id === gap?.dotId);
    const allGroups = [...groups.values()].sort((a, b) => Number(hasGap(a)) - Number(hasGap(b)) || b[0].priceCents - a[0].priceCents);
    const pick = (k: number) => {
      const chosen = winDots.filter((d) => must.has(d.id)).slice(-k);
      for (let i = winDots.length - 1; i >= 0 && chosen.length < k; i--) if (!chosen.includes(winDots[i])) chosen.push(winDots[i]);
      return winDots.filter((d) => chosen.includes(d));
    };
    const fixedFor = (shownWins: Dot[], webP: number) => {
      const nFold = winDots.length - shownWins.length;
      const winCols: { p: number }[] = [...(nFold ? [{ p: foldW(nFold, shownWins[0]) }] : []), ...shownWins.slice(0, -1).map((d) => ({ p: winPitchAfter(d) }))];
      return Math.max(0, nWeb - 1) * webP + (nWeb && youDots.length ? 60 : 0) + ((nWeb || youDots.length) && (shownWins.length || nFold) ? toWins : 0) + winCols.reduce((a, c) => a + c.p, 0);
    };
    const redNeed = Math.max(0, allGroups.length - 1) * 30;
    let webP = Math.min(webLabelW + 24, Math.max(webMinP, nWeb > 1 ? (avail * 0.4) / (nWeb - 1) : webMinP));
    let shownWins = pick(Math.min(3, winDots.length));
    for (let k = shownWins.length; k >= 1; k--) {
      shownWins = pick(k);
      if (fixedFor(shownWins, webP) + redNeed <= avail) break;
    }
    if (fixedFor(shownWins, webP) + redNeed > avail) webP = webMinP;
    const R = Math.max(0, avail - fixedFor(shownWins, webP));
    // red columns: every price gets one, then the biggest piles get more (up to 6), while pitch stays >= 40 px
    let groupsShown = allGroups;
    const maxCols = Math.max(1, Math.floor(R / 24) + 1);
    if (allGroups.length > maxCols) {
      const keep = [...allGroups].sort((a, b) => Number(b.some((d) => d.id === gap?.dotId)) - Number(a.some((d) => d.id === gap?.dotId)) || b.length - a.length).slice(0, maxCols);
      groupsShown = allGroups.filter((g) => keep.includes(g));
    }
    const cols = groupsShown.map(() => 1);
    const capCols = Math.max(groupsShown.length, Math.floor(R / 40) + 1);
    for (let total = cols.length, grew = true; total < capCols && grew; ) {
      grew = false;
      for (const i of groupsShown.map((_, i) => i).sort((a, b) => groupsShown[b].length - cols[b] - (groupsShown[a].length - cols[a]))) {
        if (total < capCols && cols[i] < Math.min(6, groupsShown[i].length)) { cols[i]++; total++; grew = true; }
      }
    }
    const nRed = cols.reduce((a, c) => a + c, 0);
    const redP = nRed > 1 ? Math.min(120, R / (nRed - 1)) : 0;
    xById = new Map();
    let x = FIRST_COL;
    const place = (d: Dot | null, step: number, first: boolean) => { if (!first) x += step; if (d) xById.set(d.id, x); return x; };
    let any = false;
    webDots.forEach((d) => { place(d, webP, !any); any = true; });
    groupsShown.forEach((g, gi) => {
      // newest members of the pile get the columns; the gap's red dot and a selected dot are always among them
      const keepIds = new Set(g.filter((d) => d.id === gap?.dotId || d.id === selectedId).map((d) => d.id));
      for (let i = g.length - 1; i >= 0 && keepIds.size < cols[gi]; i--) keepIds.add(g[i].id);
      const shownG = g.filter((d) => keepIds.has(d.id) && d.id !== gap?.dotId).concat(g.filter((d) => d.id === gap?.dotId));
      shownG.forEach((d, j) => { place(d, gi === 0 && j === 0 ? 60 : redP, !any); any = true; });
      youGroups.push(g.filter((d) => keepIds.has(d.id)).concat(g.filter((d) => !keepIds.has(d.id))));
    });
    const nFold = winDots.length - shownWins.length;
    if (nFold) {
      const folded = winDots.filter((d) => !shownWins.includes(d));
      fold = { x: place(null, toWins, !any), priceCents: folded[folded.length - 1].priceCents, n: nFold };
      any = true;
    }
    let prevP = nFold ? foldW(nFold, shownWins[0]) : toWins;
    shownWins.forEach((d) => { place(d, prevP, !any); any = true; prevP = winPitchAfter(d); });
    // last resort (a very narrow wall): squeeze every step evenly so nothing passes LAST_COL
    if (x > LAST_COL && x > FIRST_COL) {
      const k = (LAST_COL - FIRST_COL) / (x - FIRST_COL);
      for (const [id, v] of xById) xById.set(id, FIRST_COL + (v - FIRST_COL) * k);
      if (fold) fold.x = FIRST_COL + (fold.x - FIRST_COL) * k;
      webP *= k;
    }
    webPitch = nWeb > 1 ? webP : Infinity;
  }
  const xFor = (id: string) => xById.get(id) ?? null;
  // When neighbouring hostnames would touch, every other web label sits above its dot instead of below it.
  const stagger = webPitch < webLabelW + 16;
  const webIndex = new Map(webDots.map((d, i) => [d.id, i] as const));
  const belowLines = Math.max(2, ...webDots.map((d) => webLines(d).length + (stagger && (webIndex.get(d.id) ?? 0) % 2 === 1 ? 2 : 0)), ...(ordered.some((d) => d.kind === "win" && !ownWin(d)) ? [2] : []));
  const BOTTOM = LADDER_H - (54 + belowLines * LH + 6); // labels hang under the lowest dot
  const extra = (domainExtraCents ?? []).filter((c) => Number.isFinite(c));
  const domain = ladderDomain(extra.length && dots.length ? [...dots, ...extra.map((c) => ({ ...dots[0], priceCents: c }))] : dots);
  const ticks = ladderTicks(domain, 4);
  // The highest dot keeps room for its name label under the parked claw.
  const yFor = (c: number) => yForCents(c, domain, TOP + LH * 1.6, BOTTOM);
  const shown = (d: Dot) => !hiddenDotIds?.has(d.id) && xById.has(d.id);

  // Every label's box, so the caption (and the name labels) can steer clear of all of them.
  const labelBoxes: Box[] = [];
  const labelOf = new Map<string, { x: number; y: number; lines: { t: string; c: string; mono?: boolean }[] }>();
  for (const d of ordered) {
    if (!shown(d) || d.kind === "you" || ownWin(d)) continue;
    const x = xById.get(d.id)!, y = yFor(d.priceCents);
    const lines = d.kind === "web" ? webLines(d) : (() => { const [a, b] = splitLabel(d.label); return [{ t: a, c: "var(--win)" }, ...(b ? [{ t: b, c: "var(--win)" }] : [])]; })();
    const wantAbove = d.kind === "web" && stagger && (webIndex.get(d.id) ?? 0) % 2 === 1;
    const above = false; // above the rings is the new-customer price label's place
    void wantAbove;
    const y0 = above ? y - 34 - (lines.length - 1) * LH : y + 54 + (wantAbove ? 2 * LH + 6 : 0);
    labelOf.set(d.id, { x, y: y0, lines });
    const w = Math.max(...lines.map(lineW));
    labelBoxes.push({ x0: x - w / 2, x1: x + w / 2, y0: y0 - META, y1: y0 + (lines.length - 1) * LH + 6 });
  }
  for (const d of ordered) {
    if (!shown(d) || !ownWinLabel.has(d.id)) continue;
    const [a, b] = ownWinLabel.get(d.id)!;
    const x = xById.get(d.id)!, y = yFor(d.priceCents);
    labelBoxes.push({ x0: x + 46, x1: x + 46 + Math.max(textW(a, META), textW(b, META)), y0: y + 9 - META, y1: y + 9 + (b ? LH : 0) + 6 });
  }
  // Red dots at the same price share one name label above the group; a label that would sit on the previous one steps up.
  const groupLabels: { key: string; x: number; y: number; text: string; boxed: Box; clean: boolean }[] = [];
  // Dots, the axis figures and the gap's own price are obstacles too: the label tries above, higher, then below.
  const dotBoxes: Box[] = ordered.filter(shown).map((d) => { const x = xById.get(d.id)!, y = yFor(d.priceCents), r = d.kind === "win" ? 30 : 20; return { x0: x - r, x1: x + r, y0: y - r, y1: y + r }; });
  if (fold) dotBoxes.push({ x0: fold.x - 30, x1: fold.x + 30, y0: yFor(fold.priceCents) - 30, y1: yFor(fold.priceCents) + 30 });
  if (fold) { const fw = textW(`+${fold.n} more wins`, META) / 2; labelBoxes.push({ x0: fold.x - fw, x1: fold.x + fw, y0: yFor(fold.priceCents) + 54 - META, y1: yFor(fold.priceCents) + 60 }); }
  const gapPriceDot = gap ? ordered.find((d) => d.id === gap.dotId && shown(d)) : undefined;
  if (gapPriceDot) { const x = xById.get(gapPriceDot.id)!, y = yFor(gapPriceDot.priceCents); dotBoxes.push({ x0: x + 30, x1: x + 30 + textW(euros(gapPriceDot.priceCents), BODY, true), y0: y + 9 - BODY, y1: y + 13 }); }
  if (gapPriceDot && gap) { const x = xById.get(gapPriceDot.id)!; dotBoxes.push({ x0: x - 4, x1: x + 4, y0: yFor(gapPriceDot.priceCents), y1: yFor(gap.fairPriceCents) }); }
  for (const g of youGroups) {
    const on = g.filter((d) => xById.has(d.id));
    if (on.every((d) => !shown(d))) continue;
    const gx = on.map((d) => xById.get(d.id)!);
    const text = g.length <= 2 ? g.map((d) => d.label).join(", ") : `${g.length} people` /* a count, never names merged into one */;
    const w = textW(text, META) * 0.92;
    const cx = Math.min(LADDER_W - 4 - w / 2, Math.max(AXIS_X + 6 + w / 2, (Math.min(...gx) + Math.max(...gx)) / 2));
    const y0 = yFor(g[0].priceCents);
    const box = (yy: number): Box => ({ x0: cx - w / 2, x1: cx + w / 2, y0: yy - META * 0.8, y1: yy + 2 });
    const others = [...labelBoxes, ...dotBoxes, ...groupLabels.map((o) => o.boxed)];
    const cost = (b: Box) => others.reduce((s, o) => s + (overlap(b, o) ? (Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0)) * (Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0)) : 0), 0) + (b.y0 < 0 || b.y1 > LADDER_H ? 1e6 : 0);
    const ys = [y0 - 34, y0 - 34 - LH, y0 - 34 - 2 * LH, y0 + 34 + META * 0.8, y0 + 34 + META * 0.8 + LH, y0 - 34 - 3 * LH];
    let y = ys[0], best = Infinity;
    for (const yy of ys) { const c = cost(box(yy)); if (c < best) { best = c; y = yy; } if (c === 0) break; }
    groupLabels.push({ key: g[0].id, x: cx, y, text, boxed: box(y), clean: best === 0 });
  }
  // Crowded: if any pile's label can't find a clean spot, one label names the whole red cluster instead.
  if (!roomy && groupLabels.some((l) => !l.clean)) {
    groupLabels.length = 0;
    const on = youDots.filter((d) => xById.has(d.id) && shown(d));
    if (on.length) {
      const text = youCount <= 2 ? youDots.map((d) => d.label).join(", ") : `${youCount} people`;
      const w = textW(text, META) * 0.92;
      const gx = on.map((d) => xById.get(d.id)!);
      const cx = Math.min(LADDER_W - 4 - w / 2, Math.max(AXIS_X + 6 + w / 2, (Math.min(...gx) + Math.max(...gx)) / 2));
      const y = Math.max(META + 2, Math.min(...on.map((d) => yFor(d.priceCents))) - 34);
      groupLabels.push({ key: "cluster", x: cx, y, text, boxed: { x0: cx - w / 2, x1: cx + w / 2, y0: y - META * 0.8, y1: y + 2 }, clean: true });
    }
  }
  groupLabels.forEach((l) => labelBoxes.push(l.boxed));
  const TITLE = BODY * 1.375;
  const fairY = fairPriceCents != null ? yFor(fairPriceCents) - 32 - META * 0.5 : null;
  const firstPersonX = Math.min(LADDER_W, ...ordered.filter((d) => d.kind !== "web" && xById.has(d.id)).map((d) => xById.get(d.id)! - 40));
  const fairOneLineW = fairPriceCents != null ? textW("New customers pay ", TITLE) + textW(euros(fairPriceCents), TITLE, true) : 0;
  const fairTwoLines = AXIS_X + 24 + fairOneLineW > firstPersonX;
  if (fairPriceCents != null && fairY != null) {
    labelBoxes.push(fairTwoLines
      ? { x0: AXIS_X + 24, x1: AXIS_X + 24 + Math.max(textW("New customers pay", BODY), textW(euros(fairPriceCents), TITLE, true)), y0: fairY - TITLE - BODY * 1.2, y1: fairY + 6 }
      : { x0: AXIS_X + 24, x1: AXIS_X + 24 + fairOneLineW, y0: fairY - TITLE, y1: fairY + 6 });
  }

  const gapDot0 = gap ? ordered.find((d) => d.id === gap.dotId) ?? null : null;
  const parkX = (gapDot0 && xById.get(gapDot0.id)) ?? (xs.length ? Math.min(LAST_COL, xs[xs.length - 1] + 260) : (FIRST_COL + LAST_COL) / 2);
  const gapDot = gap ? ordered.find((d) => d.id === gap.dotId) ?? null : null;
  const gapX = gapDot ? xFor(gapDot.id) : null;
  // Gap caption: the first spot that touches no dot, label or price (right of the red line first, then left).
  const capSizes = gap ? { w: Math.max(textW(euros(gap.monthlyGapCents, { trim: true }) + " a month", BODY, true), textW(`${euros(gap.totalGapCents, { whole: true })} over ${gap.months} months`, META, true)) + 8, h: BODY + 1.4 * META + 6 } : { w: 0, h: 0 };
  const cap = (() => {
    if (!gap || !gapDot || gapX === null) return { x: 0, y: 0, right: true };
    const topY = yFor(gapDot.priceCents), rungY = yFor(gap.fairPriceCents);
    const obstacles: Box[] = [...labelBoxes];
    for (const d of ordered) {
      if (!shown(d)) continue;
      const x = xById.get(d.id)!, y = yFor(d.priceCents), r = d.id === gapDot.id ? 22 : 32;
      obstacles.push({ x0: x - r, x1: x + r, y0: y - r, y1: y + r });
    }
    obstacles.push({ x0: gapX + 30, x1: gapX + 30 + textW(euros(gapDot.priceCents), BODY, true), y0: topY + 9 - BODY, y1: topY + 13 }); // its own price
    obstacles.push({ x0: FIRST_COL - 40, x1: gapX, y0: rungY - 4, y1: rungY + 4 }); // the dashed rung
    const at = (maxX: number) => placeCaption({ gapX, topY, rungY, w: capSizes.w, h: capSizes.h, ascent: BODY, minX: AXIS_X + 10, maxX, obstacles });
    const hits = (c: { x: number; y: number; right: boolean }) => { const b: Box = { x0: c.right ? c.x : c.x - capSizes.w, x1: c.right ? c.x + capSizes.w : c.x, y0: c.y - BODY, y1: c.y - BODY + capSizes.h }; return obstacles.some((o) => overlap(b, o)); };
    // Squeezed against the right edge, every clean spot is refused and the least-bad one can land on a name label (a
    // 1280 wall, gap over €10): the card has padding to spare, so let the right-hand spot run past the SVG a little.
    const first = at(LADDER_W - 8);
    return hits(first) ? [at(LADDER_W + 14), first].find((c) => !hits(c)) ?? first : first;
  })();
  const capRight = cap.right;

  return (
    <svg width={LADDER_W} height={LADDER_H} viewBox={`0 0 ${LADDER_W} ${LADDER_H}`} className="block" style={{ overflow: "visible" }} role="img" aria-label="Price ladder, euros per month">
      {/* rungs */}
      {ticks.map((c) => (
        <g key={c}>
          <line x1={AXIS_X - 8} x2={AXIS_X + 8} y1={yFor(c)} y2={yFor(c)} stroke="var(--text-3)" strokeWidth={2} />
          <text x={AXIS_X - 18} y={yFor(c) + 9} textAnchor="end" fill="var(--text-2)" style={{ fontSize: "var(--wall-meta)", fontFamily: "var(--font-figure)" }}>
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
            <tspan fill="var(--you)" style={{ fontSize: "var(--wall-body)" }}>{euros(gap.monthlyGapCents, { trim: true })} a month</tspan>
            <tspan x={cap.x} dy="1.4em" fill="var(--you)" style={{ fontSize: "var(--wall-meta)" }}>
              {euros(gap.totalGapCents, { whole: true })} over {gap.months} months
            </tspan>
          </text>
        </g>
      )}

      {/* the price new customers pay, written on its rung */}
      {fairPriceCents != null && (
        fairTwoLines ? (
          <text x={AXIS_X + 24} y={fairY ?? 0} fill="var(--web)" pointerEvents="none" style={{ fontFamily: "var(--font-text)" }}>
            <tspan x={AXIS_X + 24} dy={-TITLE * 1.1} style={{ fontSize: "var(--wall-body)" }}>New customers pay</tspan>
            <tspan x={AXIS_X + 24} dy={TITLE * 1.1} style={{ fontSize: "var(--wall-title)", fontFamily: "var(--font-figure)" }}>{euros(fairPriceCents)}</tspan>
          </text>
        ) : (
          <text x={AXIS_X + 24} y={fairY ?? 0} fill="var(--web)" pointerEvents="none" style={{ fontSize: "var(--wall-title)", fontFamily: "var(--font-text)" }}>
            New customers pay <tspan style={{ fontFamily: "var(--font-figure)" }}>{euros(fairPriceCents)}</tspan>
          </text>
        )
      )}

      {/* dots */}
      {ordered.map((d) => {
        if (!shown(d)) return null;
        const x = xFor(d.id)!;
        const y = yFor(d.priceCents);
        const tappable = Boolean(onSelect && (d.sourceId || d.winId || d.participantId));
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
            {selectedId === d.id && <circle cx={x} cy={y} r={d.kind === "win" ? 40 : d.kind === "you" ? 31 : isLive(d) ? 34 : 26} fill="none" stroke="var(--scan)" strokeWidth={3} />}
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
            {ownWinLabel.has(d.id) && (
              <text x={x + 46} y={y + 9} fill="var(--win)" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }}>
                <tspan x={x + 46}>{ownWinLabel.get(d.id)![0]}</tspan>
                {ownWinLabel.get(d.id)![1] && <tspan x={x + 46} dy="1.25em" fill="var(--text-2)">{ownWinLabel.get(d.id)![1]}</tspan>}
              </text>
            )}
            {labelOf.has(d.id) && (
              <text textAnchor="middle" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }}>
                {labelOf.get(d.id)!.lines.map((l, i) => (
                  <tspan key={i} x={x} y={labelOf.get(d.id)!.y + i * LH} fill={l.c} style={l.mono ? { fontFamily: "var(--font-figure)" } : undefined}>{l.t}</tspan>
                ))}
              </text>
            )}
          </g>
        );
      })}

      {/* folded wins: one gold dot for every win that has no column of its own */}
      {fold && (
        <g aria-label={`${fold.n} more wins`}>
          <circle cx={fold.x} cy={yFor(fold.priceCents)} r={28} fill="none" stroke="var(--win)" strokeWidth={3} />
          <circle cx={fold.x} cy={yFor(fold.priceCents)} r={18} fill="var(--win)" />
          <text x={fold.x} y={yFor(fold.priceCents) + 54} textAnchor="middle" fill="var(--win)" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }}>+{fold.n} more wins</text>
        </g>
      )}

      {/* red dots at the same price share one name label above the group */}
      {groupLabels.map((l) => (
        <text key={l.key} x={l.x} y={l.y} textAnchor="middle" fill="var(--you)" style={{ fontFamily: "var(--font-text)", fontSize: "var(--wall-meta)" }}>
          {l.text}
        </text>
      ))}

      {readNote && (
        <g pointerEvents="none">
          <circle cx={AXIS_X + 10} cy={META * 0.9} r={8} fill="none" stroke="var(--web)" strokeWidth={3} />
          <text x={AXIS_X + 28} y={META * 0.9 + META * 0.35} fill="var(--text-2)" style={{ fontSize: "var(--wall-meta)", fontFamily: "var(--font-text)" }}>
            {readNote}
          </text>
        </g>
      )}
      {emptyHint && (
        <text x={parkX} y={TOP + 30} textAnchor="middle" fill="var(--text-2)" pointerEvents="none" style={{ fontSize: "var(--wall-body)", fontFamily: "var(--font-text)" }}>
          {emptyHint}
        </text>
      )}
      {children?.({ yFor, xFor, parkX, parkY: Math.max(24, TOP - 84) })}
    </svg>
  );
}

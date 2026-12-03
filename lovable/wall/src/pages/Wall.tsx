import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Claw from "@/components/wall/Claw";
import Counters from "@/components/wall/Counters";
import Feed, { hhmmss, type FeedLine } from "@/components/wall/Feed";
import Ladder, { type GapInfo } from "@/components/wall/Ladder";
import { euros } from "@/components/wall/ladderLayout";
import LiveCheck from "@/components/wall/LiveCheck";
import QrRail from "@/components/wall/QrRail";
import ShowYourWork from "@/components/wall/ShowYourWork";
import { useRoomState } from "@/components/wall/useRoomState";
import { getEvidence } from "@/lib/api";
import type { Dot, PriceSource, RoomState } from "@/lib/types";

// The projector wall /wall/:roomId. Counters on top, the price ladder left, the rail (Check live, QR) right,
// the feed + sponsor proofs at the bottom. Polls the room every second; never blank when the network drops.
// THE CLAW runs once for each win.verified that arrives while the wall is open (never on reload).
// Rehearsal: ?claw=replay plays the latest win once on load; the "c" key replays it. Esc closes show-your-work.

const OPERATOR: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };
const SEEN_KEY = (roomId: string) => `clawback:claw-seen:${roomId}`;

function newestGap(state: RoomState): GapInfo | null {
  const you = state.dots.filter((d) => d.kind === "you" && d.participantId);
  const newest = [...state.participants].sort((a, b) => b.joinedAt.localeCompare(a.joinedAt)).find((p) => you.some((d) => d.participantId === p.id));
  if (!newest) return null;
  const dot = you.find((d) => d.participantId === newest.id)!;
  return { dotId: dot.id, fairPriceCents: newest.gap.newCustomerPriceCents, monthlyGapCents: newest.gap.monthlyGapCents, totalGapCents: newest.gap.totalGapCents, months: newest.gap.months };
}

interface ClawRun { key: number; dotId: string; grabCents: number; dropCents: number; savedCents: number; who: string }

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Wall() {
  const { roomId = "rehearsal" } = useParams();
  const [params] = useSearchParams();
  const replay = params.get("claw") === "replay";
  const { state, status, lostAt } = useRoomState(roomId);
  const [selected, setSelected] = useState<Dot | null>(null);
  const [sources, setSources] = useState<PriceSource[]>([]);
  const [claw, setClaw] = useState<ClawRun | null>(null);
  const [banner, setBanner] = useState<ClawRun | null>(null);
  // The gold banner outlives the claw (3.4 s) so the room can read it: 6.5 s from the grab.
  const bannerTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (!claw) return;
    setBanner(claw);
    clearTimeout(bannerTimer.current);
    bannerTimer.current = setTimeout(() => setBanner(null), 6500);
  }, [claw]);
  useEffect(() => () => clearTimeout(bannerTimer.current), []);
  const seen = useRef<Set<string> | null>(null);
  const runKey = useRef(0);
  
  const planKey = state?.plan?.planKey ?? null;
  useEffect(() => {
    if (!planKey) return;
    let off = false;
    getEvidence(planKey).then((j) => !off && j.sources && setSources(j.sources)).catch(() => {});
    return () => {
      off = true;
    };
  }, [planKey]);

  const startClaw = useCallback((s: RoomState) => {
    const winEv = [...s.events].reverse().find((e) => e.type === "win.verified");
    const winner = winEv?.participantId ?? null;
    const winDot =
      (winner && s.dots.find((d) => d.kind === "win" && d.participantId === winner)) ||
      [...s.dots].reverse().find((d) => d.kind === "win" && !d.participantId) ||
      [...s.dots].reverse().find((d) => d.kind === "win");
    // A participant's own win: grab their red dot at what they pay; anyone else's: at the plan's list price.
    const owner = winDot?.participantId ? s.participants.find((p) => p.id === winDot.participantId) : null;
    const grab = owner?.youPayCents ?? s.plan?.listPriceCents ?? null;
    if (!winDot || grab == null || grab <= winDot.priceCents || reducedMotion()) return;
    runKey.current += 1;
    setClaw({ key: runKey.current, dotId: winDot.id, grabCents: grab, dropCents: winDot.priceCents, savedCents: grab - winDot.priceCents, who: owner?.label ?? winDot.label.split(" (")[0] });
  }, []);

  // Detect win.verified events that arrive while the wall is open.
  useEffect(() => {
    if (!state) return;
    const wins = state.events.filter((e) => e.type === "win.verified");
    if (seen.current === null) {
      let stored: string[] = [];
      try {
        stored = JSON.parse(sessionStorage.getItem(SEEN_KEY(roomId)) ?? "[]");
      } catch {
        /* private mode */
      }
      seen.current = new Set([...stored, ...wins.map((e) => e.id)]);
      if (replay && wins.length) startClaw(state);
    } else {
      const fresh = wins.filter((e) => !seen.current!.has(e.id));
      if (fresh.length) {
        fresh.forEach((e) => seen.current!.add(e.id));
        startClaw(state);
      }
    }
    try {
      sessionStorage.setItem(SEEN_KEY(roomId), JSON.stringify([...seen.current]));
    } catch {
      /* private mode */
    }
  }, [state, roomId, replay, startClaw]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
      if ((e.key === "c" || e.key === "C") && state) startClaw(state);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, startClaw]);

  const liveRead = useMemo(() => {
    const e = state ? [...state.events].reverse().find((x) => x.type === "evidence.live" && x.keenable?.mode === "LIVE") : undefined;
    return e?.keenable ? { host: e.keenable.host, latencyMs: e.keenable.latencyMs } : null;
  }, [state]);
  const compact = (state?.participants.length ?? 0) > 0 && !selected;
  const gap = state ? newestGap(state) : null;
  const hidden = useMemo(() => new Set(claw ? [claw.dotId] : []), [claw]);
  const operatorOwn = useMemo(() => new Set(sources.filter((s) => s.isOperatorOwn).map((s) => s.id)), [sources]);
  const hero = useMemo(() => {
    const p = state && gap ? state.participants.find((x) => state.dots.some((d) => d.id === gap.dotId && d.participantId === x.id)) : null;
    return p ? { pay: p.youPayCents, fair: p.gap.newCustomerPriceCents, month: p.gap.monthlyGapCents, total: p.gap.totalGapCents, months: p.gap.months } : null;
  }, [state, gap]);

  if (status === "missing" && !state) {
    return (
      <main className="grid h-screen w-screen place-items-center" style={{ padding: "3vw" }}>
        <div className="glass text-center" style={{ padding: "3vw 4vw" }}>
          <h1 style={{ fontSize: "var(--wall-title)", lineHeight: 1.15, fontWeight: 600 }}>This room doesn&rsquo;t exist.</h1>
          <p style={{ fontSize: "var(--wall-body)", color: "var(--text-2)", marginTop: "1vh" }}>Rooms are demo and rehearsal.</p>
        </div>
      </main>
    );
  }

  const maxLines = 3;
  let feedLines: FeedLine[];
  if (!state) feedLines = [{ key: "s", at: null, text: status === "error" ? `Can't reach room ${roomId}. Retrying every second` : `Connecting to room ${roomId}` }];
  else if (state.events.length > 0) {
    // A run of live Keenable reads (every Check live adds one) collapses to its newest, so CREEM lines stay on screen.
    const collapsed = state.events.filter((e, i, a) => !(e.type === "evidence.live" && a[i + 1]?.type === "evidence.live"));
    feedLines = collapsed.slice(-maxLines).map((e) => ({ key: e.id, at: e.at, text: e.text, event: e }));
  }
  else feedLines = [{ key: "s", at: state.serverTime ?? null, text: "Waiting for the first phone" }];
  if (status === "stale" && lostAt) feedLines = [...feedLines.slice(1 - maxLines), { key: "lost", at: lostAt, text: `Lost the room at ${hhmmss(lostAt)}. Retrying every second` }];

  let emptyHint: string | null = null;
  if (state && !state.plan) emptyHint = "The ladder shows the first person's plan. Scan to start.";
  else if (state && state.participants.length === 0) emptyHint = "Scan the code. Your price lands here.";

  const planName = state?.plan ? `${OPERATOR[state.plan.operatorId] ?? state.plan.operatorId} ${state.plan.planName}` : null;

  return (
    <main
      className="grid h-screen w-screen overflow-hidden"
      style={{ padding: "1.6vw 2vw", gap: "1.1vw", gridTemplateRows: "auto minmax(0, 1fr) auto" }}
    >
      <section style={{ height: "clamp(110px, 17vh, 240px)" }}>
        <Counters counters={state ? state.counters : null} clawing={claw !== null} />
      </section>

      <section className="grid min-h-0 gap-[1.1vw]" style={{ gridTemplateColumns: compact ? "minmax(0, 70fr) minmax(0, 30fr)" : "minmax(0, 64fr) minmax(0, 36fr)", transition: "grid-template-columns 600ms var(--ease-out)" }}>
        <div className="glass relative min-h-0 min-w-0" style={{ padding: "1.2vw 1.4vw 0.6vw 0.6vw" }}>
          {status === "stale" && lostAt && (
            <div className="absolute left-1/2 top-3 z-10 -translate-x-1/2 whitespace-nowrap" role="status" style={{ fontSize: "var(--wall-meta)", background: "rgb(16 17 19 / 0.85)", border: "1px solid var(--glass-edge)", borderRadius: 999, padding: "0.25em 1em", color: "var(--text)" }}>
              Lost the room at {hhmmss(lostAt)}. Retrying every second
            </div>
          )}
          {state ? (
            <Ladder
              dots={state.dots}
              domainExtraCents={[...(claw ? [claw.grabCents] : []), ...(state.plan?.listPriceCents != null ? [state.plan.listPriceCents] : [])]}
              operatorOwnSourceIds={operatorOwn}
              liveRead={liveRead}
              gap={gap}
              emptyHint={emptyHint}
              hiddenDotIds={hidden}
              selectedId={selected?.id ?? null}
              onSelect={(d) => setSelected((s) => (s?.id === d.id ? null : d))}
            >
              {({ yFor, xFor }) => {
                if (!claw) return null;
                const x = xFor(claw.dotId);
                if (x === null) return null;
                return <Claw key={claw.key} x={x} grabY={yFor(claw.grabCents)} dropY={yFor(claw.dropCents)} onDone={() => setClaw(null)} />;
              }}
            </Ladder>
          ) : (
            <div className="grid h-full place-items-center" style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>
              {status === "error" ? `Can't reach room ${roomId}. Retrying every second` : `Connecting to room ${roomId}…`}
            </div>
          )}
          {banner && (
            <div key={banner.key} className="claw-banner pointer-events-none absolute inset-x-0 top-[8%] z-20 flex justify-center">
              <div className="text-center" style={{ padding: "0.8vw 2.4vw", background: "rgb(22 23 26 / 0.96)", border: "2px solid var(--win)", borderRadius: "var(--radius-sheet)", boxShadow: "0 0 0 6px rgb(255 196 87 / 0.18), 0 24px 60px rgb(0 0 0 / 0.6)" }}>
                <div style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>{banner.who}: verified win</div>
                <div className="font-figure" style={{ fontSize: "var(--wall-figure)", lineHeight: 1.05, color: "var(--win)" }}>
                  {euros(banner.savedCents, { trim: true })}<span style={{ fontSize: "var(--wall-title)" }}> a month clawed back</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="glass flex min-h-0 min-w-0 flex-col gap-[0.8vw] overflow-hidden" style={{ padding: "1.2vw 1.4vw" }}>
          {selected && state ? (
            <ShowYourWork key={selected.id} dot={selected} state={state} sources={sources} onClose={() => setSelected(null)} />
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span style={{ fontSize: "var(--wall-body)", fontWeight: 700, letterSpacing: "-0.01em" }}>Clawback</span>
                <span style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>room {roomId}</span>
              </div>
              {planName && <div style={{ fontSize: "var(--wall-body)", lineHeight: 1.15, fontWeight: 600 }}>{planName}</div>}
              {hero && (
                <div style={{ fontSize: "var(--wall-meta)", lineHeight: 1.3, color: "var(--text-2)" }}>
                  <span className="font-figure" style={{ color: "var(--you)" }}>{euros(hero.pay)}</span> vs <span className="font-figure" style={{ color: "var(--text)" }}>{euros(hero.fair)}</span> for new customers
                  <br />
                  <span style={{ color: "var(--you)" }}>{euros(hero.month, { trim: true })}/month · {euros(hero.total, { whole: true })} per {hero.months} months</span>
                </div>
              )}
              {planKey && <LiveCheck key={planKey} roomId={roomId} planKey={planKey} autoRun={(state?.participants.length ?? 0) > 0} />}
              <QrRail roomId={roomId} compact={compact} />
            </>
          )}
        </aside>
      </section>

      <section style={{ height: "clamp(96px, 16vh, 200px)" }}>
        <Feed live={status === "ok"} lines={feedLines} events={state?.events ?? []} />
      </section>
    </main>
  );
}

"use client";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dot, PriceSource, RoomState } from "@/contracts/types";
import type { BreadthItem } from "@/lib/more/breadth";
import Breadth from "./Breadth";
import Claw, { ClawParked } from "./Claw";
import Counters from "./Counters";
import Feed, { hhmmss, type FeedLine } from "./Feed";
import Ladder, { type GapInfo } from "./Ladder";
import LiveCheck from "./LiveCheck";
import ShowYourWork from "./ShowYourWork";
import { useRoomState } from "./useRoomState";

// The projector wall (DESIGN.md, Screen 1): counters band on top, ladder left (64%), rail right (36%),
// the last four feed lines at the bottom. Watched, not used: only the presenter taps a dot for show-your-work.
// THE CLAW runs once for each win.verified that arrives while the wall is open (never on reload).
// Rehearsal: ?claw=replay plays the latest win once on load; the "c" key replays it.

const OPERATOR: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };
const SEEN_KEY = (roomId: string) => `clawback:claw-seen:${roomId}`;

function newestGap(state: RoomState): GapInfo | null {
  const you = state.dots.filter((d) => d.kind === "you" && d.participantId);
  const newest = [...state.participants].sort((a, b) => b.joinedAt.localeCompare(a.joinedAt)).find((p) => you.some((d) => d.participantId === p.id));
  if (!newest) return null;
  const dot = you.find((d) => d.participantId === newest.id)!;
  return {
    dotId: dot.id,
    fairPriceCents: newest.gap.newCustomerPriceCents,
    monthlyGapCents: newest.gap.monthlyGapCents,
    totalGapCents: newest.gap.totalGapCents,
    months: newest.gap.months,
  };
}

interface ClawRun {
  key: number;
  dotId: string;
  grabCents: number;
  dropCents: number;
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function Wall({ roomId, fixture, replay = false, breadth = [] }: { roomId: string; fixture: string | null; replay?: boolean; breadth?: BreadthItem[] }) {
  const { state, status, lostAt } = useRoomState(roomId, fixture);
  const [selected, setSelected] = useState<Dot | null>(null);
  const [sources, setSources] = useState<PriceSource[]>([]);
  const [claw, setClaw] = useState<ClawRun | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const runKey = useRef(0);

  const planKey = state?.plan?.planKey ?? null;
  useEffect(() => {
    if (!planKey) return;
    let off = false;
    fetch(`/api/evidence?planKey=${encodeURIComponent(planKey)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && j?.sources && setSources(j.sources))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [planKey]);

  const startClaw = useCallback((s: RoomState) => {
    // The newest win.verified names its owner (participantId) if a person in the room won; else it's a teammate's win.
    const winner = [...s.events].reverse().find((e) => e.type === "win.verified")?.participantId ?? null;
    const winDot = (winner && s.dots.find((d) => d.kind === "win" && d.participantId === winner))
      || [...s.dots].reverse().find((d) => d.kind === "win" && !d.participantId)
      || [...s.dots].reverse().find((d) => d.kind === "win");
    // A participant's own win: grab their red dot at what they pay; anyone else's: at the plan's list price.
    const owner = winDot?.participantId ? s.participants.find((p) => p.id === winDot.participantId) : null;
    const grab = owner?.youPayCents ?? s.plan?.listPriceCents ?? null;
    if (!winDot || grab == null || grab <= winDot.priceCents || reducedMotion()) return;
    runKey.current += 1;
    setClaw({ key: runKey.current, dotId: winDot.id, grabCents: grab, dropCents: winDot.priceCents });
  }, []);

  // Detect win.verified events that arrive while the wall is open.
  useEffect(() => {
    if (!state) return;
    const wins = state.events.filter((e) => e.type === "win.verified");
    if (seen.current === null) {
      // First poll: everything already in the room is history (and so is anything this tab already clawed).
      let stored: string[] = [];
      try {
        stored = JSON.parse(sessionStorage.getItem(SEEN_KEY(roomId)) ?? "[]");
      } catch {}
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
    } catch {}
  }, [state, roomId, replay, startClaw]);

  // Presenter keys: Esc closes show-your-work, "c" replays the latest claw.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
      if ((e.key === "c" || e.key === "C") && state) startClaw(state);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, startClaw]);

  // The newest Keenable read that really was live: its dot on the ladder gets a cyan ring and "live 0.5 s".
  const liveRead = useMemo(() => {
    const e = state ? [...state.events].reverse().find((x) => x.type === "evidence.live" && x.keenable?.mode === "LIVE") : undefined;
    return e?.keenable ? { host: e.keenable.host, latencyMs: e.keenable.latencyMs } : null;
  }, [state]);
  // Once someone has joined, the QR has done its first job: the rail narrows and the ladder gets the width.
  // The QR stays big enough for the next judge to scan; show-your-work gets the full rail back.
  const compact = (state?.participants.length ?? 0) > 0 && !selected;
  // One column grid for the whole wall: the counters band lines up with the ladder | rail split below it.
  const columns = compact ? "minmax(0, 76fr) minmax(0, 24fr)" : "minmax(0, 64fr) minmax(0, 36fr)";
  const gap = state ? newestGap(state) : null;
  const joinUrl = `/join?room=${encodeURIComponent(roomId)}`;
  // The QR must open on a phone: NEXT_PUBLIC_BASE_URL (the deployed URL) beats this tab's origin.
  const [origin, setOrigin] = useState<string | null>(null);
  useEffect(() => setOrigin((process.env.NEXT_PUBLIC_BASE_URL || window.location.origin).replace(/\/$/, "")), []);
  const shortUrl = origin ? `${origin.replace(/^https?:\/\//, "")}${joinUrl}` : joinUrl;
  const hidden = useMemo(() => new Set(claw ? [claw.dotId] : []), [claw]);
  // Dates on the ladder: the read date once in the legend, a page's own date under its ring only when it differs.
  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/Helsinki" }) : null);
  const dayY = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Helsinki" }) : null);
  const pageDates = useMemo(() => new Map(sources.map((s) => {
    const page = s.publishedAt && day(s.publishedAt) !== day(s.fetchedAt) ? `page dated ${new Date(s.publishedAt).getFullYear() !== new Date(s.fetchedAt).getFullYear() ? dayY(s.publishedAt) : day(s.publishedAt)}` : null;
    return [s.id, page] as const;
  })), [sources]);
  const readDays = [...new Set(sources.map((s) => day(s.fetchedAt)))];
  const readNote = readDays.length ? `Web prices, read ${readDays.join(" and ")} by Keenable` : null;
  // The price new customers pay today: the cheapest web price two or more sources agree on. None proven → no line.
  const newCustomerCents = useMemo(() => {
    const seen = new Map<number, number>();
    for (const d of state?.dots ?? []) if (d.kind === "web" && d.priceCents > 0) seen.set(d.priceCents, (seen.get(d.priceCents) ?? 0) + 1);
    const agreed = [...seen].filter(([, n]) => n >= 2).map(([c]) => c);
    return agreed.length ? Math.min(...agreed) : null;
  }, [state?.dots]);
  // "New customers pay …" on the ladder: the newest gap's price, else the web price two or more pages agree on.
  const fairPriceCents = gap?.fairPriceCents ?? newCustomerCents;
  const operatorOwn = useMemo(() => new Set(sources.filter((s) => s.isOperatorOwn).map((s) => s.id)), [sources]);

  if (status === "missing" && !state) {
    return (
      <main className="grid h-screen w-screen place-items-center" style={{ background: "var(--ink)", padding: "3vw" }}>
        <div className="text-center">
          <h1 style={{ fontSize: "var(--wall-title)", lineHeight: 1.15, color: "var(--text)" }}>This room doesn&rsquo;t exist.</h1>
          <p style={{ fontSize: "var(--wall-body)", color: "var(--text-2)", marginTop: "1vh" }}>Room “{roomId}” was not found. Check the link.</p>
        </div>
      </main>
    );
  }

  const fixtureTag = fixture ? `FIXTURE ${fixture}` : null;
  let feedLines: FeedLine[];
  if (!state) feedLines = [{ key: "s", at: null, text: status === "error" ? `Can't reach room ${roomId}. Retrying every second` : `Connecting to room ${roomId}`, tag: fixtureTag }];
  else if (status === "stale" && lostAt) feedLines = [{ key: "s", at: lostAt, text: `Lost the room at ${hhmmss(lostAt)}. Retrying every second`, tag: fixtureTag }];
  else if (state.events.length > 0) {
    feedLines = state.events.slice(-1).map((e, i, a) => ({
      key: e.id,
      at: e.at,
      // A busy room repeats the same Keenable line: say it once with ×N.
      text: ((n) => (n > 1 ? `${e.text} ×${n}` : e.text))(state.events.filter((x) => x.text === e.text).length),
      tag: e.creem ? `CREEM ${e.creem.id.slice(0, 10)}…` : e.type === "mustkeep.applied" ? "MUST-KEEP" : e.type === "evidence.live" && e.keenable?.mode === "LIVE" ? "KEENABLE LIVE" : i === a.length - 1 ? fixtureTag : null,
    }));
  } else feedLines = [{ key: "s", at: state.serverTime ?? null, text: "Waiting for the first phone", tag: fixtureTag }];

  let emptyHint: string | null = null;
  if (state && !state.plan) emptyHint = "The ladder shows the first person's plan. Scan to start.";
  else if (state && state.participants.length === 0) emptyHint = "Your price lands here.";

  return (
    <main
      className="grid h-screen w-screen overflow-hidden"
      style={{ background: "var(--ink)", padding: "3vw", gap: "2vw", gridTemplateColumns: columns, transition: "grid-template-columns 600ms var(--ease-out)", gridTemplateRows: "19fr 60fr auto" }}

    >
      <section className="col-span-2 self-end">
        <Counters counters={state ? state.counters : null} clawing={claw !== null} empty={(state?.participants.length ?? 0) === 0} columns={columns} />
      </section>

      <section className="relative min-h-0">
        {state && (
          <Ladder
            dots={state.dots}
            // the plan's list price stays on the axis, so the scale doesn't jump when a rescued red dot turns gold
            domainExtraCents={[...(claw ? [claw.grabCents] : []), ...(state?.plan?.listPriceCents != null ? [state.plan.listPriceCents] : [])]}
            operatorOwnSourceIds={operatorOwn}
            liveRead={liveRead}
            gap={gap}
            fairPriceCents={fairPriceCents}
            pageDates={pageDates}
            readNote={readNote}
            emptyHint={emptyHint}
            hiddenDotIds={hidden}
            selectedId={selected?.id ?? null}
            onSelect={(d) => setSelected((s) => (s?.id === d.id ? null : d))}
          >
            {({ yFor, xFor, parkX, parkY }) => {
              if (!claw) return <ClawParked x={parkX} y={parkY} />;
              const x = xFor(claw.dotId);
              if (x === null) return null;
              return <Claw key={claw.key} x={x} grabY={yFor(claw.grabCents)} dropY={yFor(claw.dropCents)} onDone={() => setClaw(null)} />;
            }}
          </Ladder>
        )}
      </section>

      <aside className="flex min-h-0 flex-col gap-4 overflow-hidden">
        {/* Wordmark, plan and the QR stay put; a tapped dot's proof opens between them. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2" style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>Clawback{planKey && <LiveCheck key={planKey} roomId={roomId} planKey={planKey} autoRun={(state?.participants.length ?? 0) > 0 && !state?.events.some((e) => e.type === "evidence.live")} />}</div>
        {!selected && (
          <p style={{ fontSize: compact ? "var(--wall-body)" : "var(--wall-title)", lineHeight: 1.15, color: "var(--text)", fontWeight: 500 }}>
            Your operator sells your exact plan cheaper. Claw it back.
          </p>
        )}
        <h1 style={{ fontSize: "var(--wall-body)", lineHeight: 1.15, color: selected ? "var(--text)" : "var(--text-2)" }}>
          {state?.plan ? `${OPERATOR[state.plan.operatorId] ?? state.plan.operatorId} ${state.plan.planName}` : " "}
        </h1>
        {selected && state ? (
          <ShowYourWork key={selected.id} dot={selected} state={state} sources={sources} onClose={() => setSelected(null)} />
        ) : null}
        {/* The QR takes whatever height the rail has left (never pushing the address into the feed), up to its size cap. */}
        <div className={selected ? "mt-auto flex items-center gap-4" : "flex min-h-[18vh] flex-1 flex-col justify-end gap-3"}>
          <div className={selected ? "" : "min-h-0 flex-1"} style={{ width: selected ? "9vh" : undefined, flex: selected ? "none" : undefined, display: "flex", alignItems: "flex-end" }}>
            {origin && (
              <QRCodeSVG value={`${origin}${joinUrl}`} title={`Scan to open ${joinUrl}`} level="M" marginSize={2} fgColor="#000000" bgColor="#f2f2ee" style={selected ? { width: "100%", height: "auto", display: "block" } : { height: "100%", width: "auto", maxHeight: compact ? "22vh" : "25vh", maxWidth: "100%", display: "block" }} />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div style={{ fontSize: compact || selected ? "var(--wall-meta)" : "var(--wall-body)", color: "var(--text)" }}>{compact || selected ? "Scan to check your plan" : "Scan to join: check your plan"}</div>
            <div style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", lineHeight: 1.25, color: "var(--text-2)", overflowWrap: "anywhere" }}>{shortUrl.split("/join")[0]}<wbr />/join{shortUrl.split("/join")[1] ?? ""}</div>
          </div>
        </div>
      </aside>

      {/* The feed, then one quiet line of breadth: the same engine's figures on other prices (paused during the claw). */}
      <div className="col-span-2 flex min-h-0 min-w-0 flex-col" style={{ gap: "0.4vh" }}>
        <Feed live={status === "ok"} lines={feedLines} />
        <Breadth items={breadth} host={origin ? origin.replace(/^https?:\/\//, "") : null} paused={claw !== null} />
      </div>
    </main>
  );
}

"use client";
import { useMemo, useState } from "react";
import type { Dot, RoomEvent, RoomState } from "@/contracts/types";
import Counters from "./Counters";
import Ladder, { type GapInfo } from "./Ladder";
import { useRoomState } from "./useRoomState";

// The projector wall (DESIGN.md, Screen 1): counters band on top, ladder left (64%), rail right (36%),
// one feed line at the bottom. Watched, not used: only the presenter taps a dot for show-your-work.

const OPERATOR: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };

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

function hhmmss(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB", { hour12: false, timeZone: "Europe/Helsinki" });
}

export default function Wall({ roomId, fixture }: { roomId: string; fixture: string | null }) {
  const { state, status, lostAt } = useRoomState(roomId, fixture);
  const [selected, setSelected] = useState<Dot | null>(null);

  const operatorOwn = useMemo(() => new Set<string>(), []); // filled when evidence sources are loaded (show-your-work)
  const gap = state ? newestGap(state) : null;
  const last: RoomEvent | null = state?.events[state.events.length - 1] ?? null;
  const joinUrl = `/join?room=${encodeURIComponent(roomId)}`;

  let feed: string;
  if (!state) feed = `Connecting to room ${roomId}`;
  else if (status === "stale" && lostAt) feed = `Lost the room at ${hhmmss(lostAt)}. Retrying every second`;
  else if (last) feed = last.text;
  else feed = "Waiting for the first phone";

  let emptyHint: string | null = null;
  if (state && !state.plan) emptyHint = "The ladder shows the first person's plan. Scan to start.";
  else if (state && state.participants.length === 0) emptyHint = "Scan the code. Your price lands here.";

  return (
    <main
      className="grid h-screen w-screen overflow-hidden"
      style={{ background: "var(--ink)", padding: "3vw", gap: "2vw", gridTemplateColumns: "minmax(0, 64fr) minmax(0, 36fr)", gridTemplateRows: "22fr 66fr 8fr" }}
    >
      <section className="col-span-2 self-end">
        <Counters counters={state ? state.counters : null} />
      </section>

      <section className="relative min-h-0">
        {state && (
          <Ladder
            dots={state.dots}
            operatorOwnSourceIds={operatorOwn}
            gap={gap}
            emptyHint={emptyHint}
            selectedId={selected?.id ?? null}
            onSelect={(d) => setSelected((s) => (s?.id === d.id ? null : d))}
          />
        )}
      </section>

      <aside className="flex min-h-0 flex-col gap-4" onKeyDown={(e) => e.key === "Escape" && setSelected(null)}>
        <div style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>Clawback</div>
        <h1 style={{ fontSize: "var(--wall-title)", lineHeight: 1.15, color: "var(--text)" }}>
          {state?.plan ? `${OPERATOR[state.plan.operatorId] ?? state.plan.operatorId} ${state.plan.planName}` : " "}
        </h1>
        <div style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>€/month, sold today</div>
        <div className="mt-auto flex flex-col gap-3">
          <div
            aria-label={`QR code to ${joinUrl}`}
            className="flex items-center justify-center"
            style={{ width: "max(240px, 30%)", aspectRatio: "1", border: "1px solid var(--line)", borderRadius: "var(--radius-sheet)", color: "var(--text-3)", fontSize: "var(--wall-meta)" }}
          >
            QR
          </div>
          <div style={{ fontSize: "var(--wall-body)", color: "var(--text)" }}>Scan to check your plan</div>
          <div className="font-figure" style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>
            {joinUrl}
          </div>
        </div>
      </aside>

      <footer className="col-span-2 flex min-w-0 items-center gap-4" style={{ borderTop: "1px solid var(--line)" }}>
        <span aria-hidden style={{ width: 12, height: 12, borderRadius: 999, flex: "none", background: status === "ok" ? "var(--scan)" : "var(--text-3)" }} />
        <span className="font-figure" style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-3)", flex: "none" }}>
          {hhmmss(last?.at ?? state?.serverTime ?? null)}
        </span>
        <span className="truncate" style={{ fontSize: "var(--wall-body)", color: "var(--text)" }}>
          {feed}
        </span>
        {fixture && (
          <span className="ml-auto font-figure" style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-3)", flex: "none" }}>
            FIXTURE {fixture}
          </span>
        )}
      </footer>
    </main>
  );
}

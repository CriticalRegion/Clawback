"use client";
import { useEffect, useState } from "react";
import type { Dot, PayForward, PriceSource, RoomState, Win } from "@/contracts/types";
import { euros } from "./ladderLayout";

// Show-your-work (DESIGN.md, Screen 1): replaces the rail when the presenter taps a dot. The ladder stays.
// Web dot → the Keenable read with the verbatim page text. Gold seal → the written offer + the CREEM trail.
// Red dot → what they pay vs what DNA sells it for.

const OPERATOR: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };

function fmtDate(iso: string | null, withTime = false): string {
  if (!iso) return "not stated";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "not stated";
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Helsinki" });
  if (!withTime) return date;
  return `${date}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" })}`;
}
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" });

/** Verbatim page text, the number we use underlined 4px cyan (the whole quote if it has no number). */
function Quote({ text }: { text: string }) {
  const m = text.match(/\d+(?:[.,]\d+)?(?:\s?(?:€\/kk|€|Gt|GB|kk))?/);
  const u = { textDecoration: "underline", textDecorationColor: "var(--scan)", textDecorationThickness: 4, textUnderlineOffset: 8 } as const;
  return (
    <div style={{ background: "var(--surface)", borderRadius: "var(--radius-control)", padding: "0.7em 0.9em", fontSize: "var(--wall-body)", color: "var(--text)", lineHeight: 1.4 }}>
      {m && m.index !== undefined ? (
        <>
          {text.slice(0, m.index)}
          <span style={u}>{m[0]}</span>
          {text.slice(m.index + m[0].length)}
        </>
      ) : (
        <span style={u}>{text}</span>
      )}
    </div>
  );
}

const meta = { fontSize: "var(--wall-meta)", color: "var(--text-3)" } as const;
const body = { fontSize: "var(--wall-body)", color: "var(--text)" } as const;
const mono = { fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-2)" } as const;

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ border: "1px solid var(--line)", borderRadius: "var(--radius-chip)", padding: "0.05em 0.45em", fontFamily: "var(--font-figure)", fontSize: "0.85em", color: "var(--text)" }}>
      {children}
    </span>
  );
}

function WebPanel({ source, state }: { source: PriceSource | null; state: RoomState }) {
  if (!source) return <p style={body}>Loading the source…</p>;
  const live = [...state.events].reverse().find((e) => e.keenable?.mode === "LIVE" && e.keenable.host === source.host)?.keenable;
  const quotes = Object.values(source.verbatim).filter(Boolean) as string[];
  return (
    <>
      <div>
        <h2 style={{ fontSize: "var(--wall-title)", lineHeight: 1.15 }}>{source.host}</h2>
        {source.isOperatorOwn && <p style={{ ...body, color: "var(--text-2)" }}>{OPERATOR[source.operatorId] ?? source.operatorId}&apos;s own price page</p>}
      </div>
      {live ? (
        <p style={{ ...body, color: "var(--scan)" }}>Keenable {live.call}, live {(live.latencyMs / 1000).toFixed(1)} s</p>
      ) : source.mode === "LIVE" ? (
        <p style={{ ...body, color: "var(--scan)" }}>Keenable {source.keenableCall}, live {((source.latencyMs ?? 0) / 1000).toFixed(1)} s</p>
      ) : (
        <div className="flex flex-col gap-1">
          <p style={body}>
            Keenable {source.keenableCall}, <Chip>REPLAY {hhmm(source.fetchedAt)}</Chip>
          </p>
          {source.latencyMs != null && <p style={meta}>Read in {(source.latencyMs / 1000).toFixed(1)} s when cached</p>}
        </div>
      )}
      <div className="flex flex-col gap-1" style={{ ...body, color: "var(--text-2)" }}>
        <span>Published {fmtDate(source.publishedAt)}</span>
        <span>Read {fmtDate(source.fetchedAt, true)}</span>
      </div>
      <div className="flex flex-col gap-3">
        {quotes.map((q) => (
          <Quote key={q} text={q} />
        ))}
      </div>
      <p className="break-all" style={meta}>{source.url}</p>
    </>
  );
}

function WinPanel({ dot, state, win, payForward }: { dot: Dot; state: RoomState; win: Win | null; payForward: PayForward | null }) {
  const listCents = state.plan?.listPriceCents ?? null;
  const backCents = win?.savedCentsPerMonth ?? (listCents != null ? listCents - dot.priceCents : null);
  const ev = (t: string) => [...state.events].reverse().find((e) => e.type === t);
  const paid = ev("pack.paid");
  const checkout = ev("pack.checkout_created");
  const minted = ev("payforward.minted");
  const redeemed = ev("payforward.redeemed");
  const discountId = payForward?.creemDiscountId ?? minted?.creem?.id ?? null;
  // redeem_count only goes up: take the highest of CREEM's read-back and the room's events.
  const counts = [payForward?.redeemCount, redeemed?.creem?.redeemCount, minted?.creem?.redeemCount].filter((n): n is number => typeof n === "number");
  const redeemCount = counts.length ? Math.max(...counts) : null;
  const op = state.plan ? OPERATOR[state.plan.operatorId] ?? state.plan.operatorId : "the operator";
  const own = state.plan ? `${state.plan.operatorId}.fi` : null;
  return (
    <>
      <h2 style={{ fontSize: "var(--wall-title)", lineHeight: 1.15 }}>
        Verified win:{" "}
        <span style={{ fontFamily: "var(--font-figure)", color: "var(--win)" }}>{backCents != null ? euros(backCents) : "?"}</span> a month back
      </h2>
      {win ? (
        <div className="flex flex-col gap-2">
          <Quote text={win.evidence.text} />
          <p style={{ ...body, color: "var(--text-2)" }}>Written offer received {hhmm(win.evidence.receivedAt)}</p>
          {win.matchedSourceId && <p style={{ ...body, color: "var(--text-2)" }}>Matches {op}&apos;s own price, {own}</p>}
          {win.fake && <p style={body}>Scripted read: Claude was unavailable</p>}
        </div>
      ) : (
        <p style={{ ...body, color: "var(--text-2)" }}>{ev("win.verified")?.text ?? dot.label}</p>
      )}
      <div className="flex flex-col gap-2" style={{ borderTop: "1px solid var(--line)", paddingTop: "0.8em" }}>
        {paid?.creem?.signatureVerified && (
          <p style={{ ...body, color: "var(--scan)" }}>
            <svg aria-hidden viewBox="0 0 24 24" width="1em" height="1em" style={{ display: "inline", verticalAlign: "-0.15em", marginRight: "0.4em" }} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            Webhook signature verified
          </p>
        )}
        {checkout?.creem?.id && <p style={mono}>Checkout {checkout.creem.id}</p>}
        {discountId && <p style={mono}>Pay-forward discount {discountId}</p>}
        {redeemCount != null && (
          <p style={mono}>
            Redeemed {redeemCount} {redeemCount === 1 ? "time" : "times"}, read from {payForward?.redeemCountSource === "webhook_log" ? "our webhook log" : "CREEM"}
          </p>
        )}
      </div>
    </>
  );
}

function YouPanel({ dot, state }: { dot: Dot; state: RoomState }) {
  const p = state.participants.find((x) => x.id === dot.participantId);
  const op = state.plan ? OPERATOR[state.plan.operatorId] ?? state.plan.operatorId : "The operator";
  if (!p) return <p style={body}>{dot.label}</p>;
  const pack = p.state === "paid" || p.state === "won" ? "Proof pack paid, signature verified" : p.state === "checkout" ? "Proof pack at checkout" : "No proof pack yet";
  return (
    <>
      <h2 style={{ fontSize: "var(--wall-title)", lineHeight: 1.15 }}>
        {p.label} pays <span style={{ fontFamily: "var(--font-figure)", color: "var(--you)" }}>{euros(p.youPayCents)}</span>. {op} sells it for{" "}
        <span style={{ fontFamily: "var(--font-figure)" }}>{euros(p.gap.newCustomerPriceCents)}</span>.
      </h2>
      <p style={{ ...body, color: "var(--you)", fontFamily: "var(--font-figure)" }}>
        {euros(p.gap.totalGapCents, { whole: true })} over {p.gap.months} months
      </p>
      <p style={{ ...body, color: "var(--text-2)" }}>{pack}</p>
    </>
  );
}

export default function ShowYourWork({ dot, state, sources, onClose }: { dot: Dot; state: RoomState; sources: PriceSource[]; onClose: () => void }) {
  const [win, setWin] = useState<Win | null>(null);
  const [payForward, setPayForward] = useState<PayForward | null>(null);

  useEffect(() => {
    if (dot.kind !== "win" || !dot.winId) return;
    let off = false;
    fetch(`/api/wins/${encodeURIComponent(dot.winId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && setWin(j?.win ?? null))
      .catch(() => {});
    fetch(`/api/payforward/${encodeURIComponent(dot.winId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && setPayForward(j?.payForward ?? null))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [dot.kind, dot.winId]);

  return (
    <div className="flex min-h-0 flex-col gap-5 overflow-y-auto pr-2" style={{ animation: "syw-in var(--dur-fade) var(--ease-out) both" }}>
      <style>{"@keyframes syw-in{from{opacity:0}to{opacity:1}}"}</style>
      {dot.kind === "web" && <WebPanel source={sources.find((s) => s.id === dot.sourceId) ?? null} state={state} />}
      {dot.kind === "win" && <WinPanel dot={dot} state={state} win={win} payForward={payForward} />}
      {dot.kind === "you" && <YouPanel dot={dot} state={state} />}
      <button type="button" onClick={onClose} className="self-start" style={{ ...meta, textDecoration: "underline", textUnderlineOffset: 6 }}>
        Close (Esc)
      </button>
    </div>
  );
}

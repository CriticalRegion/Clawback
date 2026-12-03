import { useEffect, useState } from "react";
import { getPayForward, getWin } from "@/lib/api";
import type { Dot, PayForward, PlanTerms, PriceSource, RoomState, Win } from "@/lib/types";
import { euros } from "./ladderLayout";

// Show-your-work: replaces the rail when the presenter clicks a dot. The ladder stays.
// White dot → the Keenable read, the verbatim Finnish quote and its English gloss underneath.
// Gold dot → the written offer + the CREEM trail. Red dot → what they pay vs what new customers pay.

const OPERATOR: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };

function fmtDate(iso: string | null, withTime = false): string {
  if (!iso) return "not stated";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "not stated";
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return withTime ? `${date}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}` : date;
}
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });

/** Verbatim page text with the price underlined; the English gloss sits underneath. */
function Quote({ text: raw, english }: { text: string; english?: string }) {
  const text = raw.replace(/(\*\*|__)/g, "");
  const m = text.match(/€\s?\d+[.,]\d{2}|\d+[.,]\d{2}\s?€(?:\/kk)?/) ?? text.match(/\d+(?:[.,]\d+)?\s?(?:€\/kk|€|Gt|GB|kk)/) ?? text.match(/\d+(?:[.,]\d+)?/);
  const u = { textDecoration: "underline", textDecorationColor: "var(--scan)", textDecorationThickness: 3, textUnderlineOffset: 6 } as const;
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--radius-control)", padding: "0.6em 0.9em", fontSize: "var(--wall-body)", color: "var(--text)", lineHeight: 1.35 }}>
      <div lang="fi">
        {m && m.index !== undefined ? (
          <>
            {text.slice(0, m.index)}
            <span style={u}>{m[0]}</span>
            {text.slice(m.index + m[0].length)}
          </>
        ) : (
          text
        )}
      </div>
      {english && english.trim().toLowerCase() !== text.trim().toLowerCase() && (
        <div style={{ marginTop: "0.35em", fontSize: "var(--wall-meta)", color: "var(--text-2)" }}>In English: {english}</div>
      )}
    </div>
  );
}

const meta = { fontSize: "var(--wall-meta)", color: "var(--text-3)" } as const;
const body = { fontSize: "var(--wall-body)", color: "var(--text)" } as const;
const mono = { fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-2)" } as const;
const h2 = { fontSize: "var(--wall-title)", lineHeight: 1.15, fontWeight: 600 } as const;

function WebPanel({ source, state }: { source: PriceSource | null; state: RoomState }) {
  if (!source) return <p style={body}>Loading the source…</p>;
  const live = [...state.events].reverse().find((e) => e.keenable?.mode === "LIVE" && e.keenable.host === source.host)?.keenable;
  const ORDER: (keyof PlanTerms)[] = ["campaignPriceCents", "campaignMonths", "priceAfterCents", "bindingMonths", "euDataGb", "speedMbps"];
  const keys = (Object.keys(source.verbatim) as (keyof PlanTerms)[]).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  const seen = new Set<string>();
  const quotes = keys.flatMap((k) => {
    const q = source.verbatim[k];
    if (!q || seen.has(q)) return [];
    seen.add(q);
    return [{ q, en: source.english?.[k] }];
  });
  return (
    <>
      <div>
        <h2 style={h2}>{source.host}</h2>
        {source.isOperatorOwn && <p style={{ ...body, color: "var(--text-2)" }}>{OPERATOR[source.operatorId] ?? source.operatorId}&apos;s own price page</p>}
      </div>
      <p style={{ ...body, color: live || source.mode === "LIVE" ? "var(--scan)" : "var(--text)" }}>
        Read by Keenable {live?.call ?? source.keenableCall} · {live ? "LIVE" : source.mode}
        {live ? ` · ${live.latencyMs} ms` : source.latencyMs != null ? ` · ${source.latencyMs} ms` : ""}
        {!live && source.mode === "REPLAY" ? ` (cached ${hhmm(source.fetchedAt)})` : ""}
      </p>
      <div className="flex flex-col gap-1" style={{ ...meta, color: "var(--text-2)" }}>
        <span>Read {fmtDate(source.fetchedAt, true)}</span>
        <span>Page dated {fmtDate(source.publishedAt)}</span>
      </div>
      <div className="flex flex-col gap-3">
        {quotes.map(({ q, en }) => (
          <Quote key={q} text={q} english={en} />
        ))}
      </div>
      <p className="break-all" style={meta}>{source.url}</p>
    </>
  );
}

function WinPanel({ dot, state, win, payForward }: { dot: Dot; state: RoomState; win: Win | null; payForward: PayForward | null }) {
  const listCents = state.plan?.listPriceCents ?? null;
  const backCents = win?.savedCentsPerMonth ?? (listCents != null ? listCents - dot.priceCents : null);
  const winners = (t: string) => (dot.participantId ? [...state.events].reverse().find((e) => e.type === t && e.participantId === dot.participantId) : undefined);
  const paid = winners("pack.paid");
  const checkout = winners("pack.checkout_created");
  const op = state.plan ? OPERATOR[state.plan.operatorId] ?? state.plan.operatorId : "the operator";
  return (
    <>
      <h2 style={h2}>
        Verified win: <span className="font-figure" style={{ color: "var(--win)" }}>{backCents != null ? euros(backCents) : "?"}</span> a month back
      </h2>
      {win ? (
        <div className="flex flex-col gap-2">
          <Quote text={win.evidence.text} />
          <p style={{ ...meta, color: "var(--text-2)" }}>Written offer received {hhmm(win.evidence.receivedAt)}{win.matchedSourceId ? ` · matches ${op}'s own price` : ""}</p>
          {win.fake && <p style={meta}>Scripted read: Claude was unavailable</p>}
        </div>
      ) : (
        <p style={{ ...body, color: "var(--text-2)" }}>{[...state.events].reverse().find((e) => e.type === "win.verified")?.text ?? dot.label}</p>
      )}
      <div className="flex flex-col gap-2" style={{ borderTop: "1px solid var(--line)", paddingTop: "0.8em" }}>
        <p style={meta}>Payments by CREEM</p>
        {paid?.creem && <p style={{ ...mono, color: paid.creem.signatureVerified ? "var(--scan)" : "var(--text-2)" }}>Paid {paid.creem.id}{paid.creem.signatureVerified ? " · signature verified" : " · confirmed by CREEM"}</p>}
        {checkout?.creem?.id && <p style={mono}>Checkout {checkout.creem.id}</p>}
        {payForward && <p style={mono}>Pay-forward discount {payForward.creemDiscountId} · redeemed {payForward.redeemCount}×</p>}
      </div>
    </>
  );
}

function YouPanel({ dot, state }: { dot: Dot; state: RoomState }) {
  const p = state.participants.find((x) => x.id === dot.participantId);
  const op = state.plan ? OPERATOR[state.plan.operatorId] ?? state.plan.operatorId : "The operator";
  if (!p) return <p style={body}>{dot.label}</p>;
  const paidEv = [...state.events].reverse().find((e) => e.participantId === p.id && (e.type === "pack.paid" || e.type === "payforward.redeemed"));
  const how = paidEv?.type === "payforward.redeemed" ? "redeemed with a pay-forward code" : paidEv?.creem?.signatureVerified ? "signature verified" : "confirmed by CREEM";
  const pack = p.state === "paid" || p.state === "won" ? `Proof pack paid, ${how}` : p.state === "checkout" ? "Proof pack at checkout" : "No proof pack yet";
  return (
    <>
      <h2 style={h2}>
        {p.label} pays <span className="font-figure" style={{ color: "var(--you)" }}>{euros(p.youPayCents)}</span>. {op} sells it to new customers for{" "}
        <span className="font-figure">{euros(p.gap.newCustomerPriceCents)}</span>.
      </h2>
      <p className="font-figure" style={{ ...body, color: "var(--you)" }}>
        {euros(p.gap.monthlyGapCents, { trim: true })} a month · {euros(p.gap.totalGapCents, { whole: true })} over {p.gap.months} months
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
    getWin(dot.winId).then((j) => !off && setWin(j.win ?? null)).catch(() => {});
    getPayForward(dot.winId).then((j) => !off && setPayForward(j.payForward ?? null)).catch(() => {});
    return () => {
      off = true;
    };
  }, [dot.kind, dot.winId]);

  return (
    <div className="fade-in flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-2">
      <div className="flex items-center justify-between gap-3">
        <span style={{ ...meta, color: "var(--text-2)" }}>Show your work</span>
        <button type="button" onClick={onClose} style={{ ...meta, color: "var(--text)", border: "1px solid var(--glass-edge)", borderRadius: 999, padding: "0.2em 0.9em", background: "var(--glass)" }}>
          Close (Esc)
        </button>
      </div>
      {dot.kind === "web" && <WebPanel source={sources.find((s) => s.id === dot.sourceId) ?? null} state={state} />}
      {dot.kind === "win" && <WinPanel dot={dot} state={state} win={win} payForward={payForward} />}
      {dot.kind === "you" && <YouPanel dot={dot} state={state} />}
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import type { Dot, PayForward, PlanTerms, PriceSource, RoomState, Win } from "@/contracts/types";
import { pageDateIsOld } from "@/lib/evidence/dates";
import { UNTRANSLATED, glossClause } from "@/lib/evidence/english";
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

/** A verbatim quote, kept as written (markdown dropped). Only a price is underlined cyan (a quote with no price has
 *  no underline); the English line, labelled, comes from the evidence (PriceSource.english) or our fixed gloss list,
 *  and is left out when it would only repeat the quote or still has Finnish in it. */
function Quote({ text: raw, english: given, label = "Translation" }: { text: string; english?: string | null; label?: string }) {
  const text = raw.replace(/(\*\*|__)/g, "");
  const gloss = given ?? glossClause(text);
  const english = gloss && gloss.toLowerCase() !== text.trim().toLowerCase() && !UNTRANSLATED.test(gloss) ? gloss : null;
  const m = text.match(/€\s?\d+(?:[.,]\d{2})?|\d+[.,]\d{2}\s?(?:€(?:\/kk)?|euro\w*)/i);
  const u = { textDecoration: "underline", textDecorationColor: "var(--scan)", textDecorationThickness: 4, textUnderlineOffset: 8 } as const;
  return (
    <div style={{ background: "var(--surface)", borderRadius: "var(--radius-control)", padding: "0.4em 0.7em", fontSize: text.length > 70 ? "var(--wall-meta)" : "var(--wall-body)", color: "var(--text)", lineHeight: 1.35 }}>
      <p lang="fi">
        {m && m.index !== undefined ? (
          <>
            {text.slice(0, m.index)}
            <span style={u}>{m[0]}</span>
            {text.slice(m.index + m[0].length)}
          </>
        ) : (
          text
        )}
      </p>
      {english && (
        <p lang="en" style={{ fontSize: "var(--wall-meta)", color: "var(--text-2)", marginTop: "0.3em" }}>
          <span style={{ color: "var(--text-3)" }}>{label}: </span>
          {english}
        </p>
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
  // The price quote first; the live cache repeats one sentence under several fields, so dedupe.
  const ORDER = ["campaignPriceCents", "campaignMonths", "priceAfterCents", "bindingMonths", "euDataGb", "speedMbps"];
  const keys = Object.keys(source.verbatim).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  // English per field when the evidence carries it (PriceSource.english, keenable-live); optional.
  const english = (source as PriceSource & { english?: Partial<Record<keyof PlanTerms, string>> }).english;
  const seen = new Set<string>();
  const quotes = keys
    .map((k) => ({ text: source.verbatim[k as keyof PlanTerms], en: english?.[k as keyof PlanTerms] ?? null }))
    .filter((q): q is { text: string; en: string | null } => Boolean(q.text) && !seen.has(q.text!) && Boolean(seen.add(q.text!)));
  return (
    <>
      {source.isOperatorOwn && <p style={{ ...meta, color: "var(--text-2)" }}>{OPERATOR[source.operatorId] ?? source.operatorId}&apos;s own price page</p>}
      {/* The price quote first: if the rail is short, the later blocks drop out whole, never this one. */}
      {quotes[0] && <Quote text={quotes[0].text} english={quotes[0].en} />}
      {/* Only a real live read gets a LIVE tag; a cached one is a saved copy with its read time and a small REPLAY tag. */}
      {live ? (
        <p style={{ ...body, color: "var(--scan)" }}>Read by Keenable in {(live.latencyMs / 1000).toFixed(1)} s <Chip>LIVE</Chip></p>
      ) : source.mode === "LIVE" ? (
        <p style={{ ...body, color: "var(--scan)" }}>Read by Keenable{source.latencyMs != null ? ` in ${(source.latencyMs / 1000).toFixed(1)} s` : ""} <Chip>LIVE</Chip></p>
      ) : (
        <p style={{ ...body, lineHeight: 1.4 }}>
          Read by Keenable, saved copy from {hhmm(source.fetchedAt)} <Chip>REPLAY</Chip>
        </p>
      )}
      <div className="flex flex-col" style={{ ...meta, color: "var(--text-2)" }}>
        <span>Read {fmtDate(source.fetchedAt, true)}</span>
        {pageDateIsOld(source) ? (
          <span>Page dated {fmtDate(source.publishedAt)}; the price on it is today&apos;s</span>
        ) : (
          <span>Page dated {fmtDate(source.publishedAt)}</span>
        )}
      </div>
      {quotes[1] && <Quote text={quotes[1].text} english={quotes[1].en} />}
      <p className="truncate" style={meta}>{source.url}</p>
    </>
  );
}

function WinPanel({ dot, state, win, payForward }: { dot: Dot; state: RoomState; win: Win | null; payForward: PayForward | null }) {
  const ev = (t: string) => [...state.events].reverse().find((e) => e.type === t);
  // Only this win's own trail: the winner's payment and this win's discount. No match shows nothing,
  // never another person's checkout or "signature verified".
  const winners = (t: string) => (dot.participantId ? [...state.events].reverse().find((e) => e.type === t && e.participantId === dot.participantId) : undefined);
  const paid = winners("pack.paid");
  const checkout = winners("pack.checkout_created");
  const discountId = payForward?.creemDiscountId ?? null;
  const redeemed = [...state.events].reverse().find((e) => e.type === "payforward.redeemed" && payForward && (e.creem?.id === payForward.creemDiscountId || e.creem?.id === payForward.code));
  // redeem_count only goes up: take the highest of CREEM's read-back and this discount's redeem events.
  const counts = [payForward?.redeemCount, redeemed?.creem?.redeemCount].filter((n): n is number => typeof n === "number");
  const redeemCount = counts.length ? Math.max(...counts) : null;
  const op = state.plan ? OPERATOR[state.plan.operatorId] ?? state.plan.operatorId : "the operator";
  const own = state.plan ? `${state.plan.operatorId}.fi` : null;
  return (
    <>
      {/* One block each, most important first: when the rail is short, the tail drops out whole. */}
      {win ? <Quote text={win.evidence.text.replace(/\s*\[[^\]]*blurred[^\]]*\]/gi, "")} english={`${op} offers ${euros(win.newPriceCents)} a month`} label="Our reading" /> : <p style={{ ...body, color: "var(--text-2)" }}>{ev("win.verified")?.text ?? dot.label}</p>}
      {win?.fake && <p style={meta}>Scripted read: Claude was unavailable</p>}
      {paid?.creem?.signatureVerified && (
        <p style={{ ...body, color: "var(--scan)", borderTop: "1px solid var(--line)", paddingTop: "0.4em" }}>Paid via CREEM, signature verified</p>
      )}
      {win?.matchedSourceId && <p style={{ ...meta, color: "var(--text-2)" }}>Matches {op}&apos;s own price, {own}</p>}
      {win && <p style={{ ...meta, color: "var(--text-2)" }}>Written offer received {hhmm(win.evidence.receivedAt)}</p>}
      {checkout?.creem?.id && <p style={mono}>Checkout {checkout.creem.id}</p>}
      {discountId && <p style={mono}>Gift discount {discountId}</p>}
      {redeemCount != null && (
        <p style={mono}>
          Redeemed {redeemCount} {redeemCount === 1 ? "time" : "times"}, read from {payForward?.redeemCountSource === "webhook_log" ? "our webhook log" : "CREEM"}
        </p>
      )}
    </>
  );
}

function YouPanel({ dot, state }: { dot: Dot; state: RoomState }) {
  const p = state.participants.find((x) => x.id === dot.participantId);
  const op = state.plan ? OPERATOR[state.plan.operatorId] ?? state.plan.operatorId : "The operator";
  if (!p) return <p style={body}>{dot.label}</p>;
  // Say "signature verified" only when the paid event says the CREEM webhook signature was checked.
  const paidEv = [...state.events].reverse().find((e) => e.participantId === p.id && (e.type === "pack.paid" || e.type === "payforward.redeemed"));
  const paidHow = paidEv?.type === "payforward.redeemed" ? "forward by a win (a gift)" : paidEv?.creem?.signatureVerified ? "via CREEM, signature verified" : "confirmed by CREEM";
  const pack = p.state === "paid" || p.state === "won" ? `Proof pack paid ${paidHow}` : p.state === "checkout" ? "Proof pack at checkout" : "No proof pack yet";
  return (
    <>
      <h2 style={{ fontSize: "var(--wall-body)", lineHeight: 1.25 }}>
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

  const listCents = state.plan?.listPriceCents ?? null;
  const backCents = win?.savedCentsPerMonth ?? (listCents != null ? listCents - dot.priceCents : null);
  const title =
    dot.kind === "web" ? sources.find((s) => s.id === dot.sourceId)?.host ?? "Source"
    : dot.kind === "win" ? <>Verified win: <span style={{ fontFamily: "var(--font-figure)", color: "var(--win)" }}>{backCents != null ? euros(backCents, { trim: true }) : "?"}</span> a month back</>
    : dot.label;
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden" style={{ animation: "syw-in var(--dur-fade) var(--ease-out) both", borderTop: "1px solid var(--line)", paddingTop: "0.6em" }}>
      <style>{"@keyframes syw-in{from{opacity:0}to{opacity:1}}"}</style>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="min-w-0" style={{ fontSize: dot.kind === "win" ? "var(--wall-body)" : "var(--wall-title)", lineHeight: 1.15 }}>{title}</h2>
        <button type="button" onClick={onClose} className="flex-none" style={{ ...meta, color: "var(--text-2)", border: "1px solid var(--line)", borderRadius: "var(--radius-control)", padding: "0.1em 0.6em" }}>
          Close (Esc)
        </button>
      </div>
      {/* Blocks that don't fit wrap into a second, hidden column: each shows whole or not at all, never clipped. */}
      <div className="flex min-h-0 flex-1 flex-col flex-wrap content-start gap-x-[50%] gap-y-3 overflow-hidden [&>*]:w-full [&>*]:flex-none">
        {dot.kind === "web" && <WebPanel source={sources.find((s) => s.id === dot.sourceId) ?? null} state={state} />}
        {dot.kind === "win" && <WinPanel dot={dot} state={state} win={win} payForward={payForward} />}
        {dot.kind === "you" && <YouPanel dot={dot} state={state} />}
      </div>
    </section>
  );
}

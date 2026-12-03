"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { AnythingAnswer, AnythingOffer, Period } from "@/lib/anything";
import { ladderDomain, ladderTicks, yForCents } from "./ladderLayout";

// "Name anything" (the wall, presenter only): press "/" or tap the corner chip, type what a judge pays for, and the
// projector shows Keenable's verified prices landing on a ladder one by one, then the gap in gold.
// Reads only: calls the same rate-limited POST /api/anything as /more, never writes to the room. Esc closes it and the
// room ladder underneath is untouched. Dots are revealed in the order Keenable read the pages, 400 ms apart; every
// number on screen comes from the response (no invented progress).

const STAGGER_MS = 400;
const SLOW_MS = 8_000; // after 8 s the reading line says so
const TIMEOUT_MS = 15_000; // then we stop waiting and say so
const PERIODS: { id: Period; label: string }[] = [
  { id: "month", label: "a month" },
  { id: "year", label: "a year" },
  { id: "once", label: "once" },
];

function eur(cents: number) {
  const v = cents / 100;
  return `€${Number.isInteger(v) ? v.toLocaleString("en-GB") : v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
/** "13,99", "13.99", "€ 1 299,50", "12,99 €/kk" → cents; null when blank; NaN when not a price. */
function parseCents(raw: string): number | null {
  const s = raw.replace(/€|eur\w*|\/\s*(kk|mo|month|kuukausi|v|year|vuosi)\w*/gi, "").replace(/[\s ]/g, "");
  if (!s) return null;
  const m = s.match(/^(\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,](\d{1,2}))?$/);
  if (!m) return NaN;
  const c = Number(m[1].replace(/[.,]/g, "")) * 100 + (m[2] ? Number(m[2].padEnd(2, "0")) : 0);
  return c > 0 && c < 10_000_000 ? c : NaN;
}
function inPeriod(cents: number, from: Period | null, to: Period): number | null {
  if (from === to) return cents;
  if (from === "month" && to === "year") return cents * 12;
  if (from === "year" && to === "month") return Math.round(cents / 12);
  return null;
}
const KIND: Record<Period, string> = { month: "a monthly price", year: "a yearly price", once: "a one-off price" };
const per = (p: Period | null) => (p === "month" ? " a month" : p === "year" ? " a year" : "");
function clock(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Europe/Helsinki" });
}
function day(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Europe/Helsinki" });
}

/** The quote, the price figure in it underlined cyan (the number we use). */
function Quote({ o }: { o: AnythingOffer }) {
  const re = /\d{1,3}(?:[ ., ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?/g;
  for (const m of o.quote.matchAll(re)) {
    const s = m[0].replace(/[\s ]/g, "");
    const dec = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
    const n = dec >= 0 && s.length - dec - 1 <= 2 ? Number(s.slice(0, dec).replace(/[.,]/g, "") + "." + s.slice(dec + 1)) : Number(s.replace(/[.,]/g, ""));
    if (Math.round(n * 100) === o.priceCents) {
      const i = m.index ?? 0;
      return <>&ldquo;{o.quote.slice(0, i)}<span style={{ textDecoration: "underline", textDecorationColor: "var(--scan)", textDecorationThickness: 4, textUnderlineOffset: 6 }}>{m[0]}</span>{o.quote.slice(i + m[0].length)}&rdquo;</>;
    }
  }
  return <>&ldquo;{o.quote}&rdquo;</>;
}

type St =
  | { s: "closed" }
  | { s: "form"; note?: string }
  | { s: "reading"; query: string; you: number | null; period: Period; started: number }
  | { s: "done"; data: AnythingAnswer; you: number | null; period: Period }
  | { s: "error"; title: string; text: string };

export default function NameAnything() {
  const [st, setSt] = useState<St>({ s: "closed" });
  const [query, setQuery] = useState("");
  const [price, setPrice] = useState("");
  const [period, setPeriod] = useState<Period>("month");
  const [shown, setShown] = useState(0);
  const [now, setNow] = useState(0);
  const [reduced, setReduced] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const qRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);

  const close = useCallback(() => {
    abortRef.current?.abort();
    setSt({ s: "closed" });
  }, []);
  const open = useCallback(() => {
    abortRef.current?.abort();
    setSt({ s: "form" });
    setTimeout(() => qRef.current?.focus(), 0);
  }, []);

  // "/" opens it from anywhere on the wall (not while typing in some other field).
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "/" && st.s === "closed") { e.preventDefault(); open(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [st.s, open]);

  // Keys inside the overlay never reach the wall ("c" replays the claw there); Esc closes.
  const onOverlayKey = (e: KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "/" && st.s !== "form") { e.preventDefault(); open(); }
  };

  // Real elapsed time while reading (the only progress we show: it is measured, not estimated).
  useEffect(() => {
    if (st.s !== "reading") return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [st.s]);

  // The order Keenable read the pages: dots land in that order, 400 ms apart.
  const landing = useMemo(() => (st.s === "done" ? [...st.data.offers].sort((a, b) => a.readAt.localeCompare(b.readAt)) : []), [st]);
  useEffect(() => {
    if (st.s !== "done") return;
    if (reduced) { setShown(landing.length + 1); return; }
    setShown(0);
    let i = 0;
    const t = setInterval(() => { i += 1; setShown(i); if (i > landing.length) clearInterval(t); }, STAGGER_MS);
    return () => clearInterval(t);
  }, [st, landing.length, reduced]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    const you = parseCents(price);
    if (q.length < 2) return setSt({ s: "form", note: "Type what you pay for, e.g. Netflix." });
    if (you !== null && Number.isNaN(you)) return setSt({ s: "form", note: "Type the price like 13,99." });
    const ctl = new AbortController();
    abortRef.current = ctl;
    const timer = setTimeout(() => ctl.abort("timeout"), TIMEOUT_MS);
    const started = Date.now();
    setSt({ s: "reading", query: q, you, period, started });
    rootRef.current?.focus();
    try {
      const res = await fetch("/api/anything", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q, period, ...(you ? { youPayCents: you } : {}) }),
        signal: ctl.signal,
      });
      const j = await res.json().catch(() => null);
      if (ctl.signal.aborted) return;
      if (res.status === 429) return setSt({ s: "error", title: "Too many searches", text: j?.error ? `${j.error[0].toUpperCase()}${j.error.slice(1)}.` : "Try again in a minute." });
      if (!res.ok || !j) return setSt({ s: "error", title: "Keenable didn't answer", text: j?.error ? `${j.error[0].toUpperCase()}${j.error.slice(1)}.` : `The search failed (${res.status}). Nothing was read: try again.` });
      setSt({ s: "done", data: j as AnythingAnswer, you, period });
    } catch {
      if (ctl.signal.reason === "timeout") setSt({ s: "error", title: `No answer after ${TIMEOUT_MS / 1000} s`, text: "Keenable was still reading when we stopped waiting. Nothing arrived, so nothing is shown. Try again." });
      else if (!ctl.signal.aborted) setSt({ s: "error", title: "Couldn't reach the search", text: "The request didn't go through. Try again." });
    } finally {
      clearTimeout(timer);
    }
  }

  if (st.s === "closed") {
    return (
      <button
        type="button"
        onClick={open}
        className="fixed z-40 rounded-chip border border-line px-3 opacity-60 max-[1400px]:hidden hover:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-scan"
        style={{ right: "3vw", bottom: 4, fontSize: "var(--fs-meta)", lineHeight: "22px", color: "var(--text-3)", background: "rgb(var(--ink-rgb) / 0.4)" }}
        aria-label="Name anything: look up any price live (key /)"
      >
        Name anything <span style={{ fontFamily: "var(--font-figure)" }}>/</span>
      </button>
    );
  }

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Name anything"
      onKeyDown={onOverlayKey}
      className="fixed inset-0 z-50 flex flex-col outline-none"
      style={{ padding: "3vw", gap: "2vh", background: "rgb(var(--ink-rgb) / 0.86)", WebkitBackdropFilter: "blur(18px)", backdropFilter: "blur(18px)", color: "var(--text)" }}
    >
      <div className="flex items-start justify-between gap-6">
        <div style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>Name anything · read live by Keenable</div>
        <button type="button" onClick={close} className="rounded-chip border border-line px-3 py-1 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-scan" style={{ fontSize: "var(--wall-meta)", color: "var(--text-2)" }}>
          Back to the room <span style={{ fontFamily: "var(--font-figure)" }}>Esc</span>
        </button>
      </div>

      {st.s === "form" && (
        <form onSubmit={submit} className="flex flex-col" style={{ gap: "2.5vh", maxWidth: "70vw" }}>
          <label className="flex flex-col gap-2">
            <span style={{ fontSize: "var(--wall-title)", fontWeight: 500 }}>What do you pay for?</span>
            <input
              ref={qRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={120}
              placeholder="Netflix"
              autoComplete="off"
              className="rounded-control border border-line bg-surface px-5 py-3 outline-none focus:border-scan"
              style={{ fontSize: "var(--wall-title)", color: "var(--text)" }}
            />
          </label>
          <div className="flex flex-wrap items-end gap-6">
            <label className="flex flex-col gap-2">
              <span style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>You pay (optional)</span>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                placeholder="13,99"
                autoComplete="off"
                className="rounded-control border border-line bg-surface px-5 py-3 outline-none focus:border-scan"
                style={{ fontSize: "var(--wall-title)", fontFamily: "var(--font-figure)", color: "var(--you)", width: "14ch" }}
              />
            </label>
            <div className="flex gap-2" role="radiogroup" aria-label="Period">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={period === p.id}
                  onClick={() => setPeriod(p.id)}
                  className="rounded-control border px-4 py-3 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-scan"
                  style={{ fontSize: "var(--wall-body)", borderColor: period === p.id ? "var(--text)" : "var(--line)", color: period === p.id ? "var(--text)" : "var(--text-3)" }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button type="submit" className="rounded-control bg-text px-8 py-3 font-medium text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan" style={{ fontSize: "var(--wall-body)" }}>
              Read the web
            </button>
          </div>
          {st.note && <p style={{ fontSize: "var(--wall-body)", color: "var(--text)" }}>{st.note}</p>}
          <p style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>Keenable searches the web and reads up to 5 pages; a price shows only if its quote is on the page word for word.</p>
        </form>
      )}

      {st.s === "reading" && (
        <div className="flex flex-1 flex-col justify-center" style={{ gap: "2vh" }}>
          <div className="flex items-center gap-5" style={{ fontSize: "var(--wall-title)" }}>
            <span aria-hidden className={reduced ? "" : "animate-pulse"} style={{ width: 22, height: 22, borderRadius: 999, background: "var(--scan)", display: "inline-block", flex: "none" }} />
            <span>Keenable is reading the web for &ldquo;{st.query}&rdquo;</span>
          </div>
          <div style={{ fontSize: "var(--wall-figure-s)", fontFamily: "var(--font-figure)", color: "var(--scan)" }}>{(Math.max(0, now - st.started) / 1000).toFixed(1)} s</div>
          <p style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>
            {now - st.started > SLOW_MS ? "Still reading: some pages are slow today." : "Searching, then reading each page live and checking every price word for word."}
          </p>
        </div>
      )}

      {st.s === "error" && (
        <div className="flex flex-1 flex-col justify-center" style={{ gap: "2vh" }}>
          <h2 style={{ fontSize: "var(--wall-title)", fontWeight: 500 }}>{st.title}</h2>
          <p style={{ fontSize: "var(--wall-body)", lineHeight: 1.3, color: "var(--text-2)", maxWidth: "60vw" }}>{st.text}</p>
          <p style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>Press / to try another, Esc for the room.</p>
        </div>
      )}

      {st.s === "done" && <Result data={st.data} you={st.you} period={st.period} landing={landing} shown={shown} />}
    </div>
  );
}

function Result({ data, you, period, landing, shown }: { data: AnythingAnswer; you: number | null; period: Period; landing: AnythingOffer[]; shown: number }) {
  const secs = (data.ms / 1000).toFixed(1);
  const readLine = `Keenable found ${data.searched} page${data.searched === 1 ? "" : "s"} and read ${data.fetched} live in ${secs} s`;
  const head = (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
      <h2 style={{ fontSize: "var(--wall-title)", fontWeight: 500 }}>&ldquo;{data.query}&rdquo;</h2>
      {you && <span style={{ fontSize: "var(--wall-body)", color: "var(--you)", fontFamily: "var(--font-figure)" }}>you pay {eur(you)}{per(period)}</span>}
      <span style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>{readLine}</span>
      {data.mock && <span className="rounded-chip border border-line px-2" style={{ fontSize: "var(--wall-meta)", color: "var(--text)" }}>MOCK KEENABLE (local test)</span>}
    </div>
  );
  if (data.offers.length === 0) {
    return (
      <>
        {head}
        <div className="flex flex-1 flex-col justify-center" style={{ gap: "2vh" }}>
          <p style={{ fontSize: "var(--wall-title)", lineHeight: 1.2, maxWidth: "70vw" }}>
            Keenable read {data.fetched} page{data.fetched === 1 ? "" : "s"}; none quoted a price we could verify word for word.
          </p>
          <p style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>So nothing is shown. Press / to name something else.</p>
        </div>
      </>
    );
  }

  // Ladder: comparable prices (your period) only; the others are listed but never compared.
  const comparable = landing.map((o) => ({ o, c: inPeriod(o.priceCents, o.period, period) }));
  const onLadder = comparable.filter((x): x is { o: AnythingOffer; c: number } => x.c !== null);
  const dom = ladderDomain([...onLadder.map((x) => ({ priceCents: x.c })), ...(you ? [{ priceCents: you }] : [])]);
  const span = dom.maxCents - dom.minCents;
  const fine = span <= 6000;
  const ticks = fine ? ladderTicks(dom, 6) : [];
  const top = (c: number) => `${yForCents(c, dom, 4, 96)}%`;
  const allIn = shown > landing.length;
  const best = data.best ? data.offers[data.best.index] : null;
  const bestCents = data.best?.priceCentsInYourPeriod ?? null;
  const cols = Math.max(onLadder.length, 1);
  const youRow = you ? <div className="absolute" style={{ left: 0, right: 0, top: top(you), borderTop: "2px dashed rgb(var(--you-rgb) / 0.5)" }} /> : null;

  return (
    <>
      {head}
      <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: "minmax(0, 40fr) minmax(0, 60fr)", gap: "2vw" }}>
        <div className="relative min-h-0" style={{ marginLeft: "5vw", marginRight: "6vw" }}>
          {ticks.map((t) => (
            <div key={t} className="absolute" style={{ left: 0, right: 0, top: top(t), borderTop: "1px solid var(--line)" }}>
              <span className="absolute" style={{ right: "100%", marginRight: 12, transform: "translateY(-50%)", fontSize: "var(--wall-meta)", fontFamily: "var(--font-figure)", color: "var(--text-3)" }}>€{t / 100}</span>
            </div>
          ))}
          {youRow}
          {/* the saving: gold line from your price down to the cheapest verified one */}
          {allIn && you && bestCents !== null && you > bestCents && (
            <div className="absolute" style={{ right: -4, width: 4, top: top(you), bottom: `calc(100% - ${top(bestCents)})`, background: "var(--win)" }} />
          )}
          {onLadder.map(({ o, c }, i) => {
            const idx = landing.indexOf(o);
            const visible = idx < shown;
            const isBest = o === best;
            return (
              <div key={o.url} className="absolute" style={{ left: `${((i + 0.5) / (cols + 0.5)) * 100}%`, top: top(c), transform: `translate(-50%, -50%) scale(${visible ? 1 : 0.4})`, opacity: visible ? 1 : 0, transition: "opacity 300ms var(--ease-out), transform 300ms var(--ease-out)" }}>
                <div style={{ width: 28, height: 28, borderRadius: 999, border: `4px solid ${isBest && allIn ? "var(--win)" : "var(--web)"}`, boxShadow: isBest && allIn ? "0 0 0 6px rgb(var(--win-rgb) / 0.25)" : undefined }} />
              </div>
            );
          })}
          {you && (
            <div className="absolute" style={{ right: 0, top: top(you), transform: "translate(50%, -50%)" }}>
              <div style={{ width: 36, height: 36, borderRadius: 999, background: "var(--you)" }} />
            </div>
          )}
          {you && <span className="absolute" style={{ left: "100%", marginLeft: 24, top: top(you), transform: "translateY(-50%)", fontSize: "var(--wall-body)", fontFamily: "var(--font-figure)", color: "var(--you)", whiteSpace: "nowrap" }}>{eur(you)}</span>}
        </div>

        <div className="flex min-h-0 flex-col overflow-hidden" style={{ gap: "1.4vh" }}>
          {landing.map((o, i) => {
            const c = inPeriod(o.priceCents, o.period, period);
            const visible = i < shown;
            return (
              <div key={o.url} className="rounded-sheet border border-line bg-surface" style={{ padding: "1.1vh 1.2vw", opacity: visible ? 1 : 0, transform: visible ? "none" : "translateY(8px)", transition: "opacity 300ms var(--ease-out), transform 300ms var(--ease-out)", borderColor: o === best && allIn ? "var(--win)" : undefined }}>
                <div className="flex flex-wrap items-baseline gap-x-4" style={{ fontSize: "var(--wall-meta)" }}>
                  <span style={{ fontSize: "var(--wall-body)", color: "var(--text)" }}>{o.host}</span>
                  <span style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-body)", color: "var(--web)" }}>{eur(o.priceCents)}{per(o.period)}</span>
                  {o.mode === "LIVE"
                    ? <span className="rounded-chip border px-2" style={{ borderColor: "var(--scan)", color: "var(--scan)" }}>LIVE · read {clock(o.readAt)}</span>
                    : <span className="rounded-chip border border-line px-2" style={{ color: "var(--text-2)" }}>REPLAY · Keenable copy {day(o.readAt)}</span>}
                  {c === null && <span style={{ color: "var(--text-3)" }}>{o.period === null ? "period not stated: not compared" : `${KIND[o.period]}: not compared with yours`}</span>}
                </div>
                <p className="line-clamp-2" style={{ fontSize: "var(--wall-meta)", lineHeight: 1.4, color: "var(--text-2)", marginTop: 4 }}><Quote o={o} /></p>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ minHeight: "calc(var(--wall-figure-s) * 1.3)", opacity: allIn ? 1 : 0, transition: "opacity 400ms var(--ease-out)" }}>
        {best && bestCents !== null && you && data.gapCents ? (
          <div className="flex flex-wrap items-baseline gap-x-6">
            <span style={{ fontSize: "var(--wall-figure-s)", fontFamily: "var(--font-figure)", color: "var(--win)", lineHeight: 1.1 }}>
              {eur(data.gapPerYearCents ?? data.gapCents)}
            </span>
            <span style={{ fontSize: "var(--wall-title)", color: "var(--win)" }}>{data.gapPerYearCents ? "a year less than you pay" : "less than you pay"}</span>
            <span style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>at {best.host}, {eur(bestCents)}{per(period)}; same-period prices only</span>
          </div>
        ) : best && bestCents !== null && you ? (
          <p style={{ fontSize: "var(--wall-title)" }}>You already pay less than anything Keenable could verify (lowest: {eur(bestCents)}{per(period)} at {best.host}).</p>
        ) : best && bestCents !== null ? (
          <p style={{ fontSize: "var(--wall-title)" }}>Lowest verified: <span style={{ fontFamily: "var(--font-figure)", color: "var(--win)" }}>{eur(bestCents)}{per(period)}</span> at {best.host}. Add what you pay to see the gap.</p>
        ) : (
          <p style={{ fontSize: "var(--wall-body)", color: "var(--text-2)" }}>None of these is {KIND[period]}, so no gap is claimed: only same-period prices are compared.</p>
        )}
      </div>
    </>
  );
}

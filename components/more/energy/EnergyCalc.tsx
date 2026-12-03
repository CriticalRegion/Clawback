"use client";

import { useState } from "react";
import {
  KWH_CHIPS,
  askMessage,
  eur,
  newOffers,
  num,
  offerYear,
  stamp,
  yearCents,
  type EnergyData,
  type EnergyOffer,
} from "@/lib/more/energy";

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";

type Live = { state: "idle" | "busy" } | { state: "ok" | "fallback"; text: string };

function Quote({ o }: { o: EnergyOffer }) {
  return (
    <p className="mt-2 text-small text-text-2">
      {o.quotes.map((q, i) => (
        <span key={i} className="block">
          &ldquo;{q}&rdquo;
        </span>
      ))}
      <a href={o.url} target="_blank" rel="noreferrer" className={`mt-1 inline-flex min-h-11 items-center text-meta text-text-2 underline decoration-line underline-offset-4 ${FOCUS}`}>
        {o.host} &middot; read {stamp(o.readAt)}
      </a>
    </p>
  );
}

function Field({ id, label, unit, value, onChange, bad }: { id: string; label: string; unit: string; value: string; onChange: (v: string) => void; bad: boolean }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-small text-text-2">{label}</span>
      <span className={`mt-1 flex h-14 items-center rounded-control border bg-surface px-3 focus-within:border-scan ${bad ? "border-text" : "border-text-3"}`}>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          aria-invalid={bad}
          className="h-full w-full min-w-0 bg-transparent font-figure text-[22px] font-medium text-you outline-none"
        />
        <span className="ml-2 shrink-0 text-small text-text-3">{unit}</span>
      </span>
    </label>
  );
}

export function EnergyCalc({ data }: { data: EnergyData }) {
  const defaults = data.offers.filter((o) => o.kind === "default");
  const [pick, setPick] = useState<string>(defaults[0]?.id ?? "own");
  const [c, setC] = useState(defaults[0]?.c ?? "");
  const [base, setBase] = useState(defaults[0]?.base ?? "");
  const [kwhIn, setKwhIn] = useState("5000");
  const [lang, setLang] = useState<"en" | "fi">("en");
  const [copied, setCopied] = useState(false);
  const [live, setLive] = useState<Live>({ state: "idle" });

  const cN = num(c);
  const baseN = num(base);
  const kwhN = num(kwhIn.replace(/[.,\s](?=\d{3}\b)/g, ""));
  const kwh = kwhN && kwhN > 0 && kwhN < 200000 ? Math.round(kwhN) : null;
  const picked = data.offers.find((o) => o.id === pick) ?? null;
  const offers = kwh ? newOffers(data, kwh) : [];
  const best = offers[0];
  const youCents = cN != null && baseN != null && kwh ? yearCents(cN, baseN, kwh) : null;
  const bestCents = best && kwh ? offerYear(best, kwh) : null;
  const gap = youCents != null && bestCents != null ? youCents - bestCents : null;
  // Ask your own seller for its own new-customer price when we have one; otherwise the cheapest verified offer.
  const sameSeller = picked && kwh ? offers.find((o) => o.seller === picked.seller) : undefined;
  const askTarget = sameSeller ?? best;
  const askGap = askTarget && youCents != null && kwh ? youCents - offerYear(askTarget, kwh) : null;
  const msg = askTarget && askGap != null && askGap > 0 && kwh ? askMessage({ seller: picked?.seller ?? null, c, base, kwh, target: askTarget, gapCents: askGap }) : null;
  const rule = data.rules[0];

  function choose(o: EnergyOffer | null) {
    setPick(o?.id ?? "own");
    if (o) {
      setC(o.c);
      setBase(o.base);
    }
    setLive({ state: "idle" });
    setCopied(false);
  }

  async function check() {
    if (!best) return;
    setLive({ state: "busy" });
    const t0 = performance.now();
    const fallback: Live = { state: "fallback", text: `${best.host} didn't answer in 6 s: showing the read from ${stamp(data.readAt)} (REPLAY).` };
    try {
      const res = await fetch("/api/more/energy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ optionId: best.id }), signal: AbortSignal.timeout(8000) });
      const j = (await res.json()) as { ok?: boolean; same?: boolean; latencyMs?: number };
      const s = ((j.latencyMs ?? performance.now() - t0) / 1000).toFixed(1);
      if (!j.ok) return setLive(fallback);
      setLive(
        j.same
          ? { state: "ok", text: `live ${s} s: still ${best.c} c/kWh + ${best.base} €/kk on ${best.host}` }
          : { state: "fallback", text: `live ${s} s: ${best.host} no longer shows that exact quote. Treat the ${stamp(data.readAt)} read as REPLAY only.` },
      );
    } catch {
      setLive(fallback);
    }
  }

  function copy() {
    if (!msg) return;
    navigator.clipboard?.writeText(msg[lang]).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  }

  const pct = gap != null && gap > 0 ? Math.min(2900, Math.round(gap * 0.2)) : null;

  return (
    <>
      <section aria-labelledby="pay-h" className="mt-8">
        <h2 id="pay-h" className="text-body font-medium text-text">
          What do you pay?
        </h2>
        <p className="mt-1 text-small text-text-2">Pick your open-ended contract (it&apos;s where a fixed term rolls over to), or type your own price.</p>
        <ul className="mt-3 flex flex-col gap-2" role="list">
          {defaults.map((o) => {
            const on = pick === o.id;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(o)}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-left ${FOCUS} ${on ? "border-text bg-surface-2" : "border-line"}`}
                >
                  <span className="min-w-0">
                    <span className="block text-small text-text-3">{o.seller} &middot; toistaiseksi voimassa</span>
                    <span className="block text-body text-text">{o.product}</span>
                  </span>
                  <span className="shrink-0 text-right font-figure text-small text-you">
                    {o.c} c/kWh
                    <span className="block text-text-2">+ {o.base} €/kk</span>
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-pressed={pick === "own"}
              onClick={() => choose(null)}
              className={`flex min-h-12 w-full items-center rounded-control border px-4 py-3 text-left text-body ${FOCUS} ${pick === "own" ? "border-text bg-surface-2 text-text" : "border-line text-text-2"}`}
            >
              Something else: I&apos;ll type my price
            </button>
          </li>
        </ul>
        {picked?.rises && (
          <p className="mt-2 text-small text-text-2">
            {picked.seller}&apos;s page also says this price goes to <span className="font-figure text-you">{picked.rises} c/kWh</span> from 1 Jan 2027.
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field id="en-c" label="Energy price" unit="c/kWh" value={c} onChange={(v) => { setC(v); setPick("own"); }} bad={c.trim() !== "" && cN == null} />
          <Field id="en-b" label="Base fee" unit="€/month" value={base} onChange={(v) => { setBase(v); setPick("own"); }} bad={base.trim() !== "" && baseN == null} />
        </div>

        <p className="mt-4 text-small text-text-2">kWh a year</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {KWH_CHIPS.map((k) => {
            const on = kwh === k.kwh;
            return (
              <button
                key={k.kwh}
                type="button"
                aria-pressed={on}
                onClick={() => setKwhIn(String(k.kwh))}
                className={`min-h-11 rounded-chip border px-3 text-small ${FOCUS} ${on ? "border-text bg-surface-2 text-text" : "border-line text-text-2"}`}
              >
                <span className="font-figure">{k.label}</span> <span className="text-text-3">{k.hint}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 w-[11rem]">
          <Field id="en-k" label="or type yours" unit="kWh" value={kwhIn} onChange={setKwhIn} bad={kwhIn.trim() !== "" && kwh == null} />
        </div>
      </section>

      <section aria-labelledby="gap-h" aria-live="polite" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="gap-h" className="sr-only">
          Your yearly gap
        </h2>
        {youCents == null || !best || bestCents == null || gap == null ? (
          <p className="text-small text-text-2">Type your c/kWh, base fee and kWh a year to see the gap.</p>
        ) : gap > 0 ? (
          <>
            <p className="text-small text-text-2">New customers pay less than you, on the sellers&apos; own pages:</p>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="font-figure text-figure font-medium text-win">{eur(gap, true)}</span>
              <span className="font-text text-body text-text-2">a year</span>
            </p>
            <p className="mt-2 text-meta text-text-3">
              You: <span className="font-figure">{kwh!.toLocaleString("en-GB")} × {c} c + 12 × {base} € = {eur(youCents)}</span>
              <br />
              {best.product}: <span className="font-figure">{kwh!.toLocaleString("en-GB")} × {best.c} c + {12 - best.freeMonths} × {best.base} € = {eur(bestCents)}</span>
              {best.freeMonths > 0 && ` (first year; ${best.freeMonths} months no base fee)`}. Energy and base fee only: transfer and tax are the same whoever sells.
            </p>
          </>
        ) : (
          <p className="text-small text-text-2">
            You already pay no more than the cheapest verified new-customer offer ({best.product}, {eur(bestCents)} a year at {kwh!.toLocaleString("en-GB")} kWh). Keep your contract.
          </p>
        )}

        <h3 className="mt-6 text-small text-text-3">New-customer offers we verified, at your kWh</h3>
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          {offers.map((o) => (
            <li key={o.id} className="px-3 py-3">
              <p className="flex items-baseline justify-between gap-3">
                <span className="text-small font-medium text-text">{o.product}</span>
                <span className="shrink-0 font-figure text-small text-text">{kwh ? eur(offerYear(o, kwh), true) : ""}</span>
              </p>
              <p className="text-meta text-text-2">
                <span className="font-figure">
                  {o.c} c/kWh + {o.base} €/kk
                </span>{" "}
                &middot; {o.term}
              </p>
              <Quote o={o} />
            </li>
          ))}
        </ul>

        {best && (
          <div className="mt-4">
            <button
              type="button"
              onClick={check}
              disabled={live.state === "busy"}
              className={`min-h-12 w-full rounded-control border border-scan px-4 text-body font-medium text-scan disabled:opacity-60 sm:w-auto ${FOCUS}`}
            >
              {live.state === "busy" ? `Reading ${best.host} now…` : `Check live on ${best.host}`}
            </button>
            <p aria-live="polite" className={`mt-2 text-small ${live.state === "ok" ? "text-scan" : "text-text-2"}`}>
              {live.state === "ok" || live.state === "fallback" ? live.text : ""}
            </p>
          </div>
        )}
      </section>

      {rule && (
        <section aria-labelledby="rule-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
          <h2 id="rule-h" className="text-body font-medium text-text">
            Why loyal customers pay more
          </h2>
          <p className="mt-1 text-small text-text-2">{rule.en}</p>
          <p className="mt-2 text-small text-text">&ldquo;{rule.quote}&rdquo;</p>
          <a href={rule.url} target="_blank" rel="noreferrer" className={`inline-flex min-h-11 items-center text-meta text-text-2 underline decoration-line underline-offset-4 ${FOCUS}`}>
            {new URL(rule.url).host} &middot; read {stamp(rule.readAt)}
          </a>
        </section>
      )}

      {msg && askTarget && (
        <section aria-labelledby="ask-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
          <h2 id="ask-h" className="text-body font-medium text-text">
            Ask for the new-customer price
          </h2>
          <p className="mt-1 text-small text-text-2">
            Send this to {picked?.seller ?? "your seller"} (chat or email in their customer service). It names {askTarget.seller}&apos;s own page.
          </p>
          <div className="mt-3 flex gap-2" role="group" aria-label="Language">
            {(["en", "fi"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => { setLang(l); setCopied(false); }}
                className={`min-h-11 rounded-chip border px-3 text-small ${FOCUS} ${lang === l ? "border-text bg-surface-2 text-text" : "border-line text-text-2"}`}
              >
                {l === "en" ? "English" : "Suomeksi"}
              </button>
            ))}
          </div>
          <pre className="mt-3 whitespace-pre-wrap break-words rounded-control border border-line bg-surface px-4 py-3 font-text text-small text-text">{msg[lang]}</pre>
          <button type="button" onClick={copy} className={`mt-3 min-h-12 w-full rounded-control border border-line px-4 text-body text-text sm:w-auto ${FOCUS}`}>
            {copied ? "Copied" : "Copy message"}
          </button>
        </section>
      )}

      <section aria-labelledby="pack-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="pack-h" className="text-body font-medium text-text">
          What a proof pack would hold
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-small text-text-2">
          <li>The new-customer offers above, each a verbatim quote from the seller&apos;s own page, with its link and read time</li>
          <li>Your yearly gap at your kWh, with the formula</li>
          <li>The message, in English and Finnish, ready to send</li>
        </ul>
        <p className="mt-3 text-small text-text-2">
          Price rule: 20% of the proven saving, at most €29
          {pct != null && (
            <>
              {" "}
              (here <span className="font-figure text-text">{eur(pct)}</span>)
            </>
          )}
          . Not on sale yet: no checkout on this page.
        </p>
      </section>

      <p className="mt-8 text-meta text-text-3">
        Read from the official pages at {stamp(data.readAt)} (REPLAY). Each quote is checked in code to be on the page, with its c/kWh and €/month inside it; anything that failed was dropped.
      </p>
    </>
  );
}

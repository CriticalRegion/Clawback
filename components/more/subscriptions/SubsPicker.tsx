"use client";

import { useState } from "react";
import { formatDate, readStamp } from "@/components/phone/GapCard";
import { YourPrice } from "@/components/more/subscriptions/YourPrice";

export interface SubsSource {
  id: string;
  kind: "official" | "report";
  url: string;
  host: string;
  title: string | null;
  publishedAt: string | null;
  readAt: string;
  latencyMs: number;
  quotes: string[];
}
interface Price {
  source: string;
  price: string;
  currency: "EUR" | "USD";
  label: string;
  cents: number;
}
interface Option extends Price {
  id: string;
  when: string;
  perPeople: number;
  eachCents: number;
  savingPerYearCents: number | null;
  uncounted?: boolean;
}
interface Report {
  source: string;
  got: string;
  offer: boolean;
}
export interface Sub {
  id: string;
  name: string;
  who: string;
  youPay: Price;
  options: Option[];
  reports: Report[];
  offers: number;
  nothing: number;
  provenReports: boolean;
  flow: { path: string; steps: string[]; say: string[] };
  pack: { savingCents: number; priceCents: number } | null;
  sources: Record<string, SubsSource>;
}
export interface SubsData {
  readAt: string;
  since: string;
  subs: Sub[];
}

const FOCUS =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";

/** "€12.99" / "$20" (a US-dollar page stays in dollars; we never convert). */
function money(cents: number, currency: "EUR" | "USD", trim = false): string {
  const v = cents / 100;
  const s = trim && cents % 100 === 0 ? v.toFixed(0) : v.toFixed(2);
  return currency === "USD" ? `$${s}` : `€${s}`;
}

/** The biggest saving from an official price (retention reports never count). */
function bestOption(sub: Sub): Option | null {
  return (
    sub.options
      .filter((o) => o.savingPerYearCents != null)
      .sort((a, b) => b.savingPerYearCents! - a.savingPerYearCents!)[0] ?? null
  );
}

/** "(€82.25 − €25.09) × 12", or per person for a shared plan. */
function sumLine(sub: Sub, o: Option): string {
  const each =
    o.perPeople > 1
      ? `${money(o.cents, o.currency)} ÷ ${o.perPeople}`
      : money(o.cents, o.currency);
  return `(${money(sub.youPay.cents, sub.youPay.currency)} − ${each}) × 12`;
}

/** Verbatim quote with the price we use underlined cyan. */
function Quote({ text, mark }: { text: string; mark?: string }) {
  const i = mark ? text.indexOf(mark) : -1;
  if (i < 0)
    return <span className="text-small text-text">&ldquo;{text}&rdquo;</span>;
  return (
    <span className="text-small text-text">
      &ldquo;{text.slice(0, i)}
      <span className="underline decoration-scan decoration-2 underline-offset-4">
        {mark}
      </span>
      {text.slice(i + mark!.length)}&rdquo;
    </span>
  );
}

/** One source as a tappable row: host and date, the verbatim words, the Keenable read and its REPLAY chip. */
function SourceRow({
  s,
  quote,
  mark,
  lead,
}: {
  s: SubsSource;
  quote: string;
  mark?: string;
  lead?: string;
}) {
  const sub = s.kind === "report" ? (s.url.match(/\/r\/[^/]+/)?.[0] ?? "") : "";
  const date = s.publishedAt
    ? `posted ${formatDate(s.publishedAt)}`
    : "official page, undated";
  return (
    <li>
      <a
        href={s.url}
        target="_blank"
        rel="noreferrer"
        className={`block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px] ${FOCUS}`}
      >
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-small font-medium text-text">
            {s.host}
            {sub}
          </span>
          <span className="text-meta text-text-2">{date}</span>
        </span>
        {lead && (
          <span className="mt-1 block text-small text-text-2">{lead}</span>
        )}
        <span className="mt-1 block">
          <Quote text={quote} mark={mark} />
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
          <span>Read with Keenable {readStamp(s.readAt)}</span>
          <span className="inline-block rounded-chip border border-line px-2">
            REPLAY
          </span>
        </span>
      </a>
    </li>
  );
}

type Live =
  | { state: "idle" }
  | { state: "busy" }
  | { state: "ok"; text: string }
  | { state: "fallback"; text: string };

function Result({ sub, since }: { sub: Sub; since: string }) {
  const [live, setLive] = useState<Live>({ state: "idle" });
  const [copied, setCopied] = useState(false);
  const pay = sub.youPay;
  const paySrc = sub.sources[pay.source];
  const payQuote =
    paySrc.quotes.find((q) => q.includes(pay.price)) ?? paySrc.quotes[0];
  const best = bestOption(sub);
  const reports = sub.reports.map((r) => ({ ...r, s: sub.sources[r.source] }));
  const counted = sub.options.filter((o) => !o.uncounted);

  async function check() {
    setLive({ state: "busy" });
    const fallback: Live = {
      state: "fallback",
      text: `Keenable didn't answer in 6 s: showing the read from ${readStamp(paySrc.readAt)} (REPLAY)`,
    };
    try {
      const res = await fetch("/api/more/subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ optionId: sub.id }),
        signal: AbortSignal.timeout(8_000),
      });
      const j = await res.json();
      if (j.mode !== "LIVE")
        return setLive(
          j.reason === "timeout"
            ? fallback
            : {
                state: "fallback",
                text: `Keenable is busy right now: showing the read from ${readStamp(paySrc.readAt)} (REPLAY)`,
              },
        );
      const secs = (j.latencyMs / 1000).toFixed(1);
      const price = money(pay.cents, pay.currency);
      setLive(
        j.priceSeen
          ? {
              state: "ok",
              text: `live ${secs} s: still ${price} on ${paySrc.host}`,
            }
          : {
              state: "fallback",
              text: `live ${secs} s: this read of ${paySrc.host} doesn't show ${price} (the page varies by visitor). Showing the read from ${readStamp(paySrc.readAt)} (REPLAY)`,
            },
      );
    } catch {
      setLive(fallback);
    }
  }

  return (
    <>
      <section
        aria-labelledby="res-h"
        className="mt-6 rounded-sheet border border-line px-5 py-5"
      >
        <h2 id="res-h" className="text-body font-medium text-text">
          {sub.name}
        </h2>
        <p className="mt-1 text-small text-text-2">
          You probably pay{" "}
          <span className="font-figure font-medium text-you">
            {money(pay.cents, pay.currency)}
          </span>{" "}
          a month ({sub.who}).
        </p>
        {best && (
          <>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className="font-figure text-figure font-medium text-win">
                {money(best.savingPerYearCents!, best.currency)}
              </span>
              <span className="font-text text-body text-text-2">
                a year less
              </span>
            </p>
            <p className="mt-2 text-small text-text-2">
              <span className="whitespace-nowrap font-figure">
                {sumLine(sub, best)}
              </span>
              : {best.label} instead, both prices from {paySrc.host}.{" "}
              {best.when}
            </p>
          </>
        )}

        <h3 className="mt-6 text-small text-text-3">
          Cheaper on their own page
        </h3>
        <ul className="mt-2 flex flex-col gap-1">
          {counted.map((o) => (
            <li
              key={o.id}
              className="flex items-baseline justify-between gap-3 text-small"
            >
              <span className="text-text">
                {o.label}{" "}
                <span className="font-figure">
                  {money(o.cents, o.currency)}
                </span>
                {o.perPeople > 1
                  ? ` (${money(o.eachCents, o.currency)} each)`
                  : ""}
              </span>
              <span className="shrink-0 font-figure text-win">
                {money(o.savingPerYearCents!, o.currency, true)}/yr
              </span>
            </li>
          ))}
        </ul>

        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          <SourceRow
            s={paySrc}
            quote={payQuote}
            mark={pay.price}
            lead="What you pay"
          />
          {best && (
            <SourceRow
              s={sub.sources[best.source]}
              quote={
                sub.sources[best.source].quotes.find((q) =>
                  q.includes(best.price),
                ) ?? sub.sources[best.source].quotes[0]
              }
              mark={best.price}
              lead={best.label}
            />
          )}
        </ul>

        {sub.options.length > 1 && (
          <details className="mt-2">
            <summary
              className={`inline-flex min-h-11 cursor-pointer items-center text-small text-text-2 underline decoration-line underline-offset-4 ${FOCUS}`}
            >
              Show the other official prices
            </summary>
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
              {sub.options
                .filter((o) => o !== best)
                .map((o) => {
                  const s = sub.sources[o.source];
                  return (
                    <SourceRow
                      key={o.id}
                      s={s}
                      quote={
                        s.quotes.find((q) => q.includes(o.price)) ?? s.quotes[0]
                      }
                      mark={o.price}
                      lead={
                        o.uncounted
                          ? `${o.label}: not counted. ${o.when}`
                          : o.label
                      }
                    />
                  );
                })}
            </ul>
          </details>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={check}
            disabled={live.state === "busy"}
            className={`min-h-12 w-full rounded-control border border-scan px-4 text-body font-medium text-scan disabled:opacity-60 sm:w-auto ${FOCUS}`}
          >
            {live.state === "busy"
              ? `Reading ${paySrc.host} now…`
              : `Check live on ${paySrc.host}`}
          </button>
          <p
            aria-live="polite"
            className={`mt-2 text-small ${live.state === "ok" ? "text-scan" : "text-text-2"}`}
          >
            {live.state === "ok" || live.state === "fallback" ? live.text : ""}
          </p>
        </div>
      </section>
      <YourPrice sub={sub} />

      <section
        aria-labelledby="ret-h"
        className="mt-6 rounded-sheet border border-line px-5 py-5"
      >
        <h2 id="ret-h" className="text-body font-medium text-text">
          What others got when they went to cancel
        </h2>
        <p className="mt-1 text-small text-text-2">
          {sub.offers} of {reports.length} posts since {formatDate(since)} got
          an offer{sub.nothing > 0 ? `, ${sub.nothing} got nothing` : ""}.{" "}
          {sub.provenReports ? "" : "1 source, not proven. "}
          Not a promise, so it&apos;s not in the € above.
        </p>
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          {reports.map((r) => (
            <SourceRow
              key={r.source}
              s={r.s}
              quote={r.s.quotes[0]}
              lead={r.offer ? `Got ${r.got}` : r.got}
            />
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="script-h"
        className="mt-6 rounded-sheet border border-line px-5 py-5"
      >
        <h2 id="script-h" className="text-body font-medium text-text">
          The script
        </h2>
        <p className="mt-1 text-small text-text-2">{sub.flow.path}</p>
        <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-small text-text">
          {sub.flow.steps.map((st) => (
            <li key={st}>{st}</li>
          ))}
        </ol>
        <p className="mt-4 text-small text-text-3">
          If you reach a person or a chat, say:
        </p>
        <div className="mt-2 rounded-control bg-surface px-4 py-3 text-small text-text">
          {sub.flow.say.map((l) => (
            <p key={l} className="mt-2 first:mt-0">
              {l}
            </p>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard?.writeText(sub.flow.say.join("\n")).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
          className={`mt-3 min-h-11 rounded-control border border-line px-4 text-small text-text ${FOCUS}`}
        >
          {copied ? "Copied" : "Copy the words"}
        </button>
      </section>

      <section
        aria-labelledby="pack-h"
        className="mt-6 rounded-sheet border border-line px-5 py-5"
      >
        <h2 id="pack-h" className="text-body font-medium text-text">
          What a proof pack would hold
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-small text-text-2">
          <li>
            {Object.keys(sub.sources).length} quotes read with Keenable:{" "}
            {paySrc.host}&apos;s own prices and {reports.length} dated posts,
            each with its link, date and exact words.
          </li>
          <li>The cancel path and the words above.</li>
          <li>A reminder for the day a free month or discount ends.</li>
        </ul>
        <p className="mt-3 text-small text-text-2">
          Price rule: 20% of the proven saving, at most €29.
          {sub.pack ? (
            <>
              {" "}
              Here: 20% of {money(sub.pack.savingCents, "EUR")} is{" "}
              {money(Math.round(sub.pack.savingCents * 0.2), "EUR")}, so{" "}
              <span className="font-figure text-text">
                {money(sub.pack.priceCents, "EUR")}
              </span>
              .
            </>
          ) : (
            " Here the official saving is not in euros, so there is no pack price."
          )}
        </p>
      </section>
    </>
  );
}

export function SubsPicker({ data }: { data: SubsData }) {
  const [id, setId] = useState(data.subs[0]?.id ?? "");
  const sub = data.subs.find((s) => s.id === id) ?? data.subs[0];
  if (!sub)
    return (
      <p className="mt-8 text-body text-text-2">
        No subscription passed the evidence check today.
      </p>
    );
  const top = data.subs
    .map((s) => ({ s, o: bestOption(s) }))
    .filter((x): x is { s: Sub; o: Option } => !!x.o && x.o.currency === "EUR")
    .sort((a, b) => b.o.savingPerYearCents! - a.o.savingPerYearCents!)[0];
  return (
    <>
      {top && (
        <section
          aria-label="Biggest official saving"
          className="mt-6 rounded-sheet border border-line px-5 py-5"
        >
          <p className="text-small text-text-2">
            Biggest saving on an official price page
          </p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="font-figure text-figure font-medium text-win">
              {money(top.o.savingPerYearCents!, "EUR")}
            </span>
            <span className="font-text text-body text-text-2">a year</span>
          </p>
          <p className="mt-2 text-small text-text-2">
            {top.s.name} &rarr; {top.o.label}:{" "}
            <span className="whitespace-nowrap font-figure">
              {sumLine(top.s, top.o)}
            </span>
          </p>
        </section>
      )}

      <h2 className="mt-8 text-body font-medium text-text">
        Pick what you pay for
      </h2>
      <ul className="mt-3 flex flex-col gap-2" role="list">
        {data.subs.map((s) => {
          const on = s.id === sub.id;
          const best = bestOption(s);
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setId(s.id)}
                className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-left ${FOCUS} ${on ? "border-text bg-surface-2" : "border-line"}`}
              >
                <span className="min-w-0">
                  <span className="block text-small text-text-3">
                    {money(s.youPay.cents, s.youPay.currency)} a month,{" "}
                    {s.offers} of {s.reports.length} got a cancel offer
                  </span>
                  <span className="block text-body font-medium text-text">
                    {s.name}
                  </span>
                </span>
                {best && (
                  <span className="shrink-0 font-figure text-small font-medium text-win">
                    {money(best.savingPerYearCents!, best.currency, true)}/yr
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <Result key={sub.id} sub={sub} since={data.since} />

      <p className="mt-8 text-small text-text-3">
        Preview: proof packs for subscriptions are not on sale yet. Read with
        Keenable on {readStamp(data.readAt)} (Helsinki time); every quote was
        checked against the page text. Posts are what other people say happened
        to them.
      </p>
    </>
  );
}

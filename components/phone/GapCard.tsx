import { useState } from "react";
import type { Participant, PlanTerms, PriceSource } from "@/contracts/types";
import { pageDateIsOld, priceDate } from "@/lib/evidence/dates";

export const OPERATOR_NAMES: Record<string, string> = {
  dna: "DNA",
  elisa: "Elisa",
  telia: "Telia",
  telekom: "Telekom",
  vodafone: "Vodafone",
  o2: "O2",
};

/** "€34.99"; with `trim`, whole euros drop the cents ("€72"), as on counters and gap totals. */
export function formatEur(cents: number, trim = false): string {
  const eur = cents / 100;
  return trim && cents % 100 === 0 ? `€${eur.toFixed(0)}` : `€${eur.toFixed(2)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "3 Dec 2026" read straight from the ISO string, so the phone's time zone never shifts the day. */
export function formatDate(iso: string | null): string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "date not stated";
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** "29 Nov 2026", or "dated 16 Jun 2025, read 3 Dec 2026" for an old page (lib/evidence/dates.ts). */
export function sourceDate(s: Pick<PriceSource, "publishedAt" | "fetchedAt" | "isOperatorOwn">): string {
  // The day we read it first; the page's own date second, only when it is a different day.
  const read = `Read ${formatDate(s.fetchedAt)}`;
  const page = s.publishedAt ? formatDate(s.publishedAt) : null;
  return page && page !== formatDate(s.fetchedAt) ? `${read}, page dated ${page}` : read;
}

/** "12:05" Helsinki time, the same clock the wall shows, whatever the phone's own time zone. */
export function clock(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" });
}

/** The honesty tag: "Saved copy, read 12:05" (white, hairline chip; REPLAY mode, kept on the wall's show-your-work panel) or "live 1.8 s" (cyan). */
export function HonestyTag({ source }: { source: PriceSource }) {
  if (source.mode === "REPLAY") {
    return (
      <span className="inline-block rounded-chip border border-line px-2 text-meta text-text-2">
        Saved copy, read {clock(source.fetchedAt)}
      </span>
    );
  }
  const secs = source.latencyMs == null ? "" : ` ${(source.latencyMs / 1000).toFixed(1)} s`;
  return <span className="inline-block rounded-chip border border-scan px-2 text-meta text-scan">live{secs}</span>;
}

/** "3 Dec 12:50" in Helsinki time (the wall's clock), whatever the phone's own time zone. */
export function readStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}

/** "Read with Keenable · 3 Dec 12:50" + the honest mode: REPLAY (the page was read then; replayed from the cache) or LIVE 1.8 s. */
function KeenableRead({ source }: { source: PriceSource }) {
  const live = source.mode === "LIVE";
  const secs = live && source.latencyMs != null ? ` ${(source.latencyMs / 1000).toFixed(1)} s` : "";
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-text-2">
      <span>Read with Keenable &middot; {readStamp(source.fetchedAt)}</span>
      <span className={live ? "inline-block rounded-chip border border-scan px-2 text-scan" : "inline-block rounded-chip border border-line px-2 text-text-2"}>
        {live ? `LIVE${secs}` : "REPLAY"}
      </span>
    </span>
  );
}

/** A verbatim quote with the number we use underlined cyan. Null → "not stated". */
/** The figure to underline in a verbatim quote: the euro price first ("34,99 €/kk", "€34.99", "40,99 euroon"),
 *  then any decimal amount, then any number. "Ensimmäiset 12 kk 34,99 €/kk" → "34,99 €/kk", not "12". */
export function quotedFigure(text: string): RegExpMatchArray | null {
  return (
    text.match(/€\s?\d+[.,]\d{2}|\d+[.,]\d{2}\s?(?:€(?:\/kk)?|euro\w*)/i) ??
    text.match(/\d+[.,]\d{2}/) ??
    text.match(/\d+(?:[.,]\d+)?/)
  );
}

/** The English line for a verbatim quote, when the evidence carries one (PriceSource.english, from keenable-live). */
export function englishOf(s: PriceSource, field: keyof PlanTerms): string | null {
  return (s as PriceSource & { english?: Partial<Record<keyof PlanTerms, string>> }).english?.[field] ?? null;
}

/** "Translation: …" under a quote; renders nothing when there is no English for it. */
export function Translation({ text, className = "" }: { text: string | null; className?: string }) {
  if (!text) return null;
  return (
    <span lang="en" className={`block text-meta text-text-2 ${className}`}>
      <span className="text-text-3">Translation: </span>
      {text}
    </span>
  );
}

function QuoteLine({ text }: { text: string | undefined }) {
  if (!text) return <span className="text-small text-text-3">price not stated</span>;
  const m = quotedFigure(text);
  if (!m || m.index === undefined) return <span className="text-small text-text">&ldquo;{text}&rdquo;</span>;
  const end = m.index + m[0].length;
  return (
    <span className="text-small text-text">
      &ldquo;{text.slice(0, m.index)}
      <span className="underline decoration-scan decoration-2 underline-offset-4">{m[0]}</span>
      {text.slice(end)}&rdquo;
    </span>
  );
}

/** "DNA sells your exact plan to new customers for": the headline up to the price, which the hero sets in figures below. */
function headlineLead(headline: string, operator: string): string {
  return headline.match(/^.*?\bfor(?=\s)/)?.[0] ?? `${operator} sells your exact plan to new customers for`;
}

/** Splits "€6.00 less a month. €72 over the campaign." and sets each euro figure in the figure face, red (the gap). */
function Headline({ text }: { text: string }) {
  const parts = text.split(/(€\d+(?:[.,]\d+)*)/);
  return (
    <p className="text-title text-text">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="font-figure font-medium text-you">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function Sources({ sources, operatorName, keenableNote }: { sources: PriceSource[]; operatorName: string; keenableNote?: string }) {
  const [open, setOpen] = useState(false);
  const replay = sources.some((s) => s.mode === "REPLAY");
  return (
    <section aria-labelledby="sources-h" className="mt-8">
      <h2 id="sources-h" className="text-body font-medium text-text">
        Where this comes from
      </h2>
      <p className="mt-1 text-small text-text-2">
        Each price is a page Keenable read. We quote it word for word.
        {replay && " REPLAY: read at the time shown, replayed from our cache."}
      </p>
      {keenableNote && <p className="mt-1 text-small text-text-2">{keenableNote}</p>}
      {open ? (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          {sources.map((s) => (
            <li key={s.id}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px]"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-small font-medium text-text">{s.host}</span>
                  <span className={pageDateIsOld(s) ? "text-small text-text" : "text-meta text-text-2"}>
                    {pageDateIsOld(s) ? `read ${formatDate(priceDate(s).iso)}` : sourceDate(s)}
                  </span>
                </span>
                {pageDateIsOld(s) && (
                  <span className="block text-meta text-text-3">
                    page dated {formatDate(s.publishedAt)}; the price on it is today&apos;s
                  </span>
                )}
                {s.isOperatorOwn && (
                  <span className="block text-meta text-text-2">{operatorName}&apos;s own price page</span>
                )}
                <span className="mt-1 block">
                  <QuoteLine text={s.verbatim.campaignPriceCents} />
                  <Translation text={englishOf(s, "campaignPriceCents")} className="mt-1" />
                </span>
                <span className="mt-2 block">
                  <KeenableRead source={s} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {sources.map((s) => {
            const found = s.verbatim.campaignPriceCents;
            const figure = found ? (quotedFigure(found)?.[0] ?? found) : "price not stated";
            return (
              <li key={s.id} className="min-h-10 py-2">
                <span className="block min-w-0 text-small text-text">
                  {s.host} <span className="text-text-2">&middot; {figure}</span>
                </span>
                <KeenableRead source={s} />
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="mt-1 min-h-12 w-full py-2 text-left text-small text-text-2 underline decoration-line underline-offset-4"
      >
        {open ? "Hide the quotes" : `Show the ${sources.length === 1 ? "quote" : `${sources.length} quotes`} and dates`}
      </button>
    </section>
  );
}

/**
 * The gap hero and its dated sources (DESIGN.md, screen 2). `sources` may be null while they load
 * or when they failed: the gap still stands, the source block says so.
 */
export default function GapCard({
  participant,
  planName,
  sources,
  children,
}: {
  participant: Participant;
  planName: string;
  sources: PriceSource[] | null;
  /** Shown between the gap hero and the sources (the Buy pack CTA, must-keeps). */
  children?: React.ReactNode;
}) {
  const { gap } = participant;
  const operator = OPERATOR_NAMES[planOperator(gap.planKey)] ?? "Your operator";
  const noGap = gap.monthlyGapCents <= 0;

  return (
    <article>
      <p className="text-body text-text-2">{planName}</p>

      {!gap.proven ? (
        <div className="mt-4">
          {noGap ? (
            <p className="text-title text-text">
              We can&apos;t prove what {operator} charges new customers for your plan yet.
            </p>
          ) : (
            <Headline text={gap.headline} />
          )}
          <p className="mt-4 text-body text-text-2">
            {noGap
              ? "Not enough dated sources agree on a price. We need two before we call it a gap or not."
              : "Only one site shows this price. We need two that agree before we sell you proof."}
          </p>
        </div>
      ) : noGap ? (
        <div className="mt-4">
          <p className="text-title text-text">
            {gap.youPayCents < gap.newCustomerPriceCents ? "You already pay less than new customers." : "You pay what new customers pay."}
          </p>
          <p className="mt-4 text-body text-text-2">
            {operator} sells your plan to new customers for{" "}
            <span className="font-figure font-medium text-text">{formatEur(gap.newCustomerPriceCents)}</span> today. Nothing to claw back
            on this plan.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-title text-text">{headlineLead(gap.headline, operator)}</p>
          <p className="mt-2 font-figure text-figure font-medium text-web">{formatEur(gap.newCustomerPriceCents)}</p>
          <p className="mt-3 text-title text-you">
            You pay <span className="font-figure font-medium">{formatEur(gap.youPayCents)}</span>
          </p>
          <p className="mt-8 font-figure text-figure font-medium text-you" aria-label={`${formatEur(gap.totalGapCents, true)} over the campaign`}>
            {formatEur(gap.totalGapCents, true)}
          </p>
          <p className="mt-2 text-body text-text">over the campaign</p>
          <p className="text-small text-text-2">
            <span className="font-figure text-you">{formatEur(gap.monthlyGapCents, true)}</span> a month for {gap.months}{" "}
            months
          </p>
        </div>
      )}

      {!noGap && gap.proven ? null : (
        <dl className="mt-8 divide-y divide-line border-y border-line">
          {!(noGap && !gap.proven) && (
            <div className="flex items-baseline justify-between py-3">
              <dt className="text-small text-text-2">New customers pay today</dt>
              <dd className="font-figure text-body font-medium text-web">{formatEur(gap.newCustomerPriceCents)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between py-3">
            <dt className="text-small text-text-2">You pay</dt>
            <dd className={`font-figure text-body font-medium ${noGap && gap.proven ? "text-text" : "text-you"}`}>{formatEur(gap.youPayCents)}</dd>
          </div>
        </dl>
      )}

      {children}

      {sources === null ? (
        <p className="mt-8 text-small text-text-3">Loading sources</p>
      ) : sources.length === 0 ? (
        <p className="mt-8 text-small text-text-2">
          {gap.proven && !noGap ? "The sources didn't load. Your gap still stands." : "No dated sources found for this plan yet."}
        </p>
      ) : (
        <Sources sources={sources} operatorName={operator} keenableNote={(participant as Participant & { keenable?: { text?: string } }).keenable?.text} />
      )}
    </article>
  );
}

/** "FI:dna:huoleton-plus-5g-400m" → "dna" */
export function planOperator(planKey: string): string {
  return planKey.split(":")[1] ?? "";
}

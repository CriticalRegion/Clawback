"use client";
import { useId, useRef, useState, type FormEvent } from "react";
import type { DealOffer, DealsResponse } from "@/contracts/types";

// "Check any product": POST /api/deals → the cheapest shop page Keenable read, every other offer ranked,
// and a price-match message built only from the returned offer (shop, price, URL, read time).

const SUGGESTIONS = ["iPhone 15", "Dyson V15", "Nintendo Switch OLED"];
const TIMEOUT_MS = 6_000;
const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";
const BUTTON = `flex min-h-12 items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60 ${FOCUS}`;

function eur(cents: number) {
  const v = cents / 100;
  return `€${Number.isInteger(v) ? v : v.toFixed(2)}`;
}
function stamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}
/** "699", "699,90", "€ 1 299.50" → cents; null when blank; NaN when not a price. */
function parsePrice(raw: string): number | null {
  const s = raw.replace(/[€\s]/g, "").replace(",", ".");
  if (!s) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return NaN;
  const c = Math.round(Number(s) * 100);
  return c > 0 ? c : NaN;
}

function Chip({ o, latencyMs }: { o: DealOffer; latencyMs: number }) {
  return o.mode === "LIVE" ? (
    <span className="inline-block rounded-chip border border-scan px-2 text-scan">LIVE {(latencyMs / 1000).toFixed(1)} s</span>
  ) : (
    <span className="inline-block rounded-chip border border-line px-2">REPLAY</span>
  );
}

type State =
  | { s: "idle" }
  | { s: "busy"; query: string }
  | { s: "done"; data: DealsResponse; quotedCents: number | null }
  | { s: "error"; text: string; retry: boolean };

export default function DealSearch() {
  const qId = useId(), pId = useId();
  const [query, setQuery] = useState("");
  const [price, setPrice] = useState("");
  const [st, setSt] = useState<State>({ s: "idle" });
  const [copied, setCopied] = useState(false);
  const qRef = useRef<HTMLInputElement>(null);
  const quoted = parsePrice(price);
  const priceBad = quoted !== null && Number.isNaN(quoted);
  const busy = st.s === "busy";

  async function run(e?: FormEvent) {
    e?.preventDefault();
    const q = query.trim().replace(/\s+/g, " ");
    if (q.length < 2 || priceBad || busy) return qRef.current?.focus();
    const quotedCents = quoted !== null && !Number.isNaN(quoted) ? quoted : null;
    setSt({ s: "busy", query: q });
    setCopied(false);
    try {
      const r = await fetch("/api/deals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(quotedCents ? { query: q, priceCents: quotedCents } : { query: q }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (r.status === 429) return setSt({ s: "error", text: "Too many searches from this network: Keenable gets 10 a minute. Try again in a minute.", retry: true });
      if (!r.ok) return setSt({ s: "error", text: "That search didn't go through. Type a product name of 2 to 120 characters.", retry: false });
      const data = (await r.json()) as DealsResponse;
      setSt({ s: "done", data, quotedCents });
    } catch {
      setSt({ s: "error", text: `Keenable didn't answer in ${TIMEOUT_MS / 1000} s.`, retry: true });
    }
  }

  return (
    <section aria-labelledby={`${qId}-h`} className="mt-6 rounded-sheet border border-line px-5 py-5">
      <h2 id={`${qId}-h`} className="text-body font-medium text-text">Check any product</h2>
      <p className="mt-1 text-small text-text-2">We read Finnish and EU shop pages with Keenable right now and show the lowest price, with the page it came from.</p>

      <form onSubmit={run} className="mt-4 flex flex-col gap-3" noValidate>
        <div>
          <label htmlFor={qId} className="block text-meta text-text-2">What are you about to buy?</label>
          <input
            id={qId} ref={qRef} value={query} maxLength={120} autoComplete="off" enterKeyHint="search" placeholder="Dyson V15"
            onChange={(e) => setQuery(e.target.value)}
            className="mt-2 h-14 w-full rounded-control border border-text-3 bg-surface px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-scan focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => { setQuery(s); qRef.current?.focus(); }}
                className={`min-h-11 rounded-chip border px-3 text-small ${query === s ? "border-text bg-surface-2 text-text" : "border-line text-text-2"} ${FOCUS}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor={pId} className="block text-meta text-text-2">Price you were quoted (optional)</label>
          <div className={`mt-2 flex h-14 items-center rounded-control border bg-surface px-3 focus-within:border-scan focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-scan ${priceBad ? "border-text" : "border-text-3"}`}>
            <span aria-hidden className="font-figure text-body font-medium text-text-2">€</span>
            <input
              id={pId} value={price} inputMode="decimal" autoComplete="off" enterKeyHint="search" placeholder="699"
              aria-invalid={priceBad} aria-describedby={priceBad ? `${pId}-err` : undefined}
              onChange={(e) => setPrice(e.target.value)}
              className="ml-2 h-full min-w-0 flex-1 bg-transparent font-figure text-body font-medium text-you outline-none placeholder:text-text-3"
            />
          </div>
          {priceBad && <p id={`${pId}-err`} role="alert" className="mt-2 text-small text-text">Type a price in euros, like 699 or 699,90.</p>}
        </div>
        <button type="submit" disabled={busy || query.trim().length < 2 || priceBad} className={`${BUTTON} w-full sm:w-auto sm:self-start`}>
          {busy ? "Reading shop pages…" : "Find the best price"}
        </button>
      </form>

      <div aria-live="polite" aria-busy={busy}>
        {st.s === "busy" && <Skeleton query={st.query} />}
        {st.s === "error" && (
          <div className="mt-5 rounded-control border border-line px-4 py-3">
            <p className="text-small text-text">{st.text}</p>
            {st.retry && (
              <button type="button" onClick={() => run()} className={`mt-2 min-h-11 rounded-control border border-scan px-4 text-small font-medium text-scan ${FOCUS}`}>
                Try again
              </button>
            )}
          </div>
        )}
        {st.s === "done" && <Result data={st.data} quotedCents={st.quotedCents} copied={copied} setCopied={setCopied} />}
      </div>
    </section>
  );
}

function Skeleton({ query }: { query: string }) {
  return (
    <div className="mt-5">
      <p className="text-small text-scan">Reading shop pages for &ldquo;{query}&rdquo; with Keenable&hellip;</p>
      <div className="mt-3 animate-pulse rounded-sheet border border-line px-4 py-4 motion-reduce:animate-none">
        <div className="h-3 w-28 rounded-chip bg-surface-2" />
        <div className="mt-3 h-10 w-40 rounded-control bg-surface-2" />
        <div className="mt-3 h-3 w-full rounded-chip bg-surface-2" />
        <div className="mt-2 h-3 w-2/3 rounded-chip bg-surface-2" />
      </div>
      <div className="mt-3 animate-pulse space-y-2 motion-reduce:animate-none">
        <div className="h-14 rounded-control border border-line" />
        <div className="h-14 rounded-control border border-line" />
      </div>
    </div>
  );
}

function Result({ data, quotedCents, copied, setCopied }: { data: DealsResponse; quotedCents: number | null; copied: boolean; setCopied: (v: boolean) => void }) {
  const best = data.best ? data.offers[data.best.index] : undefined;
  if (!best) {
    return (
      <p className="mt-5 rounded-control border border-line px-4 py-3 text-small text-text-2">
        No shop page with a readable price for &ldquo;{data.query}&rdquo;. Try the full model name, like &ldquo;Dyson V15 Detect&rdquo;.
      </p>
    );
  }
  const others = data.offers.filter((o) => o !== best);
  const tied = others.filter((o) => o.priceCents === best.priceCents).map((o) => o.shop);
  const diff = quotedCents != null ? quotedCents - best.priceCents : null;
  const message = [
    `Hi, can you match this price for ${best.title}?`,
    `${best.shop} sells it for ${eur(best.priceCents)}: ${best.url}`,
    `I read that price on ${stamp(best.readAt)} (Helsinki time).`,
  ].join("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const t = document.createElement("textarea");
      t.value = message; document.body.appendChild(t); t.select();
      document.execCommand("copy"); t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <>
      <div className="mt-5 rounded-sheet border border-line bg-surface px-4 py-4">
        <p className="text-small text-text-2">
          Lowest of {data.offers.length} shop {data.offers.length === 1 ? "page" : "pages"}{tied.length ? `, tied with ${tied.join(", ")}` : ""}
        </p>
        <p className="mt-1 break-words text-body font-medium text-text">{best.shop}</p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={`font-figure font-medium text-win ${eur(best.priceCents).length > 5 ? "text-figure-s" : "text-figure"}`}>{eur(best.priceCents)}</span>
          {best.wasCents && best.discountPct ? <span className="text-small text-text-2">was {eur(best.wasCents)} on the page (&minus;{best.discountPct}%)</span> : null}
        </p>
        {diff != null && (
          <p className="mt-2 text-small text-text">
            {diff > 0 ? (
              <><span className="font-figure font-medium text-win">{eur(diff)}</span> less than the <span className="font-figure text-you">{eur(quotedCents!)}</span> you were quoted.</>
            ) : diff === 0 ? (
              <>Same as the <span className="font-figure text-you">{eur(quotedCents!)}</span> you were quoted: no shop we read beats it.</>
            ) : (
              <>Your quote of <span className="font-figure text-you">{eur(quotedCents!)}</span> is already {eur(-diff)} below every shop we read.</>
            )}
          </p>
        )}
        <a href={best.url} target="_blank" rel="noreferrer" className={`mt-3 block rounded-control border border-line px-3 py-3 ${FOCUS}`}>
          <span className="block break-words text-small text-text">&ldquo;{best.quote}&rdquo;</span>
          <span className="mt-1 block break-words text-meta text-text-2">{best.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
            <span>Read with Keenable · {stamp(best.readAt)}</span>
            <Chip o={best} latencyMs={data.keenable.latencyMs} />
          </span>
          <span className="mt-2 block text-small font-medium text-text underline decoration-line underline-offset-4">Open the offer at {best.shop} &rarr;</span>
        </a>
      </div>

      <div className="mt-4 rounded-sheet border border-line px-4 py-4">
        <h3 className="text-body font-medium text-text">Ask your shop to match it</h3>
        <p className="mt-1 text-small text-text-2">Built only from the page above. Paste it in the chat or email of the shop that quoted you.</p>
        <pre className="mt-3 whitespace-pre-wrap break-words rounded-control border border-line bg-surface px-3 py-3 font-text text-small text-text">{message}</pre>
        <button type="button" onClick={copy} className={`mt-3 min-h-12 w-full rounded-control border px-4 text-body font-medium sm:w-auto ${copied ? "border-win text-win" : "border-text text-text"} ${FOCUS}`}>
          {copied ? "Copied" : "Copy message"}
        </button>
      </div>

      {others.length > 0 && (
        <>
          <h3 className="mt-5 text-body font-medium text-text">Other shops, cheapest first</h3>
          <ol className="mt-2 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
            {others.map((o, i) => (
              <li key={o.url}>
                <a href={o.url} target="_blank" rel="noreferrer" className={`block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px] ${FOCUS}`}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 break-words text-small font-medium text-text">{i + 2}. {o.shop}</span>
                    <span className="shrink-0 font-figure text-small font-medium text-text">{eur(o.priceCents)}</span>
                  </span>
                  <span className="mt-1 block break-words text-small text-text">&ldquo;{o.quote}&rdquo;</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
                    <span>Read with Keenable · {stamp(o.readAt)}</span>
                    <Chip o={o} latencyMs={data.keenable.latencyMs} />
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </>
      )}

      <p className="mt-4 text-meta text-text-3">
        Keenable found {data.keenable.searched} pages; {data.keenable.fetched ? `read ${data.keenable.fetched} live in ${(data.keenable.latencyMs / 1000).toFixed(1)} s` : `none answered live in ${(data.keenable.latencyMs / 1000).toFixed(1)} s`}.
        {data.offers.some((o) => o.mode === "REPLAY") ? " REPLAY means an earlier read of the same page: open it to check the price before you buy." : ""} Quotes are copied from the page, word for word.
      </p>
    </>
  );
}

"use client";
import { useState } from "react";

export interface BuySource {
  ok: boolean; url: string; host: string; quote?: string; number?: string; priceCents?: number; readAt?: string;
  latencyMs?: number; pageDate?: string | null; comparison?: boolean; why?: string;
}
export interface BuyItem {
  id: string; name: string; variant: string; query: string; stickerLabel: string;
  sticker: BuySource; shops: BuySource[];
  proven: { priceCents: number; savingCents: number; hosts: string[] } | null;
  lowest: { host: string; priceCents: number; sources: number; comparison: boolean } | null;
}
export interface BuysData { builtAt: string; items: BuyItem[] }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const eur = (cents: number) => `€${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;
function stamp(iso?: string) {
  const d = new Date(iso ?? "");
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}
function day(iso?: string | null) {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "page date not stated";
}
const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";

function Quote({ s }: { s: BuySource }) {
  const q = s.quote ?? "";
  const i = s.number ? q.indexOf(s.number) : -1;
  return (
    <span className="text-small text-text">
      &ldquo;{i < 0 ? q : <>{q.slice(0, i)}<span className="underline decoration-scan decoration-2 underline-offset-4">{s.number}</span>{q.slice(i + (s.number ?? "").length)}</>}&rdquo;
    </span>
  );
}

type Live = { state: "idle" } | { state: "busy" } | { state: "ok"; text: string } | { state: "fallback"; text: string };

function message(it: BuyItem) {
  const ok = it.shops.filter((s) => s.ok && !s.comparison).sort((a, b) => (a.priceCents ?? 0) - (b.priceCents ?? 0));
  if (!it.proven || !it.sticker.ok) return "";
  const cheap = ok.filter((s) => (s.priceCents ?? 0) <= it.proven!.priceCents).slice(0, 2);
  const target = [...ok].reverse().find((s) => (s.priceCents ?? 0) > it.proven!.priceCents);
  const lines = [
    `Hi${target ? ` ${target.host}` : ""}, I am about to buy the ${it.name} (${it.variant}).`,
    `${cheap.map((s) => `${s.host} lists it at ${eur(s.priceCents ?? 0)} (${s.url}, read ${stamp(s.readAt)})`).join(" and ")}.`,
    target ? `Your page shows ${eur(target.priceCents ?? 0)} (${target.url}).` : "",
    `Can you match ${eur(it.proven.priceCents)} or better? If yes I will order today.`,
  ];
  return lines.filter(Boolean).join("\n");
}

export default function BuysPicker({ data }: { data: BuysData }) {
  const items = data.items.filter((i) => i.sticker.ok);
  const [sel, setSel] = useState(items[0]?.id ?? "");
  const [live, setLive] = useState<Record<string, Live>>({});
  const [copied, setCopied] = useState(false);
  const it = items.find((i) => i.id === sel) ?? items[0];
  if (!it) return <p className="mt-8 text-body text-text-2">No price could be proven from a dated page right now.</p>;
  const total = items.reduce((a, i) => a + (i.proven?.savingCents ?? 0), 0);
  const shops = it.shops.filter((s) => s.ok);
  const exact = shops.filter((s) => !s.comparison);
  const lv = live[it.id] ?? { state: "idle" };
  const msg = message(it);
  const lower = it.lowest && it.proven && it.lowest.priceCents < it.proven.priceCents ? it.lowest : null;

  async function check() {
    setLive((l) => ({ ...l, [it.id]: { state: "busy" } }));
    const read = exact[0]?.readAt ?? data.builtAt;
    const fallback = { state: "fallback", text: `Keenable didn't answer in 6 s: showing the read from ${stamp(read)} (REPLAY)` } as const;
    try {
      const r = await fetch("/api/more/big-buys", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ optionId: it.id }), signal: AbortSignal.timeout(7000) });
      const j = await r.json();
      if (!j.ok) return setLive((l) => ({ ...l, [it.id]: fallback }));
      const secs = (j.latencyMs / 1000).toFixed(1);
      const text = j.same ? `live ${secs} s: still ${eur(j.priceCents)} at ${j.host}` : `live ${secs} s: ${j.host} changed its page, re-check before you rely on ${eur(j.priceCents)}`;
      setLive((l) => ({ ...l, [it.id]: { state: "ok", text } }));
    } catch {
      setLive((l) => ({ ...l, [it.id]: fallback }));
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked: the text is selectable */ }
  }

  return (
    <>
      <section aria-label="Total saving" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <p className="text-small text-text-2">Cheaper than the sticker, proven today</p>
        <p className="mt-2 flex items-baseline gap-2"><span className="font-figure text-figure font-medium text-win">{eur(total)}</span><span className="font-text text-body text-text-2">across {items.filter((i) => i.proven).length} {items.filter((i) => i.proven).length === 1 ? "item" : "items"}</span></p>
        <p className="mt-2 text-small text-text-2">Each figure needs two shops at or below that price, on the exact same model and colour.</p>
      </section>

      <h2 className="mt-8 text-body font-medium text-text">Pick something you might buy</h2>
      <ul className="mt-3 flex flex-col gap-2" role="list">
        {items.map((i) => {
          const on = i.id === it.id;
          return (
            <li key={i.id}>
              <button type="button" aria-pressed={on} onClick={() => setSel(i.id)}
                className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-left ${FOCUS} ${on ? "border-text bg-surface-2" : "border-line"}`}>
                <span className="min-w-0">
                  <span className="block text-small text-text-3">Sticker <span className="font-figure text-you">{eur(i.sticker.priceCents ?? 0)}</span></span>
                  <span className="block text-body font-medium text-text">{i.name}</span>
                </span>
                {i.proven && <span className="shrink-0 font-figure text-small font-medium text-win">{eur(i.proven.savingCents)} less</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="res-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="res-h" className="text-body font-medium text-text">{it.name}</h2>
        <p className="mt-1 text-small text-text-2">{it.variant}</p>
        {it.proven ? (
          <>
            <p className="mt-4 flex items-baseline gap-2"><span className="font-figure text-figure font-medium text-win">{eur(it.proven.savingCents)}</span><span className="font-text text-body text-text-2">less than the sticker</span></p>
            <p className="mt-2 text-small text-text">
              Sticker <span className="font-figure text-you">{eur(it.sticker.priceCents ?? 0)}</span>. Selling for <span className="font-figure text-text">{eur(it.proven.priceCents)}</span> at {exact.filter((s) => (s.priceCents ?? 0) <= it.proven!.priceCents).length} shops today: <span className="font-figure text-win">{eur(it.proven.savingCents)}</span> less.
            </p>
            <p className="mt-2 text-small text-text-2">{shops.length} dated pages read with Keenable, every price checked against the page text.</p>
          </>
        ) : (
          <p className="mt-4 text-small text-text-2">1 source, not proven: no two shops sell this below the sticker today.</p>
        )}
        {lower && (
          <p className="mt-3 rounded-control border border-line px-3 py-2 text-small text-text-2">
            <span className="font-figure text-text">{eur(lower.priceCents)}</span> shows on {lower.host}, a comparison page across all colours: <span className="text-text">1 source, not proven</span> and not counted above.
          </p>
        )}

        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          {[it.sticker, ...shops].map((s, i) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className={`block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px] ${FOCUS}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-small font-medium text-text">{s.host}</span>
                  <span className="text-meta text-text-2">{i === 0 ? "Sticker (list price)" : s.comparison ? "Comparison page, all colours" : "Selling today"}</span>
                </span>
                <span className="mt-1 block"><Quote s={s} /></span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
                  <span>{day(s.pageDate)}, read with Keenable {stamp(s.readAt)}</span>
                  <span className="inline-block rounded-chip border border-line px-2">REPLAY</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-4">
          <button type="button" onClick={check} disabled={lv.state === "busy" || exact.length === 0}
            className={`min-h-12 w-full rounded-control border border-scan px-4 text-body font-medium text-scan disabled:opacity-60 sm:w-auto ${FOCUS}`}>
            {lv.state === "busy" ? "Reading the page now…" : "Check live"}
          </button>
          <p aria-live="polite" className={`mt-2 text-small ${lv.state === "ok" ? "text-scan" : "text-text-2"}`}>{lv.state === "ok" || lv.state === "fallback" ? lv.text : ""}</p>
        </div>
      </section>

      <section aria-labelledby="pack-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="pack-h" className="text-body font-medium text-text">What a proof pack would hold</h2>
        <p className="mt-1 text-small text-text-2">The sticker page and the shop pages above with their read times, and a price-match message ready to send.</p>
        {msg && (
          <>
            <pre className="mt-3 whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-control border border-line bg-surface px-3 py-3 font-text text-small text-text">{msg}</pre>
            <button type="button" onClick={copy} className={`mt-2 min-h-11 rounded-control border border-line px-4 text-small text-text ${FOCUS}`}>
              {copied ? "Copied" : "Copy the message"}
            </button>
          </>
        )}
        <p className="mt-3 text-small text-text-2">Price rule: 20% of the proven saving, at most €29.</p>
      </section>

      <p className="mt-8 text-small text-text-3">
        Read with Keenable on {stamp(data.builtAt)} (Helsinki time). Shop prices change daily and may differ in store: check the page before you pay.
      </p>
    </>
  );
}

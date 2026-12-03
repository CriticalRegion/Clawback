"use client";
import { useState } from "react";

export interface PerkSource {
  url: string; host: string; role: "eligibility" | "free" | "price" | "fx"; quote: string; gloss: string | null; number: string | null;
  publishedAt: string | null; fetchedAt: string; latencyMs: number; mode: "REPLAY"; verified: boolean;
}
export interface PerkOption {
  id: string; name: string; short: string; kind: "free" | "discount"; pitch: string; needs: string;
  claim: { label: string; url: string }; status: string; sourceCount: number; annualEur: number | null; annualApprox: boolean;
  annualNote: string | null; sources: PerkSource[]; live: { url: string; quote: string; number: string | null } | null;
}
export interface PerkAlso {
  id: string; name: string; why: string; claimUrl: string;
  source: { url: string; host: string; quote: string; publishedAt: string | null; fetchedAt: string };
}
export interface PerksData { generatedAt: string; options: PerkOption[]; also: PerkAlso[] }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const eur = (n: number, approx = false) => `${approx ? "≈" : ""}€${approx ? Math.round(n) : Number.isInteger(n) ? n : n.toFixed(2)}`;
function day(iso: string | null) {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "page date not stated";
}
function stamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}
const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";
const ROLE: Record<PerkSource["role"], string> = { eligibility: "Who gets it", free: "Your price", price: "Normal price", fx: "Euro rate" };

function Quote({ s }: { s: PerkSource }) {
  const i = s.number ? s.quote.indexOf(s.number) : -1;
  return (
    <span className="text-small text-text">
      &ldquo;{i < 0 ? s.quote : <>{s.quote.slice(0, i)}<span className="underline decoration-scan decoration-2 underline-offset-4">{s.number}</span>{s.quote.slice(i + (s.number ?? "").length)}</>}&rdquo;
    </span>
  );
}

type Live = { state: "idle" } | { state: "busy" } | { state: "ok"; text: string } | { state: "fallback"; text: string };

export default function PerksPicker({ data }: { data: PerksData }) {
  const [sel, setSel] = useState(data.options[0]?.id ?? "");
  const [live, setLive] = useState<Record<string, Live>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});
  const opt = data.options.find((o) => o.id === sel) ?? data.options[0];
  if (!opt) return <p className="mt-8 text-body text-text-2">No perk could be proven from an official page right now.</p>;
  const exact = data.options.filter((o) => o.annualEur != null && !o.annualApprox).reduce((a, o) => a + (o.annualEur ?? 0), 0);
  const approx = data.options.filter((o) => o.annualEur != null && o.annualApprox);
  const lv = live[opt.id] ?? { state: "idle" };

  async function check() {
    setLive((l) => ({ ...l, [opt.id]: { state: "busy" } }));
    const fallback = { state: "fallback", text: `Keenable didn't answer in 6 s: showing the read from ${stamp(opt.sources[0].fetchedAt)} (REPLAY)` } as const;
    try {
      const r = await fetch("/api/more/perks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ optionId: opt.id }), signal: AbortSignal.timeout(7000) });
      const j = await r.json();
      if (!j.ok) return setLive((l) => ({ ...l, [opt.id]: fallback }));
      const figure = opt.annualEur != null ? `${eur(opt.annualEur, opt.annualApprox)} a year` : "the price";
      const text = j.sameNumber ? `live ${(j.latencyMs / 1000).toFixed(1)} s: still ${figure}` : `live ${(j.latencyMs / 1000).toFixed(1)} s: the page changed, re-check before you rely on ${figure}`;
      setLive((l) => ({ ...l, [opt.id]: { state: "ok", text } }));
    } catch {
      setLive((l) => ({ ...l, [opt.id]: fallback }));
    }
  }

  const steps = [
    { id: "claim", label: `Open ${opt.claim.label}`, href: opt.claim.url },
    { id: "needs", label: opt.needs },
    ...opt.sources.filter((s) => s.role === "eligibility").map((s) => ({ id: "elig", label: `Keep the page that says who gets it (${s.host}, read ${stamp(s.fetchedAt)})`, href: s.url })),
  ];

  return (
    <>
      <section aria-label="What you already own" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <p className="text-small text-text-2">What you already own, in € a year</p>
        <p className="mt-2 font-figure text-figure-s font-medium text-win">{eur(exact)} <span className="text-small font-normal text-text-2">a year</span></p>
        <p className="mt-2 text-small text-text-2">
          Added up from {data.options.filter((o) => o.annualEur != null && !o.annualApprox).length} perks with an official € price next to an official &ldquo;who gets it&rdquo; page. Spotify counts only the gap between the student and the Individual price.
          {approx.map((o) => ` Plus about ${eur(Math.round(o.annualEur ?? 0))} for ${o.name}, converted from US$ at the ECB rate, so not in the total.`)}
        </p>
      </section>

      <h2 className="mt-8 text-body font-medium text-text">Pick a perk</h2>
      <ul className="mt-3 flex flex-col gap-2" role="list">
        {data.options.map((o) => {
          const on = o.id === opt.id;
          return (
            <li key={o.id}>
              <button type="button" aria-pressed={on} onClick={() => setSel(o.id)}
                className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-left ${FOCUS} ${on ? "border-text bg-surface" : "border-line"}`}>
                <span className="min-w-0">
                  <span className="block text-small text-text-3">{o.short} &middot; {o.kind === "free" ? "free" : "cheaper"}</span>
                  <span className="block text-body font-medium text-text">{o.name}</span>
                </span>
                {o.annualEur != null && <span className="shrink-0 font-figure text-small font-medium text-win">{eur(o.annualEur, o.annualApprox)}/yr</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="res-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="res-h" className="text-body font-medium text-text">{opt.name}</h2>
        <p className="mt-1 text-small text-text-2">{opt.pitch}</p>
        {opt.annualEur != null && (
          <>
            <p className="mt-4 font-figure text-figure-s font-medium text-win">{eur(opt.annualEur, opt.annualApprox)} <span className="text-small font-normal text-text-2">a year you already have</span></p>
            <p className="mt-2 text-small text-text-2">{opt.annualNote}</p>
          </>
        )}
        <p className="mt-3 text-small text-text-2">
          {opt.sourceCount === 1 ? "1 source, not proven." : `${opt.sourceCount} official pages, every quote checked against the page text.`}
        </p>

        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          {opt.sources.filter((s) => s.verified).map((s, i) => (
            <li key={i}>
              <a href={s.url} target="_blank" rel="noreferrer" className={`block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px] ${FOCUS}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-small font-medium text-text">{s.host}</span>
                  <span className="text-meta text-text-2">{ROLE[s.role]} &middot; {day(s.publishedAt)}</span>
                </span>
                <span className="mt-1 block"><Quote s={s} /></span>
                {s.gloss && <span lang="en" className="mt-1 block text-meta text-text-2">In English: {s.gloss}</span>}
                <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
                  <span>Read with Keenable &middot; {stamp(s.fetchedAt)}</span>
                  <span className="inline-block rounded-chip border border-line px-2">REPLAY</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-4" aria-live="polite">
          <button type="button" onClick={check} disabled={lv.state === "busy" || !opt.live}
            className={`min-h-12 w-full rounded-control border border-scan px-4 text-body font-medium text-scan disabled:opacity-60 sm:w-auto ${FOCUS}`}>
            {lv.state === "busy" ? "Reading the page now…" : "Check live"}
          </button>
          {lv.state === "ok" && <p className="mt-2 text-small text-scan">{lv.text}</p>}
          {lv.state === "fallback" && <p className="mt-2 text-small text-text-2">{lv.text}</p>}
        </div>
      </section>

      <section aria-labelledby="pack-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="pack-h" className="text-body font-medium text-text">What a proof pack would hold</h2>
        <p className="mt-1 text-small text-text-2">The pages above with their dates, and the steps to claim it, as a checklist.</p>
        <ul className="mt-3 flex flex-col">
          {steps.map((st, i) => {
            const key = `${opt.id}-${i}`;
            return (
              <li key={key}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                  <input type="checkbox" checked={!!done[key]} onChange={() => setDone((d) => ({ ...d, [key]: !d[key] }))} className="mt-1 h-5 w-5 shrink-0 accent-scan" />
                  <span className="text-small text-text">
                    {"href" in st && st.href ? <a href={st.href} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4">{st.label}</a> : st.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-small text-text-2">Price rule: 20% of the proven saving, at most €29.</p>
      </section>

      {data.also.length > 0 && (
        <section aria-labelledby="also-h" className="mt-6">
          <h2 id="also-h" className="text-body font-medium text-text">Also included</h2>
          <p className="mt-1 text-small text-text-2">Free with the same email, but no € because we could not prove a like-for-like price.</p>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-sheet border border-line">
            {data.also.map((a) => (
              <li key={a.id} className="px-4 py-3">
                <a href={a.claimUrl} target="_blank" rel="noreferrer" className={`block min-h-11 ${FOCUS}`}>
                  <span className="block text-body font-medium text-text">{a.name}</span>
                  <span className="mt-1 block text-small text-text">&ldquo;{a.source.quote}&rdquo;</span>
                  <span className="mt-1 block text-meta text-text-2">{a.source.host} &middot; {day(a.source.publishedAt)} &middot; read {stamp(a.source.fetchedAt)} &middot; REPLAY</span>
                  <span className="mt-1 block text-meta text-text-2">{a.why}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-small text-text-3">
        Preview: proof packs for perks are not on sale yet. Read from the official pages with Keenable on {stamp(data.generatedAt)} (Helsinki time). Eligibility depends on your own school and country: check the page before you claim.
      </p>
    </>
  );
}

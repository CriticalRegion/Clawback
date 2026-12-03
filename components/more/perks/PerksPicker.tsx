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

// "What do you have?": each toggle is a condition one perk's official "who gets it" quote states (data/more/perks.json, role "eligibility").
const HAVE = [
  { id: "uni", label: "University in Finland" }, // spotify.com/fi: "kirjoilla hyväksytyssä korkeakoulussa"
  { id: "adult", label: "18 or older" }, // spotify.com/fi: "olet yli 18-vuotias"
  { id: "email", label: "School email" }, // notion.com: "education institution's email"; education.github.com: "school-issued email address"
  { id: "proof", label: "Proof of enrolment" }, // education.github.com: "and/or official, dated proof of enrollment"
] as const;
type HaveId = (typeof HAVE)[number]["id"];
// all: every condition must hold; any: one is enough ("and/or").
const RULE: Record<string, { all?: HaveId[]; any?: HaveId[] }> = {
  spotify: { all: ["uni", "adult"] },
  notion: { all: ["email"] },
  github: { any: ["email", "proof"] },
};
function missing(id: string, have: Record<HaveId, boolean>): string[] {
  const r = RULE[id];
  if (!r) return [];
  if (r.all) return r.all.filter((h) => !have[h]).map((h) => HAVE.find((x) => x.id === h)!.label);
  if (r.any && !r.any.some((h) => have[h])) return [r.any.map((h) => HAVE.find((x) => x.id === h)!.label).join(" or ")];
  return [];
}
// What you would be paying without the perk: the product the official price quote is about.
const PAID_NAME: Record<string, string> = { spotify: "Spotify Premium", notion: "Notion Plus", github: "Copilot Pro" };
function money(s: PerkSource | undefined): string | null {
  if (!s?.number) return null;
  const n = Number(s.number.replace(",", "."));
  if (!Number.isFinite(n)) return null;
  const v = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return s.quote.includes("$") ? `US$${v}` : `€${v}`;
}

type Live = { state: "idle" } | { state: "busy" } | { state: "ok"; text: string } | { state: "fallback"; text: string };

export default function PerksPicker({ data }: { data: PerksData }) {
  const [sel, setSel] = useState(data.options[0]?.id ?? "");
  const [live, setLive] = useState<Record<string, Live>>({});
  const [allSources, setAllSources] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [have, setHave] = useState<Record<HaveId, boolean>>({ uni: true, adult: true, email: true, proof: true });
  const [paying, setPaying] = useState<Record<string, boolean>>({});
  const opt = data.options.find((o) => o.id === sel) ?? data.options[0];
  if (!opt) return <p className="mt-8 text-body text-text-2">No perk could be proven from an official page right now.</p>;
  const priced = data.options.filter((o) => o.annualEur != null && !o.annualApprox);
  const pricedOk = priced.filter((o) => missing(o.id, have).length === 0);
  const exact = pricedOk.reduce((a, o) => a + (o.annualEur ?? 0), 0);
  const payList = data.options.filter((o) => paying[o.id] && o.annualEur != null && missing(o.id, have).length === 0);
  const payApprox = payList.some((o) => o.annualApprox);
  const paySum = payList.reduce((a, o) => a + (o.annualEur ?? 0), 0);
  const optMissing = missing(opt.id, have);
  const priceSrc = opt.sources.find((s) => s.verified && s.role === "price" && s.number);
  const freeSrc = opt.sources.find((s) => s.verified && s.role === "free" && s.number);
  const payNow = money(priceSrc);
  const sourceLine = opt.sourceCount === 1 ? "1 source, not proven." : `${opt.sourceCount} official pages, every quote checked against the page text.`;
  const studentPrice = opt.kind === "free" ? "€0" : money(freeSrc);
  const lv = live[opt.id] ?? { state: "idle" };
  const verified = opt.sources.filter((s) => s.verified);
  const firstOf = (role: PerkSource["role"]) => verified.find((s) => s.role === role);
  const headline = [firstOf("eligibility"), firstOf("price")].filter((s): s is PerkSource => !!s);
  const collapsed = headline.length ? headline : verified.slice(0, 2);
  const shown = allSources[opt.id] ? verified : collapsed;
  const expanded = !!allSources[opt.id];
  const canToggle = verified.length > collapsed.length;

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
      <section aria-labelledby="have-h" className="mt-6 rounded-sheet border border-line px-4 py-5 sm:px-5">
        <h2 id="have-h" className="text-body font-medium text-text">What do you have?</h2>
        <ul className="mt-3 flex flex-wrap gap-1.5" role="list">
          {HAVE.map((h) => (
            <li key={h.id}>
              <button type="button" aria-pressed={have[h.id]} onClick={() => setHave((v) => ({ ...v, [h.id]: !v[h.id] }))}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-chip border px-2 text-small ${FOCUS} ${have[h.id] ? "border-text bg-surface-2 text-text" : "border-line text-text-3"}`}>
                <span aria-hidden="true" className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border text-[11px] leading-none ${have[h.id] ? "border-text" : "border-line"}`}>{have[h.id] ? "✓" : ""}</span>
                {h.label}
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite">
          <p className="mt-4 flex flex-wrap items-baseline gap-x-2"><span className={`font-figure text-figure font-medium ${exact > 0 ? "text-win" : "text-text-3"}`}>{eur(exact)}</span><span className="font-text text-body text-text-2">a year you already have</span></p>
          <p className="mt-1 text-small text-text-2">
            {pricedOk.length} of {priced.length} perks priced in € match, by their official &ldquo;who gets it&rdquo; pages.
            {payList.length > 0 && <> You pay full price for <span className="text-you">{payList.map((o) => PAID_NAME[o.id] ?? o.name).join(" and ")}</span> now: switch and keep <span className="font-figure font-medium text-win">{eur(paySum, payApprox)}</span> a year.</>}
          </p>
        </div>
      </section>

      <ul aria-label="Pick a perk" className="mt-4 flex flex-col gap-2" role="list">
        {data.options.map((o) => {
          const on = o.id === opt.id;
          const miss = missing(o.id, have);
          const elig = o.sources.find((s) => s.verified && s.role === "eligibility");
          return (
            <li key={o.id}>
              <button type="button" aria-pressed={on} onClick={() => setSel(o.id)}
                className={`flex min-h-14 w-full flex-col rounded-control border px-4 py-3 text-left ${FOCUS} ${on ? "border-text bg-surface-2" : "border-line"}`}>
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-small text-text-3">{o.short}, {o.kind === "free" ? "free" : "cheaper"}{paying[o.id] ? <span className="text-you">, paying full price</span> : null}</span>
                    <span className={`block text-body font-medium ${miss.length ? "text-text-3" : "text-text"}`}>{o.name}</span>
                  </span>
                  {o.annualEur != null && <span className="shrink-0 text-right"><span className={`font-figure text-small font-medium ${miss.length ? "text-text-3 line-through" : "text-win"}`}>{eur(o.annualEur, o.annualApprox)}</span><span className="text-meta text-text-2"> a year</span></span>}
                </span>
                {miss.length > 0 && (
                  <span className="mt-1 block text-meta text-text-2">
                    Needs: {miss.join(" and ")}. {elig ? <>{elig.host}: &ldquo;{elig.quote}&rdquo;</> : null}
                  </span>
                )}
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
            <p className="mt-4 flex items-baseline gap-2"><span className="font-figure text-figure font-medium text-win">{eur(opt.annualEur, opt.annualApprox)}</span><span className="font-text text-body text-text-2">a year</span></p>
            <p className="mt-2 text-small text-text-2">{opt.annualNote}{opt.annualApprox ? ". Converted from US$, so not in the total above." : opt.kind === "discount" ? ". Only the gap counts: you still pay the student price." : "."} {sourceLine}</p>
          </>
        )}
        {opt.annualEur == null && <p className="mt-3 text-small text-text-2">{sourceLine}</p>}
        {payNow && studentPrice && opt.annualEur != null && (
          <div className="mt-3">
            <button type="button" role="switch" aria-checked={!!paying[opt.id]} onClick={() => setPaying((v) => ({ ...v, [opt.id]: !v[opt.id] }))}
              className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-control border px-3 text-left text-small ${FOCUS} ${paying[opt.id] ? "border-you text-text" : "border-line text-text-2"}`}>
              <span>I pay for {PAID_NAME[opt.id] ?? opt.name} now</span>
              <span aria-hidden="true" className={`relative h-6 w-10 shrink-0 rounded-full border ${paying[opt.id] ? "border-you bg-you/20" : "border-line"}`}>
                <span className={`absolute top-[3px] h-4 w-4 rounded-full transition-[left] ${paying[opt.id] ? "left-[19px] bg-you" : "left-[3px] bg-text-3"}`} />
              </span>
            </button>
            {paying[opt.id] && (
              <div className="mt-2 rounded-control border border-line px-3 py-2">
                <p className="text-small text-text">
                  You pay <span className="font-figure font-medium text-you">{payNow}</span><span className="text-you"> a month</span> for {PAID_NAME[opt.id] ?? opt.name}; the student price is <span className="font-figure font-medium text-win">{studentPrice}</span>: switch and keep <span className="font-figure font-medium text-win">{eur(opt.annualEur, opt.annualApprox)}</span><span className="text-win"> a year</span>.
                  {optMissing.length > 0 && <span className="text-text-2"> Only if you have: {optMissing.join(" and ")}.</span>}
                </p>
                {priceSrc && (
                  <a href={priceSrc.url} title={priceSrc.url} target="_blank" rel="noreferrer" className={`flex min-h-11 items-center text-meta text-text-2 underline decoration-line underline-offset-4 ${FOCUS}`}>
                    Official price: {priceSrc.host} · read {stamp(priceSrc.fetchedAt)} (REPLAY)
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
          {verified.filter((s) => shown.includes(s)).map((s, i) => (
            <li key={i}>
              <a href={s.url} target="_blank" rel="noreferrer" className={`block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px] ${FOCUS}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-small font-medium text-text">{s.host}</span>
                  <span className="text-meta text-text-2">{ROLE[s.role]}{s.publishedAt ? `, ${day(s.publishedAt)}` : ""}</span>
                </span>
                <span className="mt-1 block"><Quote s={s} /></span>
                {s.gloss && <span lang="en" className="mt-1 block text-meta text-text-2">In English: {s.gloss}</span>}
                <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
                  <span>Read with Keenable · {stamp(s.fetchedAt)}</span>
                  <span className="inline-block rounded-chip border border-line px-2">REPLAY</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={check} disabled={lv.state === "busy" || !opt.live}
              className={`min-h-12 flex-1 rounded-control border border-scan px-4 text-body font-medium text-scan disabled:opacity-60 sm:flex-none ${FOCUS}`}>
              {lv.state === "busy" ? "Reading the page now…" : "Check live"}
            </button>
            {canToggle && (
              <button type="button" aria-expanded={expanded} onClick={() => setAllSources((a) => ({ ...a, [opt.id]: !a[opt.id] }))}
                className={`min-h-11 shrink-0 text-small text-text-2 underline decoration-line underline-offset-4 ${FOCUS}`}>
                {expanded ? "Fewer sources" : `All ${verified.length} sources`}
              </button>
            )}
          </div>
          <p aria-live="polite" className={`mt-2 text-small ${lv.state === "ok" ? "text-scan" : "text-text-2"}`}>{lv.state === "ok" || lv.state === "fallback" ? lv.text : ""}</p>
        </div>
      </section>

      <section aria-labelledby="pack-h" className="mt-6 rounded-sheet border border-line px-5 py-5">
        <h2 id="pack-h" className="text-body font-medium text-text">What a proof pack would hold</h2>
        <p className="mt-1 text-small text-text-2">The dated pages above, and the steps to claim it.</p>
        <ul className="mt-3 flex flex-col">
          {steps.map((st, i) => {
            const key = `${opt.id}-${i}`;
            return (
              <li key={key}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                  <input type="checkbox" checked={!!done[key]} onChange={() => setDone((d) => ({ ...d, [key]: !d[key] }))} className="mt-1 h-5 w-5 shrink-0 accent-scan" />
                  <span className="text-small text-text">
                    {"href" in st && st.href ? <a href={st.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline decoration-line underline-offset-4">{st.label}</a> : st.label}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-small text-text-2">Price rule: 20% of the proven saving, at most €29.</p>
      </section>

      {data.also.length > 0 && (
        <details className="mt-6 rounded-sheet border border-line">
          <summary className={`flex min-h-12 cursor-pointer items-center px-4 text-body font-medium text-text ${FOCUS}`}>
            {data.also.length} more free with your email
          </summary>
          <p className="px-4 text-small text-text-2">No € for these: we could not prove a like-for-like price.</p>
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {data.also.map((a) => (
              <li key={a.id} className="px-4 py-3">
                <a href={a.claimUrl} target="_blank" rel="noreferrer" className={`block min-h-11 ${FOCUS}`}>
                  <span className="block text-body font-medium text-text">{a.name}</span>
                  <span className="mt-1 block text-small text-text">&ldquo;{a.source.quote}&rdquo;</span>
                  <span className="mt-1 block text-meta text-text-2">{a.source.host}, {day(a.source.publishedAt)}, read {stamp(a.source.fetchedAt)} (REPLAY)</span>
                  <span className="mt-1 block text-meta text-text-2">{a.why}</span>
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="mt-8 text-small text-text-3">
        Read with Keenable · {stamp(data.generatedAt)} (Helsinki time). Eligibility depends on your school and country: check the page before you claim.
      </p>
    </>
  );
}

"use client";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { AnythingAnswer, AnythingOffer, Period } from "@/lib/anything";
import type { PhotoAnswer } from "@/lib/anything/photo";

// "What do you pay for?": POST /api/anything → the lowest price Keenable found today in your period, each price a quote
// copied from the page (checked word for word in code), the gap in gold, and a 3-line message asking for that price.

const EXAMPLES = ["Netflix", "Dyson V15", "gym membership Helsinki", "DNA 5G 400M"];
const PERIODS: { id: Period; label: string; per: string }[] = [
  { id: "month", label: "a month", per: "a month" },
  { id: "year", label: "a year", per: "a year" },
  { id: "once", label: "once", per: "" },
];
const TIMEOUT_MS = 20_000;
const PHOTO_TIMEOUT_MS = 28_000;
const PHOTO_MAX_PX = 1280;
const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";
const BUTTON = `flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60 ${FOCUS}`;

function eur(cents: number) {
  const v = cents / 100;
  return `€${Number.isInteger(v) ? v.toLocaleString("en-GB") : v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function stamp(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} ${p.hour}:${p.minute}`;
}
/** "13,99", "13.99", "€ 1 299,50", "699 €", "12,99 €/kk" → cents; null when blank; NaN when not a price. */
function parseCents(raw: string): number | null {
  const s = raw.replace(/€|eur\w*|\/\s*(kk|mo|month|kuukausi|v|year|vuosi)\w*/gi, "").replace(/[\s ]/g, "");
  if (!s) return null;
  // "1.299,50" / "1,299.50": the last separator with 1-2 digits after it is the decimal one.
  const m = s.match(/^(\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,](\d{1,2}))?$/);
  if (!m) return NaN;
  const c = Number(m[1].replace(/[.,]/g, "")) * 100 + (m[2] ? Number(m[2].padEnd(2, "0")) : 0);
  return c > 0 && c < 10_000_000 ? c : NaN;
}
const perText = (p: Period | null) => (p === "month" ? " a month" : p === "year" ? " a year" : p === "once" ? "" : "");

/** The quote with the price figure underlined (first number in it that is the price). */
function Quote({ o }: { o: AnythingOffer }) {
  const re = /\d{1,3}(?:[ ., ]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?/g;
  for (const m of o.quote.matchAll(re)) {
    const s = m[0].replace(/[\s ]/g, "");
    const dec = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
    const n = dec >= 0 && s.length - dec - 1 <= 2 ? Number(s.slice(0, dec).replace(/[.,]/g, "") + "." + s.slice(dec + 1)) : Number(s.replace(/[.,]/g, ""));
    if (Math.round(n * 100) === o.priceCents) {
      const i = m.index ?? 0;
      return <>&ldquo;{o.quote.slice(0, i)}<span className="underline decoration-win decoration-2 underline-offset-4">{m[0]}</span>{o.quote.slice(i + m[0].length)}&rdquo;</>;
    }
  }
  return <>&ldquo;{o.quote}&rdquo;</>;
}

function Chip({ o }: { o: AnythingOffer }) {
  const live = o.mode === "LIVE"
    ? <span className="inline-block rounded-chip border border-scan px-2 text-scan">LIVE</span>
    : <span className="inline-block rounded-chip border border-line px-2">REPLAY</span>;
  if (!o.student) return live;
  return <>{live} <span className="inline-block rounded-chip border border-win px-2 text-win">Student price</span></>;
}

/** A phone photo (often 4000 px, 3-8 MB) → a JPEG data URL at most 1280 px on its long side, quality 0.8 (a few hundred kB). */
async function shrink(file: File): Promise<string> {
  let src: ImageBitmap | HTMLImageElement;
  try {
    src = await createImageBitmap(file);
  } catch {
    const url = URL.createObjectURL(file);
    try {
      src = await new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    } finally { URL.revokeObjectURL(url); }
  }
  const k = Math.min(1, PHOTO_MAX_PX / Math.max(src.width, src.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(src.width * k)); canvas.height = Math.max(1, Math.round(src.height * k));
  canvas.getContext("2d")!.drawImage(src, 0, 0, canvas.width, canvas.height);
  if ("close" in src) src.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

type State =
  | { s: "idle" }
  | { s: "busy"; query: string; photo?: true }
  | { s: "done"; data: AnythingAnswer; seen?: PhotoAnswer["seen"] }
  | { s: "error"; text: string; retry: boolean };

export default function AnythingBox() {
  const qId = useId(), pId = useId();
  const [query, setQuery] = useState("");
  const [price, setPrice] = useState("");
  const [period, setPeriod] = useState<Period>("month");
  const [student, setStudent] = useState(false);
  const [st, setSt] = useState<State>({ s: "idle" });
  const [ph, setPh] = useState(0);
  const qRef = useRef<HTMLInputElement>(null);
  const photoId = `${qId}-photo`;
  const you = parseCents(price);
  const priceBad = you !== null && Number.isNaN(you);
  const busy = st.s === "busy";

  useEffect(() => {
    if (query) return;
    const t = setInterval(() => setPh((i) => (i + 1) % EXAMPLES.length), 2200);
    return () => clearInterval(t);
  }, [query]);

  async function run(e?: FormEvent) {
    e?.preventDefault();
    const q = query.trim().replace(/\s+/g, " ");
    if (q.length < 2 || priceBad || busy) return qRef.current?.focus();
    setSt({ s: "busy", query: q });
    try {
      const r = await fetch("/api/anything", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q, period, ...(student ? { student: true } : {}), ...(you && !Number.isNaN(you) ? { youPayCents: you } : {}) }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (r.status === 429) return setSt({ s: "error", text: "Too many live searches from this network right now. Try again in a minute.", retry: true });
      if (!r.ok) return setSt({ s: "error", text: "That search didn't go through. Type what you pay for in 2 to 120 characters.", retry: false });
      setSt({ s: "done", data: (await r.json()) as AnythingAnswer });
    } catch {
      setSt({ s: "error", text: `Keenable didn't answer in ${TIMEOUT_MS / 1000} s. Nothing was guessed: try again, or a shorter name.`, retry: true });
    }
  }

  // A photo instead of typing: shrink it here, POST /api/photo, same result. A typed price (and its period) is sent along;
  // with no typed price the photo decides (the price and period printed in it, if any).
  async function runPhoto(file: File | undefined) {
    if (!file || busy) return;
    setSt({ s: "busy", query: "your photo", photo: true });
    let image: string;
    try { image = await shrink(file); } catch {
      return setSt({ s: "error", text: "We couldn't open that photo on this phone. Try another photo, or type the name.", retry: false });
    }
    try {
      const typed = you && !Number.isNaN(you) ? { youPayCents: you, period } : {};
      const r = await fetch("/api/photo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image, ...typed, ...(student ? { student: true } : {}) }),
        signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS),
      });
      if (r.status === 429) return setSt({ s: "error", text: "Too many photos from this network right now. Try again in a minute, or type the name.", retry: false });
      if (r.status === 422) return setSt({ s: "error", text: "We couldn't read a product name in that photo. Get the name or label in the picture, or type it.", retry: false });
      if (r.status === 413) return setSt({ s: "error", text: "That photo is still too large after shrinking. Try another photo, or type the name.", retry: false });
      if (r.status === 503) return setSt({ s: "error", text: "Photo reading is switched off on this server. Type the name instead.", retry: false });
      if (!r.ok) return setSt({ s: "error", text: "We couldn't read that photo. Nothing was guessed: try again, or type the name.", retry: false });
      const { seen, ...data } = (await r.json()) as PhotoAnswer;
      setQuery(seen.productName); setPeriod(data.period);
      setSt({ s: "done", data, seen });
    } catch {
      setSt({ s: "error", text: `No answer in ${PHOTO_TIMEOUT_MS / 1000} s. Nothing was guessed: try again, or type the name.`, retry: false });
    }
  }

  return (
    <section id="anything" aria-labelledby={`${qId}-h`} className="scroll-mt-6 rounded-sheet border border-line bg-surface px-5 py-5">
      <h2 id={`${qId}-h`} className="text-title font-medium text-text">Type anything you pay for</h2>
      <p className="mt-1 text-small text-text-2">Keenable reads the web for it right now. We show who sells it for less today, each price copied word for word from the page.</p>

      <form onSubmit={run} className="mt-4 flex flex-col gap-3" noValidate>
        <div>
          <label htmlFor={qId} className="block text-meta text-text-2">What do you pay for?</label>
          <input
            id={qId} ref={qRef} value={query} maxLength={120} autoComplete="off" enterKeyHint="search" placeholder={EXAMPLES[ph]}
            onChange={(e) => setQuery(e.target.value)}
            className="mt-2 h-14 w-full rounded-control border border-text-3 bg-surface px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-scan focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
          />
        </div>
        <div>
          <label htmlFor={pId} className="block text-meta text-text-2">You pay (optional)</label>
          <div className="mt-2 flex gap-2">
            <div className={`flex h-14 min-w-0 flex-1 items-center rounded-control border bg-surface px-3 focus-within:border-scan focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-scan ${priceBad ? "border-you" : "border-text-3"}`}>
              <span aria-hidden className="font-figure text-body font-medium text-text-2">€</span>
              <input
                id={pId} value={price} inputMode="decimal" autoComplete="off" enterKeyHint="search" placeholder="13,99"
                aria-invalid={priceBad} aria-describedby={priceBad ? `${pId}-err` : undefined}
                onChange={(e) => setPrice(e.target.value)}
                className="ml-2 h-full min-w-0 flex-1 bg-transparent font-figure text-body font-medium text-you outline-none placeholder:text-text-3"
              />
            </div>
          </div>
          <div role="radiogroup" aria-label="How often you pay" className="mt-2 flex gap-2">
            {PERIODS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={period === p.id} onClick={() => setPeriod(p.id)}
                className={`min-h-11 flex-1 rounded-chip border px-3 text-small ${period === p.id ? "border-text bg-surface-2 text-text" : "border-line text-text-2"} ${FOCUS}`}>
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" role="switch" aria-checked={student} onClick={() => setStudent((v) => !v)}
            className={`mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-control border px-4 text-small ${student ? "border-win text-text" : "border-line text-text-2"} ${FOCUS}`}>
            <span>I&apos;m a student <span className="text-text-3">· Keenable also looks for student prices</span></span>
            <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${student ? "bg-win" : "bg-surface-2"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-text transition-all ${student ? "left-[22px]" : "left-0.5"}`} />
            </span>
          </button>
          {priceBad && <p id={`${pId}-err`} role="alert" className="mt-2 text-small text-text">Type a price in euros, like 13,99 or 699.</p>}
        </div>
        <button type="submit" disabled={busy || query.trim().length < 2 || priceBad} className={BUTTON}>
          {busy ? "Reading pages…" : "Find it for less"}
        </button>
        <div>
          <label htmlFor={photoId} aria-disabled={busy}
            className={`flex min-h-12 w-full cursor-pointer items-center justify-center rounded-control border border-line px-4 text-body font-medium text-text has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-scan ${busy ? "pointer-events-none opacity-60" : ""}`}>
            Or take a photo
            <input id={photoId} type="file" accept="image/*" capture="environment" disabled={busy} className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void runPhoto(f); }} />
          </label>
          <p className="mt-2 text-meta text-text-3">Of the box, the label or the bill. Claude reads the name in it; we don&apos;t keep the photo.</p>
        </div>
      </form>

      <div aria-live="polite" aria-busy={busy}>
        {st.s === "busy" && <Skeleton query={st.query} photo={st.photo} />}
        {st.s === "error" && (
          <div className="mt-5 rounded-control border border-line px-4 py-3">
            <p className="text-small text-text">{st.text}</p>
            {st.retry && (
              <button type="button" onClick={() => run()} className={`mt-2 min-h-11 rounded-control border border-scan px-4 text-small font-medium text-scan ${FOCUS}`}>Try again</button>
            )}
          </div>
        )}
        {st.s === "done" && st.seen && (
          <p className="mt-5 break-words text-small text-text-2">
            We read: <span className="font-medium text-text">{st.seen.productName}</span>
            {st.seen.priceSeenCents ? <>, <span className="font-figure text-you">{eur(st.seen.priceSeenCents)}</span> printed in the photo</> : null}.
            {st.seen.mock ? " MOCKED photo read (local test, Claude was not called)." : " Not right? Fix the name above and search again."}
          </p>
        )}
        {st.s === "done" && <Result data={st.data} />}
      </div>

      <p className="mt-5 text-meta text-text-3">
        Preview: checked live with Keenable; prices read just now, verified word for word in code. Proof packs for this are not on sale yet.
      </p>
    </section>
  );
}

function Skeleton({ query, photo }: { query: string; photo?: boolean }) {
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReading(true), 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="mt-5">
      <p className="text-small text-scan">{!reading ? (photo ? <>Claude is reading the name in your photo&hellip;</> : <>Keenable is searching the web for &ldquo;{query}&rdquo;&hellip;</>) : <>Keenable is reading up to 5 pages; Claude names each price, code checks every quote&hellip;</>}</p>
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

function Offer({ o, rank }: { o: AnythingOffer; rank?: number }) {
  return (
    <a href={o.url} target="_blank" rel="noreferrer" className={`block min-h-14 px-3 py-3 focus-visible:outline-offset-[-3px] ${FOCUS}`}>
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 break-words text-small font-medium text-text">{rank ? `${rank}. ` : ""}{o.host}</span>
        <span className="shrink-0 font-figure text-small font-medium text-text">{eur(o.priceCents)}<span className="font-text text-meta text-text-2">{perText(o.period)}</span></span>
      </span>
      <span className="mt-1 block break-words text-meta text-text-2">{o.productName}</span>
      <span className="mt-1 block break-words text-small text-text"><Quote o={o} /></span>
      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
        <span>Read with Keenable · {stamp(o.readAt)}</span>
        <Chip o={o} />
      </span>
    </a>
  );
}

function Result({ data }: { data: AnythingAnswer }) {
  const [copied, setCopied] = useState(false);
  const best = data.best ? data.offers[data.best.index] : undefined;
  const per = PERIODS.find((p) => p.id === data.period)?.per ?? "";
  const meta = (
    <p className="mt-4 text-meta text-text-3">
      {data.mock ? "MOCKED Keenable (local test data, not real shops). " : ""}
      Keenable found {data.searched} pages; read {data.fetched} live in {(data.ms / 1000).toFixed(1)} s. A price only shows when its quote is on the page word for word.
    </p>
  );

  if (data.offers.length === 0) {
    return (
      <>
        <p className="mt-5 rounded-control border border-line px-4 py-3 text-small text-text-2">
          No page with a euro price we could check word for word for &ldquo;{data.query}&rdquo;. Nothing was guessed. Try the exact name, like &ldquo;Spotify Premium&rdquo; or &ldquo;Dyson V15 Detect&rdquo;.
        </p>
        {meta}
      </>
    );
  }

  const others = data.offers.filter((o) => o !== best);
  let head: ReactNode;
  if (!best) {
    head = (
      <p className="mt-5 rounded-control border border-line px-4 py-3 text-small text-text-2">
        We found prices, but none is {data.period === "once" ? "a one-off price" : `per ${data.period}`}, so we don&apos;t compare them with what you pay. Here is what the pages say.
      </p>
    );
  } else {
    const inYour = data.best!.priceCentsInYourPeriod;
    const converted = best.period !== data.period;
    const you = data.youPayCents;
    const message = [
      you ? `Hi, I pay ${eur(you)}${per ? ` ${per}` : ""} for ${data.query}.` : `Hi, can you give me this price for ${data.query}?`,
      `${best.host} lists ${best.productName} at ${eur(best.priceCents)}${perText(best.period)} (read ${stamp(best.readAt)}): ${best.url}`,
      you ? `Can you match ${eur(inYour)}${per ? ` ${per}` : ""} for me?` : "Can you match it for me?",
    ].join("\n");
    const copy = async () => {
      try { await navigator.clipboard.writeText(message); } catch {
        const t = document.createElement("textarea"); t.value = message; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
      }
      setCopied(true); setTimeout(() => setCopied(false), 2500);
    };
    head = (
      <>
        <div className="mt-5 rounded-sheet border border-line bg-surface px-4 py-4">
          <p className="text-small text-text-2">{best.student ? "Lowest student price we found today" : data.student ? "Lowest price we found today (no student price on these pages)" : "Lowest price we found today"}</p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className={`font-figure font-medium text-win ${eur(inYour).length > 6 ? "text-figure-s" : "text-figure"}`}>{eur(inYour)}</span>
            {per && <span className="text-small text-text-2">{per}</span>}
          </p>
          {converted && <p className="text-meta text-text-3">{eur(best.priceCents)}{perText(best.period)} on the page, shown {per}.</p>}
          <p className="mt-2 text-small text-text">
            {data.gapCents ? (
              data.gapPerYearCents ? (
                <><span className="font-figure font-medium text-win">{eur(data.gapPerYearCents)}</span> a year less{best.student ? " as a student" : ""} than the <span className="font-figure text-you">{eur(you!)}</span>{per ? ` ${per}` : ""} you pay.</>
              ) : (
                <><span className="font-figure font-medium text-win">{eur(data.gapCents)}</span> less than the <span className="font-figure text-you">{eur(you!)}</span> you paid.</>
              )
            ) : you ? (
              <>You already pay the lowest price we found: <span className="font-figure text-you">{eur(you)}</span>{per ? ` ${per}` : ""}.</>
            ) : (
              <>Type what you pay above to see the gap.</>
            )}
          </p>
          <div className="mt-3 overflow-hidden rounded-control border border-line"><Offer o={best} /></div>
        </div>

        <div className="mt-4 rounded-sheet border border-line px-4 py-4">
          <h3 className="text-body font-medium text-text">Ask for this price</h3>
          <p className="mt-1 text-small text-text-2">Built only from the page above. Check it is the same plan or model, then send it to whoever you pay now.</p>
          <pre className="mt-3 whitespace-pre-wrap break-words rounded-control border border-line bg-surface px-3 py-3 font-text text-small text-text">{message}</pre>
          <button type="button" onClick={copy} className={`mt-3 min-h-12 w-full rounded-control border px-4 text-body font-medium ${copied ? "border-win text-win" : "border-line text-text"} ${FOCUS}`}>
            {copied ? "Copied" : "Copy message"}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {head}
      {others.length > 0 && (
        <>
          <h3 className="mt-5 text-body font-medium text-text">{best ? "Other prices we read" : "Prices we read"}</h3>
          <ol className="mt-2 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
            {others.map((o, i) => <li key={o.url}><Offer o={o} rank={best ? i + 2 : i + 1} /></li>)}
          </ol>
        </>
      )}
      {meta}
    </>
  );
}

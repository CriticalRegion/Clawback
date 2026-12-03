import { useState } from "react";
import Watch from "@/components/Watch";
import { BigButton, ErrorLine, ExternalLink, Glass, H1, ModeChip, Page, QuoteEuro, ScanBar, Skeleton, Sub } from "@/components/ui";
import { eur, fmtDate, fmtTime, parseEuro, secs } from "@/lib/fmt";
import { errStatus, postDeals } from "@/lib/phone-api";
import type { DealOffer, DealsResponse } from "@/lib/phone-types";

export default function Deals() {
  const [q, setQ] = useState("");
  const [paid, setPaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<DealsResponse | null>(null);
  const [paidCents, setPaidCents] = useState<number | undefined>();

  const go = async () => {
    const query = q.trim();
    if (query.length < 2) { setHint("Type a product name."); return; }
    const cents = paid.trim() ? parseEuro(paid) ?? undefined : undefined;
    setHint(null); setErr(null); setBusy(true); setRes(null); setPaidCents(cents);
    try { setRes(await postDeals(query, cents)); }
    catch (e) { setErr(errStatus(e) === 429 ? "Too many searches. Wait a minute." : "The search didn't finish. Try again."); }
    setBusy(false);
  };

  const offers = res ? res.offers.map((o, i) => ({ o, i })).sort((a, b) => a.o.priceCents - b.o.priceCents) : [];
  const best = res?.best ? res.offers[res.best.index] : null;

  return (
    <Page back={{ to: "/", label: "Home" }}>
      <H1>Any product</H1>
      <Sub>Search a product and see who sells it cheapest today.</Sub>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); go(); }}>
        <label className="flex flex-col gap-2"><span className="text-[16px]">Product</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Sony WH-1000XM5, iPhone 16 128 GB, Dyson V15" disabled={busy} /></label>
        <label className="flex flex-col gap-2"><span className="text-[16px]">What you paid (optional)</span>
          <input inputMode="decimal" className="mono" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder="349,00" disabled={busy} /></label>
        {hint && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">{hint}</p>}
        <BigButton label={busy ? "Reading shop pages" : "Find the best price"} onClick={go} disabled={busy} />
      </form>
      {busy && <><ScanBar label="Reading shop pages" /><Skeleton h={120} /><Skeleton h={120} /><Skeleton h={120} /></>}
      {err && <ErrorLine text={err} onRetry={go} retry="Try again" />}

      {res && offers.length === 0 && <Glass><p>We found no shop that shows a price for this. Try the exact model name.</p></Glass>}
      {res && best && res.best && (
        <Glass rule="gold">
          <div className="text-[14px]" style={{ color: "var(--win)" }}>Best deal</div>
          <div className="mt-1 flex items-baseline justify-between gap-3"><span className="text-[18px] font-medium">{best.shop}</span><span className="mono text-[34px]">{eur(best.priceCents)}</span></div>
          <p className="mt-2 text-[15px] text-[var(--text-2)]">{res.best.why}</p>
          {paidCents != null && (
            <p className="mono mt-2 text-[16px]" style={paidCents > best.priceCents ? { color: "var(--you)" } : undefined}>
              {paidCents > best.priceCents ? `${eur(paidCents - best.priceCents)} less than you paid` : "You paid the best price we found"}
            </p>
          )}
        </Glass>
      )}
      {res && best && <Watch roomId="rehearsal" />}
      {offers.map(({ o, i }) => <OfferCard key={`${o.url}-${i}`} o={o} />)}
      {res && offers.length > 0 && (
        <p className="mono text-[12px] text-[var(--text-3)]">Keenable: {res.keenable.searched} pages searched, {res.keenable.fetched} fetched, {secs(res.keenable.latencyMs)} s</p>
      )}
    </Page>
  );
}

function OfferCard({ o }: { o: DealOffer }) {
  return (
    <Glass>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[14px] text-[var(--text-3)]">{o.shop}</div>
          <div className="text-[16px] leading-snug" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{o.title}</div>
        </div>
        <div className="text-right">
          <div className="mono text-[22px]">{eur(o.priceCents)}</div>
          {o.wasCents != null && o.wasCents > o.priceCents && (
            <div className="mono text-[13px] text-[var(--text-3)]"><s>{eur(o.wasCents)}</s>{o.discountPct ? ` -${o.discountPct}%` : ""}</div>
          )}
        </div>
      </div>
      <QuoteEuro text={o.quote} />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[13px] text-[var(--text-3)]">Read {fmtDate(o.readAt)}, {fmtTime(o.readAt)} <ModeChip mode={o.mode} at={o.readAt} /></span>
        <ExternalLink href={o.url}>Open shop</ExternalLink>
      </div>
    </Glass>
  );
}

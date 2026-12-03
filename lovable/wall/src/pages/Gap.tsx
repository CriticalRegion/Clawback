import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BigButton, Chip, ErrorLine, ExternalLink, Glass, H1, ModeChip, Page, QuoteEuro, ScanBar, Skeleton, usePoll } from "@/components/ui";
import { getEvidence } from "@/lib/api";
import { eur, eurWhole, fmtDate, operatorOf } from "@/lib/fmt";
import { errStatus, getParticipant, postCheckout, postMustKeep } from "@/lib/phone-api";
import type { Gift, MustKeepId, OfferCheck, Participant, PriceSource } from "@/lib/types";

const MUST: { id: MustKeepId; label: string }[] = [
  { id: "eu_data_60gb", label: "Keep 60 GB EU data" },
  { id: "no_contract", label: "No contract" },
];

export default function Gap() {
  const { participantId = "" } = useParams();
  const [params] = useSearchParams();
  const [p, setP] = useState<Participant | null>(null);
  const [gift, setGift] = useState<Gift | null>(null);
  const [missing, setMissing] = useState(false);
  const [loadErr, setLoadErr] = useState(false);

  usePoll(async () => {
    try {
      const r = await getParticipant(participantId);
      setP(r.participant); setGift(r.gift); setMissing(false); setLoadErr(false);
    } catch (e) {
      if (errStatus(e) === 404) setMissing(true); else setLoadErr(true);
    }
  }, 2000, [participantId]);

  if (missing) return <Page back={{ to: "/join", label: "Join" }}><H1>We can't find this check</H1><ErrorLine text="This link doesn't match a check. Start a new one." /><BigButton to="/join" label="Check my plan" /></Page>;
  if (!p) return (
    <Page back={{ to: "/", label: "Home" }}>
      {loadErr ? <ErrorLine text="The check didn't load. Retrying every 2 seconds." /> : <span className="text-[15px] text-[var(--text-2)]" role="status">Loading your check</span>}
      <Skeleton h={120} /><Skeleton h={220} /><Skeleton h={120} />
    </Page>
  );
  const g = p.gap;
  const op = operatorOf(p.planKey);
  const planName = g.planKey.split(":")[2]?.replace(/-/g, " ") ?? "";

  return (
    <Page back={{ to: "/join", label: "New check" }}>
      {params.get("watch") === "1" && <Glass rule="scan"><p>Clawback Watch is on (CREEM test mode).</p></Glass>}
      <div>
        <div className="text-[14px] text-[var(--text-3)]">{op}</div>
        <H1>{planName ? planName.charAt(0).toUpperCase() + planName.slice(1) : "Your plan"}</H1>
      </div>

      {gift?.available && !p.packId && <GiftHero participantId={p.id} gift={gift} planPackCents={g.packPriceCents} />}

      <GapHero p={p} />
      <Evidence p={p} />
      <MustKeeps p={p} />
      <PackCta p={p} gift={gift} />
    </Page>
  );
}

function GapHero({ p }: { p: Participant }) {
  const g = p.gap;
  return (
    <Glass>
      <p className="text-[17px] leading-snug">{g.headline}</p>
      <div className="mt-4 flex flex-col gap-1">
        <div><span className="mono text-[56px] leading-none">{eur(g.newCustomerPriceCents)}</span></div>
        <div className="text-[15px] text-[var(--text-2)]">today. You pay <span className="mono" style={{ color: "var(--you)" }}>{eur(g.youPayCents)}</span></div>
      </div>
      <div className="mt-4"><span className="mono text-[56px] leading-none" style={{ color: "var(--you)" }}>{eurWhole(g.totalGapCents)}</span></div>
      <div className="text-[15px] text-[var(--text-2)]">over the campaign</div>
      <div className="mono mt-2 text-[13px] text-[var(--text-3)]">{eur(g.monthlyGapCents)} a month for {g.months} months</div>
    </Glass>
  );
}

function GiftHero({ participantId, gift, planPackCents }: { participantId: string; gift: Gift; planPackCents: number }) {
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(false);
  const amount = gift.headline.match(/€\s?\d+(?:[.,]\d+)?/)?.[0];
  const redeem = async () => {
    setBusy(true);
    try {
      const r = await postCheckout(participantId, gift.code ?? undefined);
      window.location.href = r.checkoutUrl || `/p/${participantId}/pack?pack=${r.pack.id}`;
    } catch (e) { setBusy(false); if (errStatus(e) === 400) setUsed(true); }
  };
  if (used) return <ErrorLine text={`That gift was already used. Your proof pack is ${eur(planPackCents)}.`} />;
  return (
    <Glass rule="gold">
      <div className="text-[17px] font-medium">Someone on your plan just won</div>
      {amount && <div className="mono my-2 text-[40px] leading-none" style={{ color: "var(--win)" }}>{amount}</div>}
      <div className="text-[15px] text-[var(--text-2)]">Here's what they sent</div>
      <div className="my-2 rounded-2xl p-3 text-[15px]" style={{ background: "var(--surface)", borderLeft: "4px solid var(--win)" }}>{gift.winSummary}</div>
      <p className="mb-3 text-[15px]">Their win paid for your proof.</p>
      <BigButton label="Redeem your proof pack, €0" onClick={redeem} disabled={busy} />
      <p className="mt-2 text-[13px] text-[var(--text-3)]">Single-use, from their win</p>
      {busy && <div className="mt-2"><ScanBar label="Redeeming with CREEM" /></div>}
    </Glass>
  );
}

function Evidence({ p }: { p: Participant }) {
  const [sources, setSources] = useState<PriceSource[] | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(() => {
    setErr(false);
    getEvidence(p.planKey).then((r) => setSources(r.sources)).catch(() => setErr(true));
  }, [p.planKey]);
  useEffect(load, [load]);
  const ids = p.gap.sourceIds;
  const list = (sources ?? []).filter((s) => ids.includes(s.id)).sort((a, b) => Number(b.isOperatorOwn) - Number(a.isOperatorOwn));
  const k = p.keenable;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[20px] font-medium">Where this comes from</h2>
      {err && <ErrorLine text="The evidence didn't load. Retry." onRetry={load} />}
      {!sources && !err && <Skeleton h={140} />}
      {list.map((s) => {
        const q = s.verbatim.campaignPriceCents ?? s.verbatim.planName ?? "";
        const en = s.english?.campaignPriceCents;
        return (
          <Glass key={s.id}>
            {s.isOperatorOwn && <div className="mb-1 text-[14px] text-[var(--win)]">{operatorOf(s.planKey)}'s own price page</div>}
            <div className="flex items-center justify-between gap-2"><span className="mono text-[14px]">{s.host}</span><ModeChip mode={s.mode} latencyMs={s.latencyMs} at={s.fetchedAt} /></div>
            <div className="mono text-[12px] text-[var(--text-3)]">{s.publishedAt ? fmtDate(s.publishedAt) : "date not stated"} · read by Keenable</div>
            {q && <QuoteEuro text={q} gloss={en} />}
            <ExternalLink href={s.url}>Open the page</ExternalLink>
          </Glass>
        );
      })}
      {k && (
        <p className="text-[14px] text-[var(--text-2)]">{k.text}{k.note && <><br />{k.note}</>}</p>
      )}
    </section>
  );
}

function MustKeeps({ p }: { p: Participant }) {
  const [sel, setSel] = useState<MustKeepId[]>(p.mustKeeps);
  const [res, setRes] = useState<{ kept: OfferCheck[]; dropped: OfferCheck[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const seq = useRef(0);
  const run = useCallback((next: MustKeepId[]) => {
    const n = ++seq.current;
    setBusy(true); setErr(false);
    postMustKeep(p.id, next).then((r) => { if (n === seq.current) { setRes(r); setBusy(false); } }).catch(() => { if (n === seq.current) { setErr(true); setBusy(false); } });
  }, [p.id]);
  useEffect(() => run(p.mustKeeps), [run]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (id: MustKeepId) => {
    const next = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
    setSel(next); run(next);
  };
  const all = res ? [...res.kept, ...res.dropped] : [];
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[20px] font-medium">Must keep</h2>
      <div className="flex flex-wrap gap-2">
        {MUST.map((m) => {
          const on = sel.includes(m.id);
          return (
            <button key={m.id} type="button" aria-pressed={on} onClick={() => toggle(m.id)} className="min-h-[48px] rounded-full border px-5 text-[16px]" style={on ? { borderColor: "var(--you)", background: "rgb(255 107 44 / .16)", color: "var(--text)" } : { borderColor: "var(--glass-edge)", background: "var(--surface)", color: "var(--text-2)" }}>{m.label}</button>
          );
        })}
      </div>
      {busy && <ScanBar label="Checking 2 offers" />}
      {err && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">Couldn't check the offers. Your gap still stands.</p>}
      {res && all.map((o) => (
        <Glass key={o.sourceId} className="!p-4">
          <div style={{ opacity: o.kept ? 1 : 0.4 }} className="flex items-baseline justify-between gap-3">
            <span className="text-[16px]">{o.planName}</span>
            <span className="mono text-[16px]" style={o.kept ? undefined : { textDecoration: "line-through" }}>{o.priceCents != null ? eur(o.priceCents) : "no price"}</span>
          </div>
          {!o.kept && o.failed && <QuoteEuro text={o.failed.clause} gloss={o.failed.english} />}
        </Glass>
      ))}
      {res && !busy && res.dropped.length === 0 && <p className="text-[15px] text-[var(--text-2)]">Every cheaper offer keeps what you need.</p>}
    </section>
  );
}

function PackCta({ p, gift }: { p: Participant; gift: Gift | null }) {
  const g = p.gap;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const op = operatorOf(p.planKey);
  const buy = async () => {
    setBusy(true); setErr(false);
    try {
      const r = await postCheckout(p.id);
      window.location.href = r.checkoutUrl || `/p/${p.id}/pack?pack=${r.pack.id}`;
    } catch { setBusy(false); setErr(true); }
  };
  const has = p.packId && ["checkout", "paid", "won"].includes(p.state);
  if (!g.proven) return <Glass><p>Only one site shows this price. We need two that agree before we sell you proof.</p></Glass>;
  if (g.monthlyGapCents === 0) return <Glass><p>{op} sells your plan to new customers for the same price you pay. Nothing to claw back on this plan.</p></Glass>;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[20px] font-medium">Your proof pack</h2>
      <p className="text-[15px] text-[var(--text-2)]">20% of the {eurWhole(g.totalGapCents)} gap. Money back if {op} offers you nothing lower within 30 days.</p>
      {has ? (
        <BigButton to={`/p/${p.id}/pack?pack=${p.packId}`} label="Open your proof pack" />
      ) : gift?.available ? null : (
        <>
          <BigButton label={`Buy proof pack for ${eur(g.packPriceCents)}`} onClick={buy} disabled={busy} />
          <p className="text-[13px] text-[var(--text-3)]">Paid with CREEM. Test card <span className="mono">4111 1111 1111 1111</span>.</p>
        </>
      )}
      {gift?.available && !has && (
        <>
          <BigButton label={`Buy proof pack for ${eur(g.packPriceCents)}`} onClick={buy} disabled={busy} className="opacity-80" />
        </>
      )}
      {busy && <ScanBar label="Opening CREEM checkout" />}
      {err && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">CREEM checkout didn't open. Tap Buy proof pack again.</p>}
      <Link to="/deals" className="text-[14px] text-[var(--text-3)]">Looking for another product? Search any product</Link>
    </section>
  );
}

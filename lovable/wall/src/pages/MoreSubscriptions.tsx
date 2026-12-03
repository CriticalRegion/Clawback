import { useCallback, useEffect, useState } from "react";
import { Chip, ErrorLine, ExternalLink, GhostButton, Glass, H1, ModeChip, Page, Quote, ScanBar, Skeleton } from "@/components/ui";
import { eur, fmtDate, fmtTime, secs } from "@/lib/fmt";
import { checkSubLive, fetchSubs } from "@/lib/phone-api";
import type { Sub, SubLive, SubsData } from "@/lib/phone-types";

export default function MoreSubscriptions() {
  const [data, setData] = useState<SubsData | null>(null);
  const [err, setErr] = useState(false);
  const load = useCallback(() => { setErr(false); setData(null); fetchSubs().then(setData).catch(() => setErr(true)); }, []);
  useEffect(load, [load]);
  return (
    <Page back={{ to: "/more", label: "More" }}>
      <H1>Subscriptions</H1>
      {err && <ErrorLine text="The preview didn't load. Retry." onRetry={load} />}
      {!data && !err && <><span className="text-[15px] text-[var(--text-2)]" role="status">Loading the preview</span><Skeleton h={220} /><Skeleton h={220} /></>}
      {data && (
        <>
          <div className="flex items-center gap-2 text-[14px] text-[var(--text-2)]"><ModeChip mode="REPLAY" at={data.readAt} /> Read {fmtDate(data.readAt)}, {fmtTime(data.readAt)}</div>
          {data.subs.map((s) => <SubCard key={s.id} sub={s} />)}
          <p className="text-[14px] text-[var(--text-3)]">Preview: no pack on sale yet.</p>
        </>
      )}
    </Page>
  );
}

function SubCard({ sub }: { sub: Sub }) {
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<SubLive | null>(null);
  const [err, setErr] = useState(false);
  const official = Object.values(sub.sources).filter((s) => s.kind === "official");
  const host = official[0]?.host ?? "the official page";
  const check = async () => { setBusy(true); setErr(false); try { setLive(await checkSubLive(sub.id)); } catch { setErr(true); } setBusy(false); };
  const steps = Array.isArray(sub.flow.steps) ? (sub.flow.steps as unknown[]).map(String) : [];
  return (
    <Glass>
      <h2 className="text-[20px] font-medium">{sub.name}</h2>
      <div className="text-[14px] text-[var(--text-3)]">{sub.who}</div>
      <p className="mt-2 text-[16px]">You pay <span className="mono">{sub.youPay.price} {sub.youPay.currency}</span> a month ({sub.youPay.label})</p>
      <div className="mt-3 flex flex-col gap-2">
        {sub.options.map((o) => (
          <div key={o.id} className="rounded-2xl p-3" style={{ background: "var(--surface)" }}>
            <div className="flex justify-between gap-3"><span className="text-[15px]">{o.label}</span><span className="mono text-[15px]">{o.price} {o.currency}</span></div>
            <div className="text-[13px] text-[var(--text-2)]">{o.when}</div>
            {o.currency === "EUR" && o.savingPerYearCents > 0 && <div className="mono text-[14px]" style={{ color: "var(--win)" }}>{eur(o.savingPerYearCents)} a year less</div>}
          </div>
        ))}
      </div>
      {official.length > 0 && <h3 className="mt-4 text-[16px] font-medium">Official prices</h3>}
      {official.map((s) => (
        <div key={s.id}>
          <div className="flex items-center justify-between"><span className="mono text-[13px]">{s.host}</span><ModeChip mode="REPLAY" at={s.readAt} /></div>
          {s.quotes[0] && <Quote text={s.quotes[0]} />}
          <div className="flex items-center justify-between gap-2"><span className="mono text-[12px] text-[var(--text-3)]">{fmtDate(s.readAt)} · {secs(s.latencyMs)} s</span><ExternalLink href={s.url}>Open</ExternalLink></div>
        </div>
      ))}
      {sub.reports.length > 0 && (
        <>
          <h3 className="mt-4 text-[16px] font-medium">What others report</h3>
          <p className="text-[14px] text-[var(--text-2)]">{sub.reports.length} reports, each a person's report, not proof, not turned into euros.</p>
          {sub.reports.slice(0, 3).map((r, i) => <div key={i} className="mt-1 flex items-start gap-2 text-[14px]"><span className="flex-1">{r.got}</span>{r.offer && <Chip>offer</Chip>}</div>)}
        </>
      )}
      {(sub.flow.path || steps.length > 0) && (
        <>
          <h3 className="mt-4 text-[16px] font-medium">Ask before you cancel</h3>
          {sub.flow.path && <p className="text-[14px] text-[var(--text-2)]">{sub.flow.path}</p>}
          <ol className="list-decimal pl-5 text-[14px] text-[var(--text-2)]">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </>
      )}
      <div className="mt-4 flex flex-col gap-2">
        <GhostButton onClick={check} disabled={busy}>Check live</GhostButton>
        {busy && <ScanBar label={`Reading ${host}`} />}
        {err && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">The live read didn't start. Try again.</p>}
        {live?.mode === "LIVE" && <div className="flex flex-wrap items-center gap-2 text-[15px]"><ModeChip mode="LIVE" latencyMs={live.latencyMs} /> {live.priceSeen ? `${live.price} still on the page` : "Price changed on the page"}</div>}
        {live?.mode === "REPLAY" && <p className="text-[15px] text-[var(--text-2)]">Live read didn't finish ({live.reason}). Showing the saved read.</p>}
      </div>
    </Glass>
  );
}

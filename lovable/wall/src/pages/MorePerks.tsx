import { useCallback, useEffect, useState } from "react";
import { Chip, ErrorLine, ExternalLink, GhostButton, Glass, H1, ModeChip, Page, Quote, ScanBar, Skeleton } from "@/components/ui";
import { fmtDate, fmtTime, secs } from "@/lib/fmt";
import { checkPerkLive, fetchPerks } from "@/lib/phone-api";
import type { Perk, PerkLive, PerksData } from "@/lib/phone-types";

export default function MorePerks() {
  const [data, setData] = useState<PerksData | null>(null);
  const [err, setErr] = useState(false);
  const [have, setHave] = useState<Record<string, boolean>>({});
  const [pay, setPay] = useState<Record<string, boolean>>({});
  const load = useCallback(() => { setErr(false); setData(null); fetchPerks().then(setData).catch(() => setErr(true)); }, []);
  useEffect(load, [load]);
  const total = data ? data.options.filter((o) => have[o.id] && !o.annualApprox && o.annualEur != null).reduce((s, o) => s + (o.annualEur ?? 0), 0) : 0;
  return (
    <Page back={{ to: "/more", label: "More" }}>
      <H1>Student perks</H1>
      {err && <ErrorLine text="The preview didn't load. Retry." onRetry={load} />}
      {!data && !err && <><span className="text-[15px] text-[var(--text-2)]" role="status">Loading the preview</span><Skeleton h={240} /><Skeleton h={240} /></>}
      {data && (
        <>
          <div className="flex items-center gap-2 text-[14px] text-[var(--text-2)]"><ModeChip mode="REPLAY" at={data.generatedAt} /> Read {fmtDate(data.generatedAt)}, {fmtTime(data.generatedAt)}</div>
          <Glass><div className="text-[14px] text-[var(--text-2)]">Perks you have</div><div className="mono text-[34px]" style={{ color: total > 0 ? "var(--win)" : undefined }}>€{total} a year</div></Glass>
          {data.options.map((o) => <PerkCard key={o.id} perk={o} have={!!have[o.id]} pay={!!pay[o.id]} setHave={(v) => setHave({ ...have, [o.id]: v })} setPay={(v) => setPay({ ...pay, [o.id]: v })} />)}
          {data.also.length > 0 && <h2 className="mt-2 text-[20px] font-medium">Also worth a look</h2>}
          {data.also.map((a) => (
            <Glass key={a.id}>
              <div className="text-[17px] font-medium">{a.name}</div>
              <p className="text-[15px] text-[var(--text-2)]">{a.why}</p>
              <Quote text={a.source.quote} />
              <ExternalLink href={a.claimUrl}>{a.source.host}</ExternalLink>
            </Glass>
          ))}
        </>
      )}
    </Page>
  );
}

function PerkCard({ perk, have, pay, setHave, setPay }: { perk: Perk; have: boolean; pay: boolean; setHave: (v: boolean) => void; setPay: (v: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<PerkLive | null>(null);
  const [err, setErr] = useState(false);
  const check = async () => { setBusy(true); setErr(false); try { setRes(await checkPerkLive(perk.id)); } catch { setErr(true); } setBusy(false); };
  return (
    <Glass>
      <div className="flex items-start justify-between gap-2"><h2 className="text-[20px] font-medium">{perk.name}</h2><Chip tone={perk.status === "proven" ? "gold" : "neutral"}>{perk.status}</Chip></div>
      <p className="mt-1 text-[15px] text-[var(--text-2)]">{perk.pitch}</p>
      <p className="mt-1 text-[14px]">You need: {perk.needs}</p>
      {perk.annualEur != null && <div className="mono mt-2 text-[22px]">{perk.annualApprox ? "about " : ""}€{perk.annualEur} a year</div>}
      {perk.annualNote && <div className="mono text-[12px] text-[var(--text-3)]">{perk.annualNote}</div>}
      {perk.sources.map((s, i) => (
        <div key={i} className="mt-2">
          <div className="flex items-center justify-between"><span className="mono text-[13px]">{s.host}</span><ModeChip mode={s.mode} latencyMs={s.mode === "LIVE" ? s.latencyMs : null} at={s.fetchedAt} /></div>
          <Quote text={s.quote} gloss={s.gloss} number={s.number} />
        </div>
      ))}
      <ExternalLink href={perk.claim.url}>{perk.claim.label}</ExternalLink>
      <div className="mt-2 flex flex-col">
        <label className="flex min-h-[48px] items-center gap-3 text-[16px]"><input type="checkbox" checked={have} onChange={(e) => setHave(e.target.checked)} style={{ width: 22, height: 22, minHeight: 0, accentColor: "#ff6b2c" }} />I have this</label>
        <label className="flex min-h-[48px] items-center gap-3 text-[16px]"><input type="checkbox" checked={pay} onChange={(e) => setPay(e.target.checked)} style={{ width: 22, height: 22, minHeight: 0, accentColor: "#ff6b2c" }} />I pay for this now</label>
      </div>
      {perk.live && (
        <div className="mt-2 flex flex-col gap-2">
          <GhostButton onClick={check} disabled={busy}>Check live</GhostButton>
          {busy && <ScanBar label={`Reading ${new URL(perk.live.url).host}`} />}
          {err && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">Live read failed. Showing the saved read.</p>}
          {res && res.ok && <div className="flex flex-wrap items-center gap-2 text-[15px]"><ModeChip mode="LIVE" latencyMs={res.latencyMs} /> Quote {res.sameQuote ? "still on" : "no longer on"} the page, {secs(res.latencyMs)} s</div>}
          {res && !res.ok && <p className="text-[15px] text-[var(--text-2)]">Live read failed. Showing the saved read.</p>}
        </div>
      )}
    </Glass>
  );
}

import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BigButton, ErrorLine, GhostButton, H1, Page, ScanBar, Skeleton, Sub } from "@/components/ui";
import { euroInput, OPERATOR_NAME, parseEuro } from "@/lib/fmt";
import { errStatus, getPlans, postJoin, postJoinSaved, secretKey } from "@/lib/phone-api";
import type { JoinRequest } from "@/lib/phone-types";
import type { PlanOption } from "@/lib/types";

const GROUPS: { country: "FI" | "DE"; name: string }[] = [{ country: "FI", name: "Finland" }, { country: "DE", name: "Germany" }];

export default function Join() {
  const [params] = useSearchParams();
  const room = params.get("room") || "rehearsal";
  const nav = useNavigate();
  const [plans, setPlans] = useState<Record<string, PlanOption[]> | null>(null);
  const [plansErr, setPlansErr] = useState(false);
  const [planKey, setPlanKey] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [priceErr, setPriceErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [joinErr, setJoinErr] = useState<string | null>(null);
  const [lastBody, setLastBody] = useState<JoinRequest | null>(null);

  const load = useCallback(() => {
    setPlansErr(false);
    setPlans(null);
    Promise.allSettled(GROUPS.map((g) => getPlans(g.country))).then((rs) => {
      const out: Record<string, PlanOption[]> = {};
      let any = false;
      rs.forEach((r, i) => { if (r.status === "fulfilled") { out[GROUPS[i].country] = r.value.plans.filter((p) => !p.typical); any = true; } });
      if (!any) setPlansErr(true); else setPlans(out);
    });
  }, []);
  useEffect(load, [load]);

  const pick = (p: PlanOption) => {
    setPlanKey(p.planKey);
    setPriceErr(false);
    if (p.listPriceCents != null) setPrice(euroInput(p.listPriceCents));
  };

  const run = async (body: JoinRequest, saved = false) => {
    setBusy(true); setJoinErr(null); setLastBody(body);
    try {
      const r = saved ? await postJoinSaved(room, body) : await postJoin(room, body);
      if (r.secret) { try { localStorage.setItem(secretKey(r.participant.id), r.secret); } catch { /* ignore */ } }
      nav(`/p/${r.participant.id}`);
    } catch (e) {
      setBusy(false);
      setJoinErr(errStatus(e) === 404 ? "This room doesn't exist. Rooms are demo and rehearsal." : "We couldn't read DNA's prices just now. Try again, or use the saved prices.");
    }
  };
  const submit = () => {
    const cents = parseEuro(price);
    if (!planKey) return;
    if (cents == null) { setPriceErr(true); return; }
    run({ planKey, youPayCents: cents });
  };
  const roomMissing = joinErr?.startsWith("This room");

  return (
    <Page back={{ to: "/", label: "Home" }}>
      <H1>Do new customers pay less for your plan?</H1>
      <Sub>Pick your plan and what you pay. We check the operator's own page.</Sub>

      {plansErr && <ErrorLine text="The plan list didn't load. Retry, or check as a typical DNA customer." onRetry={load} />}
      {!plans && !plansErr && (
        <div className="flex flex-col gap-3" role="status"><span className="text-[15px] text-[var(--text-2)]">Loading plans</span><Skeleton h={56} /><Skeleton h={56} /><Skeleton h={56} /></div>
      )}
      {plans && GROUPS.map((g) => (plans[g.country]?.length ? (
        <fieldset key={g.country} className="flex flex-col gap-2 border-0 p-0" disabled={busy}>
          <legend className="mb-2 text-[17px] font-medium">{g.name}</legend>
          {plans[g.country].map((p) => {
            const on = planKey === p.planKey;
            return (
              <label key={p.planKey} className="glass flex min-h-[56px] cursor-pointer items-center gap-3 px-4 py-2" style={on ? { borderColor: "var(--you)", boxShadow: "0 0 0 2px var(--you)" } : { borderRadius: 20 }}>
                <input type="radio" name="plan" className="h-5 w-5 accent-[#ff6b2c]" style={{ minHeight: 0, width: 20, padding: 0 }} checked={on} onChange={() => pick(p)} />
                <span className="flex-1 leading-tight"><span className="text-[14px] text-[var(--text-3)]">{OPERATOR_NAME[p.operatorId] ?? p.operatorId}</span><br /><span className="text-[17px]">{p.planName}</span></span>
              </label>
            );
          })}
        </fieldset>
      ) : null))}

      {plans && (
        <>
          <label className="flex flex-col gap-2">
            <span className="text-[16px]">You pay a month</span>
            <input inputMode="decimal" className="mono" style={{ fontSize: 32, minHeight: 72 }} value={price} onChange={(e) => { setPrice(e.target.value); setPriceErr(false); }} placeholder="40,99" aria-invalid={priceErr} disabled={busy} />
            {priceErr && <span className="text-[15px]" style={{ color: "var(--you)" }} role="alert">Enter what you pay a month, for example 40,99.</span>}
          </label>
          <BigButton label="Check my plan" onClick={submit} disabled={busy || !planKey} />
          {!planKey && !busy && <p className="-mt-2 text-[14px] text-[var(--text-3)]">Pick a plan first.</p>}
        </>
      )}
      {busy && <ScanBar label="Checking dna.fi" />}
      {joinErr && <ErrorLine text={joinErr} />}
      {joinErr && !roomMissing && lastBody && (
        <div className="flex flex-wrap gap-3">
          <GhostButton onClick={() => run(lastBody)} disabled={busy}>Try again</GhostButton>
          <GhostButton onClick={() => run(lastBody, true)} disabled={busy}>Use saved prices</GhostButton>
        </div>
      )}
      <button type="button" disabled={busy} className="min-h-[48px] text-left text-[16px] text-[var(--scan)] underline underline-offset-4 disabled:opacity-60" onClick={() => run({ typical: true, country: "FI" })}>
        I'm not on a Finnish plan: be a typical DNA customer
      </button>
    </Page>
  );
}

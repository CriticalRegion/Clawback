import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BigButton, ErrorLine, FakeChip, Glass, Page, Quote, Skeleton } from "@/components/ui";
import { eur } from "@/lib/fmt";
import { errStatus, fetchPayForward, fetchWin } from "@/lib/phone-api";
import type { Win } from "@/lib/types";

export default function Gift() {
  const { winId = "" } = useParams();
  const [win, setWin] = useState<Win | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "error">("loading");
  useEffect(() => {
    setState("loading");
    fetchWin(winId).then((r) => setWin(r.win)).catch((e) => setState(errStatus(e) === 404 ? "missing" : "error"));
    fetchPayForward(winId).then((r) => setCount(r.creemRedeemCount ?? r.payForward.redeemCount)).catch(() => {});
  }, [winId]);

  if (!win) {
    return (
      <Page>
        {state === "missing" && <ErrorLine text="This win doesn't exist." />}
        {state === "error" && <ErrorLine text="The win didn't load. Reload the page to retry." />}
        {state === "loading" && <><span className="text-[15px] text-[var(--text-2)]" role="status">Loading the win</span><Skeleton h={80} /><Skeleton h={160} /></>}
        <BigButton to="/join" label="Check my own plan" />
      </Page>
    );
  }
  return (
    <Page>
      <h1 className="text-[30px] font-medium leading-tight" style={{ color: "var(--win)" }}>A win paid for someone else's proof</h1>
      {win.fake && <FakeChip />}
      <Glass rule="gold">
        <div className="mono text-[40px] leading-none" style={{ color: "var(--win)" }}>{eur(win.savedCentsPerMonth)}</div>
        <div className="mt-1 text-[16px] text-[var(--text-2)]">a month</div>
        <Quote text={win.evidence.text} />
        <div className="mono text-[13px] text-[var(--text-3)]">New price {eur(win.newPriceCents)}</div>
      </Glass>
      <Glass>
        <div className="text-[16px]">Proof paid forward: <span className="mono">{count ?? "-"}</span></div>
        <div className="mt-1 text-[14px] text-[var(--text-2)]">Each one is a CREEM 100%-off discount, single-use.</div>
      </Glass>
      <BigButton to="/join" label="Check my own plan" />
    </Page>
  );
}

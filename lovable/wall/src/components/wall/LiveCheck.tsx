import { useEffect, useRef, useState } from "react";
import { checkLive } from "@/lib/api";
import type { PriceSource } from "@/lib/types";
import { euros } from "./ladderLayout";

// The one live Keenable call on stage: the presenter taps, the server re-reads one price page and we show
// how long it took. A fallback to the cache says REPLAY.

type Check = { step: "idle" } | { step: "loading" } | { step: "failed" } | { step: "done"; source: PriceSource };

/** autoRun: the first time it turns true (someone joined), the check runs once by itself. */
export default function LiveCheck({ roomId, planKey, autoRun = false }: { roomId: string; planKey: string; autoRun?: boolean }) {
  const [check, setCheck] = useState<Check>({ step: "idle" });
  const autoDone = useRef(false);
  const run = async () => {
    setCheck({ step: "loading" });
    try {
      const r = await checkLive(planKey, roomId);
      setCheck({ step: "done", source: r.source });
    } catch {
      setCheck({ step: "failed" });
    }
  };
  useEffect(() => {
    if (!autoRun || autoDone.current) return;
    autoDone.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  const s = check.step === "done" ? check.source : null;
  const price = s?.terms.campaignPriceCents ?? null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-[0.8vw] gap-y-1">
      <button type="button" className="pill-cta font-semibold" onClick={() => void run()} disabled={check.step === "loading"} style={{ fontSize: "var(--wall-meta)", padding: "0.45em 1.2em" }}>
        {check.step === "loading" ? "Reading the page now…" : check.step === "failed" ? "Retry live check" : "Check live"}
      </button>
      <span aria-live="polite" title={s ? `${s.host}${price == null ? "" : ` ${euros(price)}`}` : undefined} className="font-figure min-w-0 max-w-full truncate" style={{ fontSize: "var(--wall-meta)", color: s?.mode === "LIVE" ? "var(--scan)" : "var(--text-2)" }}>
        {check.step === "failed" && "Check didn’t run"}
        {check.step === "idle" && "Keenable, timed"}
        {check.step === "loading" && "\u00a0"}
        {s && `${s.mode} · ${s.latencyMs == null ? "time not stated" : `${s.latencyMs} ms`}`}
      </span>
    </div>
  );
}

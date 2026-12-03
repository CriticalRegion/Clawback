"use client";
import { useEffect, useRef, useState } from "react";
import type { EvidenceLiveResponse } from "@/contracts/api";
import type { PlanKey, PriceSource } from "@/contracts/types";
import { euros } from "./ladderLayout";

// The one live Keenable call on stage: the presenter taps, the server re-reads one price page.
// Cyan only when the read really was live; a fallback to the cache says REPLAY and when that cache was read.

type Check = { step: "idle" } | { step: "loading" } | { step: "failed" } | { step: "done"; source: PriceSource };

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Helsinki" });
const meta = { fontSize: "var(--wall-meta)", lineHeight: 1.3 } as const;

/** The button's own words: it sits in the wordmark row, so the result takes no extra height on the rail. */
function label(check: Check) {
  if (check.step === "idle") return "Check live";
  if (check.step === "loading") return "Reading the page now";
  if (check.step === "failed") return "Check didn\u2019t run, retry";
  const { source } = check;
  if (source.mode !== "LIVE") {
    return (
      <>
        {source.host}: saved copy, read {hhmm(source.fetchedAt)} <span style={{ fontFamily: "var(--font-figure)", fontSize: "0.85em" }}>REPLAY</span>
      </>
    );
  }
  const price = source.terms.campaignPriceCents;
  const took = source.latencyMs == null ? "a moment" : `${(source.latencyMs / 1000).toFixed(1)} s`;
  return (
    <>
      {source.host}{price == null ? "" : ` ${euros(price)}`}, read by Keenable in {took} <span style={{ fontFamily: "var(--font-figure)", fontSize: "0.85em" }}>LIVE</span>
    </>
  );
}

/** autoRun: the first time it turns true (the first person joined), the check runs once by itself, so every demo
 *  shows one live Keenable read without the presenter remembering to tap. */
export default function LiveCheck({ roomId, planKey, autoRun = false }: { roomId: string; planKey: PlanKey; autoRun?: boolean }) {
  const [check, setCheck] = useState<Check>({ step: "idle" });
  const autoDone = useRef(false);
  const run = async () => {
    setCheck({ step: "loading" });
    try {
      const r = await fetch("/api/evidence/live", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId, planKey }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setCheck({ step: "done", source: ((await r.json()) as EvidenceLiveResponse).source });
    } catch {
      setCheck({ step: "failed" });
    }
  };

  useEffect(() => {
    if (!autoRun || autoDone.current) return;
    autoDone.current = true;
    void run();
    // run is recreated each render; the ref makes this fire once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  // Cyan = the system working or a read that really was live. Errors and replays stay white.
  const cyan = check.step === "loading" || (check.step === "done" && check.source.mode === "LIVE");
  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={check.step === "loading"}
      aria-live="polite"
      className="min-w-0 max-w-full text-left"
      style={{ ...meta, color: cyan ? "var(--scan)" : "var(--text)", border: "1px solid var(--line)", borderRadius: "var(--radius-control)", padding: "0.1em 0.6em" }}
    >
      {label(check)}
    </button>
  );
}

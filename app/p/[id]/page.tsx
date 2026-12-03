"use client";

import { use, useEffect, useState } from "react";
import type { EvidenceResponse, ParticipantResponse } from "@/contracts/api";
import type { PriceSource } from "@/contracts/types";
import GapCard from "@/components/phone/GapCard";
import GiftHero from "@/components/phone/GiftHero";
import MustKeep from "@/components/phone/MustKeep";
import PackBuy from "@/components/phone/PackBuy";

type View = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ok"; data: ParticipantResponse };

/** "FI:dna:huoleton-plus-5g-400m" → "Huoleton Plus 5G 400M" is wrong to guess; only used until the sources name the plan. */
function fallbackPlanName(planKey: string): string {
  return planKey.split(":")[2]?.replace(/-/g, " ") ?? planKey;
}

export default function ParticipantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [view, setView] = useState<View>({ status: "loading" });
  const [giftFailed, setGiftFailed] = useState(false);
  const [evidence, setEvidence] = useState<{ planKey: string; sources: PriceSource[] | null } | null>(null);

  // Poll the participant every 2 s. A failed poll keeps the last good state on screen.
  useEffect(() => {
    let live = true;
    async function tick() {
      try {
        const r = await fetch(`/api/participants/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!live) return;
        if (r.status === 404) return setView({ status: "missing" });
        if (!r.ok) throw new Error(String(r.status));
        const data = (await r.json()) as ParticipantResponse;
        if (live) setView({ status: "ok", data });
      } catch {
        if (live) setView((v) => (v.status === "ok" ? v : { status: "error" }));
      }
    }
    void tick();
    const t = setInterval(tick, 2000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id]);

  const planKey = view.status === "ok" ? view.data.participant.planKey : null;

  // Sources are fetched once per plan; they don't change while the page is open.
  useEffect(() => {
    if (!planKey) return;
    let live = true;
    fetch(`/api/evidence?planKey=${encodeURIComponent(planKey)}`)
      .then((r) => (r.ok ? (r.json() as Promise<EvidenceResponse>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => live && setEvidence({ planKey, sources: d.sources }))
      .catch(() => live && setEvidence({ planKey, sources: [] }));
    return () => {
      live = false;
    };
  }, [planKey]);

  let body: React.ReactNode;
  if (view.status === "ok") {
    const p = view.data.participant;
    const all = evidence?.planKey === p.planKey ? evidence.sources : null;
    const ids = p.gap.sourceIds;
    const sources = all && all.filter((s) => ids.includes(s.id)).sort((a, b) => Number(b.isOperatorOwn) - Number(a.isOperatorOwn) || ids.indexOf(a.id) - ids.indexOf(b.id));
    const planName = sources?.[0]?.terms.planName ?? all?.[0]?.terms.planName ?? fallbackPlanName(p.planKey);
    const gift = view.data.gift;
    const giftLive = !!gift?.available && !giftFailed && !p.packId;
    const canBuy = p.gap.proven && p.gap.monthlyGapCents > 0;
    body = (
      <>
        {giftLive && <GiftHero participant={p} gift={gift} onUsed={() => setGiftFailed(true)} />}
        <GapCard participant={p} planName={planName} sources={sources}>
          <PackBuy participant={p} giftFailed={giftFailed} hidden={giftLive} />
          {canBuy && <MustKeep participantId={p.id} />}
        </GapCard>
      </>
    );
  } else if (view.status === "loading") {
    body = <p className="text-small text-text-3">Loading your plan</p>;
  } else if (view.status === "missing") {
    body = (
      <>
        <h1 className="text-head font-medium text-text">We can&apos;t find that check.</h1>
        <p className="mt-3 text-body text-text-2">The link may be old. Scan the code on the wall to start again.</p>
        <a href="/join" className="mt-6 flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink">
          Check my plan
        </a>
      </>
    );
  } else {
    body = <p className="text-small text-text">This page didn&apos;t load. Reload, or scan the code on the wall again.</p>;
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-12 pt-6">
      <p className="mb-8 text-body text-text-2">Clawback</p>
      {body}
    </main>
  );
}

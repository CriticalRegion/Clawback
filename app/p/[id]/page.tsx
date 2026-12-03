"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { EvidenceResponse, JoinResponse, ParticipantResponse } from "@/contracts/api";
import type { PriceSource } from "@/contracts/types";
import GapCard, { OPERATOR_NAMES, planOperator } from "@/components/phone/GapCard";
import GiftHero from "@/components/phone/GiftHero";
import MustKeep from "@/components/phone/MustKeep";
import PackBuy from "@/components/phone/PackBuy";
import { saveSecret } from "@/components/phone/secret";

type View = { status: "loading" } | { status: "missing" } | { status: "error" } | { status: "ok"; data: ParticipantResponse };

/** Guessing a title-cased name from the slug ("5g 400m") looks wrong; show a neutral line until the sources name the plan. */
const FALLBACK_PLAN_NAME = "Loading your plan…";

/** No proven gap (e.g. a list-price-only plan): say so, and offer the typical DNA customer. No Buy. */
function Unproven({ roomId, operator }: { roomId: string; operator: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function rejoin() {
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ typical: true, country: "FI" }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const { participant, secret } = (await r.json()) as JoinResponse;
      saveSecret(participant.id, secret);
      router.push(`/p/${encodeURIComponent(participant.id)}`);
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }
  return (
    <div>
      <p className="text-title text-text">
        We couldn&apos;t prove a gap for this plan yet: {operator} publishes only one price for it. Try the typical DNA customer to see a proven gap.
      </p>
      <button type="button" disabled={busy} onClick={() => void rejoin()} className="mt-6 flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60">
        {busy ? "Checking prices" : "Be a typical DNA customer"}
      </button>
      {failed && <p role="alert" className="mt-3 text-small text-text">That didn&apos;t load. Try again.</p>}
    </div>
  );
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
    const planName = sources?.[0]?.terms.planName ?? all?.[0]?.terms.planName ?? FALLBACK_PLAN_NAME;
    const gift = view.data.gift;
    const giftLive = !!gift?.available && !giftFailed && !p.packId;
    const canBuy = p.gap.proven && p.gap.monthlyGapCents > 0;
    body = !p.gap.proven ? (
      <Unproven roomId={p.roomId} operator={OPERATOR_NAMES[planOperator(p.planKey)] ?? "The operator"} />
    ) : (
      <>
        {giftLive && <GiftHero participant={p} gift={gift} onUsed={() => setGiftFailed(true)} />}
        <GapCard participant={p} planName={planName} sources={sources}>
          {canBuy && <MustKeep participantId={p.id} />}
          <PackBuy participant={p} giftFailed={giftFailed} hidden={giftLive} />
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

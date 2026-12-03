"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ParticipantResponse } from "@/contracts/api";
import PackView from "@/components/phone/PackView";

/** The pack id comes from the checkout redirect (?pack=); a reopened link falls back to the participant's own pack. */
function PackBody({ id }: { id: string }) {
  const fromUrl = useSearchParams().get("pack");
  const [fromParticipant, setFromParticipant] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (fromUrl) return;
    let alive = true;
    fetch(`/api/participants/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? (r.json() as Promise<ParticipantResponse>) : null))
      .then((d) => alive && setFromParticipant(d?.participant.packId ?? null))
      .catch(() => alive && setFromParticipant(null));
    return () => {
      alive = false;
    };
  }, [fromUrl, id]);

  const packId = fromUrl ?? fromParticipant;
  if (packId === undefined) return <p className="text-small text-text-3">Loading your proof pack</p>;
  return <PackView participantId={id} packId={packId} />;
}

export default function PackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-12 pt-6">
      <p className="mb-8 text-body text-text-2">Clawback</p>
      <Suspense fallback={<p className="text-small text-text-3">Loading your proof pack</p>}>
        <PackBody id={id} />
      </Suspense>
    </main>
  );
}

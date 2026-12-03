"use client";

import { useState } from "react";

const BUTTON =
  "flex min-h-12 w-full items-center justify-center rounded-control border border-line px-4 text-body text-text disabled:opacity-60";

/**
 * "Clawback Watch": a EUR 2.99/month CREEM subscription that re-checks the person's price every month.
 * POSTs /api/watch/checkout and sends this tab to the returned CREEM checkout URL.
 */
export default function WatchOffer({
  roomId,
  participantId,
  planKey,
}: {
  roomId: string;
  participantId?: string;
  planKey?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function subscribe() {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/watch/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, participantId, planKey }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { checkoutUrl } = (await res.json()) as { checkoutUrl?: string };
      if (!checkoutUrl) throw new Error("no checkoutUrl");
      window.location.assign(checkoutUrl);
      // Stay busy: the page is navigating away.
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="watch-h" className="mt-8">
      <h2 id="watch-h" className="text-body font-medium text-text">
        Clawback Watch
      </h2>
      <p className="mt-1 text-small text-text-2">
        €2.99 a month via CREEM. Clawback Watch is set up to re-check your price every month.
      </p>
      <p className="mt-1 text-small text-text-2">
        Demo: the monthly re-check is simulated. The CREEM subscription is real (test mode).
      </p>
      <button type="button" onClick={() => void subscribe()} disabled={busy} className={`${BUTTON} mt-4`}>
        {busy ? "Opening CREEM checkout" : "Subscribe with CREEM"}
      </button>
      <p role="status" className="sr-only">
        {busy ? "Opening CREEM checkout" : ""}
      </p>
      {failed && (
        <p role="alert" className="mt-3 text-small text-text">
          CREEM checkout didn&apos;t open. Tap Subscribe with CREEM again.
        </p>
      )}
    </section>
  );
}

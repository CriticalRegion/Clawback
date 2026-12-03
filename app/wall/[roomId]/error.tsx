"use client";

import { useEffect } from "react";

// The wall is on a projector: it must never sit on a dead screen. Retry by itself every 3 s; the button is for the presenter.
export default function WallError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const t = setTimeout(reset, 3000);
    return () => clearTimeout(t);
  }, [reset]);
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center px-[3vw]">
      <p className="text-wall-body text-text-2">Clawback</p>
      <h1 className="mt-4 text-wall-title font-medium text-text">The wall lost its connection.</h1>
      <p className="mt-3 text-wall-body text-text-2">Reconnecting by itself.</p>
      <button type="button" onClick={() => reset()} className="mt-8 min-h-14 rounded-control bg-text px-8 text-wall-body font-medium text-ink">
        Try again
      </button>
    </main>
  );
}

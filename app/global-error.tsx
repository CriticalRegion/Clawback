"use client";

import "./globals.css";

// Last resort: the root layout itself crashed, so this brings its own <html> and <body>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-12 pt-6">
          <p className="mb-8 text-body text-text-2">Clawback</p>
          <h1 className="text-head font-medium text-text">Something broke on our side.</h1>
          <p className="mt-3 text-body text-text-2">Nothing you did. Try again, or scan the QR code on the wall to start over.</p>
          <button type="button" autoFocus onClick={() => reset()} className="mt-6 flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

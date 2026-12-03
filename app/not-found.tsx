import Link from "next/link";

// Any URL that matches no page: a typo, an old link, a half-copied address.
export default function NotFound() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-12 pt-6">
      <p className="mb-8 text-body text-text-2">Clawback</p>
      <h1 className="text-head font-medium text-text">That page doesn&apos;t exist.</h1>
      <p className="mt-3 text-body text-text-2">The link may be old or mistyped. Scan the QR code on the wall again to check your plan.</p>
      <Link href="/join" className="mt-6 flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink">
        Check my plan
      </Link>
    </main>
  );
}

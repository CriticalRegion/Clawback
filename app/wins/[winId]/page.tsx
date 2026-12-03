// /wins/<id>: the shared win. A pasted link previews with ./opengraph-image.tsx; the page says the same facts and
// sends the reader to check their own plan.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { eur, shareCard } from "@/lib/wins/share";

export const dynamic = "force-dynamic";

async function base(): Promise<URL | undefined> {
  try {
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host"))?.split(",")[0].trim();
    const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() ?? (host?.startsWith("127.0.0.1") || host?.startsWith("localhost") ? "http" : "https");
    return host ? new URL(`${proto}://${host}`) : undefined;
  } catch {
    return undefined;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ winId: string }> }): Promise<Metadata> {
  const { winId } = await params;
  const c = await shareCard(winId).catch(() => null);
  const ok = c?.verified && c.clawedCents > 0;
  const title = ok ? `${eur(c.clawedCents)} clawed back from ${c.operatorName}${c.demo ? " (demo offer)" : ""}` : "Clawback";
  const description = ok
    ? `${c.operatorName} sells ${c.planName} to new customers for ${eur(c.source?.priceCents ?? c.newPriceCents)}. Your plan might be next.`
    : "Prove what your operator charges new customers, and claw it back.";
  // The image itself is added by ./opengraph-image.tsx; metadataBase makes its URL absolute for scrapers.
  return { metadataBase: await base(), title, description, openGraph: { title, description, type: "website" }, twitter: { card: "summary_large_image", title, description } };
}

export default async function WinPage({ params }: { params: Promise<{ winId: string }> }) {
  const { winId } = await params;
  const c = await shareCard(winId).catch(() => null);
  const ok = c !== null && c.verified && c.clawedCents > 0;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-12 pt-6">
      <p className="mb-8 text-body text-text-2">Clawback</p>
      {ok ? (
        <section className="rounded-sheet border border-line border-l-4 border-l-win bg-surface px-4 py-5">
          {c.demo && <p className="mb-3 text-small text-text-2">Demo offer, written by the Clawback team</p>}
          <p className="font-figure text-figure-s font-medium text-win">
            {eur(c.clawedCents)}
            <span className="font-text text-title font-normal text-text"> clawed back</span>
          </p>
          <p className="mt-2 text-body font-medium text-text">
            {c.operatorName} {c.planName}
          </p>
          <p className="mt-1 text-small text-text-2">
            {eur(c.savedCentsPerMonth)} a month for {c.months} months
          </p>
          {c.source && (
            <p className="mt-3 text-body text-text-2">
              {c.operatorName} sells this plan to new customers for <span className="font-figure text-text">{eur(c.source.priceCents)}</span> ({c.source.host},{" "}
              {c.source.date}).
            </p>
          )}
          <p className="mt-3 text-small text-text-3">
            Verified in code{c.paidWithCreem ? " · Paid with CREEM" : c.paidForward ? " · Paid forward with CREEM" : ""}
            {c.source ? " · Read with Keenable" : ""}
          </p>
          {c.scripted && <p className="mt-2 text-small text-text">Scripted read: Claude was unavailable</p>}
        </section>
      ) : (
        <>
          <h1 className="text-head font-medium text-text">{c ? "This offer isn't verified yet." : "We can't find that win."}</h1>
          <p className="mt-3 text-body text-text-2">
            {c ? `It doesn't match ${c.operatorName}'s dated new-customer price.` : "The link may be old, or the room was reset."}
          </p>
        </>
      )}
      <h2 className="mt-10 text-title font-medium text-text">Your plan might be next.</h2>
      <p className="mt-2 text-body text-text-2">See what your operator charges new customers for the same plan, with the dated page as proof.</p>
      <a href="/join" className="mt-6 flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink">
        Check my plan
      </a>
    </main>
  );
}

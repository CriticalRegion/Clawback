import Link from "next/link";

// The Live URL root: a calm one-screen entry. Rehearsal is the public try-it room; "demo" is for the stage.
const PRIMARY =
  "flex min-h-14 w-full items-center justify-center rounded-control bg-text px-6 text-center text-body font-medium text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan sm:w-auto";
const SECONDARY =
  "flex min-h-14 w-full items-center justify-center rounded-control border border-line px-6 text-center text-body font-medium text-text focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan sm:w-auto";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col justify-center px-4 py-12 sm:px-8">
      <p className="text-body text-text-2">Clawback</p>
      <h1 className="mt-8 text-head font-medium text-text sm:text-figure-s sm:leading-[48px]">
        Your operator sells your exact plan cheaper. <span className="text-text-2">Claw it back.</span>
      </h1>
      <p className="mt-6 max-w-[60ch] text-body text-text-2">
        Pick your plan and we read the operator&apos;s own dated prices with Keenable. If new customers pay less, you
        get a proof pack to ask for the difference, paid through CREEM at 20% of the gap. When a claw wins, it pays the
        next person&apos;s proof forward.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/wall/rehearsal" className={PRIMARY}>
          Open the wall
        </Link>
        <Link href="/join?room=rehearsal" className={SECONDARY}>
          Join on your phone
        </Link>
      </div>

      <Link
        href="/more"
        className="group mt-4 inline-flex min-h-12 items-center gap-2 self-start text-small text-text-3 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        <span>
          After phone plans:{" "}
          <span className="text-text-2 underline decoration-line underline-offset-4 group-hover:decoration-text-2">
            subscriptions, big buys, perks
          </span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-text-2" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>

      <Link
        href="/more#anything"
        className="inline-flex min-h-12 items-center self-start text-small text-text-2 underline decoration-line underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        Or type anything you pay for &rarr;
      </Link>

      <p className="mt-6 text-small text-text-3">CREEM test mode: use card 4111 1111 1111 1111</p>
      <a
        href="https://github.com/CriticalRegion/Clawback"
        className="inline-flex min-h-12 items-center self-start text-small text-text-2 underline decoration-line underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        Source on GitHub
      </a>
    </main>
  );
}

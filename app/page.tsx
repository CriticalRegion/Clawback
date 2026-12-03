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

      <p className="mt-8 text-small text-text-3">CREEM test mode: use card 4111 1111 1111 1111</p>
      <Link
        href="/more"
        className="mt-2 inline-flex min-h-12 items-center self-start text-small text-text-2 underline decoration-line underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        Beyond phone plans
      </Link>
      <a
        href="https://github.com/CriticalRegion/Clawback"
        className="inline-flex min-h-12 items-center self-start text-small text-text-2 underline decoration-line underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        Source on GitHub
      </a>
    </main>
  );
}

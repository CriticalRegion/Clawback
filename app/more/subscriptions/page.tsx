import Link from "next/link";
import data from "@/data/more/subscriptions.json";
import { SubsPicker, type SubsData } from "@/components/more/subscriptions/SubsPicker";

export const metadata = { title: "Secret menu: your subscriptions · Clawback" };

// Preview beyond phone plans: renders from data/more/subscriptions.json (written by scripts/more/subscriptions.mjs, which
// reads every page with Keenable and checks each quote is in the fetched text). One "Check live" re-read per option.
export default function SubscriptionsPreview() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 py-8 sm:px-8 sm:py-12">
      <Link
        href="/more"
        className="inline-flex min-h-11 items-center self-start text-body text-text-2 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        &larr; Beyond phone plans
      </Link>
      <p className="mt-6 text-small text-text-3">Secret menu</p>
      <h1 className="mt-1 text-head font-medium text-text">
        Your subscriptions have a cheaper price. <span className="text-text-2">Here is where it hides.</span>
      </h1>
      <p className="mt-4 max-w-[60ch] text-body text-text-2">
        Cheaper plans from the company&apos;s own page, and what people got when they went to cancel, with the post,
        its date and their words.
      </p>
      <p className="mt-4 rounded-control border border-line px-4 py-3 text-small text-text-2">
        Preview: proof packs for subscriptions are not on sale yet.
      </p>
      <SubsPicker data={data as unknown as SubsData} />
    </main>
  );
}

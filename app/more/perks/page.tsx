import Link from "next/link";
import { readFile } from "node:fs/promises";
import path from "node:path";
import PerksPicker, { type PerksData } from "@/components/more/perks/PerksPicker";

export const metadata = { title: "Perks you already have · Clawback" };

export default async function PerksPage() {
  const data = JSON.parse(await readFile(path.join(process.cwd(), "data/more/perks.json"), "utf8")) as PerksData;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 py-8 sm:px-8 sm:py-12">
      <Link href="/more" className="inline-flex min-h-11 items-center self-start text-body text-text-2 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan">
        &larr; Beyond phone plans
      </Link>
      <p className="mt-4 text-small text-text-3">Free with your&hellip;</p>
      <h1 className="mt-1 text-head font-medium text-text">
        Your university email already pays for these. <span className="text-text-2">Here is the proof, from the official pages.</span>
      </h1>
      <p className="mt-4 rounded-control border border-line px-4 py-3 text-small text-text-2">Preview: proof packs for perks are not on sale yet.</p>
      <PerksPicker data={data} />
    </main>
  );
}

import Link from "next/link";
import { readFile } from "node:fs/promises";
import path from "node:path";
import DealSearch from "@/components/more/big-buys/DealSearch";
import BuysPicker, { type BuysData } from "@/components/more/big-buys/BuysPicker";

export const metadata = { title: "Paid what? Big purchases · Clawback" };

export default async function BigBuysPage() {
  const data = JSON.parse(await readFile(path.join(process.cwd(), "data/more/big-buys.json"), "utf8")) as BuysData;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 py-8 sm:px-8 sm:py-12">
      <Link href="/more" className="inline-flex min-h-11 items-center self-start text-body text-text-2 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan">
        &larr; Beyond phone plans
      </Link>
      <p className="mt-4 text-small text-text-3">Paid what?</p>
      <h1 className="mt-1 text-head font-medium text-text">
        The sticker says one price. <span className="text-text-2">Here is what the same model sells for today, from dated pages.</span>
      </h1>
      <p className="mt-4 rounded-control border border-line px-4 py-3 text-small text-text-2">Preview: proof packs for big purchases are not on sale yet.</p>
      <DealSearch />
      <h2 className="mt-10 text-title font-medium text-text">Read earlier today</h2>
      <p className="mt-1 text-small text-text-2">Two Sony headphones, each with the sticker page and the shop pages read with Keenable, kept with their dates.</p>
      <BuysPicker data={data} />
    </main>
  );
}

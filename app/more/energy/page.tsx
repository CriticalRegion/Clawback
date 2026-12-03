import Link from "next/link";
import data from "@/data/more/energy.json";
import { EnergyCalc } from "@/components/more/energy/EnergyCalc";
import type { EnergyData } from "@/lib/more/energy";

export const metadata = { title: "Electricity: the new-customer price · Clawback" };

// Preview beyond phone plans: renders from data/more/energy.json (written by scripts/more/energy.mjs, which reads each
// seller's own price page and checks every quote, with its c/kWh and €/month, is on it). One "Check live" re-read.
export default function EnergyPreview() {
  const sellers = [...new Set((data as unknown as EnergyData).offers.map((o) => o.seller))];
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-4 py-8 sm:px-8 sm:py-12">
      <Link
        href="/more"
        className="inline-flex min-h-11 items-center self-start text-body text-text-2 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan"
      >
        &larr; Beyond phone plans
      </Link>
      <p className="mt-6 text-small text-text-3">Electricity contract · Read from the sellers&apos; own pages</p>
      <h1 className="mt-1 text-head font-medium text-text">
        Your electricity company sells the same power cheaper. <span className="text-text-2">To new customers.</span>
      </h1>
      <p className="mt-4 max-w-[60ch] text-body text-text-2">
        Stay put and your contract rolls onto an open-ended price. {sellers.join(" and ")} publish both on their own pages:
        here is the gap for your home.
      </p>
      <p className="mt-4 rounded-control border border-line px-4 py-3 text-small text-text-2">
        Preview: proof packs for electricity are not on sale yet.
      </p>
      <EnergyCalc data={data as unknown as EnergyData} />
    </main>
  );
}

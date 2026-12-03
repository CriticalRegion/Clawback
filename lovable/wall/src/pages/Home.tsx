import { Link, useSearchParams } from "react-router-dom";
import { Arrow, Glass, Page } from "@/components/ui";

const Card = ({ to, title, line, small }: { to: string; title: string; line: string; small?: boolean }) => (
  <Link to={to} className="glass flex items-center gap-4 p-5 text-[var(--text)] no-underline" style={{ minHeight: small ? 88 : 132 }}>
    <span className="flex-1">
      <span className={`block font-medium ${small ? "text-[18px]" : "text-[24px]"}`}>{title}</span>
      <span className="mt-1 block text-[15px] leading-snug text-[var(--text-2)]">{line}</span>
    </span>
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full" style={{ background: "var(--surface-2)" }}><Arrow /></span>
  </Link>
);

export default function Home() {
  const [params] = useSearchParams();
  return (
    <Page>
      {params.get("watch") === "1" && <Glass rule="scan"><p>Clawback Watch is on. CREEM confirmed your subscription (test mode).</p></Glass>}
      <div className="py-4">
        <h1 className="text-[38px] font-medium leading-[1.1]">What are you paying for?</h1>
        <p className="mt-3 text-[17px] leading-snug text-[var(--text-2)]">We read the shops' own prices and quote the exact line. If you overpay, you get proof.</p>
      </div>
      <Card to="/deals" title="Any product" line="Search a product and see who sells it cheapest today" />
      <Card to="/join?room=rehearsal" title="Mobile plan" line="Check if new customers pay less for your plan" />
      <Card small to="/more" title="More: subscriptions, perks, big purchases" line="The same proof, beyond phone plans" />
      <p className="text-[14px] text-[var(--text-3)]">Prices read live by Keenable. Checkout by CREEM.</p>
      <div className="flex flex-wrap gap-x-6 text-[15px]">
        <Link to="/wall/rehearsal" className="min-h-[48px] content-center text-[var(--scan)] underline underline-offset-4">Open the wall</Link>
        <a href="https://github.com/CriticalRegion/Clawback" target="_blank" rel="noreferrer" className="min-h-[48px] content-center text-[var(--text-2)] underline underline-offset-4">Source on GitHub</a>
      </div>
    </Page>
  );
}

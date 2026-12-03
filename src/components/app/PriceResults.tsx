import { ExternalLink, CheckCircle2, AlertTriangle, HelpCircle, ThumbsUp } from "lucide-react";
import { useState } from "react";
import type { PriceResult } from "@/lib/prices.functions";
import { money } from "@/lib/store";
import { Panel } from "./AppShell";

type Ok = Extract<PriceResult, { ok: true }>;

export function VerdictCard({ r }: { r: Ok }) {
  const cheapest = r.matches[0];
  const v = {
    great: { icon: ThumbsUp, cls: "text-success", title: "Good price. You're at or below the cheapest shop." },
    fair: { icon: CheckCircle2, cls: "text-success", title: `Fair. Only ${money(r.overpaidBy, r.currency)} above the cheapest.` },
    overpaid: { icon: AlertTriangle, cls: "text-warning", title: `You could save ${money(r.overpaidBy, r.currency)}.` },
    unknown: { icon: HelpCircle, cls: "text-muted-foreground", title: r.paid == null ? "Here's the cheapest we found." : "We couldn't find an exact match to compare." },
  }[r.verdict];
  const Icon = v.icon;
  return (
    <Panel className="">
      <div className="flex items-start gap-4">
        <Icon className={`mt-1 size-7 shrink-0 ${v.cls}`} />
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold">{v.title}</p>
          {cheapest ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Cheapest: <span className="text-foreground">{money(cheapest.price, cheapest.currency)}</span> at {cheapest.shop}
              {r.paid != null && <> · you paid <span className="text-foreground">{money(r.paid, r.currency)}</span></>}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">No shop listed the exact same product. Try adding the size, e.g. "250ml" or "1 litre".</p>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function OfferList({ r }: { r: Ok }) {
  const [showAside, setShowAside] = useState(false);
  return (
    <div className="space-y-3">
      {r.matches.map((o, i) => (
        <a key={o.url + i} href={o.url} target="_blank" rel="noreferrer"
          className="group block rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/50">
          <div className="flex items-baseline justify-between gap-4">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium">{i === 0 && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">Cheapest</span>}{o.shop}<ExternalLink className="size-3.5 opacity-50 group-hover:opacity-100" /></p>
              <p className="truncate text-sm text-muted-foreground">{o.title}</p>
            </div>
            <p className="font-display text-xl font-semibold tabular-nums">{money(o.price, o.currency)}</p>
          </div>
          <p className="mt-2 border-l-2 border-primary/40 pl-3 text-xs italic text-muted-foreground">"{o.quote}"</p>
        </a>
      ))}
      {r.setAside.length > 0 && (
        <div>
          <button onClick={() => setShowAside((s) => !s)} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
            {showAside ? "Hide" : "Show"} {r.setAside.length} result{r.setAside.length > 1 ? "s" : ""} set aside (different size, pack or product)
          </button>
          {showAside && (
            <ul className="mt-3 space-y-2">
              {r.setAside.map((o, i) => (
                <li key={o.url + i} className="rounded-md border border-dashed border-border p-3 text-sm">
                  <a href={o.url} target="_blank" rel="noreferrer" className="hover:underline">{o.shop}: {o.title}</a>
                  <span className="text-muted-foreground"> · {money(o.price, o.currency)} · {o.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

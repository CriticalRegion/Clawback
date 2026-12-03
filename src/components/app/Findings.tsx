import { ExternalLink } from "lucide-react";
import type { ResearchResult } from "@/lib/research.functions";
import { Panel } from "./AppShell";

export function Findings({ r }: { r: Extract<ResearchResult, { ok: true }> }) {
  return (
    <div className="space-y-3">
      <Panel className=""><p className="font-display text-lg">{r.summary}</p></Panel>
      {r.findings.map((f, i) => (
        <a key={i} href={f.url} target="_blank" rel="noreferrer" className="group block rounded-md border border-border bg-card p-4 hover:border-primary/50">
          <p className="flex items-center gap-2 font-medium">{f.title}<ExternalLink className="size-3.5 opacity-50 group-hover:opacity-100" /></p>
          <p className="mt-1 text-sm text-muted-foreground">{f.detail}</p>
          <p className="mt-2 border-l-2 border-primary/40 pl-3 text-xs italic text-muted-foreground">"{f.quote}"</p>
        </a>
      ))}
    </div>
  );
}

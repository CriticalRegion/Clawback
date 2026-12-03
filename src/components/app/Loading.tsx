import { Loader2 } from "lucide-react";
export function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-card p-5 text-muted-foreground">
      <Loader2 className="size-5 animate-spin text-primary" />{text}
    </div>
  );
}
export function ErrorBox({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm">
      <span>{text}</span>
      {onRetry && <button onClick={onRetry} className="rounded-lg border border-border px-3 py-1.5 hover:bg-accent">Try again</button>}
    </div>
  );
}

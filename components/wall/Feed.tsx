"use client";

// The feed line (DESIGN.md, Screen 1): a static cyan disc while polling is live (text-3 when not, never
// pulsing), the time hh:mm:ss, then the newest event text on one line.

export function hhmmss(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB", { hour12: false, timeZone: "Europe/Helsinki" });
}

export default function Feed({ live, at, text, tag }: { live: boolean; at: string | null; text: string; tag?: string | null }) {
  return (
    <footer className="col-span-2 flex min-w-0 items-center gap-4" style={{ borderTop: "1px solid var(--line)" }}>
      <span aria-hidden style={{ width: 12, height: 12, borderRadius: 999, flex: "none", background: live ? "var(--scan)" : "var(--text-3)" }} />
      <span style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-3)", flex: "none", fontVariantNumeric: "tabular-nums" }}>
        {hhmmss(at)}
      </span>
      <span className="truncate" aria-live="polite" style={{ fontSize: "var(--wall-body)", color: "var(--text)" }}>
        {text}
      </span>
      {tag && (
        <span className="ml-auto" style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-3)", flex: "none" }}>
          {tag}
        </span>
      )}
    </footer>
  );
}

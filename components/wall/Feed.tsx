"use client";

// The feed (DESIGN.md, Screen 1): the last few events, newest at the bottom. Each line is a static cyan disc
// while polling is live (text-3 when not, never pulsing), the time hh:mm:ss, then the event text on one line.
// Older lines step down from text to text-2 to text-3. An optional tag sits at the right of its line.

export function hhmmss(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB", { hour12: false, timeZone: "Europe/Helsinki" });
}

export interface FeedLine { key: string; at: string | null; text: string; tag?: string | null }

export default function Feed({ live, lines }: { live: boolean; lines: FeedLine[] }) {
  const n = lines.length;
  return (
    <footer className="col-span-2 flex min-h-0 min-w-0 flex-col justify-end gap-2 overflow-hidden" style={{ borderTop: "1px solid var(--line)", paddingTop: "1vh" }} aria-live="polite">
      {lines.map((l, i) => {
        const age = n - 1 - i; // 0 = newest
        const color = age === 0 ? "var(--text)" : age === 1 ? "var(--text-2)" : "var(--text-3)";
        return (
          <div key={l.key} className="flex min-w-0 items-center gap-4">
            <span aria-hidden style={{ width: 12, height: 12, borderRadius: 999, flex: "none", background: live && age === 0 ? "var(--scan)" : "var(--text-3)" }} />
            <span style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: "var(--text-2)", flex: "none", fontVariantNumeric: "tabular-nums" }}>
              {hhmmss(l.at)}
            </span>
            <span className="truncate" style={{ fontSize: "var(--wall-body)", lineHeight: 1.3, color }}>
              {l.text}
            </span>
            {l.tag && (
              <span className="ml-auto" style={{ fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", color: age === 0 ? "var(--scan)" : "var(--text-3)", flex: "none" }}>
                {l.tag}
              </span>
            )}
          </div>
        );
      })}
    </footer>
  );
}

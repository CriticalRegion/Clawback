import type { RoomEvent } from "@/lib/types";

// The feed: the newest room events (newest at the bottom), and the two sponsor proofs pinned on the right:
// the latest Keenable read (host, LIVE/REPLAY, latency in ms) and the latest CREEM id (signature verified).

export function hhmmss(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-GB", { hour12: false });
}

export interface FeedLine { key: string; at: string | null; text: string; event?: RoomEvent }

const chip = { borderRadius: "var(--radius-chip)", border: "1px solid var(--line)", padding: "0.05em 0.6em", fontFamily: "var(--font-figure)", fontSize: "var(--wall-meta)", whiteSpace: "nowrap" } as const;

function Tag({ e }: { e: RoomEvent }) {
  if (e.creem) {
    return (
      <span style={{ ...chip, color: "var(--text)" }}>
        CREEM {e.creem.id}
        {e.creem.signatureVerified ? <span style={{ color: "var(--scan)" }}> · signature verified</span> : null}
      </span>
    );
  }
  if (e.keenable) {
    return (
      <span style={{ ...chip, color: e.keenable.mode === "LIVE" ? "var(--scan)" : "var(--text-2)" }}>
        {e.keenable.host} · {e.keenable.mode} · {e.keenable.latencyMs} ms
      </span>
    );
  }
  return null;
}

function SponsorCard({ title, e, empty }: { title: string; e: RoomEvent | undefined; empty: string }) {
  return (
    <div className="glass flex min-h-0 min-w-0 flex-col justify-center overflow-hidden" style={{ padding: "0.3vw 1.1vw", lineHeight: 1.25, borderRadius: "var(--radius-control)" }}>
      <div style={{ fontSize: "var(--wall-meta)", color: "var(--text-2)" }}>{title}</div>
      {e?.keenable ? (
        <div className="font-figure truncate" style={{ fontSize: "var(--wall-meta)", color: e.keenable.mode === "LIVE" ? "var(--scan)" : "var(--text)" }}>
          {e.keenable.mode} · {e.keenable.latencyMs} ms · {e.keenable.host}
        </div>
      ) : e?.creem ? (
        <div className="font-figure truncate" style={{ fontSize: "var(--wall-meta)", color: "var(--text)" }}>
          {e.creem.id}
          <span style={{ color: e.creem.signatureVerified ? "var(--scan)" : "var(--text-3)" }}>{e.creem.signatureVerified ? " · signature verified" : ` · ${e.creem.kind}`}</span>
        </div>
      ) : (
        <div style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)" }}>{empty}</div>
      )}
    </div>
  );
}

export default function Feed({ live, lines, events }: { live: boolean; lines: FeedLine[]; events: RoomEvent[] }) {
  const n = lines.length;
  const lastKeenable = [...events].reverse().find((e) => e.keenable);
  // Prefer a CREEM event whose webhook signature was checked; else the newest CREEM id.
  const lastCreem = [...events].reverse().find((e) => e.creem?.signatureVerified) ?? [...events].reverse().find((e) => e.creem);
  return (
    <footer className="grid h-full min-h-0 min-w-0 gap-[1.25vw]" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 0.42fr)" }} aria-live="polite">
      <div className="glass flex min-h-0 min-w-0 flex-col justify-end gap-[0.35vw] overflow-hidden" style={{ padding: "0.7vw 1.3vw", borderRadius: "var(--radius-control)" }}>
        {lines.map((l, i) => {
          const age = n - 1 - i; // 0 = newest
          const color = age === 0 ? "var(--text)" : age === 1 ? "var(--text-2)" : "var(--text-3)";
          return (
            <div key={l.key} className="flex min-w-0 items-center gap-[0.8vw]">
              <span aria-hidden style={{ width: 10, height: 10, borderRadius: 999, flex: "none", background: live && age === 0 ? "var(--scan)" : "var(--text-3)" }} />
              <span className="font-figure" style={{ fontSize: "var(--wall-meta)", color: "var(--text-3)", flex: "none" }}>{hhmmss(l.at)}</span>
              <span className="min-w-0 flex-1 truncate" style={{ fontSize: "var(--wall-body)", color }}>{l.text}</span>
              {l.event && <span className="min-w-0 truncate" style={{ flex: "0 0 auto", maxWidth: "62%" }}><Tag e={l.event} /></span>}
            </div>
          );
        })}
      </div>
      <div className="grid min-h-0 min-w-0 gap-[0.6vw]" style={{ gridTemplateRows: "minmax(0, 1fr) minmax(0, 1fr)" }}>
        <SponsorCard title="Prices read by Keenable" e={lastKeenable} empty="No live read yet" />
        <SponsorCard title="Payments by CREEM" e={lastCreem} empty="No payment yet" />
      </div>
    </footer>
  );
}

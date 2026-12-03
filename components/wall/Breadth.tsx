"use client";
import { useEffect, useState } from "react";
import type { BreadthItem } from "@/lib/more/breadth";

// "Same engine, other prices": one quiet line under the feed that shows breadth on the projector without anyone tapping
// a phone. It cycles every 6 s through the verified /more headline figures (lib/more/breadth.ts, read from
// data/more/*.json at build time, the same numbers the /more cards show), then points at <host>/more.
// One fixed-height line, so a swap never moves the ladder or the QR. Holds still while THE CLAW runs (paused).
// prefers-reduced-motion: no cycling, the figures stand as a static list.

const CYCLE_MS = 6000;
const FADE_MS = 400;

function Item({ it, time = true }: { it: BreadthItem; time?: boolean }) {
  return (
    <span className="flex min-w-0 items-baseline gap-3 whitespace-nowrap">
      <span style={{ color: "var(--text-2)" }}>{it.title}</span>
      <span style={{ fontFamily: "var(--font-figure)", color: "var(--win)", fontWeight: 500 }}>{it.value}</span>
      <span className="truncate" style={{ color: "var(--text-2)" }}>
        {it.unit}
        {time && it.readAt && <span style={{ color: "var(--text-3)" }}>{`  ·  ${it.via ?? "Read with Keenable"} · ${it.readAt}`}</span>}
      </span>
    </span>
  );
}

export default function Breadth({ items, host, paused }: { items: BreadthItem[]; host: string | null; paused: boolean }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(true);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Fade out, swap, fade in. While the claw runs nothing is scheduled, and the line holds what it shows.
  useEffect(() => {
    if (still || paused || items.length < 2) return;
    let swap: ReturnType<typeof setTimeout> | undefined;
    const t = setInterval(() => {
      setShown(false);
      swap = setTimeout(() => {
        setI((n) => (n + 1) % items.length);
        setShown(true);
      }, FADE_MS);
    }, CYCLE_MS);
    return () => {
      clearInterval(t);
      if (swap) clearTimeout(swap);
      setShown(true);
    };
  }, [still, paused, items.length]);

  if (items.length === 0) return null;
  const label = <span className="whitespace-nowrap" style={{ color: "var(--text-3)", flex: "none" }}>Same engine, other prices</span>;
  const link = host ? (
    <span className="ml-auto whitespace-nowrap" style={{ fontFamily: "var(--font-figure)", color: "var(--text-2)", flex: "none" }}>
      &rarr; {host}/more
    </span>
  ) : null;
  // One tight line: every pixel here comes out of the rail's QR height (the QR fills what the rail has left).
  const text = { fontSize: "var(--wall-meta)", lineHeight: 1.15 } as const;

  if (still) {
    // Reduced motion: the figures stand still, wrapped into as few lines as fit (two at 1920).
    return (
      <section aria-label="Same engine, other prices" className="flex min-w-0 flex-wrap items-baseline" style={{ ...text, columnGap: "1.5em" }}>
        {label}
        {items.map((it) => (
          <Item key={it.title} it={it} time={!!it.via} />
        ))}
        <span className="whitespace-nowrap" style={{ color: "var(--text-3)" }}>
          Read with Keenable · {[...new Set(items.filter((x) => !x.via).map((x) => x.readAt.split(" ").slice(0, 2).join(" ")).filter(Boolean))].join(", ")}
        </span>
        {link}
      </section>
    );
  }

  const it = items[i % items.length];
  return (
    <section aria-label="Same engine, other prices" className="flex min-w-0 items-baseline gap-6" style={text}>
      {label}
      <span
        aria-hidden
        className="flex min-w-0 flex-1"
        style={{ opacity: shown ? 1 : 0, transition: `opacity ${FADE_MS}ms var(--ease-out)` }}
      >
        <Item it={it} />
      </span>
      <ul className="sr-only">
        {items.map((x) => (
          <li key={x.title}>{`${x.title}: ${x.value} ${x.unit}. ${x.via ?? "Read with Keenable"} ${x.readAt}.`}</li>
        ))}
      </ul>
      {link}
    </section>
  );
}

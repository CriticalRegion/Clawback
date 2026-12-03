import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { EvidenceMode } from "@/lib/types";
import { fmtTime, secs } from "@/lib/fmt";

export const Arrow = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);
export const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center gap-1.5 text-[var(--scan)] underline-offset-4 hover:underline">
    {children} <Arrow size={16} />
  </a>
);

/** Honesty chip: LIVE 1.8 s (cyan) or REPLAY 12:05 (neutral glass). */
export function ModeChip({ mode, latencyMs, at }: { mode: EvidenceMode; latencyMs?: number | null; at?: string | null }) {
  const live = mode === "LIVE";
  const text = live ? `LIVE${latencyMs != null ? ` ${secs(latencyMs)} s` : ""}` : `REPLAY${at ? ` ${fmtTime(at)}` : ""}`;
  return (
    <span className="mono inline-flex items-center rounded-full border px-2.5 py-1 text-[12px]" style={live ? { color: "var(--scan)", borderColor: "var(--scan)", background: "rgb(143 220 236 / .10)" } : { color: "var(--text-2)", borderColor: "var(--glass-edge)", background: "var(--surface)" }}>
      {text}
    </span>
  );
}
export const Chip = ({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "gold" | "scan" | "you" }) => {
  const c = { neutral: "var(--text-2)", gold: "var(--win)", scan: "var(--scan)", you: "var(--you)" }[tone];
  return <span className="mono inline-flex items-center rounded-full border px-2.5 py-1 text-[12px]" style={{ color: c, borderColor: tone === "neutral" ? "var(--glass-edge)" : c, background: "var(--surface)" }}>{children}</span>;
};
export const FakeChip = () => (
  <span className="inline-flex flex-wrap items-center gap-2"><Chip tone="you">FAKE</Chip><span className="text-[14px] text-[var(--text-2)]">Demo offer, not from a real operator</span></span>
);

export const Glass = ({ children, className = "", rule }: { children: ReactNode; className?: string; rule?: "gold" | "orange" | "scan" }) => (
  <section className={`glass p-5 ${className}`} style={rule ? { borderLeft: `4px solid var(--${rule === "gold" ? "win" : rule === "orange" ? "you" : "scan"})` } : undefined}>{children}</section>
);
export const Skeleton = ({ h = 96, className = "" }: { h?: number; className?: string }) => (
  <div className={`glass ${className}`} style={{ height: h, opacity: 0.6 }} aria-hidden />
);
export function ScanBar({ label }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="w-full">
      {label && <div className="mb-2 text-[15px] text-[var(--text-2)]">{label}</div>}
      <div className="h-1 w-full overflow-hidden rounded-full" style={{ background: "var(--surface-2)" }}>
        <div className="h-full w-1/3 rounded-full scanbar" style={{ background: "var(--scan)" }} />
      </div>
    </div>
  );
}
export const Quote = ({ text, gloss, number }: { text: string; gloss?: string; number?: string | null }) => {
  let body: ReactNode = text;
  if (number && text.includes(number)) {
    const i = text.indexOf(number);
    body = <>{text.slice(0, i)}<span className="mono" style={{ textDecoration: "underline", textDecorationColor: "var(--scan)", textUnderlineOffset: 4, textDecorationThickness: 2 }}>{number}</span>{text.slice(i + number.length)}</>;
  }
  return (
    <blockquote className="my-2 border-l-2 pl-3 text-[15px] leading-snug text-[var(--text)]" style={{ borderColor: "var(--glass-edge)" }}>
      <span>“{body}”</span>
      {gloss && <div className="mt-1 text-[14px] text-[var(--text-2)]">{gloss}</div>}
    </blockquote>
  );
};
/** Underline the first euro amount (e.g. €34.99 or 34,99 €) in a verbatim quote. */
export const QuoteEuro = ({ text, gloss }: { text: string; gloss?: string }) => {
  const m = text.match(/€\s?\d+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?\s?(?:€|euroa|eur)/i);
  return <Quote text={text} gloss={gloss} number={m ? m[0] : null} />;
};

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; sub?: string; to?: string; href?: string; onHref?: () => void; big?: boolean };
/** Orange pill CTA, 64 px with a round 48 px left chip and a faint >> on the right. */
export function BigButton({ label, sub, to, href, onHref, big, className = "", ...rest }: BtnProps) {
  const inner = (
    <>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full" style={{ background: "rgb(255 255 255 / .18)" }}><Arrow /></span>
      <span className="flex-1 text-left text-[17px] font-medium leading-tight">{label}{sub && <span className="block text-[13px] font-normal opacity-80">{sub}</span>}</span>
      <span className="mono pr-3 opacity-40" aria-hidden>{">>"}</span>
    </>
  );
  const cls = `pill-cta flex w-full items-center gap-3 p-2 no-underline ${big ? "min-h-[72px]" : "min-h-[64px]"} ${className}`;
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (href) return <a href={href} onClick={onHref} className={cls}>{inner}</a>;
  return <button type="button" {...rest} className={cls}>{inner}</button>;
}
export const GhostButton = ({ children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" {...rest} className={`btn-ghost inline-flex min-h-[48px] items-center justify-center px-5 text-[16px] disabled:opacity-60 ${className}`}>{children}</button>
);
export const GhostLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="btn-ghost inline-flex min-h-[48px] items-center justify-center px-5 text-[16px] no-underline">{children}</Link>
);

export const ErrorLine = ({ text, onRetry, retry = "Retry" }: { text: string; onRetry?: () => void; retry?: string }) => (
  <Glass rule="orange"><p className="text-[16px]" role="alert">{text}</p>{onRetry && <div className="mt-3"><GhostButton onClick={onRetry}>{retry}</GhostButton></div>}</Glass>
);

export function Page({ children, back, wide }: { children: ReactNode; back?: { to: string; label: string }; wide?: boolean }) {
  return (
    <main className={`mx-auto min-h-screen w-full px-4 pb-10 pt-5 ${wide ? "max-w-3xl" : "max-w-[460px]"}`}>
      <header className="mb-5 flex items-center justify-between">
        <Link to="/" className="text-[18px] font-medium text-[var(--text)] no-underline">Clawback</Link>
        {back && <Link to={back.to} className="min-h-[48px] content-center text-[15px] text-[var(--text-2)] no-underline">{back.label}</Link>}
      </header>
      <div className="flex flex-col gap-4">{children}</div>
      <footer className="mt-8 text-[13px] leading-snug text-[var(--text-3)]">Prices read with Keenable. Payments by CREEM (test mode, card <span className="mono">4111 1111 1111 1111</span>).</footer>
    </main>
  );
}
export const H1 = ({ children }: { children: ReactNode }) => <h1 className="text-[30px] font-medium leading-tight">{children}</h1>;
export const Sub = ({ children }: { children: ReactNode }) => <p className="text-[16px] leading-snug text-[var(--text-2)]">{children}</p>;

/** Poll `fn` every `ms` while mounted; `fn` returns false to switch to `slowMs`. */
export function usePoll(fn: () => Promise<unknown> | unknown, ms: number, deps: unknown[] = []) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = async () => {
      let next = ms;
      try { const r = await ref.current(); if (typeof r === "number") next = r; } catch { /* keep polling */ }
      if (!stop) t = setTimeout(tick, next);
    };
    tick();
    return () => { stop = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

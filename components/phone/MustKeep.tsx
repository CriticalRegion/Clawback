"use client";

import { useRef, useState } from "react";
import type { MustKeepRequest, MustKeepResponse } from "@/contracts/api";
import type { MustKeepId, OfferCheck } from "@/contracts/types";
import { hostLang, operatorLang } from "@/components/phone/lang";
import { UNTRANSLATED, glossClause } from "@/lib/evidence/english";
import { OPERATOR_NAMES, Translation, formatEur } from "@/components/phone/GapCard";

const CHIPS: { id: MustKeepId; label: string }[] = [
  { id: "eu_data_60gb", label: "Keep 60 GB EU data" },
  { id: "no_contract", label: "No contract" },
];

type Result = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ok"; data: MustKeepResponse };

/** English for one quoted clause (our fixed gloss list); none when it would repeat the quote or still has Finnish. */
function englishFor(text: string): string | null {
  const g = glossClause(text);
  return g && g.toLowerCase() !== text.trim().toLowerCase() && !UNTRANSLATED.test(g) ? g : null;
}

function OfferRow({ offer }: { offer: OfferCheck }) {
  const dropped = !offer.kept;
  const operator = OPERATOR_NAMES[offer.operatorId] ?? offer.operatorId;
  return (
    <li className="py-3">
      <div className={`flex items-baseline justify-between gap-3 ${dropped ? "opacity-40 transition-opacity duration-ui ease-out" : ""}`}>
        <span className="min-w-0 text-small">
          <span className="text-text-2">{operator}</span> <span lang={operatorLang(offer.operatorId)} className="text-text">
            {offer.planName}
          </span>
        </span>
        {offer.priceCents == null ? (
          <span className="text-small text-text-3">not stated</span>
        ) : (
          <span className={`font-figure text-small font-medium text-web ${dropped ? "line-through" : ""}`}>
            {formatEur(offer.priceCents)}
          </span>
        )}
      </div>
      {offer.failed ? (
        <>
          <p className="mt-1 text-small text-text">{offer.failed.reason ?? offer.failed.clause}</p>
          {offer.failed.quotes && offer.failed.quotes.length > 0 && (
            <p className="mt-0.5 text-meta text-text-3">
              {offer.failed.quotes.map((q, i) => (
                <span key={i} className="block">
                  {q.host}{" "}
                  <span lang={hostLang(q.host)} className="text-text-2">
                    &ldquo;{q.text}&rdquo;
                  </span>
                  <Translation text={englishFor(q.text)} />
                </span>
              ))}
            </p>
          )}
          {/* No quotes listed (e.g. "not stated"): the whole clause's English, if it says more than the reason. */}
          {!offer.failed.quotes?.length && offer.failed.english && offer.failed.english !== offer.failed.reason && (
            <Translation text={offer.failed.english} className="mt-0.5" />
          )}
        </>
      ) : (
        <p className="mt-1 text-meta text-text-2">Keeps what you need</p>
      )}
    </li>
  );
}

/**
 * Must-keep chips (DESIGN.md, screen 2). Each toggle posts the full set to /api/mustkeep and lists the offers
 * that break it with the clause quoted from the page. The gap above never depends on this call.
 */
export default function MustKeep({ participantId }: { participantId: string }) {
  const [on, setOn] = useState<MustKeepId[]>([]);
  const [result, setResult] = useState<Result>({ status: "idle" });
  const latest = useRef(0);

  async function toggle(id: MustKeepId) {
    const next = on.includes(id) ? on.filter((x) => x !== id) : [...on, id];
    setOn(next);
    const mine = ++latest.current;
    if (next.length === 0) return setResult({ status: "idle" });
    setResult({ status: "loading" });
    try {
      const body: MustKeepRequest = { participantId, mustKeeps: next };
      const r = await fetch("/api/mustkeep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json()) as MustKeepResponse;
      if (mine === latest.current) setResult({ status: "ok", data });
    } catch {
      if (mine === latest.current) setResult({ status: "error" });
    }
  }

  const loading = result.status === "loading";

  return (
    <section aria-labelledby="mustkeep-h" className="mt-8">
      <h2 id="mustkeep-h" className="text-body font-medium text-text">
        Must keep
      </h2>
      <p className="mt-1 text-small text-text-2">Tap what you can&apos;t give up. We drop the offers that break it.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {CHIPS.map((c) => {
          const pressed = on.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => void toggle(c.id)}
              className={`min-h-12 rounded-chip border px-3 text-small ${
                pressed ? "border-text bg-text font-medium text-ink" : "border-line bg-transparent text-text-2"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" aria-busy={loading} className="mt-3">
        {result.status === "loading" && <p className="text-small text-text-3">Checking the offers</p>}
        {result.status === "error" && <p className="text-small text-text">Couldn&apos;t check the offers. Your gap still stands.</p>}
        {result.status === "ok" && (
          <>
            {result.data.dropped.length === 0 && (
              <p className="text-small text-text-2">Every cheaper offer keeps what you need.</p>
            )}
            <ul className="divide-y divide-line">
              {result.data.kept.map((o) => (
                <OfferRow key={o.sourceId} offer={o} />
              ))}
              {result.data.dropped.map((o) => (
                <OfferRow key={o.sourceId} offer={o} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Gift, Participant } from "@/contracts/types";
import { CheckoutError, startCheckout } from "@/components/phone/PackCheckout";

const BUTTON =
  "flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60";

/** "Someone on your plan just won €72 back. Their win paid for your proof." (or "€6/month.") → lead, amount, unit, rest. */
function splitHeadline(text: string): { lead: string; amount: string; unit: string; rest: string } | null {
  const m = text.match(/^([\s\S]*?)(€\d+(?:[.,]\d+)?)(\/month| back)\.?\s*([\s\S]*)$/);
  if (!m) return null;
  return { lead: m[1].trim(), amount: m[2], unit: m[3] === "/month" ? " a month" : " back", rest: m[4].trim() };
}

/** The gift's summary is `"<offer, verbatim>" In English: <what it says>.[ (A demo offer written by the Clawback team.)]`:
 *  split it so the quote, its English and the demo label each get their own line. */
function splitSummary(text: string): { quote: string; english: string | null; demo: boolean } {
  const demo = /\(A demo offer written by the Clawback team\.\)/.test(text);
  const rest = text.replace(/\s*\(A demo offer written by the Clawback team\.\)/, "");
  const m = rest.match(/^"([\s\S]*)"\s*In English:\s*([\s\S]*)$/);
  const strip = (s: string) => s.replace(/\s*\[name blurred\]/gi, "").trim();
  return m ? { quote: strip(m[1]), english: m[2].trim(), demo } : { quote: strip(rest), english: null, demo };
}

/**
 * Gift state of screen 2 (DESIGN.md): a verified win on this plan paid for this person's proof pack.
 * Gold only on the win amount and the rule beside the quote. `onUsed` fires when the code no longer works.
 */
export default function GiftHero({
  participant,
  gift,
  onUsed,
}: {
  participant: Participant;
  gift: Gift;
  onUsed: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  const parts = splitHeadline(gift.headline);
  const summary = splitSummary(gift.winSummary);

  async function redeem() {
    if (!gift.code) return;
    setBusy(true);
    setRetry(false);
    try {
      const { pack } = await startCheckout(participant.id, gift.code);
      router.push(`/p/${encodeURIComponent(participant.id)}/pack?pack=${encodeURIComponent(pack.id)}`);
    } catch (e) {
      setBusy(false);
      // A refusal from the API means the code is spent; no answer at all means try again.
      if (e instanceof CheckoutError && e.code !== null) onUsed();
      else setRetry(true);
    }
  }

  return (
    <section aria-labelledby="gift-h" className="mb-8 border-b border-line pb-8">
      {parts ? (
        <h1 id="gift-h" className="text-title text-text">
          {parts.lead}
          <span className="mt-2 block font-figure text-figure-s font-medium text-win">{parts.amount}<span className="font-text text-title font-normal text-text">{parts.unit}</span></span>
        </h1>
      ) : (
        <h1 id="gift-h" className="text-title text-text">
          {gift.headline}
        </h1>
      )}

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <h2 className="text-body font-medium text-text">Their written offer</h2>
        {summary.demo && <span className="rounded-chip border border-line px-2 text-meta text-text-2">Demo offer</span>}
      </div>
      <blockquote className="mt-3 rounded-sheet border-l-4 border-win bg-surface px-4 py-3">
        <p lang="fi" className="text-body text-text">&ldquo;{summary.quote}&rdquo;</p>
        {summary.english && (
          <p className="mt-2 text-small text-text-2">
            <span className="text-text-3">In English: </span>
            {summary.english}
          </p>
        )}
      </blockquote>
      {summary.demo && <p className="mt-2 text-meta text-text-3">The Clawback team wrote this offer for the demo.</p>}
      {parts?.rest && <p className="mt-4 text-body text-text">{parts.rest}</p>}

      {gift.code ? (
        <>
          <button type="button" onClick={() => void redeem()} disabled={busy} className={`${BUTTON} mt-6`}>
            {busy ? "Redeeming with CREEM" : "Redeem your proof pack, €0"}
          </button>
          <p role="status" className="sr-only">
            {busy ? "Redeeming with CREEM" : ""}
          </p>
          <p className="mt-3 text-meta text-text-3">Single-use, from their win</p>
          {retry && (
            <p role="alert" className="mt-3 text-small text-text">
              CREEM didn&apos;t answer. Tap Redeem again.
            </p>
          )}
        </>
      ) : (
        <p className="mt-6 text-small text-text-2">The gift code isn&apos;t ready yet. This page updates by itself.</p>
      )}
    </section>
  );
}

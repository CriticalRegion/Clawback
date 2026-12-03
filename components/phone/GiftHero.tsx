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

/** `"<their words>" In English: <gloss> (A demo offer written by the Clawback team.)` → the three parts; whole text if it doesn't fit. */
function splitSummary(text: string): { quote: string; english: string; demo: boolean } {
  const demo = /\(A demo offer[^)]*\)\s*$/i.test(text);
  const body = text.replace(/\s*\(A demo offer[^)]*\)\s*$/i, "").trim();
  const m = body.match(/^"([\s\S]*?)"\s*In English:\s*([\s\S]+)$/);
  if (!m) return { quote: "", english: body, demo };
  return { quote: m[1].trim(), english: `In English: ${m[2].trim()}`, demo };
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
  const offer = splitSummary(gift.winSummary);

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
        <h1 id="gift-h" className="text-title text-text [text-wrap:balance]">
          {parts.lead}
          <span className="mt-2 block font-figure text-figure-s font-medium text-win">{parts.amount}<span className="font-text text-title font-normal text-text">{parts.unit}</span></span>
        </h1>
      ) : (
        <h1 id="gift-h" className="text-title text-text [text-wrap:balance]">
          {gift.headline}
        </h1>
      )}

      {parts?.rest && <p className="mt-3 text-body text-text-2">{parts.rest}</p>}

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <h2 className="text-body font-medium text-text">Their written offer</h2>
        {offer.demo && <span className="rounded-chip border border-line px-2 text-meta text-text-2">Demo offer</span>}
      </div>
      <blockquote className="mt-3 rounded-sheet border-l-4 border-win bg-surface px-4 py-3 text-body text-text">
        {offer.quote && <span lang="fi" className="block">&ldquo;{offer.quote.replace(/\s*\[[^\]]*blurred[^\]]*\]/gi, "")}&rdquo;</span>}
        <span className={offer.quote ? "mt-2 block text-small text-text-2" : "block"}>{offer.english}</span>
      </blockquote>
      {offer.demo && <p className="mt-2 text-meta text-text-3">Demo offer, written by the Clawback team.</p>}

      {gift.code ? (
        <>
          <button type="button" onClick={() => void redeem()} disabled={busy} aria-busy={busy} className={`${BUTTON} mt-6`}>
            {busy ? "Opening CREEM checkout" : "Redeem your proof pack, €0"}
          </button>
          <p role="status" className="sr-only">
            {busy ? "Opening CREEM checkout" : ""}
          </p>
          <p className="mt-3 text-meta text-text-3">A CREEM 100% code, single use. You pay €0.</p>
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

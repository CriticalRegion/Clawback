"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Participant } from "@/contracts/types";
import { OPERATOR_NAMES, formatEur, planOperator } from "@/components/phone/GapCard";
import { startCheckout } from "@/components/phone/PackCheckout";

const BUTTON =
  "flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60";

const TEST_MODE = process.env.NEXT_PUBLIC_CREEM_TEST_MODE !== "0";

/**
 * "Your proof pack" block (DESIGN.md, screen 2): price, what it is, and the Buy button.
 * Renders nothing when there is no proven gap to sell proof for. When a pack already exists it links to it.
 */
export default function PackBuy({
  participant,
  giftFailed,
  hidden = false,
}: {
  participant: Participant;
  /** The gift's code didn't work: say so, then sell the pack normally. */
  giftFailed: boolean;
  /** A live gift is on screen with its own button: don't show a second primary action. */
  hidden?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { gap } = participant;

  if (!gap.proven || gap.monthlyGapCents <= 0) return null;

  const price = formatEur(gap.packPriceCents, gap.packPriceCents === 2900);
  const gapTotal = formatEur(gap.totalGapCents, true);
  const twentyPercent = Math.round(gap.totalGapCents * 0.2);
  const isTwentyPercent = gap.packPriceCents === twentyPercent;
  const isCapped = twentyPercent > gap.packPriceCents && gap.packPriceCents === 2900;
  const operator = OPERATOR_NAMES[planOperator(participant.planKey)] ?? "your operator";
  const isFi = participant.planKey.startsWith("FI:");
  const pages = gap.sourceIds.length;
  const packHref = `/p/${encodeURIComponent(participant.id)}/pack${participant.packId ? `?pack=${encodeURIComponent(participant.packId)}` : ""}`;

  async function buy() {
    setBusy(true);
    setFailed(false);
    try {
      const { pack } = await startCheckout(participant.id);
      router.push(`/p/${encodeURIComponent(participant.id)}/pack?pack=${encodeURIComponent(pack.id)}`);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  if (hidden) return null;

  return (
    <section aria-labelledby="pack-h" className="mt-8">
      <h2 id="pack-h" className="text-body font-medium text-text">
        Your proof pack: <span className="font-figure">{price}</span>
      </h2>
      <p className="mt-1 text-small text-text-2">
        {isTwentyPercent
          ? `20% of the ${gapTotal} gap.`
          : isCapped
            ? `20% of the ${gapTotal} gap, capped at ${formatEur(2900, true)}.`
            : `A fixed fee for a ${gapTotal} gap.`}
      </p>
      <ul className="mt-2 space-y-1 text-small text-text">
        <li>· {pages} dated price {pages === 1 ? "page" : "pages"}, quoted word for word</li>
        <li>
          · Your message to {operator}, ready {isFi ? "in Finnish and English" : "to send"}
        </li>
        <li>· Money back if {operator} offers nothing lower in 30 days</li>
      </ul>

      {giftFailed && (
        <p className="mt-4 text-small text-text">That gift was already used. Your proof pack is {price}.</p>
      )}

      {participant.packId ? (
        <a href={packHref} className={`${BUTTON} mt-4`}>
          Open your proof pack
        </a>
      ) : (
        <>
          <button type="button" onClick={() => void buy()} disabled={busy} className={`${BUTTON} mt-4`}>
            {busy ? "Opening CREEM checkout" : `Buy proof pack for ${price}`}
          </button>
          <p role="status" className="sr-only">
            {busy ? "Opening CREEM checkout" : ""}
          </p>
          {failed && (
            <p role="alert" className="mt-3 text-small text-text">
              CREEM checkout didn&apos;t open. Tap Buy proof pack again.
            </p>
          )}
          {TEST_MODE && (
            <p className="mt-3 text-meta text-text-3">Paid with CREEM. Test card 4111 1111 1111 1111.</p>
          )}
        </>
      )}
    </section>
  );
}

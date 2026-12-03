"use client";

import { useId, useState } from "react";
import {
  centsToInput,
  gap,
  money,
  parseCents,
  retentionMessage,
  type RetentionSub,
} from "@/lib/more/retention";

const FOCUS =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-scan";

/** "What do you pay?" for one subscription → the gap to its own cheaper price, and a message to send before cancelling. */
export function YourPrice({ sub }: { sub: RetentionSub }) {
  const id = useId();
  const cur = sub.youPay.currency;
  const sign = cur === "USD" ? "$" : "€";
  const [price, setPrice] = useState(() => centsToInput(sub.youPay.cents));
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const cents = parseCents(price);
  const invalid = price.trim() !== "" && cents === null;
  const g = cents != null ? gap(sub, cents) : null;
  const lines = g ? retentionMessage(sub, g) : [];
  const company =
    sub.sources[sub.youPay.source]?.host === "openai.com"
      ? "OpenAI"
      : sub.name.split(" ")[0];

  function copy() {
    const text = lines.join("\n");
    const done = navigator.clipboard?.writeText(text);
    if (!done) return setCopied("fail");
    done.then(
      () => setCopied("ok"),
      () => setCopied("fail"),
    );
  }

  return (
    <section
      aria-labelledby={`${id}-h`}
      className="mt-6 rounded-sheet border border-line px-5 py-5"
    >
      <h2 id={`${id}-h`} className="text-body font-medium text-text">
        What do you pay?
      </h2>
      <label htmlFor={`${id}-in`} className="mt-1 block text-small text-text-2">
        Your {sub.name} price a month, from your receipt or bank app
      </label>
      <div
        className={`mt-3 flex h-14 w-[11rem] items-center rounded-control border bg-surface px-3 focus-within:border-scan focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-scan ${invalid ? "border-text" : "border-text-3"}`}
      >
        <span aria-hidden className="font-figure text-[26px] font-medium text-text-2">
          {sign}
        </span>
        <input
          id={`${id}-in`}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setCopied("idle");
          }}
          onFocus={(e) => e.currentTarget.select()}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-err` : undefined}
          placeholder={centsToInput(sub.youPay.cents)}
          className="ml-2 h-full min-w-0 flex-1 bg-transparent font-figure text-[26px] font-medium text-you outline-none placeholder:text-text-3"
        />
      </div>
      {invalid && (
        <p id={`${id}-err`} role="alert" className="mt-2 text-small text-text">
          Type what you pay a month, like {centsToInput(sub.youPay.cents)}.
        </p>
      )}
      {!invalid && cents === sub.youPay.cents && (
        <p className="mt-2 text-small text-text-3">
          {sub.name}&apos;s list price. Change it if you pay something else.
        </p>
      )}

      <div aria-live="polite">
        {g?.cheaper ? (
          // unedited list price: the card above already shows this exact figure and sum
          cents === sub.youPay.cents ? null : <>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className="font-figure text-figure font-medium text-win">
                {money(g.perYearCents, cur)}
              </span>
              <span className="font-text text-body text-text-2">a year less</span>
            </p>
            <p className="mt-2 text-small text-text-2">
              <span className="whitespace-nowrap font-figure">{g.formula}</span>
              {g.cheaper.samePlan
                ? `: you pay more than ${g.cheaper.host}'s own list price, read ${g.cheaper.readDay}.`
                : `: ${g.cheaper.label} instead, on ${g.cheaper.host}, read ${g.cheaper.readDay}. ${g.cheaper.when ?? ""}`}
            </p>
          </>
        ) : g?.lowest ? (
          <p className="mt-4 text-small text-text-2">
            You already pay{" "}
            <span className="font-figure text-text">{money(g.payCents, cur)}</span>{" "}
            or less than every official price we read (lowest:{" "}
            {g.lowest.samePlan ? "the list price" : g.lowest.label}{" "}
            <span className="font-figure">{money(g.lowest.cents, cur)}</span>). No gap
            to show; the message below still asks for an offer.
          </p>
        ) : null}
      </div>

      {g && (
        <>
          <h3 className="mt-6 text-body font-medium text-text">
            Ask before you cancel
          </h3>
          <p className="mt-1 text-small text-text-2">
            Send this in {company}&apos;s support chat or cancel flow. Every price and
            post in it is from the sources on this page; it asks, it promises nothing.
          </p>
          <div className="mt-3 select-all rounded-control bg-surface px-4 py-3 text-small text-text [overflow-wrap:anywhere]">
            {lines.map((l) => (
              <p key={l} className="mt-2 first:mt-0">
                {l}
              </p>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={copy}
              className={`min-h-11 rounded-control border border-line px-4 text-small text-text ${FOCUS}`}
            >
              {copied === "ok" ? "Copied" : "Copy the message"}
            </button>
            {sub.flow.cancelUrl && (
              <a
                href={sub.flow.cancelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-11 items-center text-small text-text-2 underline decoration-line underline-offset-4 ${FOCUS}`}
              >
                Open {company}&apos;s cancel page
              </a>
            )}
          </div>
          <p aria-live="polite" className="mt-2 text-small text-text-3">
            {copied === "fail"
              ? "Copy didn't work here: press and hold the message to select it."
              : ""}
          </p>
        </>
      )}
    </section>
  );
}

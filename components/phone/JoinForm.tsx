"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import type { ApiError, JoinRequest, JoinResponse, PlansResponse } from "@/contracts/api";
import type { PlanOption } from "@/contracts/types";
import { OPERATOR_NAMES } from "@/components/phone/GapCard";

type PlansState = { status: "loading" } | { status: "error" } | { status: "ok"; plans: PlanOption[] };

/** "40,99" or "40.99" or "41" → 4099. Null when it isn't a price between €1 and €999.99. */
function parseCents(input: string): number | null {
  const s = input.trim().replace(/^€\s*/, "").replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(parseFloat(s) * 100);
  return cents >= 100 ? cents : null;
}

/** 4099 → "40,99" (Finnish and German phones type a comma). */
function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

const BUTTON =
  "flex min-h-14 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60";
const TEXT_BUTTON =
  "min-h-12 w-full py-2 text-left text-small text-text-2 underline decoration-line underline-offset-4 disabled:opacity-60";

function PlanGroup({
  title,
  plans,
  value,
  onPick,
  disabled,
}: {
  title: string;
  plans: PlanOption[];
  value: string | null;
  onPick: (p: PlanOption) => void;
  disabled: boolean;
}) {
  if (plans.length === 0) return null;
  return (
    <fieldset className="mt-4" disabled={disabled}>
      <legend className="mb-2 text-small text-text-2">{title}</legend>
      <div className="space-y-2">
        {plans.map((p) => {
          const on = value === p.planKey;
          return (
            <label
              key={p.planKey}
              className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-control border px-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-scan ${
                on ? "border-text bg-surface-2" : "border-line bg-surface"
              }`}
            >
              <span className="min-w-0 text-body">
                <span className="text-text-2">{OPERATOR_NAMES[p.operatorId] ?? p.operatorId}</span>{" "}
                <span className="text-text">{p.planName}</span>
              </span>
              <input
                type="radio"
                name="plan"
                value={p.planKey}
                checked={on}
                onChange={() => onPick(p)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-text" : "border-text-3"}`}
              >
                {on && <span className="h-3 w-3 rounded-full bg-text" />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function JoinForm({ roomId }: { roomId: string }) {
  const router = useRouter();
  const priceId = useId();
  const [plans, setPlans] = useState<PlansState>({ status: "loading" });
  const [planKey, setPlanKey] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState<null | "check" | "FI" | "DE">(null);
  const [failed, setFailed] = useState(false);

  const loadPlans = useCallback(() => {
    setPlans({ status: "loading" });
    fetch("/api/plans")
      .then((r) => (r.ok ? (r.json() as Promise<PlansResponse>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (!d.plans?.length) throw new Error("empty");
        setPlans({ status: "ok", plans: d.plans });
        const first = d.plans.find((p) => p.typical && p.country === "FI") ?? d.plans[0];
        setPlanKey(first.planKey);
        if (first.listPriceCents != null) setPrice(centsToInput(first.listPriceCents));
      })
      .catch(() => setPlans({ status: "error" }));
  }, []);

  useEffect(loadPlans, [loadPlans]);

  async function join(body: JoinRequest, mode: "check" | "FI" | "DE") {
    setBusy(mode);
    setFailed(false);
    try {
      const r = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const e = (await r.json().catch(() => null)) as ApiError | null;
        throw new Error(e?.error ?? String(r.status));
      }
      const { participant } = (await r.json()) as JoinResponse;
      router.push(`/p/${encodeURIComponent(participant.id)}`);
    } catch {
      setBusy(null);
      setFailed(true);
    }
  }

  const cents = parseCents(price);
  const picked = plans.status === "ok" ? plans.plans.find((p) => p.planKey === planKey) : undefined;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!picked || cents === null) return;
    void join({ planKey: picked.planKey, youPayCents: cents }, "check");
  }

  function onPick(p: PlanOption) {
    setPlanKey(p.planKey);
    if (p.listPriceCents != null) {
      setPrice(centsToInput(p.listPriceCents));
      setTouched(false);
    }
  }

  const disabled = busy !== null;
  const fi = plans.status === "ok" ? plans.plans.filter((p) => p.country === "FI") : [];
  const de = plans.status === "ok" ? plans.plans.filter((p) => p.country === "DE") : [];
  const priceInvalid = touched && cents === null;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-12 pt-6">
      <p className="text-body text-text-2">Clawback</p>
      <h1 className="mt-8 text-head font-medium text-text">Do new customers pay less for your plan?</h1>
      <p className="mt-3 text-body text-text-2">Pick your plan and what you pay. We check the operator&apos;s own page.</p>

      <form onSubmit={submit} noValidate className="mt-8">
        <h2 className="text-body font-medium text-text">Your plan</h2>
        {plans.status === "loading" && <p className="mt-3 text-small text-text-3">Loading plans</p>}
        {plans.status === "error" && (
          <div className="mt-3">
            <p className="text-small text-text">
              The plan list didn&apos;t load. Retry, or check as a typical DNA customer.
            </p>
            <button type="button" onClick={loadPlans} className={`${TEXT_BUTTON} text-text`}>
              Retry
            </button>
          </div>
        )}
        {plans.status === "ok" && (
          <>
            <PlanGroup title="Finland" plans={fi} value={planKey} onPick={onPick} disabled={disabled} />
            <PlanGroup title="Germany" plans={de} value={planKey} onPick={onPick} disabled={disabled} />

            <label htmlFor={priceId} className="mt-8 block text-body font-medium text-text">
              You pay a month
            </label>
            <div
              className={`mt-2 flex h-16 items-center rounded-control border bg-surface px-3 focus-within:border-scan ${
                priceInvalid ? "border-text" : "border-line"
              }`}
            >
              <span aria-hidden className="font-figure text-[32px] font-medium text-text-2">
                €
              </span>
              <input
                id={priceId}
                inputMode="decimal"
                autoComplete="off"
                value={price}
                disabled={disabled}
                onChange={(e) => setPrice(e.target.value)}
                aria-describedby={priceInvalid ? `${priceId}-err` : undefined}
                aria-invalid={priceInvalid}
                placeholder="40,99"
                className="ml-2 h-full min-w-0 flex-1 bg-transparent font-figure text-[32px] font-medium text-you outline-none placeholder:text-text-3 disabled:opacity-60"
              />
            </div>
            {priceInvalid && (
              <p id={`${priceId}-err`} className="mt-2 text-small text-text">
                Type what you pay a month, like 40,99.
              </p>
            )}

            <button type="submit" disabled={disabled || !picked} className={`${BUTTON} mt-6`}>
              {busy === "check" ? `Checking ${OPERATOR_NAMES[picked?.operatorId ?? ""] ?? "the"} prices` : "Check my plan"}
            </button>
            {busy === "check" && <div className="mt-2 h-0.5 w-full bg-scan" role="status" aria-label="Checking prices" />}
          </>
        )}
      </form>

      {failed && (
        <p className="mt-6 text-small text-text" role="alert">
          We couldn&apos;t check that just now. Try again, or check as a typical DNA customer.
        </p>
      )}

      <div className="mt-6 border-t border-line pt-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => void join({ typical: true, country: "FI" }, "FI")}
          className={TEXT_BUTTON}
        >
          I&apos;m not on a Finnish plan: be a typical DNA customer
        </button>
        {busy === "FI" && <div className="h-0.5 w-full bg-scan" role="status" aria-label="Checking prices" />}
        <button
          type="button"
          disabled={disabled}
          onClick={() => void join({ typical: true, country: "DE" }, "DE")}
          className={TEXT_BUTTON}
        >
          I&apos;m on a German plan: be a typical Telekom customer
        </button>
        {busy === "DE" && <div className="h-0.5 w-full bg-scan" role="status" aria-label="Checking prices" />}
      </div>
    </main>
  );
}

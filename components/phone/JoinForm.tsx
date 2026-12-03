"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ApiError, EvidenceResponse, JoinRequest, JoinResponse, PlansResponse } from "@/contracts/api";
import type { Participant, PlanOption, PriceSource } from "@/contracts/types";
import type { ReplayJoinRequest } from "@/app/api/join/types";
import { HonestyTag, OPERATOR_NAMES, planOperator, quotedFigure } from "@/components/phone/GapCard";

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

/** Hold the read-out on screen this long before opening the gap. */
const READOUT_MS = 600;
/** Never let the (cached, normally instant) evidence read hold up the redirect. */
const EVIDENCE_WAIT_MS = 1500;

type Mode = "check" | "FI" | "DE" | "saved";

/** The plan a join request is about: the picked plan, or the typical plan of that country. */
function requestPlanKey(body: JoinRequest, plans: PlansState): string | null {
  if (body.planKey) return body.planKey;
  if (plans.status !== "ok") return null;
  return plans.plans.find((p) => p.typical && p.country === body.country)?.planKey ?? null;
}

async function fetchEvidence(planKey: string): Promise<EvidenceResponse> {
  const r = await fetch(`/api/evidence?planKey=${encodeURIComponent(planKey)}`, {
    signal: AbortSignal.timeout(EVIDENCE_WAIT_MS),
  });
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as EvidenceResponse;
}

/** The sources behind this participant's gap, operator's own first. Empty when they can't be read in time. */
async function readSources(p: Participant): Promise<PriceSource[]> {
  try {
    const { sources } = await fetchEvidence(p.planKey);
    return sources
      .filter((s) => p.gap.sourceIds.includes(s.id))
      .sort((a, b) => Number(b.isOperatorOwn) - Number(a.isOperatorOwn) || p.gap.sourceIds.indexOf(a.id) - p.gap.sourceIds.indexOf(b.id));
  } catch {
    return [];
  }
}

/** "34,99 €/kk found": just the figure we read, not the whole quote ("34,99 €/kk/12 kk"). */
function foundLine(quote: string | undefined): string {
  if (!quote) return "price not stated";
  return `${quotedFigure(quote)?.[0] ?? quote} found`;
}

/** The cyan bar and, once the join response is in, one line per source actually read. */
function Progress({ found }: { found: PriceSource[] | null }) {
  return (
    <div role="status" aria-label="Checking prices">
      <div className="mt-2 h-0.5 w-full bg-scan" />
      {found && found.length > 0 && (
        <>
          {found.every((s) => s.mode === "REPLAY") && <p className="mt-3 text-meta text-text-3">Saved prices</p>}
          <ul className="mt-3 space-y-2">
            {found.map((s) => (
              <li key={s.id} className="flex flex-wrap items-baseline gap-x-2 text-small text-text">
                <span>
                  {s.host}: {foundLine(s.verbatim.campaignPriceCents)}
                </span>
                <HonestyTag source={s} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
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
  const [busy, setBusy] = useState<null | Mode>(null);
  const [failed, setFailed] = useState(false);
  const [found, setFound] = useState<PriceSource[] | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [failedOperator, setFailedOperator] = useState("the operator");
  const last = useRef<{ body: JoinRequest; mode: Mode } | null>(null);
  const lastTry = useRef<Mode>("check");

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

  /** replay = "Use saved prices": the join API reads the cache only, no live fetch. */
  async function join(body: JoinRequest, mode: Mode, replay = false) {
    last.current = { body, mode: replay ? lastTry.current : mode };
    if (!replay) lastTry.current = mode;
    setBusy(replay ? "saved" : mode);
    setFailed(false);
    setFound(null);
    try {
      const r = replay
        ? await fetch("/api/join", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ ...body, roomId, replay: true } satisfies ReplayJoinRequest),
          })
        : await fetch(`/api/rooms/${encodeURIComponent(roomId)}/join`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          });
      if (!r.ok) {
        const e = (await r.json().catch(() => null)) as ApiError | null;
        throw new Error(e?.error ?? String(r.status));
      }
      const { participant } = (await r.json()) as JoinResponse;
      const read = await readSources(participant);
      if (read.length > 0) {
        setFound(read);
        await new Promise((done) => setTimeout(done, READOUT_MS));
      }
      router.push(`/p/${encodeURIComponent(participant.id)}`);
    } catch {
      setBusy(null);
      setFailed(true);
      setSavedAt(null);
      const key = requestPlanKey(body, plans);
      setFailedOperator(OPERATOR_NAMES[key ? planOperator(key) : ""] ?? "the operator");
      if (key) {
        fetchEvidence(key)
          .then((d) => setSavedAt(d.refreshedAt.match(/T(\d{2}:\d{2})/)?.[1] ?? null))
          .catch(() => undefined);
      }
    }
  }

  function again(replay = false) {
    if (last.current) void join(last.current.body, last.current.mode, replay);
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
            {busy === "check" && <Progress found={found} />}
          </>
        )}
      </form>

      {failed && (
        <div className="mt-6" role="alert">
          <p className="text-small text-text">
            We couldn&apos;t read {failedOperator}&apos;s prices just now. Try again, or use the saved prices
            {savedAt ? ` from ${savedAt}` : ""}.
          </p>
          <button type="button" onClick={() => again()} className={`${BUTTON} mt-4`}>
            Try again
          </button>
          <button
            type="button"
            onClick={() => again(true)}
            className="mt-2 flex min-h-14 w-full items-center justify-center rounded-control border border-line px-4 text-body font-medium text-text"
          >
            Use saved prices
          </button>
        </div>
      )}

      {busy === "saved" && (
        <div className="mt-6">
          <p className="text-small text-text">Reading the saved prices</p>
          <Progress found={found} />
        </div>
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
        {busy === "FI" && <Progress found={found} />}
        <button
          type="button"
          disabled={disabled}
          onClick={() => void join({ typical: true, country: "DE" }, "DE")}
          className={TEXT_BUTTON}
        >
          I&apos;m on a German plan: be a typical Telekom customer
        </button>
        {busy === "DE" && <Progress found={found} />}
      </div>
    </main>
  );
}

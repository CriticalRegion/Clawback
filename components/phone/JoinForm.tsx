"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ApiError, EvidenceResponse, JoinRequest, JoinResponse, PlansResponse } from "@/contracts/api";
import type { Participant, PlanOption, PriceSource } from "@/contracts/types";
import type { ReplayJoinRequest } from "@/app/api/join/types";
import { operatorLang } from "@/components/phone/lang";
import { HonestyTag, OPERATOR_NAMES, clock, planOperator, quotedFigure } from "@/components/phone/GapCard";
import { saveSecret } from "@/components/phone/secret";

type PlansState = { status: "loading" } | { status: "error" } | { status: "ok"; plans: PlanOption[] };

/** "40,99", "40.99", "41", " 40,99 €", "€40.99", "40 EUR" → cents. Null when it isn't a price between €1 and €999.99. */
function parseCents(input: string): number | null {
  const s = input
    .replace(/€|eur\w*|\/\s*(kk|mo|month|monat)\w*/gi, "")
    .replace(/\s+/g, "")
    .replace(",", ".");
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

/** Marker for a 404 from the room join: the room in the link doesn't exist (not an operator-read failure). */
const NO_ROOM = "no_room";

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
const SECONDARY =
  "flex min-h-14 w-full items-center justify-center rounded-control border border-line px-4 text-center text-body font-medium text-text disabled:opacity-60";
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
    <fieldset className="mt-5" disabled={disabled}>
      <legend className="mb-2 text-small font-medium text-text-2">{title}</legend>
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
                <span lang={operatorLang(p.operatorId)} className="text-text">
                  {p.planName}
                </span>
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
  const [noRoom, setNoRoom] = useState(false);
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
        throw new Error(!replay && r.status === 404 ? NO_ROOM : (e?.error ?? String(r.status)));
      }
      const { participant, secret } = (await r.json()) as JoinResponse;
      saveSecret(participant.id, secret);
      const read = await readSources(participant);
      if (read.length > 0) {
        setFound(read);
        await new Promise((done) => setTimeout(done, READOUT_MS));
      }
      router.push(`/p/${encodeURIComponent(participant.id)}`);
    } catch (err) {
      setBusy(null);
      setFailed(true);
      setNoRoom(err instanceof Error && err.message === NO_ROOM);
      setSavedAt(null);
      const key = requestPlanKey(body, plans);
      setFailedOperator(OPERATOR_NAMES[key ? planOperator(key) : ""] ?? "the operator");
      if (key) {
        fetchEvidence(key)
          .then((d) => setSavedAt(clock(d.refreshedAt) || null))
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
    if (!picked) return;
    if (cents === null) {
      document.getElementById(priceId)?.focus();
      return;
    }
    void join({ planKey: picked.planKey, youPayCents: cents }, "check");
  }

  function onPick(p: PlanOption) {
    setFailed(false);
    setPlanKey(p.planKey);
    if (p.listPriceCents != null) {
      setPrice(centsToInput(p.listPriceCents));
      setTouched(false);
    }
  }

  const disabled = busy !== null;
  // One short group per operator ("DNA · Finland"): 22 plans are findable by operator, not one long list.
  const operatorGroups: [string, PlanOption[]][] = [];
  if (plans.status === "ok") {
    for (const country of ["FI", "DE"] as const) {
      for (const op of [...new Set(plans.plans.filter((p) => p.country === country).map((p) => p.operatorId))]) {
        const title = `${OPERATOR_NAMES[op] ?? op} · ${country === "FI" ? "Finland" : "Germany"}`;
        operatorGroups.push([title, plans.plans.filter((p) => p.country === country && p.operatorId === op)]);
      }
    }
  }
  const priceInvalid = touched && cents === null;
  const listPrice = picked?.listPriceCents != null && cents === picked.listPriceCents;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] px-4 pb-64 pt-5">
      <p className="text-body text-text-2">Clawback</p>
      <h1 className="mt-5 text-head font-medium text-text">Do new customers pay less for your plan?</h1>
      <p className="mt-2 text-body text-text-2">Pick your plan, type what you pay, tap Check my plan.</p>

      <div className="mt-3">
        <button
          type="button"
          disabled={disabled}
          onClick={() => void join({ typical: true, country: "FI" }, "FI")}
          className={TEXT_BUTTON}
        >
          Not on a Finnish plan? Be a typical DNA customer
        </button>
        {busy === "FI" && <Progress found={found} />}
        <button
          type="button"
          disabled={disabled}
          onClick={() => void join({ typical: true, country: "DE" }, "DE")}
          className={TEXT_BUTTON}
        >
          Germany: list prices only (typical Telekom customer)
        </button>
        {busy === "DE" && <Progress found={found} />}
      </div>

      <form onSubmit={submit} noValidate className="mt-3">
        <h2 className="text-body font-medium text-text">Your plan</h2>
        {plans.status === "loading" && <p role="status" className="mt-3 text-small text-text-3">
            Loading plans
          </p>}
        {plans.status === "error" && (
          <div role="alert" className="mt-3">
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
            {operatorGroups.map(([title, group]) => (
              <PlanGroup key={title} title={title} plans={group} value={planKey} onPick={onPick} disabled={disabled} />
            ))}

          </>
        )}

        {(plans.status === "ok" || failed) && (
          <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ink pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <div className="mx-auto w-full max-w-[390px] px-4">
              {failed && noRoom ? (
                <p role="alert" className="py-2 text-body text-text">
                  This room doesn&apos;t exist. Scan the QR on the wall again.
                </p>
              ) : failed ? (
                <div role="alert">
                  <p className="text-small text-text">
                    We couldn&apos;t read {failedOperator}&apos;s prices just now. Try again, or use the saved prices
                    {savedAt ? ` from ${savedAt}` : ""}.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" autoFocus onClick={() => again()} className={`${BUTTON} flex-1`}>
                      Try again
                    </button>
                    <button type="button" onClick={() => again(true)} className={`${SECONDARY} flex-1`}>
                      Use saved prices
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="truncate text-small text-text-2">
                    {picked ? `${OPERATOR_NAMES[picked.operatorId] ?? picked.operatorId} ${picked.planName}` : "Pick a plan above"}
                  </p>
                  <label htmlFor={priceId} className="mt-1 block text-meta text-text-2">
                    You pay a month
                  </label>
                  <div className="mt-2 flex gap-2">
                    <div
                      className={`flex h-14 w-[10.25rem] shrink-0 items-center rounded-control border bg-surface px-3 max-[379px]:w-[8.25rem] focus-within:border-scan focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-scan ${
                        priceInvalid ? "border-text" : "border-text-3"
                      }`}
                    >
                      <span aria-hidden className="font-figure text-[26px] max-[379px]:text-[20px] font-medium text-text-2">
                        €
                      </span>
                      <input
                        id={priceId}
                        inputMode="decimal"
                        enterKeyHint="go"
                        autoComplete="off"
                        value={price}
                        disabled={disabled}
                        onChange={(e) => {
                          setPrice(e.target.value);
                          setFailed(false);
                        }}
                        onFocus={(e) => e.currentTarget.select()}
                        onPointerUp={(e) => e.currentTarget.select()}
                        aria-describedby={priceInvalid ? `${priceId}-err` : undefined}
                        aria-invalid={priceInvalid}
                        placeholder="40,99"
                        className="ml-2 h-full min-w-0 flex-1 bg-transparent font-figure text-[26px] max-[379px]:text-[20px] font-medium text-you outline-none placeholder:text-text-3 disabled:opacity-60"
                      />
                    </div>
                    <button type="submit" disabled={disabled || !picked} className={`${BUTTON} flex-1`}>
                      {busy === "check" ? "Checking prices" : "Check my plan"}
                    </button>
                  </div>
                  {picked?.listPriceCents != null && !priceInvalid && (
                    <p className="mt-2 truncate text-meta text-text-2">
                      {listPrice
                        ? `${OPERATOR_NAMES[picked.operatorId] ?? "The operator"}'s list price. Change it if you pay something else.`
                        : `${OPERATOR_NAMES[picked.operatorId] ?? "The operator"}'s list price is ${centsToInput(picked.listPriceCents)}.`}
                    </p>
                  )}
                  {priceInvalid && (
                    <p id={`${priceId}-err`} role="alert" className="mt-2 text-small text-text">
                      Type what you pay a month, like 40,99.
                    </p>
                  )}
                  {busy === "check" && <Progress found={found} />}
                  {busy === "saved" && (
                    <>
                      <p role="status" className="mt-2 text-small text-text">Reading the saved prices</p>
                      <Progress found={found} />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </form>

    </main>
  );
}

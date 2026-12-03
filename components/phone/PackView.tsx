"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientEventRequest, OfferRequest, OfferResponse, PackResponse, ParticipantResponse, PlansResponse } from "@/contracts/api";
import type { Participant, PriceSource, ProofPack } from "@/contracts/types";
import { OPERATOR_NAMES, Translation, englishOf, formatEur, planOperator, quotedFigure, sourceDate } from "@/components/phone/GapCard";
import { demoOfferText } from "@/lib/wins/demo";
import WatchOffer from "@/components/phone/WatchOffer";
import { BadgeCheckIcon, CopyIcon, ExternalLinkIcon } from "@/components/phone/PackIcons";
import { secretHeader } from "@/components/phone/secret";

type Load = { status: "loading" } | { status: "error" } | { status: "ok"; pack: ProofPack };
/** "I got an offer": POST /api/participants/:id/offer. rejected = read and checked, not verified (reason in plain words). */
type OfferState = { s: "idle" } | { s: "checking" } | { s: "rejected"; reason: string } | { s: "error"; message: string };

const PENDING_LONG_MS = 30_000;
const SECONDARY =
  "flex min-h-12 items-center justify-center gap-2 rounded-control border border-line px-4 text-small text-text disabled:opacity-60";

/** Copy text; falls back to a hidden textarea + execCommand where navigator.clipboard needs https (plain-http LAN). */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.setAttribute("aria-hidden", "true");
  ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
  document.body.appendChild(ta);
  try {
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(ta);
  }
}

/** A verbatim quote with the number we use underlined cyan. */
function Quote({ text }: { text: string }) {
  const m = quotedFigure(text);
  if (!m || m.index === undefined) return <>&ldquo;{text}&rdquo;</>;
  const end = m.index + m[0].length;
  return (
    <>
      &ldquo;{text.slice(0, m.index)}
      <span className="underline decoration-scan decoration-2 underline-offset-4">{m[0]}</span>
      {text.slice(end)}&rdquo;
    </>
  );
}

function ProofList({ sources, operatorName }: { sources: PriceSource[]; operatorName: string }) {
  const ordered = [...sources].sort((a, b) => Number(b.isOperatorOwn) - Number(a.isOperatorOwn));
  return (
    <section aria-labelledby="proof-h" className="mt-8">
      <h2 id="proof-h" className="text-body font-medium text-text">
        The proof
      </h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-sheet border border-line bg-surface">
        {ordered.map((s) => (
          <li key={s.id}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-14 items-start justify-between gap-3 px-3 py-3 focus-visible:outline-offset-[-3px]"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-small font-medium text-text">{s.host}</span>
                  <span className="text-right text-meta text-text-2">
                    {sourceDate(s)
                      .split(", ")
                      .map((part, i, all) => (i < all.length - 1 ? `${part},` : part))
                      .map((part, i) => (
                        <span key={i}>
                          {i > 0 && " "}
                          <span className="whitespace-nowrap">{part}</span>
                        </span>
                      ))}
                  </span>
                </span>
                {s.isOperatorOwn && <span className="block text-meta text-text-2">{operatorName}&apos;s own price page</span>}
                <span className="mt-1 block text-small text-text">
                  {s.verbatim.campaignPriceCents ? (
                    <>
                      <Quote text={s.verbatim.campaignPriceCents} />
                      <Translation text={englishOf(s, "campaignPriceCents")} className="mt-1" />
                    </>
                  ) : (
                    <span className="text-text-3">price not stated</span>
                  )}
                </span>
              </span>
              <span className="mt-1">
                <ExternalLinkIcon />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "mailto:a@b.fi?subject=…" → "a@b.fi"; a web contact link → null. */
function mailtoAddress(href: string): string | null {
  return href.startsWith("mailto:") ? decodeURIComponent(href.slice(7).split("?")[0]) || null : null;
}

/**
 * Screen 3 (DESIGN.md): polls the pack every 2 s until CREEM has confirmed it, then shows the Send button,
 * the message, the proof and the kept offer. `packId` null = this participant has no pack yet.
 */
export default function PackView({ participantId, packId }: { participantId: string; packId: string | null }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [roomId, setRoomId] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle"); // the "Copy message" button
  const [sendCopy, setSendCopy] = useState<"idle" | "done" | "failed">("idle"); // copy-on-send for contact pages
  const [slow, setSlow] = useState(false);
  const live = useRef(true);
  const fixture = useRef<string | null>(null);

  const fetchPack = useCallback(async () => {
    if (!packId) return;
    try {
      const q = `?participant=${encodeURIComponent(participantId)}${fixture.current ? `&fixture=${encodeURIComponent(fixture.current)}` : ""}`;
      const r = await fetch(`/api/packs/${encodeURIComponent(packId)}${q}`, { cache: "no-store", headers: secretHeader(participantId) });
      if (!r.ok) throw new Error(String(r.status));
      const { pack } = (await r.json()) as PackResponse;
      if (live.current) setLoad({ status: "ok", pack });
    } catch {
      if (live.current) setLoad((l) => (l.status === "ok" ? l : { status: "error" }));
    }
  }, [packId, participantId]);

  const done = load.status === "ok" && ((load.pack.status === "paid" && load.pack.contents !== null) || load.pack.status === "refunded");

  useEffect(() => {
    live.current = true;
    fixture.current = new URLSearchParams(window.location.search).get("fixture");
    void fetchPack();
    return () => {
      live.current = false;
    };
  }, [fetchPack]);

  useEffect(() => {
    if (!packId || done) return;
    const t = setInterval(() => void fetchPack(), 2000);
    return () => clearInterval(t);
  }, [packId, done, fetchPack]);

  // "Pending over 60 s": counted from when this page opened.
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setSlow(true), PENDING_LONG_MS);
    return () => clearTimeout(t);
  }, [done]);

  // The room id for the send event comes from the participant; polling it also tells this phone when its own win
  // lands (state "won": the wall's claw just turned this person's dot gold).
  // The message in the operator's language (Finnish for FI plans) unless the person switches to English.
  const [english, setEnglish] = useState(true); // English first; Finnish is one tap away for sending to a Finnish operator
  const [wonCents, setWonCents] = useState<number | null>(null);
  const [me, setMe] = useState<Participant | null>(null);
  const [offerText, setOfferText] = useState("");
  const [offer, setOffer] = useState<OfferState>({ s: "idle" });
  const [winId, setWinId] = useState<string | null>(null);
  const [shared, setShared] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    let alive = true;
    const read = () =>
      fetch(`/api/participants/${encodeURIComponent(participantId)}`, { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<ParticipantResponse>) : null))
        .then((d) => {
          if (!alive || !d) return;
          setRoomId(d.participant.roomId);
          setMe(d.participant);
          if (d.participant.state === "won") setWonCents(d.participant.gap.totalGapCents);
        })
        .catch(() => undefined);
    void read();
    const t = setInterval(() => wonCents === null && void read(), 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [participantId, wonCents]);

  // A reload after the win: the win's id is on this person's gold dot in the room state (the share link needs it).
  useEffect(() => {
    if (wonCents === null || winId || !roomId) return;
    let alive = true;
    fetch(`/api/rooms/${encodeURIComponent(roomId)}/state`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ dots?: { kind: string; participantId: string | null; winId: string | null }[] }>) : null))
      .then((s) => {
        const id = s?.dots?.find((d) => d.kind === "win" && d.participantId === participantId)?.winId;
        if (alive && id) setWinId(id);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [wonCents, winId, roomId, participantId]);

  const back = (
    <a href={`/p/${encodeURIComponent(participantId)}`} className="mt-8 inline-block min-h-12 py-3 text-small text-text-2 underline decoration-line underline-offset-4">
      Back to your gap
    </a>
  );

  if (!packId) {
    return (
      <>
        <h1 className="text-head font-medium text-text">No proof pack yet.</h1>
        <p className="mt-3 text-body text-text-2">Buy it on your gap page and it opens here.</p>
        {back}
      </>
    );
  }
  if (load.status === "loading") return <p className="text-small text-text-3">Loading your proof pack</p>;
  if (load.status === "error") {
    return (
      <>
        <p className="text-body text-text">This pack didn&apos;t load. Pull to refresh, or open the link from your CREEM receipt.</p>
        {back}
      </>
    );
  }

  const { pack } = load;
  const operatorName = OPERATOR_NAMES[planOperator(pack.planKey)] ?? "your operator";
  const price = formatEur(pack.priceCents, true);
  const checkoutUrl = pack.creem.checkoutUrl;
  const openAgain = checkoutUrl && (
    <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" className={SECONDARY}>
      Open checkout again
    </a>
  );

  if (pack.status === "pending" || !pack.contents) {
    const paidNoContents = pack.status === "paid";
    return (
      <>
        <h1 className="text-head font-medium text-text">
          {paidNoContents ? "Payment confirmed" : `Confirming payment with CREEM (${price})…`}
        </h1>
        {!paidNoContents && (
          <p className="mt-3 text-body text-text">
            Pay in the CREEM tab. Test card 4111 1111 1111 1111, any future date, any CVC.
          </p>
        )}
        <div className="mt-4 h-0.5 w-full bg-scan" role="status" aria-label="Waiting for CREEM" />
        {slow && !paidNoContents ? (
          <p className="mt-4 text-body text-text-2">
            Still waiting for CREEM. If you paid, it lands here within a minute.
          </p>
        ) : (
          <p className="mt-4 text-body text-text-2">
            {paidNoContents ? "Your pack is being filled in. " : ""}This page opens your pack the moment the payment lands.
          </p>
        )}
        <div className="mt-6 space-y-3">
          {slow && !paidNoContents && (
            <button type="button" onClick={() => void fetchPack()} className={`${SECONDARY} w-full`}>
              Check again
            </button>
          )}
          {!paidNoContents && openAgain && <div className="[&>a]:w-full">{openAgain}</div>}
        </div>
        {back}
      </>
    );
  }

  const c = pack.contents;
  const planName = c.keptOffers.find((o) => o.kept)?.planName ?? c.sources[0]?.terms.planName ?? null;
  const address = mailtoAddress(c.mailto);
  const isMail = address !== null || c.mailto.startsWith("mailto:");
  const gifted = pack.priceCents === 0 && pack.creem.discountCode !== null;
  const message = !english && c.scriptLocal ? c.scriptLocal : c.script;

  async function onSend() {
    setSent(true);
    if (!isMail) {
      // A web contact page has no message in it: copy it so it can be pasted into the form.
      setSendCopy((await copyText(message)) ? "done" : "failed");
    }
    if (!roomId) return;
    const body: ClientEventRequest = { roomId, participantId, type: "send.clicked" };
    try {
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
      });
    } catch {
      // The email app still opens; the wall just misses the line.
    }
  }

  // Claude reads the offer, plain code checks it against the proof; verified → the claw on the wall + the gold banner.
  async function checkOffer(text: string, demo: boolean) {
    const t = text.trim();
    if (!t) {
      setOffer({ s: "rejected", reason: `Paste ${operatorName}'s reply first.` });
      return;
    }
    setOffer({ s: "checking" });
    try {
      const r = await fetch(`/api/participants/${encodeURIComponent(participantId)}/offer`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...secretHeader(participantId) },
        body: JSON.stringify({ text: t, demo, packId: packId ?? undefined } satisfies OfferRequest),
      });
      const d = (await r.json().catch(() => null)) as (Partial<OfferResponse> & { error?: string }) | null;
      if (d?.win?.verified) {
        // 200 for a new win, 409 when this person's win already landed: either way the gold banner takes over.
        setWonCents(me?.gap.totalGapCents ?? d.win.savedCentsPerMonth * 12);
        setWinId(d.win.id);
        setOffer({ s: "idle" });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (r.ok && d?.win) {
        setOffer({ s: "rejected", reason: d.reason ?? `This offer doesn't match ${operatorName}'s dated new-customer price.` });
      } else {
        setOffer({ s: "error", message: d?.error ?? "Couldn't check your offer. Try again." });
      }
    } catch {
      setOffer({ s: "error", message: "Couldn't reach Clawback. Check your connection and try again." });
    }
  }

  async function onDemoOffer() {
    if (!me) return;
    setOffer({ s: "checking" });
    const plans = await fetch("/api/plans", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<PlansResponse>) : null))
      .catch(() => null);
    const name = plans?.plans.find((p) => p.planKey === me.planKey)?.planName;
    if (!name) {
      setOffer({ s: "error", message: "The demo offer didn't load. Try again." });
      return;
    }
    const text = demoOfferText(me, name, operatorName);
    setOfferText(text);
    await checkOffer(text, true);
  }

  function shareUrl(id: string) {
    return `${window.location.origin}/wins/${encodeURIComponent(id)}`;
  }

  // The system share sheet where there is one (phones); otherwise copy the link. A cancelled sheet is not an error.
  async function onShare(id: string) {
    const url = shareUrl(id);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Clawback", text: `A win checked against ${operatorName}'s own new-customer price. Your plan might be next.`, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    setShared((await copyText(url)) ? "copied" : "failed");
  }

  async function onCopy() {
    setCopied((await copyText(message)) ? "done" : "failed");
  }

  return (
    <>
      {wonCents !== null && (
        <section aria-live="polite" className="mb-8 rounded-sheet border-l-4 border-win bg-surface px-4 py-4">
          <p className="font-figure text-figure-s font-medium text-win">
            {wonCents % 100 === 0 ? `€${wonCents / 100}` : formatEur(wonCents)}
            <span className="font-text text-title font-normal text-text"> back</span>
          </p>
          <p className="mt-2 text-body text-text">
            Your written offer matches {operatorName}&apos;s own price. Your win just paid for the next person&apos;s proof.
          </p>
          {winId && (
            <>
              <button type="button" onClick={() => void onShare(winId)} className={`${SECONDARY} mt-4 w-full`}>
                Share your win
              </button>
              {shared !== "idle" && (
                <p role="status" className="mt-2 text-small text-text-2">
                  {shared === "copied" ? "Link copied. Paste it anywhere: it previews as your win card." : "Couldn't copy the link. Long-press to copy it: "}
                  {shared === "failed" && <span className="break-all text-text">{shareUrl(winId)}</span>}
                </p>
              )}
            </>
          )}
        </section>
      )}
      <h1 className="text-head font-medium text-text">Your proof pack</h1>
      {planName && <p className="mt-1 text-body text-text-2">{planName}</p>}

      {pack.status === "refunded" ? (
        <p className="mt-3 text-body text-text">Refunded: {formatEur(pack.priceCents)} back to your card.</p>
      ) : (
        <p className="mt-3 flex items-start gap-2 text-body text-text">
          {pack.creem.signatureVerified && (
            <span className="mt-2">
              <BadgeCheckIcon />
            </span>
          )}
          <span>
            {gifted ? "Paid €0 via CREEM with a gift from a win" : `Paid ${price} via CREEM`}
            {pack.creem.signatureVerified ? ", signature verified." : "."}
            {(pack.creem.portalUrl || pack.creem.orderId) && (
              <span className="mt-1 flex flex-wrap items-baseline gap-x-3 text-meta text-text-2">
                {pack.creem.portalUrl && (
                  <a href={pack.creem.portalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center underline underline-offset-4">
                    CREEM receipt
                  </a>
                )}
                {pack.creem.orderId && <span className="whitespace-nowrap">Order {pack.creem.orderId}</span>}
              </span>
            )}
          </span>
        </p>
      )}

      <a
        href={c.mailto}
        onClick={() => void onSend()}
        {...(isMail ? {} : { target: "_blank", rel: "noopener noreferrer" })}
        className="mt-6 flex min-h-[72px] w-full items-center justify-center rounded-control bg-text px-4 text-title font-medium text-ink"
      >
        Send it to {operatorName} now
      </a>
      <p className="mt-3 text-small text-text-2">
        {sent
          ? isMail
            ? "Your email app has the message. Press send there."
            : sendCopy === "failed"
              ? `Copy the message below and paste it into ${operatorName}'s contact form.`
              : `Message copied. Paste it into ${operatorName}'s contact form.`
          : address
            ? `Opens your email to ${address}`
            : `Opens ${operatorName}'s contact page`}
      </p>
      {pack.status === "paid" && roomId && (
        <div>
          <WatchOffer roomId={roomId} participantId={participantId} planKey={pack.planKey} />
        </div>
      )}

      <ProofList sources={c.sources} operatorName={operatorName} />

      <section aria-labelledby="msg-h" className="mt-8">
        <div className="flex items-center justify-between gap-2">
          <h2 id="msg-h" className="shrink-0 whitespace-nowrap text-body font-medium text-text">
            The message
          </h2>
          {c.scriptLocal && (
            <div role="group" aria-label="Message language" className="flex shrink-0 gap-0.5 text-small">
              {([["Suomeksi", false], ["In English", true]] as const).map(([name, en]) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={english === en}
                  onClick={() => setEnglish(en)}
                  className={`min-h-11 whitespace-nowrap rounded-control px-2.5 ${english === en ? "bg-surface text-text" : "text-text-2"}`}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div lang={!english && c.scriptLocal ? "fi" : "en"} className="mt-3 whitespace-pre-wrap rounded-sheet border border-line bg-surface p-4 text-small text-text [overflow-wrap:anywhere]">{message}</div>
        <button type="button" onClick={() => void onCopy()} className={`${SECONDARY} mt-3`}>
          <CopyIcon />
          Copy message
        </button>
        <p aria-live="polite" className="text-small text-text-2 [&:not(:empty)]:mt-2">
          {copied === "done" && "Copied."}
          {copied === "failed" && "Couldn't copy. Press and hold the message to select it."}
        </p>
      </section>

      {pack.status === "paid" && wonCents === null && (
        <section aria-labelledby="offer-h" className="mt-8">
          <h2 id="offer-h" className="text-body font-medium text-text">
            Got an offer from {operatorName}?
          </h2>
          <p className="mt-1 text-small text-text-2">Claude reads it, then we check the price against the proof above.</p>
          <label htmlFor="offer-text" className="sr-only">
            {operatorName}&apos;s reply
          </label>
          <textarea
            id="offer-text"
            value={offerText}
            onChange={(e) => {
              setOfferText(e.target.value);
              if (offer.s === "rejected" || offer.s === "error") setOffer({ s: "idle" });
            }}
            maxLength={4000}
            rows={3}
            placeholder="Paste their reply here"
            disabled={offer.s === "checking"}
            className="mt-3 block w-full resize-y rounded-sheet border border-line bg-surface p-4 text-small text-text placeholder:text-text-3 disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => void checkOffer(offerText, false)}
            disabled={offer.s === "checking"}
            className="mt-3 flex min-h-12 w-full items-center justify-center rounded-control bg-text px-4 text-body font-medium text-ink disabled:opacity-60"
          >
            {offer.s === "checking" ? "Reading your offer…" : "Check my offer"}
          </button>
          <p aria-live="polite" role={offer.s === "error" ? "alert" : undefined} className="text-small text-text [&:not(:empty)]:mt-2">
            {offer.s === "rejected" && <>Not verified: {offer.reason.replace(/\.?$/, ".")}</>}
            {offer.s === "error" && offer.message}
          </p>
          {me && me.gap.newCustomerPriceCents > 0 && (
            <button
              type="button"
              onClick={() => void onDemoOffer()}
              disabled={offer.s === "checking"}
              className="mt-1 flex min-h-12 items-center text-small text-text-2 underline decoration-line underline-offset-4 disabled:opacity-60"
            >
              Use the demo offer
            </button>
          )}
          <p className="text-meta text-text-3">The demo offer is written by the Clawback team and labelled on the wall.</p>
        </section>
      )}

      {c.keptOffers.length > 0 && (
        <section aria-labelledby="kept-h" className="mt-8">
          <h2 id="kept-h" className="text-body font-medium text-text">
            {c.keptOffers.length === 1 ? "Offer you kept" : "Offers you kept"}
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {c.keptOffers.map((o) => (
              <li key={o.sourceId} className="flex items-baseline justify-between gap-3 py-3">
                <span className="min-w-0 text-small">
                  <span className="text-text-2">{OPERATOR_NAMES[o.operatorId] ?? o.operatorId}</span>{" "}
                  <span className="text-text">{o.planName}</span>
                </span>
                {o.priceCents == null ? (
                  <span className="text-small text-text-3">not stated</span>
                ) : (
                  <span className="shrink-0 font-figure text-small font-medium text-web">
                    {formatEur(o.priceCents)}
                    <span className="ml-1 font-sans text-meta font-normal text-text-2">a month</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {back}
    </>
  );
}

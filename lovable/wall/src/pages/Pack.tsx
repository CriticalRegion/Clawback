import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Watch from "@/components/Watch";
import { BigButton, Chip, ErrorLine, ExternalLink, FakeChip, GhostButton, Glass, H1, ModeChip, Page, QuoteEuro, ScanBar, Skeleton, usePoll } from "@/components/ui";
import { getRoomState } from "@/lib/api";
import { eur, fmtDate, operatorOf } from "@/lib/fmt";
import { errStatus, fetchPayForward, fetchWin, getParticipant, getPack, postOffer, postSendClicked } from "@/lib/phone-api";
import type { Participant, ProofPack, Win } from "@/lib/types";

export default function Pack() {
  const { participantId = "" } = useParams();
  const [params] = useSearchParams();
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [pack, setPack] = useState<ProofPack | null>(null);
  const [failed, setFailed] = useState(false);
  const [since] = useState(() => Date.now());
  const [, force] = useState(0);
  const packParam = params.get("pack");
  const packRef = useRef<string | null>(packParam);

  usePoll(async () => {
    let id = packRef.current;
    if (!id) {
      try {
        const r = await getParticipant(participantId);
        setParticipant(r.participant);
        id = r.participant.packId;
        packRef.current = id;
      } catch { setFailed(true); return 2000; }
      if (!id) { setFailed(true); return 2000; }
    }
    try {
      const r = await getPack(id);
      setPack(r.pack); setFailed(false);
      force((n) => n + 1);
      return r.pack.status === "pending" ? 2000 : 10_000;
    } catch (e) {
      if (!pack) setFailed(true);
      return errStatus(e) === 404 ? 10_000 : 2000;
    }
  }, 2000, [participantId, packParam]);

  useEffect(() => { // participant for roomId + state (won)
    const t = setInterval(() => { getParticipant(participantId).then((r) => setParticipant(r.participant)).catch(() => {}); }, 5000);
    getParticipant(participantId).then((r) => setParticipant(r.participant)).catch(() => {});
    return () => clearInterval(t);
  }, [participantId]);

  const back = { to: `/p/${participantId}`, label: "Your gap" };
  if (!pack) {
    return (
      <Page back={back}>
        {failed ? <ErrorLine text="This pack didn't load. Open the link from your CREEM receipt." /> : <span className="text-[15px] text-[var(--text-2)]" role="status">Loading your pack</span>}
        {!failed && <><Skeleton h={120} /><Skeleton h={200} /></>}
      </Page>
    );
  }
  const op = operatorOf(pack.planKey);
  const roomId = participant?.roomId ?? "rehearsal";

  if (pack.status === "pending") {
    const slow = Date.now() - since > 60_000;
    return (
      <Page back={back}>
        <H1>Waiting for CREEM to confirm {eur(pack.priceCents)}</H1>
        <ScanBar />
        <p className="text-[16px] text-[var(--text-2)]">This page opens your pack the moment the payment lands.</p>
        {pack.creem.checkoutUrl && <a href={pack.creem.checkoutUrl} className="btn-ghost inline-flex min-h-[48px] items-center justify-center px-5">Open checkout again</a>}
        {slow && (
          <Glass rule="orange"><p>CREEM hasn't confirmed the payment yet. If you paid, it lands here within a minute.</p>
            <div className="mt-3"><GhostButton onClick={() => getPack(pack.id).then((r) => setPack(r.pack)).catch(() => {})}>Check again</GhostButton></div></Glass>
        )}
      </Page>
    );
  }

  if (pack.status === "refunded") {
    return <Page back={back}><H1>Refunded</H1><Glass><p className="text-[17px]">Refunded: {eur(pack.priceCents)} back to your card.</p></Glass></Page>;
  }

  const c = pack.contents;
  const sources = c ? [...c.sources].sort((a, b) => Number(b.isOperatorOwn) - Number(a.isOperatorOwn)) : [];
  return (
    <Page back={back}>
      {params.get("watch") === "1" && <Glass rule="scan"><p>Clawback Watch is on. CREEM confirmed your subscription (test mode).</p></Glass>}
      <H1>Your proof pack</H1>
      <Glass rule="gold">
        <p className="text-[16px]">
          {pack.priceCents === 0 ? "Paid €0 with a gift from a win." : `Paid ${eur(pack.priceCents)}.`}{" "}
          {pack.creem.signatureVerified && <span style={{ color: "var(--scan)" }}>✓ </span>}
          CREEM signature {pack.creem.signatureVerified ? "verified" : "not verified yet"}{pack.creem.via ? ` (${pack.creem.via})` : ""}.
        </p>
        {pack.creem.portalUrl && <ExternalLink href={pack.creem.portalUrl}>CREEM receipt</ExternalLink>}
      </Glass>

      {c && (
        <>
          <BigButton big label={`Send it to ${op} now`} href={c.mailto} onHref={() => { postSendClicked(roomId, participantId).catch(() => {}); }} />
          <SentNote />
          <Message script={c.script} local={c.scriptLocal} />
          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-medium">The proof</h2>
            {sources.map((s) => (
              <Glass key={s.id}>
                <div className="flex items-center justify-between gap-2"><span className="mono text-[14px]">{s.host}</span><ModeChip mode={s.mode} latencyMs={s.latencyMs} at={s.fetchedAt} /></div>
                <div className="mono text-[12px] text-[var(--text-3)]">{fmtDate(s.publishedAt)}{s.isOperatorOwn ? " · operator's own page" : ""}</div>
                {s.verbatim.campaignPriceCents && <QuoteEuro text={s.verbatim.campaignPriceCents} gloss={s.english?.campaignPriceCents} />}
                <ExternalLink href={s.url}>Open the page</ExternalLink>
              </Glass>
            ))}
          </section>
          {c.keptOffers.some((k) => k.kept) && (
            <section className="flex flex-col gap-2">
              <h2 className="text-[20px] font-medium">Kept offer</h2>
              {c.keptOffers.filter((k) => k.kept).map((k) => (
                <Glass key={k.sourceId} className="!p-4"><div className="flex justify-between gap-3"><span>{k.planName}</span><span className="mono">{k.priceCents != null ? eur(k.priceCents) : ""}</span></div></Glass>
              ))}
            </section>
          )}
        </>
      )}

      <OfferBox participantId={participantId} packId={pack.id} />
      {participant?.state === "won" && <PayForwardBlock participantId={participantId} />}
      <Watch roomId={roomId} participantId={participantId} planKey={pack.planKey} />
    </Page>
  );
}

function SentNote() {
  return <p className="text-[14px] text-[var(--text-2)]">Your email app has the message. Press send there.</p>;
}

function Message({ script, local }: { script: string; local?: string }) {
  const [fi, setFi] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = fi && local ? local : script;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[20px] font-medium">The message</h2>
      <Glass><pre className="whitespace-pre-wrap break-words text-[15px] leading-snug" style={{ fontFamily: "inherit", margin: 0 }}>{text}</pre></Glass>
      <div className="flex flex-wrap gap-3">
        {local && <GhostButton onClick={() => setFi(!fi)}>{fi ? "Show English version" : "Show Finnish version"}</GhostButton>}
        <GhostButton onClick={() => { navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }).catch(() => {}); }}>{copied ? "Copied" : "Copy message"}</GhostButton>
      </div>
    </section>
  );
}

function OfferBox({ participantId, packId }: { participantId: string; packId: string }) {
  const [text, setText] = useState("");
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ win: Win; reason: string | null } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => {
    if (!text.trim()) { setErr("Paste the offer text first."); return; }
    setBusy(true); setErr(null); setRes(null);
    try {
      const r = await postOffer(participantId, { text: text.trim(), ...(demo ? { demo: true } : {}), packId });
      setRes(r);
    } catch (e) {
      const s = errStatus(e);
      const body = (e as { body?: { win?: Win; reason?: string | null } }).body;
      if (s === 409 && body?.win) setRes({ win: body.win, reason: body.reason ?? null });
      else setErr(s === 400 ? "Paste the offer text first." : s === 409 ? "Buy your proof pack first." : s === 429 ? "Wait 5 seconds and try again." : "The offer didn't go through. Try again.");
    }
    setBusy(false);
  };
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[20px] font-medium">Did the operator answer?</h2>
      <label className="flex flex-col gap-2">
        <span className="text-[15px] text-[var(--text-2)]">Paste their written offer</span>
        <textarea rows={5} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} disabled={busy} />
      </label>
      <label className="flex min-h-[48px] items-center gap-3 text-[16px]"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} style={{ width: 22, height: 22, minHeight: 0, accentColor: "#ff6b2c" }} />This is a demo offer</label>
      <BigButton label="Send my offer to Claude" onClick={send} disabled={busy} />
      {busy && <ScanBar label="Claude is reading the offer" />}
      {err && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">{err}</p>}
      {res && <WinResult win={res.win} reason={res.reason} />}
    </section>
  );
}

function WinResult({ win, reason }: { win: Win; reason: string | null }) {
  const host = win.matchedSourceId?.split("_")[1];
  if (win.verified) {
    return (
      <Glass rule="gold">
        <div className="mb-1 flex flex-wrap items-center gap-2"><Chip tone="gold">Verified win</Chip>{win.fake && <FakeChip />}</div>
        <div className="mono text-[28px]" style={{ color: "var(--win)" }}>{eur(win.savedCentsPerMonth)} a month back</div>
        <div className="text-[16px]">New price <span className="mono">{eur(win.newPriceCents)}</span></div>
        <QuoteEuro text={win.evidence.text} />
        {host && <div className="text-[14px] text-[var(--text-2)]">Matches {host}</div>}
        {win.payForward && <Link to={`/gift/${win.id}`} className="mt-2 inline-flex min-h-[48px] items-center text-[var(--win)] underline underline-offset-4">See the gift your win sent</Link>}
      </Glass>
    );
  }
  return (
    <Glass>
      {win.fake && <FakeChip />}
      <p className="text-[16px]">{reason ?? "Claude couldn't confirm a lower price in this offer. Nothing was claimed."}</p>
      <QuoteEuro text={win.evidence.text} />
    </Glass>
  );
}

function PayForwardBlock({ participantId }: { participantId: string }) {
  const [win, setWin] = useState<Win | null>(null);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    (async () => {
      const room = (await getParticipant(participantId)).participant.roomId;
      const st = await getRoomState(room);
      const d = st.dots.find((x) => x.kind === "win" && x.participantId === participantId);
      if (!d?.winId) return;
      const [w, pf] = await Promise.all([fetchWin(d.winId), fetchPayForward(d.winId)]);
      setWin(w.win); setCount(pf.creemRedeemCount ?? pf.payForward.redeemCount);
    })().catch(() => {});
  }, [participantId]);
  return (
    <Glass rule="gold">
      <div className="text-[17px] font-medium">Your win paid for someone else's proof</div>
      {win && <div className="mono mt-1 text-[22px]" style={{ color: "var(--win)" }}>{eur(win.savedCentsPerMonth)} a month saved</div>}
      {count != null && <div className="mt-1 text-[15px]">Proof paid forward: <span className="mono">{count}</span></div>}
    </Glass>
  );
}

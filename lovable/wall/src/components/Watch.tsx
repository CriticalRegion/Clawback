import { useState } from "react";
import { BigButton, ScanBar } from "@/components/ui";
import { postWatch } from "@/lib/phone-api";

/** Watch this price, €2.99/month with CREEM -> redirect to the CREEM checkout. */
export default function Watch({ roomId = "rehearsal", participantId, planKey }: { roomId?: string; participantId?: string; planKey?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const go = async () => {
    setBusy(true); setErr(false);
    try {
      const r = await postWatch({ roomId, ...(participantId ? { participantId } : {}), ...(planKey ? { planKey } : {}) });
      window.location.href = r.checkoutUrl;
    } catch { setBusy(false); setErr(true); }
  };
  return (
    <div className="flex flex-col gap-2">
      <BigButton label="Watch this price, €2.99/month with CREEM" onClick={go} disabled={busy} />
      {busy && <ScanBar label="Opening CREEM checkout" />}
      <p className="text-[13px] text-[var(--text-3)]">Demo: the monthly re-check is simulated; the CREEM subscription is real (test mode)</p>
      {err && <p className="text-[15px]" style={{ color: "var(--you)" }} role="alert">CREEM checkout didn't open. Try again.</p>}
    </div>
  );
}

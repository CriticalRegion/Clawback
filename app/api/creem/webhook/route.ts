import { errorResponse } from "@/lib/fixtures";
import { customerIdOf, verifySignature, type CreemWebhookEvent } from "@/lib/creem/client";
import { recordWatchEvent } from "@/lib/creem/watch";
import { creemState, markPackPaid, packIdFromRequestId } from "@/lib/creem/pack";

export const dynamic = "force-dynamic";

// REAL: verifies `creem-signature` (hex HMAC-SHA256 of the raw body, CREEM_WEBHOOK_SECRET), dedupes on event id,
// checkout.completed → pack paid (pack.paid, or payforward.redeemed for a "gift:" request_id). Always 200 fast once verified.
export async function POST(req: Request) {
  const raw = await req.text(); // verify the raw bytes, never re-serialised JSON
  if (!verifySignature(raw, req.headers.get("creem-signature"))) {
    return errorResponse(401, "creem-signature does not match this body", "signature_invalid");
  }

  let event: CreemWebhookEvent;
  try {
    event = JSON.parse(raw) as CreemWebhookEvent;
  } catch {
    return errorResponse(400, "body is not JSON", "bad_request");
  }
  if (!event?.id || typeof event.id !== "string") return errorResponse(400, "event id missing", "bad_request");

  if (creemState.seenEvents.has(event.id)) return Response.json({ ok: true, duplicate: true });
  creemState.seenEvents.add(event.id); // claim before any await: a concurrent retry sees it

  try {
    // Clawback Watch (EUR 2.99/month): subscription.active / .paid / .canceled and its checkout.completed become wall-feed
    // events. null for anything that is not the Watch product, so the pack path below is untouched.
    const watch = await recordWatchEvent(event);
    if (watch) return Response.json({ ok: true, watch: watch.type });

    if (event.eventType === "checkout.completed") {
      const obj = event.object;
      const requestId = typeof obj?.request_id === "string" ? obj.request_id : "";
      if (!requestId) {
        console.warn(`[creem] ${event.id} checkout.completed without request_id: ignored`);
      } else {
        const { pack, changed } = await markPackPaid(packIdFromRequestId(requestId), {
          via: "webhook",
          checkoutId: obj.id ?? null,
          orderId: obj.order?.id ?? null,
          customerId: customerIdOf(obj),
          signatureVerified: true,
          discountId: obj.discount?.id ?? null,
        });
        if (!pack) console.warn(`[creem] ${event.id}: no pack for request_id '${requestId}' (other server or reset room)`);
        else if (!changed) console.info(`[creem] ${event.id}: pack ${pack.id} already ${pack.status}`);
      }
    }
    return Response.json({ ok: true });
  } catch (e) {
    creemState.seenEvents.delete(event.id); // let CREEM's retry try again
    console.error(`[creem] webhook ${event.id} failed: ${(e as Error).message}`);
    return Response.json({ ok: false }, { status: 500 });
  }
}

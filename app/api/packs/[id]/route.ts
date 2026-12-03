import { errorResponse } from "@/lib/fixtures";
import { getStore } from "@/lib/store";
import { customerIdOf, getCheckout, getCustomerPortalLink, isCheckoutPaid } from "@/lib/creem/client";
import { creemState, markPackPaid, packForResponse } from "@/lib/creem/pack";
import type { PackResponse } from "@/contracts/api";
import { holdsSecret } from "@/lib/participants/secret";

export const dynamic = "force-dynamic";

/** Wait this long for the webhook before asking CREEM ourselves; then at most one CREEM call per pack per POLL_EVERY. */
const WEBHOOK_GRACE_MS = 4_000;
const POLL_EVERY_MS = 3_000;

// REAL: the phone polls this every 2 s after CREEM. Contents only when paid.
// No webhook 10 s after the checkout was created → GET CREEM /checkouts?checkout_id= and mark paid (creem.via = "poll").
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let pack = await getStore().getPack(id);
  if (!pack) return errorResponse(404, `unknown pack '${id}'`, "not_found");

  const checkoutId = pack.creem.checkoutId;
  if (pack.status === "pending" && checkoutId) {
    const now = Date.now();
    // Unknown creation time (e.g. after a server restart): the first look starts the grace clock.
    if (!creemState.createdAt.has(id)) creemState.createdAt.set(id, now);
    const since = creemState.createdAt.get(id)!;
    const last = creemState.lastPoll.get(id) ?? 0;
    if (now - since >= WEBHOOK_GRACE_MS && now - last >= POLL_EVERY_MS) {
      creemState.lastPoll.set(id, now);
      try {
        const c = await getCheckout(checkoutId);
        if (isCheckoutPaid(c)) {
          const r = await markPackPaid(id, { via: "poll", checkoutId: c.id, orderId: c.order?.id ?? null, customerId: customerIdOf(c), signatureVerified: false });
          pack = r.pack ?? pack;
        }
      } catch (e) {
        console.error(`[packs] CREEM poll for ${id} failed: ${(e as Error).message}`); // keep serving the pending pack
      }
    }
  }

  // Paid with a CREEM customer id but no receipt link yet: ask CREEM for the portal link. Garnish only: any failure
  // is logged and the pack is served without the link (retried at most every 30 s).
  const cust = pack.creem.customerId;
  if (pack.status === "paid" && cust && !pack.creem.portalUrl) {
    const now = Date.now();
    if (now - (creemState.portalTried.get(id) ?? 0) >= 30_000) {
      creemState.portalTried.set(id, now);
      try {
        pack = { ...pack, creem: { ...pack.creem, portalUrl: await getCustomerPortalLink(cust) } };
        await getStore().savePack(pack);
      } catch (e) {
        console.warn(`[packs] CREEM portal link for ${id} unavailable: ${(e as Error).message}`);
      }
    }
  }

  // Pack ids are public in room state: contents only for the owner (?participant=<id>), and never the CREEM customer id or portal link.
  const out = await packForResponse(pack);
  // ...and, when that participant joined with a secret, only on the phone holding it (x-participant-secret).
  const claimed = new URL(req.url).searchParams.get("participant") === pack.participantId;
  const who = claimed ? await getStore().getParticipant(pack.participantId) : null;
  const owner = claimed && (!who || holdsSecret(who, req));
  const creem = { ...out.creem };
  delete creem.customerId;
  delete creem.portalUrl;
  const res: PackResponse = { pack: { ...out, creem, contents: owner ? out.contents : null } };
  return Response.json(res);
}

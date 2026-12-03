import { errorResponse } from "@/lib/fixtures";
import { getStore } from "@/lib/store";
import { getCheckout, isCheckoutPaid } from "@/lib/creem/client";
import { creemState, markPackPaid, packForResponse } from "@/lib/creem/pack";
import type { PackResponse } from "@/contracts/api";

export const dynamic = "force-dynamic";

/** Wait this long for the webhook before asking CREEM ourselves; then at most one CREEM call per pack per POLL_EVERY. */
const WEBHOOK_GRACE_MS = 10_000;
const POLL_EVERY_MS = 3_000;

// REAL: the phone polls this every 2 s after CREEM. Contents only when paid.
// No webhook 10 s after the checkout was created → GET CREEM /checkouts?checkout_id= and mark paid (creem.via = "poll").
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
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
          const r = await markPackPaid(id, { via: "poll", checkoutId: c.id, orderId: c.order?.id ?? null, signatureVerified: false });
          pack = r.pack ?? pack;
        }
      } catch (e) {
        console.error(`[packs] CREEM poll for ${id} failed: ${(e as Error).message}`); // keep serving the pending pack
      }
    }
  }

  const res: PackResponse = { pack: await packForResponse(pack) };
  return Response.json(res);
}

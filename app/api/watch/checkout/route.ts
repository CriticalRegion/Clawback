import { errorResponse, readJson } from "@/lib/fixtures";
import { getStore, isValidRoom } from "@/lib/store";
import { createWatchCheckout } from "@/lib/creem/watch";

export const dynamic = "force-dynamic";

// REAL: creates a CREEM (test) subscription checkout for Clawback Watch, EUR 2.99/month.
// POST {roomId, participantId?, planKey?} → {checkoutUrl}. The webhook (app/api/creem/webhook) records it on the wall feed.
export async function POST(req: Request) {
  const body = await readJson<{ roomId?: unknown; participantId?: unknown; planKey?: unknown }>(req);
  const participantId = typeof body?.participantId === "string" && body.participantId ? body.participantId : null;
  let roomId = typeof body?.roomId === "string" ? body.roomId : "";
  let planKey = typeof body?.planKey === "string" && body.planKey ? body.planKey : null;

  if (participantId) {
    const p = await getStore().getParticipant(participantId);
    if (!p) return errorResponse(400, `unknown participant '${participantId}'`, "bad_request");
    roomId ||= p.roomId;
    planKey ??= p.planKey;
  }
  if (!roomId) return errorResponse(400, "roomId is required", "bad_request");
  if (!isValidRoom(roomId)) return errorResponse(404, `unknown room '${roomId}'`, "not_found");

  try {
    const checkout = await createWatchCheckout({ roomId, participantId, planKey });
    return Response.json({ checkoutUrl: checkout.checkout_url });
  } catch (e) {
    return errorResponse(502, `could not create the Clawback Watch checkout: ${e instanceof Error ? e.message : String(e)}`, "creem_error");
  }
}

import { readJson, errorResponse } from "@/lib/fixtures";
import { emit, eurShort, getParticipant, isValidRoom, operatorName } from "@/lib/store";
import type { ClientEventRequest } from "@/contracts/api";

export const dynamic = "force-dynamic";

// REAL: client-side events. Only send.clicked: "Judge 2 just asked DNA for €72 back, with proof".
export async function POST(req: Request) {
  const body = await readJson<ClientEventRequest>(req);
  if (!body || body.type !== "send.clicked" || !body.roomId || !body.participantId) {
    return errorResponse(400, "roomId, participantId and type 'send.clicked' are required", "bad_request");
  }
  if (!isValidRoom(body.roomId)) return errorResponse(404, `unknown room '${body.roomId}'`, "not_found");
  const p = await getParticipant(body.participantId);
  if (!p || p.roomId !== body.roomId) {
    return errorResponse(404, `unknown participant '${body.participantId}' in room '${body.roomId}'`, "not_found");
  }
  // The send button lives on a paid pack: nobody else can put "asked … with proof" on the wall.
  if ((p.state !== "paid" && p.state !== "won") || p.gap.totalGapCents <= 0) {
    return errorResponse(409, `${p.label} has no paid proof pack to send`, "bad_request");
  }
  const event = await emit({
    roomId: p.roomId, type: "send.clicked", participantId: p.id,
    text: `${p.label} just asked ${operatorName(p.planKey)} for ${eurShort(p.gap.totalGapCents)} back, with proof`,
    amountCents: p.gap.totalGapCents,
  });
  return Response.json({ ok: true, event });
}

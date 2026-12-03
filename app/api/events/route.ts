import { readJson, errorResponse } from "@/lib/fixtures";
import type { ClientEventRequest } from "@/contracts/api";

// FIXTURE: validates the body and answers { ok: true }. Real: store.emit({ type: "send.clicked", … }).
export async function POST(req: Request) {
  const body = await readJson<ClientEventRequest>(req);
  if (!body || body.type !== "send.clicked" || !body.roomId || !body.participantId) {
    return errorResponse(400, "roomId, participantId and type 'send.clicked' are required", "bad_request");
  }
  return Response.json({ ok: true });
}

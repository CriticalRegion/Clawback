import { readJson, errorResponse } from "@/lib/fixtures";
import { emit, eurShort, getParticipant, getStore, isValidRoom, operatorName } from "@/lib/store";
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
  // A double tap (or two parallel posts) must not put the same line on the wall twice: one per person per 30 s.
  let release = await getStore().tryLock(`send:${p.id}`, 10_000);
  for (let i = 0; !release && i < 20; i++) { // the first post is still writing: wait for it, then see its event
    await new Promise((r) => setTimeout(r, 100));
    release = await getStore().tryLock(`send:${p.id}`, 10_000);
  }
  try {
    const recent = (await getStore().getRoom(p.roomId)).events.find(
      (e) => e.type === "send.clicked" && e.participantId === p.id && Date.now() - Date.parse(e.at) < 30_000,
    );
    if (recent || !release) {
      if (recent) return Response.json({ ok: true, event: recent });
      return errorResponse(409, "already sending, try again in a moment", "bad_request");
    }
    const event = await emit({
      roomId: p.roomId, type: "send.clicked", participantId: p.id,
      text: `${p.label} just asked ${operatorName(p.planKey)} for ${eurShort(p.gap.totalGapCents)} back, with proof`,
      amountCents: p.gap.totalGapCents,
    });
    return Response.json({ ok: true, event });
  } finally {
    await release?.();
  }
}

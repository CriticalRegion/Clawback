import { fixtures, readJson, errorResponse } from "@/lib/fixtures";
import { isValidRoom } from "@/lib/store";
import type { JoinRequest } from "@/contracts/api";

// FIXTURE: typical:true → gift-judge2.json (Judge 2, with a pay-forward gift); otherwise join-judge1.json.
// Real: EvidenceLib.computeGap, store.saveParticipant, emit participant.joined + gap.proved.
export async function POST(req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!isValidRoom(roomId)) return errorResponse(404, `unknown room '${roomId}'`, "not_found");
  const body = (await readJson<JoinRequest>(req)) ?? {};
  const res = body.typical ? fixtures.giftJudge2() : fixtures.joinJudge1();
  res.participant.roomId = roomId;
  return Response.json(res);
}

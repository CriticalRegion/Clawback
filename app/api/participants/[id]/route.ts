import { errorResponse } from "@/lib/fixtures";
import { getParticipant, giftFor } from "@/lib/store";
import type { ParticipantResponse } from "@/contracts/api";
import { publicParticipant } from "@/lib/participants/secret";

export const dynamic = "force-dynamic";

// REAL: the phone polls its own participant every 2 s; gift = an unredeemed pay-forward on its plan, if any.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const participant = await getParticipant(id);
  if (!participant) return errorResponse(404, `unknown participant '${id}'`, "not_found");
  const gift = participant.state === "paid" || participant.state === "won"
    ? null
    : await giftFor(participant.roomId, participant.planKey, participant);
  const res: ParticipantResponse = { participant: publicParticipant(participant), gift };
  return Response.json(res);
}

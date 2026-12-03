import type { MustKeepRequest, MustKeepResponse } from "@/contracts/api";
import { applyMustKeeps, isMustKeep } from "@/lib/evidence/mustkeep";
import { errorResponse, readJson } from "@/lib/fixtures";
import { emit, getStore } from "@/lib/store";

// POST /api/mustkeep: knocks offers out on the quoted clause, remembers the choice, tells the wall.
export async function POST(req: Request) {
  const body = await readJson<MustKeepRequest>(req);
  if (!body || typeof body.participantId !== "string" || !Array.isArray(body.mustKeeps) || !body.mustKeeps.every(isMustKeep)) {
    return errorResponse(400, "send participantId and mustKeeps (eu_data_60gb, no_contract)", "bad_request");
  }
  const store = getStore();
  const participant = await store.getParticipant(body.participantId);
  if (!participant) return errorResponse(404, "unknown participant", "not_found");

  const mustKeeps = [...new Set(body.mustKeeps)];
  const res: MustKeepResponse = await applyMustKeeps(participant.planKey, mustKeeps);
  await store.saveParticipant({ ...participant, mustKeeps });
  await emit({
    roomId: participant.roomId, type: "mustkeep.applied", participantId: participant.id,
    text: `${participant.label}: ${res.kept.length} offers keep what matters, ${res.dropped.length} dropped`,
  });
  return Response.json(res);
}

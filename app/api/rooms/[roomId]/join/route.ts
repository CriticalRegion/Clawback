import { after } from "next/server";
import { errorResponse, readJson } from "@/lib/fixtures";
import { computeGap, getSources, listPlans } from "@/lib/evidence";
import { emit, eur, eurShort, getStore, giftFor, isValidRoom, operatorName, typicalPlan } from "@/lib/store";
import type { JoinRequest, JoinResponse } from "@/contracts/api";
import type { Participant } from "@/contracts/types";

export const dynamic = "force-dynamic";

// REAL: computeGap from the Keenable cache, saves the participant, emits participant.joined + gap.proved.
// gift = the newest unredeemed pay-forward on this plan in this room.
export async function POST(req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!isValidRoom(roomId)) return errorResponse(404, `unknown room '${roomId}'`, "not_found");
  const body = (await readJson<JoinRequest>(req)) ?? {};

  if (!body.typical && (typeof body.planKey !== "string" || !body.planKey.trim())) {
    return errorResponse(400, "send planKey (non-empty string) + youPayCents, or typical: true", "bad_request");
  }
  const plan = body.typical
    ? await typicalPlan(body.country === "DE" ? "DE" : "FI")
    : (await listPlans()).find((p) => p.planKey === body.planKey!.trim()) ?? null;
  if (!plan) {
    return errorResponse(404, `no cached evidence for plan '${body.typical ? body.country ?? "FI" : body.planKey}'`, "not_found");
  }
  const youPayCents = body.typical ? plan.listPriceCents : body.youPayCents;
  if (typeof youPayCents !== "number" || !Number.isInteger(youPayCents) || youPayCents <= 0 || youPayCents > 100_000) {
    return errorResponse(400, body.typical
      ? `the typical ${plan.planName} has no stated list price`
      : "youPayCents must be a positive integer (cents)", "bad_request");
  }

  const store = getStore();
  const gap = await computeGap(plan.planKey, youPayCents);
  const typed = typeof body.label === "string" ? body.label.trim().slice(0, 24) : "";
  const label = typed || `Judge ${(await store.countParticipants(roomId)) + 1}`;
  const participant: Participant = {
    id: `p_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`,
    roomId, label, planKey: plan.planKey, youPayCents, typical: Boolean(body.typical),
    joinedAt: new Date().toISOString(), gap, mustKeeps: [], packId: null, state: "joined",
  };
  await store.saveParticipant(participant);

  // The wall feed lines go out after the response (Vercel waitUntil): the phone gets its gap without waiting on two more Redis writes.
  after(async () => {
    const op = operatorName(plan.planKey);
    await emit({
      roomId, type: "participant.joined", participantId: participant.id,
      text: `${label} joined: ${op} ${plan.planName} at ${eur(youPayCents)}`,
    });
    const src = (await getSources(plan.planKey)).find((s) => gap.sourceIds.includes(s.id))
      ?? (await getSources(plan.planKey))[0];
    await emit({
      roomId, type: "gap.proved", participantId: participant.id,
      text: !gap.proven
        ? gap.headline
        : gap.monthlyGapCents === 0
          ? `No gap: ${op} sells it to new customers for ${eur(gap.newCustomerPriceCents)}, the same or more`
          : `${op} sells it to new customers for ${eur(gap.newCustomerPriceCents)}: ${eurShort(gap.totalGapCents)} over the campaign`,
      amountCents: gap.totalGapCents,
      ...(src && {
        keenable: { call: src.keenableCall, host: src.host, latencyMs: src.latencyMs ?? 0, mode: src.mode, url: src.url },
      }),
    });
  });

  const res: JoinResponse = { participant, gift: await giftFor(roomId, plan.planKey, participant) };
  return Response.json(res);
}

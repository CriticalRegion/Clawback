import { after } from "next/server";
import { errorResponse, readJson } from "@/lib/fixtures";
import { getSources, listPlans } from "@/lib/evidence";
import { gapFromCache, gapWithLive, joinEvidence } from "@/lib/evidence/live";
import { emit, eur, eurShort, getStore, giftFor, isValidRoom, operatorName, typicalPlan } from "@/lib/store";
import type { JoinRequest, JoinResponse } from "@/contracts/api";
import type { Participant } from "@/contracts/types";
import { newSecret, publicParticipant } from "@/lib/participants/secret";

export const dynamic = "force-dynamic";

// REAL: a live Keenable search + fetch for the plan (budget ~3 s, else the cache labelled REPLAY), the gap from that
// evidence, saves the participant, emits participant.joined + gap.proved + evidence.live (the Keenable stats line).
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
  // Saved-prices join (POST /api/join), or live reads switched off for the stage: the cache, labelled REPLAY.
  const replayOnly = req.headers.get("x-evidence-mode") === "REPLAY" || process.env.KEENABLE_LIVE_JOIN === "0";
  const { gap, keenable, late } = replayOnly
    ? { ...(await gapFromCache(plan.planKey, youPayCents, "Saved prices")), late: null }
    : await joinEvidence(plan.planKey, youPayCents).catch(async (e) => {
      console.warn("join live check failed:", e);
      return { ...(await gapFromCache(plan.planKey, youPayCents, "Keenable unreachable")), late: null };
    });
  const typed = typeof body.label === "string" ? body.label.trim().slice(0, 24) : "";
  const label = typed || `Judge ${(await store.countParticipants(roomId)) + 1}`;
  const participant: Participant = {
    id: `p_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`,
    roomId, label, planKey: plan.planKey, youPayCents, typical: Boolean(body.typical),
    joinedAt: new Date().toISOString(), gap, mustKeeps: [], packId: null, state: "joined", keenable,
  };
  const secret = newSecret();
  await store.saveParticipant({ ...participant, secret } as Participant);

  // The wall feed lines go out after the response (Vercel waitUntil): the phone gets its gap without waiting on more Redis writes.
  after(async () => {
    const op = operatorName(plan.planKey);
    await emit({
      roomId, type: "participant.joined", participantId: participant.id,
      text: `${label} joined: ${op} ${plan.planName} at ${eur(youPayCents)}`,
    });
    // The page behind the gap: the one read live in this join when there is one, else the cached one.
    const cached = await getSources(plan.planKey);
    const liveId = keenable.mode === "LIVE"
      ? gap.sourceIds.find((id) => keenable.liveSourceIds.includes(id)) ?? keenable.liveSourceIds[0]
      : undefined;
    const src = cached.find((s) => s.id === liveId) ?? cached.find((s) => gap.sourceIds.includes(s.id)) ?? cached[0];
    const stats = { searched: keenable.searched, fetched: keenable.fetched };
    await emit({
      roomId, type: "gap.proved", participantId: participant.id,
      text: !gap.proven
        ? gap.headline
        : gap.monthlyGapCents === 0
          ? `No gap: ${op} sells it to new customers for ${eur(gap.newCustomerPriceCents)}, the same or more`
          : `${op} sells it to new customers for ${eur(gap.newCustomerPriceCents)}: ${eurShort(gap.totalGapCents)} over the campaign`,
      amountCents: gap.totalGapCents,
      ...(src && {
        keenable: liveId
          ? { call: "fetch", host: src.host, latencyMs: keenable.latencyMs, mode: "LIVE", url: src.url, ...stats }
          : { call: src.keenableCall, host: src.host, latencyMs: src.latencyMs ?? 0, mode: "REPLAY", url: src.url },
      }),
    });
    // The Keenable line on the wall feed: "Keenable: 6 pages searched, 3 fetched, 2.1 s".
    if (src) {
      await emit({
        roomId, type: "evidence.live", participantId: participant.id,
        text: `${keenable.text}${keenable.note ? `. ${keenable.note}` : ""}`,
        keenable: { call: "fetch", host: src.host, latencyMs: keenable.latencyMs, mode: liveId ? "LIVE" : "REPLAY", url: src.url, ...stats },
      });
    }
    // Too slow for the join: when the read lands, show it on the wall. This participant's gap stays the cached one.
    if (late) {
      const read = await late;
      if (!read.ok) return;
      const landed = await gapWithLive(plan.planKey, youPayCents, read);
      // Name the live page that states the gap's price, not just the first page that landed.
      const lid = landed.gap.sourceIds.find((id) => landed.keenable.liveSourceIds.includes(id));
      const first = cached.find((s) => s.id === lid) ?? cached.find((s) => landed.keenable.liveSourceIds.includes(s.id));
      if (!first || landed.keenable.mode !== "LIVE") return;
      await emit({
        roomId, type: "evidence.live", participantId: participant.id,
        text: `${landed.keenable.text} (landed after the join; ${label}'s gap is unchanged)`,
        keenable: { call: "fetch", host: first.host, latencyMs: read.latencyMs, mode: "LIVE", url: first.url, searched: read.searched, fetched: read.fetched },
      });
    }
  });

  const res: JoinResponse = { participant: publicParticipant(participant), gift: await giftFor(roomId, plan.planKey, participant), keenable, secret };
  return Response.json(res);
}

import { errorResponse, readJson } from "@/lib/fixtures";
import { computeGap, listPlans } from "@/lib/evidence";
import { emit, eurShort, getStore, isValidRoom, operatorName } from "@/lib/store";
import { mintPayForward } from "@/lib/creem/discounts";
import { checkOffer } from "@/lib/wins";
import type { WinRequest, WinResponse } from "@/contracts/api";
import type { Participant, PayForward, Win } from "@/contracts/types";
import { adminGuard } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 30; // 10 s Claude read + Redis + CREEM can pass the 10 s default

/** WinRequest plus an optional participantId: the phone that sent it, so their own gift is never offered back to them. */
type WinBody = WinRequest & { participantId?: string };

const MAX_TEXT = 4000;

// REAL: lib/wins checkOffer reads the offer (Claude; fake: true scripted parse without a key), verifies it in code against the
// cached evidence, mints a CREEM pay-forward discount, saves the win, emits win.verified + payforward.minted.
export async function POST(req: Request) {
  const denied = adminGuard(req); // public deploy: only the presenter posts the win
  if (denied) return denied;
  const body = await readJson<WinBody>(req);
  const bad = (m: string) => errorResponse(400, m, "bad_request");
  if (!body) return bad("JSON body required");
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const roomId = str(body.roomId), planKey = str(body.planKey), text = str(body.text);
  if (!roomId || !planKey || !text) return bad("roomId, planKey and text are required");
  if (text.length > MAX_TEXT) return bad(`text is too long (max ${MAX_TEXT} characters)`);
  if (!isValidRoom(roomId)) return errorResponse(404, `room '${roomId}' not found`, "not_found");
  const plan = (await listPlans()).find((p) => p.planKey === planKey);
  if (!plan) return bad(`unknown planKey '${planKey}'`);
  const receivedAt = str(body.receivedAt) && !Number.isNaN(Date.parse(str(body.receivedAt)))
    ? str(body.receivedAt) : new Date().toISOString();

  const store = getStore();
  const room = await store.getRoom(roomId);

  // Who won: the participantId if it's in this room, else the participant whose label starts the win label.
  const label = str(body.label) || "Teammate (written offer)";
  const norm = (s: string) => s.trim().toLowerCase();
  const owner: Participant | null =
    room.participants.find((p) => p.id === body.participantId) ??
    room.participants.find((p) => {
      const l = norm(p.label), w = norm(label);
      return w === l || w.startsWith(`${l} `) || w.startsWith(`${l} (`) || w.startsWith(`${l} ·`);
    }) ?? null;

  // One win per person per plan (and one per identical offer when nobody in the room owns it): a repeated post would
  // add the same money to "Clawed back" again, draw a second gold dot and mint another free pack.
  const release = await store.tryLock(`win:${roomId}:${planKey}:${owner?.id ?? norm(text)}`, 30_000);
  if (!release) return errorResponse(409, "this win is already being checked, try again in a moment", "bad_request");
  try {
    const sameText = (w: Win) => norm(w.evidence.text) === norm(text);
    for (const dot of (await store.getRoom(roomId, { plan: planKey })).dots) {
      if (dot.kind !== "win" || !dot.winId || dot.participantId !== (owner?.id ?? null)) continue;
      const existing = await store.getWin(dot.winId);
      if (existing && (owner || sameText(existing))) return Response.json({ win: existing } satisfies WinResponse);
    }

    const read = await checkOffer(text, planKey);
    const newPriceCents = read.newPriceCents ?? 0;
    const verified = read.verified && read.matchedSourceId !== null && newPriceCents > 0;
    const paysNow = owner?.planKey === planKey ? owner.youPayCents : plan.listPriceCents;
    const saved = verified && paysNow !== null ? Math.max(0, paysNow - newPriceCents) : 0;

    const win: Win = {
      id: `win_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`,
      roomId, planKey, label,
      evidence: { kind: "written_offer", text, receivedAt },
      newPriceCents,
      matchedSourceId: verified ? read.matchedSourceId : null,
      verified,
      fake: read.fake,
      payForward: null,
      savedCentsPerMonth: saved,
    };

    const saveFailed = (e: unknown) => {
      console.error(`[wins] saveWin failed for ${win.id}: ${e instanceof Error ? e.message : String(e)}`);
      // No store code exists in ErrorCode; creem_error (a backend dependency failed) is the closest.
      return errorResponse(500, "could not save the win, try again", "creem_error");
    };

    if (!verified) {
      try {
        await store.saveWin(win, owner?.id ?? null);
      } catch (e) {
        return saveFailed(e);
      }
      return Response.json({ win } satisfies WinResponse); // 200: not verified, no mint, no event
    }

    // Verified: mint. A CREEM failure keeps the win (the claw still lands), without a pay-forward.
    let payForward: PayForward | null = null;
    let mintError: string | null = null;
    try {
      payForward = await mintPayForward(win);
    } catch (e) {
      mintError = e instanceof Error ? e.message : String(e);
      console.error(`[wins] pay-forward mint failed for ${win.id}: ${mintError}`);
    }
    win.payForward = payForward;

    try {
      await store.saveWin(win, owner?.id ?? null);
    } catch (e) {
      return saveFailed(e);
    }
    if (owner && owner.state !== "won") {
      owner.state = "won";
      await store.saveParticipant(owner);
    }

    const months = (await computeGap(planKey, newPriceCents)).months || 12;
    const op = operatorName(planKey);
    await emit({
      roomId, type: "win.verified", participantId: owner?.id ?? null,
      text: `${label.split(" (")[0]}'s written offer matches ${op}'s own price: ${eurShort(saved)}/month clawed back`
        + (mintError ? " (pay-forward could not be minted: CREEM unavailable)" : ""),
      amountCents: saved * months,
    });
    if (payForward) {
      await emit({
        roomId, type: "payforward.minted", participantId: null,
        text: "Win paid forward: single-use proof pack minted",
        creem: { kind: "discount", id: payForward.creemDiscountId, redeemCount: 0 },
      });
    }
    return Response.json({ win } satisfies WinResponse);
  } finally {
    await release();
  }
}

// The shared win pipeline behind POST /api/wins (presenter, admin token) and POST /api/participants/:id/offer
// (the judge's own paid pack screen): read → verify in code → save → claw / pay-forward mint / events.
import { computeGap } from "@/lib/evidence";
import { emit, eurShort, getStore, operatorName } from "@/lib/store";
import { mintPayForward } from "@/lib/creem/discounts";
import { checkOffer } from "@/lib/wins/read";
import type { Participant, PayForward, PlanKey, PlanOption, Win } from "@/contracts/types";

export interface PostWinInput {
  roomId: string;
  plan: PlanOption;
  /** The winner when known (must be in the room); else the participant whose label starts `label`. */
  participantId?: string | null;
  label: string;
  text: string;
  receivedAt: string;
}

export type PostWinResult =
  /** This person (or, with no owner, this exact offer) already has a verified win on the plan. */
  | { kind: "existing"; win: Win }
  /** Another request for the same win holds the lock. */
  | { kind: "busy" }
  | { kind: "save_failed" }
  /** reason: why it is not verified (null when verified). */
  | { kind: "new"; win: Win; reason: string | null };

const norm = (s: string) => s.trim().toLowerCase();

// REAL: lib/wins checkOffer reads the offer (Claude; fake: true scripted parse without a key), verifies it in code against the
// cached evidence, mints a CREEM pay-forward discount, saves the win, emits win.verified + payforward.minted.
export async function postWin({ roomId, plan, participantId, label, text, receivedAt }: PostWinInput): Promise<PostWinResult> {
  const planKey: PlanKey = plan.planKey;
  const store = getStore();
  const room = await store.getRoom(roomId);

  // Who won: the participantId if it's in this room, else the participant whose label starts the win label.
  const owner: Participant | null =
    room.participants.find((p) => p.id === participantId) ??
    room.participants.find((p) => {
      const l = norm(p.label), w = norm(label);
      return w === l || w.startsWith(`${l} `) || w.startsWith(`${l} (`) || w.startsWith(`${l} ·`);
    }) ?? null;

  // One win per person per plan (and one per identical offer when nobody in the room owns it): a repeated post would
  // add the same money to "Clawed back" again, draw a second gold dot and mint another free pack.
  const release = await store.tryLock(`win:${roomId}:${planKey}:${owner?.id ?? norm(text)}`, 30_000);
  if (!release) return { kind: "busy" };
  try {
    const sameText = (w: Win) => norm(w.evidence.text) === norm(text);
    for (const dot of (await store.getRoom(roomId, { plan: planKey })).dots) {
      if (dot.kind !== "win" || !dot.winId || dot.participantId !== (owner?.id ?? null)) continue;
      const existing = await store.getWin(dot.winId);
      if (existing && (owner || sameText(existing))) return { kind: "existing", win: existing };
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

    const saveFailed = (e: unknown): PostWinResult => {
      console.error(`[wins] saveWin failed for ${win.id}: ${e instanceof Error ? e.message : String(e)}`);
      return { kind: "save_failed" };
    };

    if (!verified) {
      try {
        await store.saveWin(win, owner?.id ?? null);
      } catch (e) {
        return saveFailed(e);
      }
      return { kind: "new", win, reason: read.reason ?? "The offer did not match the dated new-customer price" }; // no mint, no event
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
    return { kind: "new", win, reason: null };
  } finally {
    await release();
  }
}

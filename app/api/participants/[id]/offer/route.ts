import { errorResponse, readJson } from "@/lib/fixtures";
import { listPlans } from "@/lib/evidence";
import { getStore } from "@/lib/store";
import { DEMO_LABEL_SUFFIX, demoOfferText } from "@/lib/wins/demo";
import { operatorName } from "@/lib/store";
import { postWin } from "@/lib/wins/post";
import type { OfferRequest, OfferResponse } from "@/contracts/api";
import { holdsSecret } from "@/lib/participants/secret";

export const dynamic = "force-dynamic";
export const maxDuration = 30; // 10 s Claude read + Redis + CREEM can pass the 10 s default


const MAX_TEXT = 4000;
const RATE_MS = 5_000;
const MAX_TRIES = 5;
const eur = (c: number) => `€${(c / 100).toFixed(2)}`;

// REAL, no admin token: a judge reports the written offer they got, on their own paid pack screen. Only for the
// participant's own plan and room (never from the body), only once their pack is paid (a €0 gift counts), one verified
// win per participant. Same pipeline as POST /api/wins: Claude reads, plain code verifies against the evidence.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await readJson<OfferRequest>(req);
  if (!body) return errorResponse(400, "JSON body required", "bad_request");
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return errorResponse(400, "Paste the offer text first", "bad_request");
  if (text.length > MAX_TEXT) return errorResponse(400, `The offer is too long (max ${MAX_TEXT} characters)`, "bad_request");

  const store = getStore();
  const participant = await store.getParticipant(id);
  if (!participant) return errorResponse(404, `unknown participant '${id}'`, "not_found");
  // Ids and pack ids leak (room state, GET participant): the secret the join gave this phone is the real ownership check.
  if (!holdsSecret(participant, req)) return errorResponse(403, "This offer box belongs to another phone", "bad_request");
  // Ownership: participant ids are public in room state, so the caller must also present this participant's own pack id.
  if (!participant.packId || body.packId !== participant.packId) return errorResponse(400, "packId does not match this participant", "bad_request");
  const pack = participant.packId ? await store.getPack(participant.packId) : null;
  if (!pack || pack.status !== "paid") return errorResponse(409, "Buy your proof pack first", "bad_request");
  // Rate limit per participant (no admin token here): one offer read every RATE_MS, so a paid phone can't loop Claude.
  const cooldown = await store.tryLock(`offer-rate:${participant.id}`, RATE_MS);
  if (!cooldown) return errorResponse(429, "One offer at a time: wait a few seconds, then try again", "bad_request");
  setTimeout(() => void cooldown().catch(() => undefined), RATE_MS); // the in-memory store's lock has no TTL of its own
  // Cap: 5 tries per participant (each one reads with Claude). Slots are long-TTL locks that are never released.
  let slot = false;
  for (let i = 0; i < MAX_TRIES && !slot; i++) slot = (await store.tryLock(`offer-try:${participant.id}:${i}`, 24 * 3600_000)) !== null;
  if (!slot) return errorResponse(429, "Too many tries", "bad_request");
  const plan = (await listPlans()).find((p) => p.planKey === participant.planKey);
  if (!plan) return errorResponse(400, `unknown planKey '${participant.planKey}'`, "bad_request");

  // The demo label is decided here: the demo text always carries it, whatever body.demo says.
  const isDemo = body.demo === true || text.toLowerCase().replace(/\s+/g, " ") === demoOfferText(participant, plan.planName, operatorName(participant.planKey)).toLowerCase().replace(/\s+/g, " ");
  const r = await postWin({
    roomId: participant.roomId, plan, participantId: participant.id,
    label: `${participant.label}${isDemo ? DEMO_LABEL_SUFFIX : ""}`,
    text, receivedAt: new Date().toISOString(),
  });
  if (r.kind === "existing") {
    return Response.json({ error: "Your win is already on the wall", code: "bad_request", win: r.win }, { status: 409 });
  }
  if (r.kind === "busy") return errorResponse(409, "Your offer is already being checked, one moment", "bad_request");
  if (r.kind === "save_failed") return errorResponse(500, "Could not save your offer, try again", "creem_error");

  let reason = r.reason;
  const proven = participant.gap.newCustomerPriceCents;
  // The price is the commonest miss: say it in numbers ("€38.99 is more than the €34.99 new customers pay").
  if (!r.win.verified && r.win.newPriceCents > 0 && proven > 0 && r.win.newPriceCents > proven && /not at or below/.test(reason ?? "")) {
    reason = `${eur(r.win.newPriceCents)} is more than the ${eur(proven)} new customers pay`;
  }
  return Response.json({ win: r.win, reason } satisfies OfferResponse);
}

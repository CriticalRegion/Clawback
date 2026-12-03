import { errorResponse, readJson } from "@/lib/fixtures";
import { listPlans } from "@/lib/evidence";
import { isValidRoom } from "@/lib/store";
import { postWin } from "@/lib/wins/post";
import type { WinRequest, WinResponse } from "@/contracts/api";
import { adminGuard } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 30; // 10 s Claude read + Redis + CREEM can pass the 10 s default

/** WinRequest plus an optional participantId: the phone that sent it, so their own gift is never offered back to them. */
type WinBody = WinRequest & { participantId?: string };

const MAX_TEXT = 4000;

// REAL: lib/wins/post postWin reads the offer (Claude; fake: true scripted parse without a key), verifies it in code against
// the cached evidence, mints a CREEM pay-forward discount, saves the win, emits win.verified + payforward.minted.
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

  const label = str(body.label) || "Teammate (written offer)";
  const r = await postWin({ roomId, plan, participantId: body.participantId, label, text, receivedAt });
  if (r.kind === "busy") return errorResponse(409, "this win is already being checked, try again in a moment", "bad_request");
  // No store code exists in ErrorCode; creem_error (a backend dependency failed) is the closest.
  if (r.kind === "save_failed") return errorResponse(500, "could not save the win, try again", "creem_error");
  return Response.json({ win: r.win } satisfies WinResponse); // 200 also when not verified (no mint, no event)
}

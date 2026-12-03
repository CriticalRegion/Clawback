import { fixtures, readJson, errorResponse } from "@/lib/fixtures";
import type { WinRequest } from "@/contracts/api";

// FIXTURE: win-verified.json. Real: lib/wins readOffer + matchEvidence, mint CREEM discount, emit win.verified.
export async function POST(req: Request) {
  const body = await readJson<WinRequest>(req);
  if (!body?.roomId || !body.planKey || !body.text) {
    return errorResponse(400, "roomId, planKey and text are required", "bad_request");
  }
  return Response.json(fixtures.winVerified());
}

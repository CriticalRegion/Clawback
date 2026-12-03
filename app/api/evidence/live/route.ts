import type { EvidenceLiveRequest, EvidenceLiveResponse } from "@/contracts/api";
import { getSources } from "@/lib/evidence";
import { liveCheck } from "@/lib/evidence/live";
import { errorResponse, readJson } from "@/lib/fixtures";
import { emit, isValidRoom } from "@/lib/store";

export const dynamic = "force-dynamic";

// POST /api/evidence/live: one live Keenable fetch with its latency; falls back to the cache (REPLAY).
export async function POST(req: Request) {
  const body = await readJson<EvidenceLiveRequest>(req);
  if (!body || typeof body.planKey !== "string" || typeof body.roomId !== "string") {
    return errorResponse(400, "send planKey and roomId", "bad_request");
  }
  if (!isValidRoom(body.roomId)) return errorResponse(404, `unknown room '${body.roomId}'`, "not_found");
  if ((await getSources(body.planKey)).length === 0) return errorResponse(404, "no evidence cached for this plan", "not_found");

  const source = await liveCheck(body.planKey);
  const latencyMs = source.latencyMs ?? 0;
  const event = await emit({
    roomId: body.roomId, type: "evidence.live", participantId: null,
    text: `Keenable ${source.keenableCall} ${source.host}: ${source.mode === "LIVE" ? "live" : "REPLAY"} ${(latencyMs / 1000).toFixed(1)} s`,
    keenable: { call: source.keenableCall, host: source.host, latencyMs, mode: source.mode, url: source.url },
  });
  const res: EvidenceLiveResponse = { source, event };
  return Response.json(res);
}

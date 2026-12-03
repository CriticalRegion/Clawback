import type { EvidenceLiveRequest, EvidenceLiveResponse } from "@/contracts/api";
import type { PriceSource, RoomEvent } from "@/contracts/types";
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
  const cached = await getSources(body.planKey);
  if (cached.length === 0) return errorResponse(404, "no evidence cached for this plan", "not_found");

  // This call runs on stage: whatever fails, answer with the cached source, labelled REPLAY.
  const started = Date.now();
  let source: PriceSource;
  try {
    source = await liveCheck(body.planKey);
  } catch (e) {
    console.warn("live check failed:", e);
    source = { ...cached[0], mode: "REPLAY", latencyMs: Date.now() - started };
  }
  const latencyMs = source.latencyMs ?? 0;
  const line: Omit<RoomEvent, "id" | "at"> = {
    roomId: body.roomId, type: "evidence.live", participantId: null,
    text: `Keenable ${source.keenableCall} ${source.host}: ${source.mode === "LIVE" ? "LIVE" : "REPLAY"} ${(latencyMs / 1000).toFixed(1)} s`,
    keenable: { call: source.keenableCall, host: source.host, latencyMs, mode: source.mode, url: source.url },
  };
  let event: RoomEvent;
  try {
    event = await emit(line);
  } catch (e) {
    console.warn("live check event not stored:", e);
    event = { ...line, id: "ev_unsaved", at: new Date().toISOString() };
  }
  const res: EvidenceLiveResponse = { source, event };
  return Response.json(res);
}

import { errorResponse, readJson } from "@/lib/fixtures";
import { refreshedAt } from "@/lib/evidence";
import { POST as roomJoin } from "@/app/api/rooms/[roomId]/join/route";
import type { JoinResponse } from "@/contracts/api";
import type { ReplayJoinRequest, ReplayJoinResponse } from "./types";

export const dynamic = "force-dynamic";

// POST /api/join: "Use saved prices". Runs the room join in REPLAY mode: the gap comes from the Keenable cache
// (data/cache/evidence.json), no live fetch, so it works with Keenable down (docs/DEMO-RUNBOOK.md). The join itself
// (participant, events, gift) is the room route's, called as is; this route only fixes the evidence mode.
export async function POST(req: Request) {
  const { roomId, ...rest } = (await readJson<ReplayJoinRequest>(req)) ?? ({} as Partial<ReplayJoinRequest>);
  const { replay, ...join } = rest as Partial<ReplayJoinRequest>; // replay is implied by this route
  void replay;
  if (typeof roomId !== "string" || !roomId) return errorResponse(400, "send roomId (and the join fields)", "bad_request");

  const inner = await roomJoin(
    // x-evidence-mode tells the room join to skip its live Keenable check.
    new Request(req.url, { method: "POST", headers: { "content-type": "application/json", "x-evidence-mode": "REPLAY" }, body: JSON.stringify(join) }),
    { params: Promise.resolve({ roomId }) },
  );
  if (!inner.ok) return inner;

  const done = (await inner.json()) as JoinResponse;
  // Every source behind a saved-prices gap is a cache read: say so.
  const res: ReplayJoinResponse = { ...done, mode: "REPLAY", refreshedAt };
  return Response.json(res, { headers: { "x-evidence-mode": "REPLAY" } });
}

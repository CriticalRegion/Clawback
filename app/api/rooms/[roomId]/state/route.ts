import { roomFixtures, errorResponse } from "@/lib/fixtures";
import { getStore, isValidRoom } from "@/lib/store";

export const dynamic = "force-dynamic";

// REAL from the store. ?plan=<planKey> picks the ladder's plan; ?since=<eventId> trims events.
// FIXTURE override for building the wall: ?fixture=empty|joined|won returns room-empty/joined/won.json.
export async function GET(req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!isValidRoom(roomId)) return errorResponse(404, `unknown room '${roomId}'`, "not_found");
  const q = new URL(req.url).searchParams;
  const fx = q.get("fixture");
  // FIXTURE (dev only)
  if (process.env.NODE_ENV !== "production" && fx && fx in roomFixtures) {
    const res = roomFixtures[fx as keyof typeof roomFixtures]();
    res.roomId = roomId;
    return Response.json(res);
  }
  return Response.json(await getStore().getRoom(roomId, { plan: q.get("plan"), since: q.get("since") }));
}

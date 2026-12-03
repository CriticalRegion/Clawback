import { roomFixtures, errorResponse } from "@/lib/fixtures";
import { getStore, isValidRoom } from "@/lib/store";
import { publicParticipant } from "@/lib/participants/secret";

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
  // Pack ids authorize the offer route: public room state must not carry them (the phone reads its own via /api/participants/:id).
  const room = await getStore().getRoom(roomId, { plan: q.get("plan"), since: q.get("since") });
  return Response.json({ ...room, participants: room.participants.map((p) => ({ ...publicParticipant(p), packId: null })) });
}

import { errorResponse } from "@/lib/fixtures";
import { getStore, isValidRoom } from "@/lib/store";

export const dynamic = "force-dynamic";

// REAL: restores a clean room (demo reset script). Rooms: demo, rehearsal.
export async function POST(_req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!isValidRoom(roomId)) return errorResponse(404, `unknown room '${roomId}'`, "not_found");
  await getStore().resetRoom(roomId);
  return Response.json({ ok: true, roomId });
}

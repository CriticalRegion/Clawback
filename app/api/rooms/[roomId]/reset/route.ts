import { errorResponse } from "@/lib/fixtures";
import { getStore, isValidRoom } from "@/lib/store";
import { adminGuard } from "@/lib/admin";

export const dynamic = "force-dynamic";

// REAL: restores a clean room (demo reset script). Rooms: demo, rehearsal.
export async function POST(req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const denied = adminGuard(req);
  if (denied) return denied;
  const { roomId } = await params;
  if (!isValidRoom(roomId)) return errorResponse(404, `unknown room '${roomId}'`, "not_found");
  await getStore().resetRoom(roomId);
  return Response.json({ ok: true, roomId });
}

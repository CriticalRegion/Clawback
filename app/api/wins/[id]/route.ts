import { fixtures, errorResponse } from "@/lib/fixtures";
import { getWin } from "@/lib/store";
import type { WinResponse } from "@/contracts/api";

// GET /api/wins/:id → WinResponse. Real win from the store; FIXTURE: win-verified.json for its own id (wall dev).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const win = await getWin(id);
  if (win) return Response.json({ win } satisfies WinResponse);
  // FIXTURE (dev only)
  if (process.env.NODE_ENV !== "production") {
    const fx = fixtures.winVerified();
    if (fx.win.id === id) return Response.json(fx);
  }
  return errorResponse(404, `win ${id} not found`, "not_found");
}

import type { JoinRequest, JoinResponse } from "@/contracts/api";

/** POST /api/join: the saved-prices join. Same as POST /api/rooms/:roomId/join, but the room travels in the body and
 *  the evidence is always the cache (mode REPLAY), never a live fetch. */
export interface ReplayJoinRequest extends JoinRequest {
  roomId: string;
  replay?: true;
}
export interface ReplayJoinResponse extends JoinResponse {
  mode: "REPLAY";
  /** When the saved prices were read (ISO). */
  refreshedAt: string;
}

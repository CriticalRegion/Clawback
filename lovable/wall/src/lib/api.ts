// The one place the wall learns where the Clawback backend lives. Set VITE_API_BASE to point elsewhere.
// CORS on the backend allows *.lovable.app and http://localhost:*.
import type { PayForward, PriceSource, RoomEvent, RoomState, Win } from "./types";

export const API_BASE: string = (import.meta.env.VITE_API_BASE || "https://clawback-theta.vercel.app").replace(/\/$/, "");

export class NotFoundError extends Error {}

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { cache: "no-store", ...init });
  if (res.status === 404) throw new NotFoundError(path);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  return (await res.json()) as T;
}

/** GET /api/rooms/:roomId/state (the wall polls this every second). 404 → NotFoundError. */
export const getRoomState = (roomId: string, signal?: AbortSignal) =>
  getJson<RoomState>(`/api/rooms/${encodeURIComponent(roomId)}/state`, { signal });

/** GET /api/evidence?planKey= → every dated web price for the plan (show-your-work quotes). */
export const getEvidence = (planKey: string) =>
  getJson<{ planKey: string; sources: PriceSource[]; refreshedAt: string }>(`/api/evidence?planKey=${encodeURIComponent(planKey)}`);

/** POST /api/evidence/live {planKey, roomId} → one live Keenable read (latency in source.latencyMs). */
export const checkLive = (planKey: string, roomId: string) =>
  getJson<{ source: PriceSource; event: RoomEvent }>(`/api/evidence/live`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ planKey, roomId }),
    signal: AbortSignal.timeout(20_000),
  });

/** GET /api/wins/:winId and /api/payforward/:winId (the gold dot's show-your-work). */
export const getWin = (winId: string) => getJson<{ win: Win }>(`/api/wins/${encodeURIComponent(winId)}`);
export const getPayForward = (winId: string) => getJson<{ payForward: PayForward }>(`/api/payforward/${encodeURIComponent(winId)}`);

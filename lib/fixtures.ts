// Typed loaders for contracts/fixtures/*.json. Routes return these until they are real (see contracts/README.md).
// JSON literals widen to `string`, so each import is cast through `unknown` to its contract type.
// Loaders return a fresh deep copy each call so a handler can mutate its response safely.
import type {
  ApiError, CheckoutResponse, ErrorCode, EvidenceLiveResponse, EvidenceResponse, JoinResponse,
  MustKeepResponse, PackResponse, PayForwardResponse, PlansResponse, RoomStateResponse, WinResponse,
} from "@/contracts/api";

import evidenceDna400m from "@/contracts/fixtures/evidence-dna-400m.json";
import evidenceLive from "@/contracts/fixtures/evidence-live.json";
import giftJudge2 from "@/contracts/fixtures/gift-judge2.json";
import joinJudge1 from "@/contracts/fixtures/join-judge1.json";
import mustkeepDna400m from "@/contracts/fixtures/mustkeep-dna-400m.json";
import packPaid from "@/contracts/fixtures/pack-paid.json";
import packPending from "@/contracts/fixtures/pack-pending.json";
import plans from "@/contracts/fixtures/plans.json";
import roomEmpty from "@/contracts/fixtures/room-empty.json";
import roomJoined from "@/contracts/fixtures/room-joined.json";
import roomWon from "@/contracts/fixtures/room-won.json";
import winVerified from "@/contracts/fixtures/win-verified.json";

const copy = <T>(v: unknown): T => structuredClone(v) as T;

export const fixtures = {
  plans: () => copy<PlansResponse>(plans),
  evidenceDna400m: () => copy<EvidenceResponse>(evidenceDna400m),
  evidenceLive: () => copy<EvidenceLiveResponse>(evidenceLive),
  mustkeepDna400m: () => copy<MustKeepResponse>(mustkeepDna400m),
  joinJudge1: () => copy<JoinResponse>(joinJudge1),
  giftJudge2: () => copy<JoinResponse>(giftJudge2),
  packPending: () => copy<PackResponse>(packPending),
  packPaid: () => copy<PackResponse>(packPaid),
  roomEmpty: () => copy<RoomStateResponse>(roomEmpty),
  roomJoined: () => copy<RoomStateResponse>(roomJoined),
  roomWon: () => copy<RoomStateResponse>(roomWon),
  winVerified: () => copy<WinResponse>(winVerified),
  checkoutPending: (): CheckoutResponse => {
    const { pack } = copy<PackResponse>(packPending);
    return { pack, checkoutUrl: pack.creem.checkoutUrl ?? "" };
  },
  payForwardVerified: (): PayForwardResponse => {
    const { win } = copy<WinResponse>(winVerified);
    return { payForward: win.payForward! };
  },
};

/** Room-state fixtures selectable with ?fixture=empty|joined|won on GET /api/rooms/:id/state. */
export const roomFixtures = { empty: fixtures.roomEmpty, joined: fixtures.roomJoined, won: fixtures.roomWon } as const;

// ───────── tiny route helpers (shared by all stub handlers) ─────────

export function errorBody(error: string, code: ErrorCode): ApiError {
  return { error, code };
}

export function errorResponse(status: number, error: string, code: ErrorCode): Response {
  return Response.json(errorBody(error, code), { status });
}

/** Parses a JSON request body; null when missing or not an object. */
export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    const v = await req.json();
    return v && typeof v === "object" ? (v as T) : null;
  } catch {
    return null;
  }
}

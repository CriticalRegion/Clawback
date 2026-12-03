// Persistence seam for lib/store: the same Store logic runs over an in-process Map (default) or Upstash Redis.
import type { Participant, ProofPack, RoomEvent, Win } from "@/contracts/types";

export interface RoomData {
  participants: Map<string, Participant>;
  wins: Map<string, Win>;
  /** winId → participantId of the person who won it (Win has no participantId in the contract). */
  winOwners: Map<string, string>;
  events: RoomEvent[];
  seq: number;
}

export const emptyRoom = (seq = 0): RoomData => ({
  participants: new Map(), wins: new Map(), winOwners: new Map(), events: [], seq,
});

export interface Backend {
  /** Read a room (empty when new). May be a live object (memory) or a fresh copy (Redis): do not mutate it; use update(). */
  room(roomId: string): Promise<RoomData>;
  /** Every room that holds data. */
  rooms(): Promise<RoomData[]>;
  /** Load, run `fn` (mutate in place), persist. Serialised per room. */
  update<T>(roomId: string, fn: (r: RoomData) => T): Promise<T>;
  getPack(id: string): Promise<ProofPack | null>;
  putPack(p: ProofPack): Promise<void>;
  delPack(id: string): Promise<void>;
  /** Pay-forward redeem log: records packId against the code (upper-case), returns how many distinct packs used it. Idempotent. */
  addRedeem(code: string, packId: string): Promise<number>;
  /** Best-effort mutual exclusion; null when someone else holds it. Release with the returned function. */
  tryLock(key: string, ttlMs: number): Promise<(() => Promise<void>) | null>;
}

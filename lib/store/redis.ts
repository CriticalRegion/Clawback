// Upstash Redis backend for lib/store (Vercel serverless: no memory shared between invocations).
// Layout, all under the `clawback:` prefix. Every write is one atomic command (or one Lua script): no room lock,
// no read-modify-write of a shared blob, so concurrent joins can never overwrite each other.
//   room:<id>:participants   HASH participantId → Participant JSON   (HSET)
//   room:<id>:wins           HASH winId → Win JSON                   (HSET)
//   room:<id>:winOwners      HASH winId → participantId              (HSET)
//   room:<id>:events         LIST of RoomEvent JSON, last MAX_EVENTS  (Lua: INCR seq + RPUSH + LTRIM, atomic)
//   room:<id>:seq            event-id counter; kept across resets so ids stay monotonic for ?since= pollers
//   room:<id>                legacy one-blob room (before per-key layout): read as a fallback, deleted on reset
//   pack:<id>                JSON of one ProofPack (single key writes)
//   redeem:<CODE>            SET of pack ids that paid with this pay-forward code (SADD is atomic and idempotent)
//   lock:<key>               SET NX PX mutex (tryLock only)
// The client is used in string mode (automaticDeserialization: false), so every value is JSON we wrote ourselves.
import { Redis } from "@upstash/redis";
import type { Participant, ProofPack, RoomEvent, Win } from "@/contracts/types";
import { emptyRoom, type Backend, type RoomData } from "./backend";

/** The subset of the Upstash client we use; scripts/store-redis-smoke.ts implements it in-process. */
export interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, opts?: { nx: true; px: number }): Promise<unknown>;
  del(...keys: string[]): Promise<unknown>;
  sadd(key: string, ...members: string[]): Promise<unknown>;
  scard(key: string): Promise<number>;
  hset(key: string, field: string, value: string): Promise<unknown>;
  /** One atomic call: [participants, wins, winOwners] as flat [field, value, …] arrays, the events list, seq ("" when unset), legacy blob ("" when unset). */
  readRoom(keys: string[]): Promise<[string[], string[], string[], string[], string, string]>;
  /** Atomically: seq = max(INCR seq, floor + 1); push `{"id":"ev_<seq>", ...evJson}` to the list; keep the last `max`. Returns the pushed JSON. */
  pushEvent(seqKey: string, listKey: string, evJson: string, floor: number, max: number): Promise<string>;
  /** Atomically raise the counter to at least `floor`. */
  raiseSeq(seqKey: string, floor: number): Promise<unknown>;
}

const P = "clawback:";
const ROOM_IDS = ["demo", "rehearsal"]; // lib/store ROOM_IDS (not imported: index.ts imports this file)

// evJson is a non-empty JSON object without "id": the id is spliced in first, ev_%04d like evId() in index.ts.
const PUSH_EVENT = `
local n = redis.call('INCR', KEYS[1])
local floor = tonumber(ARGV[2])
if n <= floor then n = floor + 1; redis.call('SET', KEYS[1], n) end
local ev = '{"id":"' .. string.format('ev_%04d', n) .. '",' .. string.sub(ARGV[1], 2)
redis.call('RPUSH', KEYS[2], ev)
redis.call('LTRIM', KEYS[2], -tonumber(ARGV[3]), -1)
return ev`;
// KEYS: participants, wins, winOwners, events, seq, legacy blob. One round trip and one command per wall/phone poll.
const READ_ROOM = `
return { redis.call('HGETALL', KEYS[1]), redis.call('HGETALL', KEYS[2]), redis.call('HGETALL', KEYS[3]),
  redis.call('LRANGE', KEYS[4], 0, -1), redis.call('GET', KEYS[5]) or '', redis.call('GET', KEYS[6]) or '' }`;
const RAISE_SEQ = `
local c = tonumber(redis.call('GET', KEYS[1]) or '0')
if c < tonumber(ARGV[1]) then redis.call('SET', KEYS[1], ARGV[1]) end
return 1`;

interface LegacyRoomJson {
  participants: [string, Participant][];
  wins: [string, Win][];
  winOwners: [string, string][];
  events: RoomEvent[];
  seq: number;
}
const parseLegacy = (s: string | null | undefined): LegacyRoomJson | null => (s ? (JSON.parse(s) as LegacyRoomJson) : null);

/** Flat [field, value, …] (HGETALL reply) → entries. */
const pairs = (flat: string[] | null): [string, string][] => {
  const out: [string, string][] = [];
  for (let i = 0; flat && i + 1 < flat.length; i += 2) out.push([String(flat[i]), String(flat[i + 1])]);
  return out;
};
const parseMap = <T>(flat: string[] | null): [string, T][] => pairs(flat).map(([k, v]) => [k, JSON.parse(v) as T]);

export function upstashFromEnv(): RedisLike | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL; // KV_* = names the Vercel Marketplace injects
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  const r = new Redis({ url, token, automaticDeserialization: false });
  return {
    get: async (k) => (await r.get<string | null>(k)) ?? null,
    set: (k, v, o) => (o ? r.set(k, v, o) : r.set(k, v)),
    del: (...k) => r.del(...k),
    sadd: (k, ...m) => r.sadd(k, m[0], ...m.slice(1)),
    scard: (k) => r.scard(k),
    hset: (k, f, v) => r.hset(k, { [f]: v }),
    readRoom: async (keys) => (await r.eval(READ_ROOM, keys, [])) as [string[], string[], string[], string[], string, string],
    pushEvent: async (sk, lk, ev, floor, max) => String(await r.eval(PUSH_EVENT, [sk, lk], [ev, String(floor), String(max)])),
    raiseSeq: (sk, floor) => r.eval(RAISE_SEQ, [sk], [String(floor)]),
  };
}

export class RedisBackend implements Backend {
  /** Per process: the legacy blob's seq per room, read once, so new ids continue after it. */
  private floors = new Map<string, number>();

  constructor(private redis: RedisLike) {}

  private k(roomId: string, part: string) { return `${P}room:${roomId}:${part}`; }

  async room(roomId: string): Promise<RoomData> {
    const [ps, ws, wo, evs, seq, legacyS] = await this.redis.readRoom([
      this.k(roomId, "participants"), this.k(roomId, "wins"), this.k(roomId, "winOwners"),
      this.k(roomId, "events"), this.k(roomId, "seq"), `${P}room:${roomId}`,
    ]);
    const legacy = parseLegacy(legacyS);
    const r = emptyRoom();
    // Legacy entries first; per-key writes override them.
    r.participants = new Map([...(legacy?.participants ?? []), ...parseMap<Participant>(ps)]);
    r.wins = new Map([...(legacy?.wins ?? []), ...parseMap<Win>(ws)]);
    r.winOwners = new Map([...(legacy?.winOwners ?? []), ...pairs(wo)]);
    // New ids are always above the legacy seq (pushEvent floor), so legacy events come first.
    r.events = [...(legacy?.events ?? []), ...(evs ?? []).map((s) => JSON.parse(s) as RoomEvent)];
    r.seq = Math.max(Number(seq || 0), legacy?.seq ?? 0);
    if (legacy) this.floors.set(roomId, Math.max(this.floors.get(roomId) ?? 0, legacy.seq));
    return r;
  }

  async rooms(): Promise<RoomData[]> {
    return Promise.all(ROOM_IDS.map((id) => this.room(id)));
  }

  async putParticipant(p: Participant): Promise<void> {
    await this.redis.hset(this.k(p.roomId, "participants"), p.id, JSON.stringify(p));
  }

  async putWin(w: Win, ownerParticipantId?: string | null): Promise<void> {
    await Promise.all([
      this.redis.hset(this.k(w.roomId, "wins"), w.id, JSON.stringify(w)),
      ownerParticipantId ? this.redis.hset(this.k(w.roomId, "winOwners"), w.id, ownerParticipantId) : null,
    ]);
  }

  private async legacyFloor(roomId: string): Promise<number> {
    let f = this.floors.get(roomId);
    if (f === undefined) {
      f = parseLegacy(await this.redis.get(`${P}room:${roomId}`))?.seq ?? 0;
      this.floors.set(roomId, f);
    }
    return f;
  }

  async appendEvent(e: Omit<RoomEvent, "id">, max: number): Promise<RoomEvent> {
    const floor = await this.legacyFloor(e.roomId);
    const s = await this.redis.pushEvent(this.k(e.roomId, "seq"), this.k(e.roomId, "events"), JSON.stringify(e), floor, max);
    return JSON.parse(s) as RoomEvent;
  }

  async clearRoom(roomId: string): Promise<string[]> {
    const r = await this.room(roomId);
    // Keep the counter at least at the legacy seq before the legacy blob goes.
    if (r.seq > 0) await this.redis.raiseSeq(this.k(roomId, "seq"), r.seq);
    await this.redis.del(
      this.k(roomId, "participants"), this.k(roomId, "wins"), this.k(roomId, "winOwners"), this.k(roomId, "events"),
      `${P}room:${roomId}`,
    );
    return [...r.participants.values()].map((p) => p.packId).filter((x): x is string => !!x);
  }

  async tryLock(key: string, ttlMs: number): Promise<(() => Promise<void>) | null> {
    const k = `${P}lock:${key}`;
    const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const ok = await this.redis.set(k, token, { nx: true, px: ttlMs });
    if (ok !== "OK") return null;
    return async () => {
      if ((await this.redis.get(k)) === token) await this.redis.del(k); // not ours any more if it expired meanwhile
    };
  }

  async getPack(id: string): Promise<ProofPack | null> {
    const s = await this.redis.get(`${P}pack:${id}`);
    return s ? (JSON.parse(s) as ProofPack) : null;
  }
  async putPack(p: ProofPack): Promise<void> {
    await this.redis.set(`${P}pack:${p.id}`, JSON.stringify(p));
  }
  async delPack(id: string): Promise<void> {
    await this.redis.del(`${P}pack:${id}`);
  }

  async addRedeem(code: string, packId: string): Promise<number> {
    const k = `${P}redeem:${code}`;
    await this.redis.sadd(k, packId);
    return this.redis.scard(k);
  }
}

// Upstash Redis backend for lib/store (Vercel serverless: no memory shared between invocations).
// Layout, all under the `clawback:` prefix:
//   room:<id>        JSON of one room (participants, wins, winOwners, events, seq): rewritten under a short lock
//   pack:<id>        JSON of one ProofPack (single key writes, no lock needed)
//   redeem:<CODE>    SET of pack ids that paid with this pay-forward code (SADD is atomic and idempotent)
//   lock:<key>       SET NX PX mutex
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
}

const P = "clawback:";
const ROOM_IDS = ["demo", "rehearsal"]; // lib/store ROOM_IDS (not imported: index.ts imports this file)

interface RoomJson {
  participants: [string, Participant][];
  wins: [string, Win][];
  winOwners: [string, string][];
  events: RoomEvent[];
  seq: number;
}

const toJson = (r: RoomData): string => JSON.stringify({
  participants: [...r.participants], wins: [...r.wins], winOwners: [...r.winOwners], events: r.events, seq: r.seq,
} satisfies RoomJson);

function fromJson(s: string | null): RoomData {
  if (!s) return emptyRoom();
  const j = (typeof s === "string" ? JSON.parse(s) : s) as RoomJson;
  return {
    participants: new Map(j.participants), wins: new Map(j.wins), winOwners: new Map(j.winOwners),
    events: j.events, seq: j.seq,
  };
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
const LOCK_WAIT_MS = 20_000;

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
  };
}

export class RedisBackend implements Backend {
  constructor(private redis: RedisLike) {}

  async room(roomId: string): Promise<RoomData> {
    return fromJson(await this.redis.get(`${P}room:${roomId}`));
  }

  async rooms(): Promise<RoomData[]> {
    return Promise.all(ROOM_IDS.map((id) => this.room(id)));
  }

  async update<T>(roomId: string, fn: (r: RoomData) => T): Promise<T> {
    const release = await this.lockWait(`room:${roomId}`);
    try {
      const r = await this.room(roomId);
      const out = fn(r);
      await this.redis.set(`${P}room:${roomId}`, toJson(r));
      return out;
    } finally {
      await release();
    }
  }

  /** Waits up to LOCK_WAIT_MS for the room lock. A holder that died is cleared by the 3 s expiry.
   *  Load test 3 Dec (20 joins at once on Vercel): each write holds the lock ~0.3 s, so a QR burst queues for 5-10 s;
   *  the old ~4 s wait then wrote WITHOUT the lock and dropped ~11% of joins. Waiting longer is the cheap, safe fix:
   *  a slow join beats a lost judge. Only after the full wait do we proceed unlocked (never hang a request). */
  private async lockWait(key: string): Promise<() => Promise<void>> {
    const until = Date.now() + LOCK_WAIT_MS;
    while (Date.now() < until) {
      const release = await this.tryLock(key, 3000);
      if (release) return release;
      await sleep(15 + Math.floor(Math.random() * 35));
    }
    console.error(`[store] room lock ${key} not acquired in ${LOCK_WAIT_MS} ms: writing unlocked`);
    return async () => {};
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

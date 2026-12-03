// In-memory Store (contracts/api.ts `Store`). Module-level state held on globalThis so it survives Next HMR
// and is shared by every route handler in the same server process.
//
// TODO(upstash): when UPSTASH_REDIS_REST_URL is set (Vercel, serverless: no shared memory between invocations),
// return a Redis-backed Store from `getStore()` instead. Same interface; keep one JSON blob per room
// (key `room:<id>`) plus `participant:<id>`, `pack:<id>`, `win:<id>`. No dependency is added yet.
import type { Store } from "@/contracts/api";
import type {
  Dot, Participant, PayForward, PlanKey, ProofPack, RoomEvent, RoomState, Win,
} from "@/contracts/types";
import { fixtures } from "@/lib/fixtures";

/** Rooms that exist. `demo` is the stage; `rehearsal` is for tests. Anything else is a 404 at the route. */
export const ROOM_IDS = ["demo", "rehearsal"] as const;
export const isValidRoom = (id: string): boolean => (ROOM_IDS as readonly string[]).includes(id);

const MAX_EVENTS = 50;

interface RoomData {
  participants: Map<string, Participant>;
  wins: Map<string, Win>;
  events: RoomEvent[];
  seq: number;
}

interface Db {
  rooms: Map<string, RoomData>;
  packs: Map<string, ProofPack>;
}

const g = globalThis as unknown as { __clawbackDb?: Db };
const db: Db = (g.__clawbackDb ??= { rooms: new Map(), packs: new Map() });

function room(roomId: string): RoomData {
  let r = db.rooms.get(roomId);
  if (!r) {
    r = { participants: new Map(), wins: new Map(), events: [], seq: 0 };
    db.rooms.set(roomId, r);
  }
  return r;
}

const evId = (n: number) => `ev_${String(n).padStart(4, "0")}`;

class MemoryStore implements Store {
  async getRoom(roomId: string): Promise<RoomState> {
    const r = room(roomId);
    const base = fixtures.roomEmpty(); // the empty-room shape: plan + the web dots from cached evidence
    const participants = [...r.participants.values()];
    const wins = [...r.wins.values()];
    const first = participants[0];

    const focusPlanKey = first?.planKey ?? base.focusPlanKey;
    // One cached plan today (DNA 400M); TODO: look up the joiner's plan from the evidence cache once it has several.
    const plan = base.plan;

    const dots: Dot[] = base.dots.filter((d) => d.kind === "web");
    for (const p of participants) {
      dots.push({
        id: `d_${p.id}`, kind: "you", priceCents: p.youPayCents, label: p.label,
        sourceId: null, participantId: p.id, winId: null,
      });
    }
    for (const w of wins.filter((x) => x.verified)) {
      dots.push({
        id: `d_${w.id}`, kind: "win", priceCents: w.newPriceCents, label: w.label,
        sourceId: w.matchedSourceId, participantId: null, winId: w.id,
      });
    }

    const monthsFor = (planKey: PlanKey) =>
      participants.find((p) => p.planKey === planKey)?.gap.months ?? 12;

    return {
      roomId,
      focusPlanKey,
      plan,
      dots,
      participants,
      counters: {
        loyaltyTaxYearCents: participants.reduce((s, p) => s + p.gap.monthlyGapCents * 12, 0),
        clawedBackCents: wins.filter((w) => w.verified).reduce((s, w) => s + w.savedCentsPerMonth * monthsFor(w.planKey), 0),
        paidForwardCount: wins.reduce((s, w) => s + (w.payForward?.redeemCount ?? 0), 0),
      },
      events: r.events.slice(-MAX_EVENTS),
      lastEventId: r.events.length ? r.events[r.events.length - 1].id : null,
      serverTime: new Date().toISOString(),
    };
  }

  async saveParticipant(p: Participant): Promise<void> {
    room(p.roomId).participants.set(p.id, structuredClone(p));
  }

  async getParticipant(id: string): Promise<Participant | null> {
    for (const r of db.rooms.values()) {
      const p = r.participants.get(id);
      if (p) return structuredClone(p);
    }
    return null;
  }

  async savePack(p: ProofPack): Promise<void> {
    db.packs.set(p.id, structuredClone(p));
  }

  async getPack(id: string): Promise<ProofPack | null> {
    const p = db.packs.get(id);
    return p ? structuredClone(p) : null;
  }

  async saveWin(w: Win): Promise<void> {
    room(w.roomId).wins.set(w.id, structuredClone(w));
  }

  async latestPayForward(planKey: PlanKey): Promise<PayForward | null> {
    let latest: PayForward | null = null;
    for (const r of db.rooms.values()) {
      for (const w of r.wins.values()) {
        if (w.payForward && w.payForward.planKey === planKey) latest = w.payForward; // Map keeps insertion order
      }
    }
    return latest ? structuredClone(latest) : null;
  }

  async emit(e: Omit<RoomEvent, "id" | "at">): Promise<RoomEvent> {
    const r = room(e.roomId);
    r.seq += 1;
    const ev: RoomEvent = { ...e, id: evId(r.seq), at: new Date().toISOString() };
    r.events.push(ev);
    if (r.events.length > 200) r.events.splice(0, r.events.length - 200); // ids stay monotonic; cap memory
    return structuredClone(ev);
  }

  async resetRoom(roomId: string): Promise<void> {
    const r = room(roomId);
    // Packs belong to participants of this room: drop them too so a rehearsal leaves no residue.
    for (const p of r.participants.values()) if (p.packId) db.packs.delete(p.packId);
    db.rooms.set(roomId, { participants: new Map(), wins: new Map(), events: [], seq: 0 });
  }
}

const g2 = globalThis as unknown as { __clawbackStore?: Store };

/** The one Store instance. TODO(upstash): pick the Redis store here when UPSTASH_REDIS_REST_URL is set. */
export function getStore(): Store {
  return (g2.__clawbackStore ??= new MemoryStore());
}

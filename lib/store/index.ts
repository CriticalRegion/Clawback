// Store (contracts/api.ts `Store`) plus the room helpers the routes share.
// In-memory, held on globalThis so it survives Next HMR and is shared by every route handler in one server process.
//
// TODO(upstash): when UPSTASH_REDIS_REST_URL is set (Vercel, serverless: no shared memory between invocations),
// return a Redis-backed Store from `getStore()` instead. Same interface; one JSON blob per room
// (key `room:<id>`) plus `participant:<id>`, `pack:<id>`, `win:<id>`. Not built yet: run one Node server for the demo.
import type { Store } from "@/contracts/api";
import type {
  Dot, Gift, OperatorId, Participant, PayForward, PlanKey, PlanOption, PriceSource, ProofPack, RoomEvent, RoomState, Win,
} from "@/contracts/types";
import { computeGap, getSources, isFresh, listPlans } from "@/lib/evidence";

/** Rooms that exist. `demo` is the stage; `rehearsal` is for tests. Anything else is a 404 at the route. */
export const ROOM_IDS = ["demo", "rehearsal"] as const;
export const isValidRoom = (id: string): boolean => (ROOM_IDS as readonly string[]).includes(id);

const MAX_EVENTS = 50;

export const OPERATOR_NAMES: Record<OperatorId, string> = {
  dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2",
};
export const operatorName = (planKey: PlanKey): string =>
  OPERATOR_NAMES[planKey.split(":")[1] as OperatorId] ?? "your operator";

/** €40.99 for prices; €72 when whole euros (totals), else €72.50. */
export const eur = (cents: number): string => `€${(cents / 100).toFixed(2)}`;
export const eurShort = (cents: number): string => (cents % 100 === 0 ? `€${cents / 100}` : eur(cents));

interface RoomData {
  participants: Map<string, Participant>;
  wins: Map<string, Win>;
  /** winId → participantId of the person who won it (Win has no participantId in the contract). */
  winOwners: Map<string, string>;
  events: RoomEvent[];
  seq: number;
}

interface Db {
  rooms: Map<string, RoomData>;
  packs: Map<string, ProofPack>;
}

const g = globalThis as unknown as { __clawbackDb?: Db; __clawbackStore?: MemoryStore };
const db: Db = (g.__clawbackDb ??= { rooms: new Map(), packs: new Map() });

function room(roomId: string): RoomData {
  let r = db.rooms.get(roomId);
  if (!r) {
    r = { participants: new Map(), wins: new Map(), winOwners: new Map(), events: [], seq: 0 };
    db.rooms.set(roomId, r);
  }
  return r;
}

const evId = (n: number) => `ev_${String(n).padStart(4, "0")}`;

/** "3 Dec" (year added when not this year). */
function shortDate(iso: string): string {
  const d = new Date(iso);
  const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
  return d.toLocaleDateString("en-GB", {
    day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "Europe/Helsinki",
  });
}

/** "dna.fi · 3 Dec"; a page older than the proof window shows both its date and when we read it. */
function webDotLabel(s: PriceSource): string {
  if (!s.publishedAt) return `${s.host} · date not stated`;
  if (isFresh(s)) return `${s.host} · ${shortDate(s.publishedAt)}`;
  return `${s.host} · dated ${shortDate(s.publishedAt)}, read ${shortDate(s.fetchedAt)}`;
}

async function findPlan(planKey: PlanKey): Promise<PlanOption | null> {
  return (await listPlans()).find((p) => p.planKey === planKey) ?? null;
}

export async function typicalPlan(country: "FI" | "DE" = "FI"): Promise<PlanOption | null> {
  return (await listPlans(country)).find((p) => p.typical) ?? null;
}

export interface RoomStateOptions {
  /** ?plan= : the plan the ladder shows. Ignored when unknown. */
  plan?: string | null;
  /** ?since=<eventId> : only events after this id. */
  since?: string | null;
}

class MemoryStore implements Store {
  async getRoom(roomId: string, opts: RoomStateOptions = {}): Promise<RoomState> {
    const r = room(roomId);
    const participants = [...r.participants.values()].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
    const wins = [...r.wins.values()];
    const verified = wins.filter((w) => w.verified);

    const requested = opts.plan ? await findPlan(opts.plan) : null;
    const focusPlanKey = requested?.planKey ?? participants[0]?.planKey ?? (await typicalPlan("FI"))?.planKey ?? "";
    const plan = requested ?? (focusPlanKey ? await findPlan(focusPlanKey) : null);

    const dots: Dot[] = [];
    for (const s of focusPlanKey ? await getSources(focusPlanKey) : []) {
      if (s.terms.campaignPriceCents === null) continue;
      dots.push({
        id: `d_${s.id}`, kind: "web", priceCents: s.terms.campaignPriceCents, label: webDotLabel(s),
        sourceId: s.id, participantId: null, winId: null,
      });
    }
    for (const p of participants.filter((x) => x.planKey === focusPlanKey)) {
      dots.push({
        id: `d_${p.id}`, kind: "you", priceCents: p.youPayCents, label: p.label,
        sourceId: null, participantId: p.id, winId: null,
      });
    }
    for (const w of verified.filter((x) => x.planKey === focusPlanKey)) {
      dots.push({
        id: `d_${w.id}`, kind: "win", priceCents: w.newPriceCents, label: w.label,
        sourceId: w.matchedSourceId, participantId: null, winId: w.id,
      });
    }

    // Campaign months per plan from the evidence (computeGap is pure over the cached sources).
    const months = new Map<PlanKey, number>();
    for (const w of verified) {
      if (!months.has(w.planKey)) months.set(w.planKey, (await computeGap(w.planKey, w.newPriceCents)).months || 12);
    }

    const events = opts.since ? r.events.filter((e) => e.id > opts.since!) : r.events;
    return structuredClone({
      roomId,
      focusPlanKey,
      plan,
      dots,
      participants,
      counters: {
        loyaltyTaxYearCents: participants.reduce((s, p) => s + p.gap.monthlyGapCents * 12, 0),
        clawedBackCents: verified.reduce((s, w) => s + w.savedCentsPerMonth * (months.get(w.planKey) ?? 12), 0),
        paidForwardCount: wins.reduce((s, w) => s + (w.payForward?.redeemCount ?? 0), 0),
      },
      events: events.slice(-MAX_EVENTS),
      lastEventId: r.events.length ? r.events[r.events.length - 1].id : null,
      serverTime: new Date().toISOString(),
    });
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

  async countParticipants(roomId: string): Promise<number> {
    return room(roomId).participants.size;
  }

  async savePack(p: ProofPack): Promise<void> {
    db.packs.set(p.id, structuredClone(p));
  }

  async getPack(id: string): Promise<ProofPack | null> {
    const p = db.packs.get(id);
    return p ? structuredClone(p) : null;
  }

  /** ownerParticipantId: who won it, so their own pay-forward is never offered back to them as a gift. */
  async saveWin(w: Win, ownerParticipantId?: string | null): Promise<void> {
    const r = room(w.roomId);
    r.wins.set(w.id, structuredClone(w));
    if (ownerParticipantId) r.winOwners.set(w.id, ownerParticipantId);
  }

  /** True when this win is the participant's own: recorded owner, or (no owner recorded) the same label. */
  private isOwnWin(r: RoomData, w: Win, p: Participant): boolean {
    const owner = r.winOwners.get(w.id);
    if (owner) return owner === p.id;
    const label = p.label.trim().toLowerCase();
    const wl = w.label.trim().toLowerCase();
    return wl === label || wl.startsWith(`${label} `) || wl.startsWith(`${label} (`) || wl.startsWith(`${label} ·`);
  }

  async getWin(id: string): Promise<Win | null> {
    for (const r of db.rooms.values()) {
      const w = r.wins.get(id);
      if (w) return structuredClone(w);
    }
    return null;
  }

  /** The newest win carrying a pay-forward for this plan (optionally only in one room), skipping `exclude`'s own wins. */
  async latestPayForwardWin(planKey: PlanKey, roomId?: string, exclude?: Participant | null): Promise<Win | null> {
    let latest: Win | null = null;
    const rooms = roomId ? [room(roomId)] : [...db.rooms.values()];
    for (const r of rooms) {
      for (const w of r.wins.values()) {
        if (w.payForward?.planKey !== planKey) continue;
        if (exclude && this.isOwnWin(r, w, exclude)) continue;
        if (!latest || w.evidence.receivedAt >= latest.evidence.receivedAt) latest = w;
      }
    }
    return latest ? structuredClone(latest) : null;
  }

  async latestPayForward(planKey: PlanKey, roomId?: string): Promise<PayForward | null> {
    return (await this.latestPayForwardWin(planKey, roomId))?.payForward ?? null;
  }

  async emit(e: Omit<RoomEvent, "id" | "at">): Promise<RoomEvent> {
    const r = room(e.roomId);
    r.seq += 1;
    const ev: RoomEvent = { ...e, id: evId(r.seq), at: new Date().toISOString() };
    r.events.push(ev);
    if (r.events.length > MAX_EVENTS) r.events.splice(0, r.events.length - MAX_EVENTS); // ids stay monotonic
    return structuredClone(ev);
  }

  async resetRoom(roomId: string): Promise<void> {
    const r = room(roomId);
    // seq is kept so event ids stay monotonic across resets (?since= pollers never miss new events).
    // Packs belong to participants of this room: drop them too so a rehearsal leaves no residue.
    for (const p of r.participants.values()) if (p.packId) db.packs.delete(p.packId);
    db.rooms.set(roomId, { participants: new Map(), wins: new Map(), winOwners: new Map(), events: [], seq: r.seq });
  }
}

export type AppStore = MemoryStore;

/** The one Store instance (contracts `Store` plus helpers: getWin, latestPayForwardWin, countParticipants). */
export function getStore(): AppStore {
  return (g.__clawbackStore ??= new MemoryStore());
}

// Convenience re-exports for other routes (packs, wins, creem webhook).
export const savePack = (p: ProofPack) => getStore().savePack(p);
export const getPack = (id: string) => getStore().getPack(id);
export const saveWin = (w: Win, ownerParticipantId?: string | null) => getStore().saveWin(w, ownerParticipantId);
export const getWin = (id: string) => getStore().getWin(id);
export const saveParticipant = (p: Participant) => getStore().saveParticipant(p);
export const getParticipant = (id: string) => getStore().getParticipant(id);
export const latestPayForward = (planKey: PlanKey, roomId?: string) => getStore().latestPayForward(planKey, roomId);
export const emit = (e: Omit<RoomEvent, "id" | "at">) => getStore().emit(e);

/** A pay-forward waiting on this plan in this room: unredeemed, unexpired, and not `forParticipant`'s own win. */
export async function giftFor(roomId: string, planKey: PlanKey, forParticipant?: Participant | null): Promise<Gift | null> {
  const win = await getStore().latestPayForwardWin(planKey, roomId, forParticipant);
  const pf = win?.payForward;
  if (!win || !pf || pf.redeemCount > 0 || Date.parse(pf.expiresAt) < Date.now()) return null;
  const reply = win.evidence.text.trim().replace(/\s+/g, " ");
  const quote = reply.length > 220 ? `${reply.slice(0, 217)}…` : reply;
  return {
    available: true,
    planKey,
    headline: `Someone on your plan just won ${eurShort(win.savedCentsPerMonth)}/month. Their win paid for your proof.`,
    winSummary: `They sent ${operatorName(planKey)} the proof. ${operatorName(planKey)} replied: "${quote}"`,
    code: pf.code,
  };
}

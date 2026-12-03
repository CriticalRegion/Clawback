// Store (contracts/api.ts `Store`) plus the room helpers the routes share.
// In-memory, held on globalThis so it survives Next HMR and is shared by every route handler in one server process.
//
// Backend: in-process Maps by default; Upstash Redis when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set
// (Vercel serverless has no memory shared between invocations). Same Store logic over either: see ./backend.ts, ./redis.ts.
import type { Store } from "@/contracts/api";
import type {
  Dot, Gift, OperatorId, Participant, PayForward, PlanKey, PlanOption, PriceSource, ProofPack, RoomEvent, RoomState, Win,
} from "@/contracts/types";
import { computeGap, getSources, listPlans } from "@/lib/evidence";
import { dateLabel } from "@/lib/evidence/dates";
import { emptyRoom, type Backend, type RoomData } from "./backend";
import { RedisBackend, upstashFromEnv, type RedisLike } from "./redis";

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

interface Db {
  rooms: Map<string, RoomData>;
  packs: Map<string, ProofPack>;
  /** pay-forward redeem log: discount code (upper-case) → pack ids paid with it. Source of redeemCount. */
  redeems: Map<string, Set<string>>;
}

const g = globalThis as unknown as { __clawbackDb?: Db; __clawbackStore?: ClawbackStore; __clawbackLocks?: Set<string> };
const db: Db = (g.__clawbackDb ??= { rooms: new Map(), packs: new Map(), redeems: new Map() });
db.redeems ??= new Map(); // an HMR-held Db from before this field existed

const evId = (n: number) => `ev_${String(n).padStart(4, "0")}`;

/** The default backend: plain Maps on globalThis (survives Next HMR; shared by every route handler in one process). */
class MemoryBackend implements Backend {
  private roomOf(id: string): RoomData {
    let r = db.rooms.get(id);
    if (!r) db.rooms.set(id, (r = emptyRoom()));
    return r;
  }
  async room(id: string) { return this.roomOf(id); }
  async rooms() { return [...db.rooms.values()]; }
  async putParticipant(p: Participant) { this.roomOf(p.roomId).participants.set(p.id, p); }
  async putWin(w: Win, ownerParticipantId?: string | null) {
    const r = this.roomOf(w.roomId);
    r.wins.set(w.id, w);
    if (ownerParticipantId) r.winOwners.set(w.id, ownerParticipantId);
  }
  async appendEvent(e: Omit<RoomEvent, "id">, max: number) {
    const r = this.roomOf(e.roomId);
    r.seq += 1;
    const ev: RoomEvent = { id: evId(r.seq), ...e };
    r.events.push(ev);
    if (r.events.length > max) r.events.splice(0, r.events.length - max); // ids stay monotonic
    return ev;
  }
  async clearRoom(id: string) {
    const r = this.roomOf(id);
    const ids = [...r.participants.values()].map((p) => p.packId).filter((x): x is string => !!x);
    r.participants.clear(); r.wins.clear(); r.winOwners.clear(); r.events = [];
    return ids;
  }
  async getPack(id: string) { return db.packs.get(id) ?? null; }
  async putPack(p: ProofPack) { db.packs.set(p.id, p); }
  async delPack(id: string) { db.packs.delete(id); }
  async addRedeem(code: string, packId: string) {
    const log = db.redeems.get(code) ?? new Set<string>();
    log.add(packId);
    db.redeems.set(code, log);
    return log.size;
  }
  async tryLock(key: string) {
    const locks = (g.__clawbackLocks ??= new Set<string>());
    if (locks.has(key)) return null;
    locks.add(key);
    return async () => { locks.delete(key); };
  }
}


/** "3 Dec" (year added when not this year). */
function shortDate(iso: string): string {
  const d = new Date(iso);
  const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
  return d.toLocaleDateString("en-GB", {
    day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "Europe/Helsinki",
  });
}

/** "dna.fi · 3 Dec"; wording for old or undated pages comes from lib/evidence/dates.ts. */
const webDotLabel = (s: PriceSource): string => `${s.host} · ${dateLabel(s, shortDate)}`;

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

class ClawbackStore implements Store {
  constructor(private be: Backend) {}

  async getRoom(roomId: string, opts: RoomStateOptions = {}): Promise<RoomState> {
    const r = await this.be.room(roomId);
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
    // Campaign months per plan from the evidence (computeGap is pure over the cached sources).
    const months = new Map<PlanKey, number>();
    for (const w of verified) {
      if (!months.has(w.planKey)) months.set(w.planKey, (await computeGap(w.planKey, w.newPriceCents)).months || 12);
    }
    const clawedCents = (w: Win) => w.savedCentsPerMonth * (months.get(w.planKey) ?? 12);

    // A participant's own verified win (same plan) replaces their red dot in place: the claw lands on THEIR dot.
    const ownWin = new Map<string, Win>();
    for (const w of verified) {
      const owner = r.winOwners.get(w.id);
      const p = owner ? r.participants.get(owner) : undefined;
      if (p && p.planKey === w.planKey && !ownWin.has(p.id)) ownWin.set(p.id, w);
    }
    for (const p of participants.filter((x) => x.planKey === focusPlanKey)) {
      const w = ownWin.get(p.id);
      // A red dot means "overpays". Someone already at or below the new-customer price pays no loyalty tax: the feed
      // still shows them joining, the ladder doesn't (and a stray €10 can't stretch the axis down to €0).
      if (!w && p.gap.monthlyGapCents <= 0) continue;
      dots.push(w
        ? {
            id: `d_${w.id}`, kind: "win", priceCents: w.newPriceCents,
            label: `${p.label} · ${eurShort(clawedCents(w))} back${/\bdemo\b/i.test(w.label) ? " (demo offer)" : ""}`,
            sourceId: w.matchedSourceId, participantId: p.id, winId: w.id,
          }
        : {
            id: `d_${p.id}`, kind: "you", priceCents: p.youPayCents, label: p.label,
            sourceId: null, participantId: p.id, winId: null,
          });
    }
    const owned = new Set([...ownWin.values()].map((w) => w.id));
    for (const w of verified.filter((x) => x.planKey === focusPlanKey && !owned.has(x.id))) {
      dots.push({
        id: `d_${w.id}`, kind: "win", priceCents: w.newPriceCents, label: w.label,
        sourceId: w.matchedSourceId, participantId: null, winId: w.id,
      });
    }

    const events = opts.since ? r.events.filter((e) => e.id > opts.since!) : r.events;
    return structuredClone({
      roomId,
      focusPlanKey,
      plan,
      dots,
      participants,
      counters: {
        // A participant whose own win landed no longer pays the loyalty tax: it moves to "Clawed back".
        loyaltyTaxYearCents: participants.reduce((s, p) => s + (ownWin.has(p.id) ? 0 : p.gap.monthlyGapCents * 12), 0),
        clawedBackCents: verified.reduce((s, w) => s + clawedCents(w), 0),
        paidForwardCount: wins.reduce((s, w) => s + (w.payForward?.redeemCount ?? 0), 0),
      },
      events: events.slice(-MAX_EVENTS),
      lastEventId: r.events.length ? r.events[r.events.length - 1].id : null,
      serverTime: new Date().toISOString(),
    });
  }

  async saveParticipant(p: Participant): Promise<void> {
    const copy = structuredClone(p);
    await this.be.putParticipant(copy);
  }

  async getParticipant(id: string): Promise<Participant | null> {
    for (const r of await this.be.rooms()) {
      const p = r.participants.get(id);
      if (p) return structuredClone(p);
    }
    return null;
  }

  async countParticipants(roomId: string): Promise<number> {
    return (await this.be.room(roomId)).participants.size;
  }

  async savePack(p: ProofPack): Promise<void> {
    await this.be.putPack(structuredClone(p));
  }

  async getPack(id: string): Promise<ProofPack | null> {
    const p = await this.be.getPack(id);
    return p ? structuredClone(p) : null;
  }

  /** ownerParticipantId: who won it, so their own pay-forward is never offered back to them as a gift. */
  async saveWin(w: Win, ownerParticipantId?: string | null): Promise<void> {
    const copy = structuredClone(w);
    await this.be.putWin(copy, ownerParticipantId);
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
    for (const r of await this.be.rooms()) {
      const w = r.wins.get(id);
      if (w) return structuredClone(w);
    }
    return null;
  }

  /** The newest win carrying a pay-forward for this plan (optionally only in one room), skipping `exclude`'s own wins. */
  async latestPayForwardWin(planKey: PlanKey, roomId?: string, exclude?: Participant | null): Promise<Win | null> {
    let latest: Win | null = null;
    const rooms = roomId ? [await this.be.room(roomId)] : await this.be.rooms();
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
    return structuredClone(await this.be.appendEvent({ ...structuredClone(e), at: new Date().toISOString() }, MAX_EVENTS));
  }

  async resetRoom(roomId: string): Promise<void> {
    // seq is kept so event ids stay monotonic across resets (?since= pollers never miss new events).
    // Packs belong to participants of this room: drop them too so a rehearsal leaves no residue.
    const packIds = await this.be.clearRoom(roomId);
    for (const id of packIds) await this.be.delPack(id);
  }

  /** Pay-forward redeem log (survives across serverless invocations on Redis): how many distinct packs used this code. */
  async recordRedeem(code: string, packId: string): Promise<number> {
    return this.be.addRedeem(code.toUpperCase(), packId);
  }

  /** Best-effort mutex (in-process Set, or Redis SET NX PX). null = held elsewhere. */
  async tryLock(key: string, ttlMs = 15_000): Promise<(() => Promise<void>) | null> {
    return this.be.tryLock(key, ttlMs);
  }
}

export type AppStore = ClawbackStore;

/** The one Store instance (contracts `Store` plus helpers: getWin, latestPayForwardWin, countParticipants). */
export function getStore(): AppStore {
  return (g.__clawbackStore ??= new ClawbackStore(
    (() => { const r = upstashFromEnv(); return r ? new RedisBackend(r) : new MemoryBackend(); })(),
  ));
}

/** A store over a given Redis client (scripts/store-redis-smoke.ts passes an in-process fake). */
export const createRedisStore = (redis: RedisLike): AppStore => new ClawbackStore(new RedisBackend(redis));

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
  // A gift is proof for someone who overpays: nobody already at or below the new-customer price gets one.
  if (forParticipant && (!forParticipant.gap.proven || forParticipant.gap.monthlyGapCents <= 0)) return null;
  const win = await getStore().latestPayForwardWin(planKey, roomId, forParticipant);
  const pf = win?.payForward;
  if (!win || !pf || pf.redeemCount > 0 || Date.parse(pf.expiresAt) < Date.now()) return null;
  const offer = win.evidence.text.replace(/\[[^\]]*blurred[^\]]*\]/gi, "").trim().replace(/\s+/g, " ");
  const quote = offer.length > 220 ? `${offer.slice(0, 217)}…` : offer;
  const op = operatorName(planKey);
  const months = (await computeGap(planKey, win.newPriceCents)).months || 12;
  // Say what it is: a written offer for this plan, checked in code; a demo offer the team wrote says so.
  const demo = /\bdemo\b/i.test(win.label);
  return {
    available: true,
    planKey,
    headline: `Someone on your plan just won ${eurShort(win.savedCentsPerMonth * months)} back. Their win paid for your proof.`,
    winSummary: `"${quote}" In English: ${op} offers ${eur(win.newPriceCents)} a month for ${months} months, which matches ${op}'s own price page.${demo ? " (A demo offer written by the Clawback team.)" : ""}`,
    code: pf.code,
  };
}

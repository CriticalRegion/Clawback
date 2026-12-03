/**
 * Proves lib/store's Redis path with no network: an in-process fake implements the RedisLike subset
 * (get / set NX PX / del / sadd / scard / hset + the three Lua scripts) with a little async latency, and two stores share it like two
 * serverless instances would share Upstash.
 * Run: npx tsx scripts/store-redis-smoke.ts   (exits 1 on the first failed check)
 */
import assert from "node:assert/strict";
import type { Participant, ProofPack, Win } from "../contracts/types";

class FakeRedis {
  kv = new Map<string, string>();
  sets = new Map<string, Set<string>>();
  hashes = new Map<string, Map<string, string>>();
  lists = new Map<string, string[]>();
  expiry = new Map<string, number>();
  calls = 0;
  private async tick() { this.calls++; await new Promise((r) => setTimeout(r, Math.random() * 4)); }
  private live(k: string) {
    const exp = this.expiry.get(k);
    if (exp !== undefined && exp <= Date.now()) { this.kv.delete(k); this.expiry.delete(k); }
  }
  async get(k: string) { await this.tick(); this.live(k); return this.kv.get(k) ?? null; }
  async set(k: string, v: string, o?: { nx: true; px: number }) {
    await this.tick(); this.live(k);
    if (o?.nx && this.kv.has(k)) return null;
    this.kv.set(k, v);
    if (o?.px) this.expiry.set(k, Date.now() + o.px); else this.expiry.delete(k);
    return "OK";
  }
  async del(...ks: string[]) {
    await this.tick();
    for (const k of ks) { this.kv.delete(k); this.sets.delete(k); this.hashes.delete(k); this.lists.delete(k); }
    return ks.length;
  }
  async hset(k: string, f: string, v: string) { await this.tick(); const h = this.hashes.get(k) ?? new Map(); h.set(f, v); this.hashes.set(k, h); return 1; }
  async readRoom(ks: string[]): Promise<[string[], string[], string[], string[], string, string]> {
    await this.tick();
    const flat = (k: string) => [...(this.hashes.get(k) ?? [])].flat();
    return [flat(ks[0]), flat(ks[1]), flat(ks[2]), [...(this.lists.get(ks[3]) ?? [])], this.kv.get(ks[4]) ?? "", this.kv.get(ks[5]) ?? ""];
  }
  // In-process equivalents of the Lua scripts in lib/store/redis.ts (one tick = one atomic call).
  async pushEvent(sk: string, lk: string, ev: string, floor: number, max: number) {
    await this.tick();
    let n = Number(this.kv.get(sk) ?? 0) + 1;
    if (n <= floor) n = floor + 1;
    this.kv.set(sk, String(n));
    const out = `{"id":"ev_${String(n).padStart(4, "0")}",${ev.slice(1)}`;
    const l = [...(this.lists.get(lk) ?? []), out];
    this.lists.set(lk, l.slice(-max));
    return out;
  }
  async raiseSeq(sk: string, floor: number) { await this.tick(); if (Number(this.kv.get(sk) ?? 0) < floor) this.kv.set(sk, String(floor)); return 1; }
  async sadd(k: string, ...m: string[]) { await this.tick(); const s = this.sets.get(k) ?? new Set(); m.forEach((x) => s.add(x)); this.sets.set(k, s); return m.length; }
  async scard(k: string) { await this.tick(); return this.sets.get(k)?.size ?? 0; }
}

const ok = (name: string) => console.log(`PASS ${name}`);
const PLAN = "FI:dna:huoleton-plus-5g-400m";
const now = new Date().toISOString();

const person = (id: string, label: string, room = "rehearsal"): Participant => ({
  id, roomId: room, label, planKey: PLAN, youPayCents: 4099, typical: false, joinedAt: now,
  gap: { planKey: PLAN, youPayCents: 4099, newCustomerPriceCents: 3499, monthlyGapCents: 600, months: 12, totalGapCents: 7200,
    packPriceCents: 1440, sourceIds: [], proven: true, headline: "x" },
  mustKeeps: [], packId: null, state: "joined",
});
const pack = (id: string, participantId: string, discountCode: string | null = null): ProofPack => ({
  id, participantId, planKey: PLAN, priceCents: 1440, status: "pending",
  creem: { checkoutId: `ch_${id}`, checkoutUrl: null, orderId: null, discountCode, signatureVerified: false, via: null },
  contents: null, paidAt: null,
});
const win = (id: string, label: string): Win => ({
  id, roomId: "rehearsal", planKey: PLAN, label,
  evidence: { kind: "written_offer", text: "We can offer 34.99", receivedAt: now },
  newPriceCents: 3499, matchedSourceId: null, verified: true, fake: false, savedCentsPerMonth: 600,
  payForward: { winId: id, planKey: PLAN, creemDiscountId: "dis_1", code: "FWDTEST1", redeemCount: 0, redeemCountSource: "webhook_log",
    expiresAt: new Date(Date.now() + 3600_000).toISOString() },
});

async function main() {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  const { createRedisStore, getStore, giftFor } = await import("../lib/store");

  // 0. env unset → memory store (the default path is untouched)
  assert.equal(globalThis.hasOwnProperty("__clawbackStore"), false);
  const mem = getStore();
  assert.ok(mem, "getStore() works without Upstash vars");
  delete (globalThis as Record<string, unknown>).__clawbackStore;
  ok("env unset: getStore() builds the in-memory store");

  const fake = new FakeRedis();
  const A = createRedisStore(fake);
  const B = createRedisStore(fake); // a second serverless instance

  // 1. persistence across instances + Map serialisation
  await A.saveParticipant(person("p_1", "Judge 1"));
  await A.saveParticipant(person("p_2", "Judge 2"));
  assert.equal(await B.countParticipants("rehearsal"), 2);
  assert.equal((await B.getParticipant("p_2"))?.label, "Judge 2");
  assert.equal(await B.getParticipant("p_nope"), null);
  assert.equal(await B.countParticipants("demo"), 0);
  ok("participants written on instance A are read on instance B; rooms are separate");

  await A.saveWin(win("win_1", "Judge 1 (written offer)"), "p_1");
  assert.equal((await B.getWin("win_1"))?.payForward?.code, "FWDTEST1");
  assert.equal(await B.latestPayForwardWin(PLAN, "rehearsal", await B.getParticipant("p_1")), null, "winOwners survives the round-trip: own win is not offered back");
  assert.equal((await B.latestPayForwardWin(PLAN, "rehearsal", await B.getParticipant("p_2")))?.id, "win_1");
  const p2 = await B.getParticipant("p_2");
  (globalThis as Record<string, unknown>).__clawbackStore = B;
  assert.equal((await giftFor("rehearsal", PLAN, p2))?.code, "FWDTEST1");
  assert.equal(await giftFor("rehearsal", PLAN, await B.getParticipant("p_1")), null);
  ok("wins + winOwners survive JSON; giftFor offers the gift to the other person only");

  await A.savePack(pack("pack_1", "p_1"));
  assert.equal((await B.getPack("pack_1"))?.status, "pending");
  assert.equal(await B.getPack("pack_x"), null);
  ok("packs round-trip across instances");

  // 2. state: the whole RoomState comes from Redis
  const st = await B.getRoom("rehearsal", { plan: PLAN });
  assert.equal(st.participants.length, 2);
  assert.equal(st.dots.filter((d) => d.kind === "win").length, 1);
  ok("getRoom(rehearsal) on B shows A's participants and win dot");

  // 3. concurrent emits from two instances: atomic INCR + RPUSH keeps ids unique and seq exact
  await Promise.all(Array.from({ length: 24 }, (_, i) =>
    (i % 2 ? A : B).emit({ roomId: "rehearsal", type: "participant.joined", participantId: "p_1", text: `e${i}` })));
  const evs = (await A.getRoom("rehearsal")).events;
  assert.equal(new Set(evs.map((e) => e.id)).size, evs.length);
  assert.equal(evs.length, 24);
  assert.equal(evs[evs.length - 1].id, "ev_0024");
  assert.equal((await A.getRoom("rehearsal", { since: "ev_0020" })).events.length, 4);
  // concurrent joins from two instances must not lose a participant
  await Promise.all(Array.from({ length: 10 }, (_, i) => (i % 2 ? A : B).saveParticipant(person(`p_c${i}`, `C${i}`))));
  assert.equal(await A.countParticipants("rehearsal"), 12);
  ok("24 concurrent emits + 10 concurrent joins across two instances: no lost update, ids monotonic");

  // 4. lock + idempotent redeem log
  const rel = await A.tryLock("k", 5000);
  assert.ok(rel);
  assert.equal(await B.tryLock("k", 5000), null);
  await rel!();
  const rel2 = await B.tryLock("k", 5000);
  assert.ok(rel2);
  await rel2!();
  assert.equal(await A.recordRedeem("fwdtest1", "pack_1"), 1);
  assert.equal(await B.recordRedeem("FWDTEST1", "pack_1"), 1, "same pack replayed: not double counted");
  assert.equal(await B.recordRedeem("FWDTEST1", "pack_2"), 2);
  ok("tryLock is exclusive across instances; redeem log is idempotent and shared");

  // 5. markPackPaid: webhook + poll race on two instances → paid exactly once, redeemCount persisted
  const { markPackPaid } = await import("../lib/creem/pack");
  await A.saveParticipant({ ...person("p_3", "Judge 3"), state: "checkout" });
  await A.savePack(pack("pack_3", "p_3", "FWDTEST1"));
  const how = { via: "webhook" as const, checkoutId: "ch_3", orderId: "ord_3", signatureVerified: true };
  const r = await Promise.all([markPackPaid("pack_3", how), markPackPaid("pack_3", { ...how, via: "poll" }), markPackPaid("pack_3", how)]);
  assert.equal(r.filter((x) => x.changed).length, 1, "exactly one caller marks the pack paid");
  assert.equal((await A.getPack("pack_3"))?.status, "paid");
  assert.equal((await A.getParticipant("p_3"))?.state, "paid");
  const again = await markPackPaid("pack_3", how);
  assert.equal(again.changed, false);
  const redeemEvents = (await B.getRoom("rehearsal")).events.filter((e) => e.type === "payforward.redeemed");
  assert.equal(redeemEvents.length, 1);
  assert.equal(redeemEvents[0].creem?.redeemCount, 3, "pack_1, pack_2 (above) and pack_3 used FWDTEST1");
  assert.equal((await B.getWin("win_1"))?.payForward?.redeemCount, 3);
  assert.equal((await B.getRoom("rehearsal")).counters.paidForwardCount, 3);
  ok("markPackPaid is once-only under a race; redeemCount and paidForwardCount come from the shared log");

  // 6. reset clears room + packs in Redis, keeps seq monotonic, leaves other rooms alone
  await A.saveParticipant({ ...person("p_d", "Demo 1", "demo") });
  await A.resetRoom("rehearsal");
  const after = await B.getRoom("rehearsal");
  assert.equal(after.participants.length, 0);
  assert.equal(after.events.length, 0);
  assert.equal(await B.getWin("win_1"), null);
  assert.equal(await B.getPack("pack_3"), null);
  assert.equal(await B.getParticipant("p_1"), null);
  assert.equal(await B.countParticipants("demo"), 1);
  const ev = await B.emit({ roomId: "rehearsal", type: "participant.joined", participantId: null, text: "after reset" });
  assert.ok(ev.id > "ev_0024", `event ids stay monotonic after reset (${ev.id})`);
  assert.equal(fake.kv.has("clawback:lock:room:rehearsal"), false, "no lock left behind");
  ok("resetRoom clears the room's participants, wins, events and packs in Redis; demo room untouched; ids monotonic");

  // 7. a room still in the legacy one-blob layout: read through, ids continue after its seq, reset clears it
  const L = createRedisStore(fake); // fresh instance: no cached floor
  fake.kv.set("clawback:room:legacy", JSON.stringify({ participants: [["p_old", person("p_old", "Old", "legacy")]], wins: [], winOwners: [],
    events: [{ id: "ev_0120", roomId: "legacy", type: "participant.joined", participantId: "p_old", text: "old", at: now }], seq: 120 }));
  await L.saveParticipant(person("p_new", "New", "legacy"));
  assert.equal(await L.countParticipants("legacy"), 2);
  assert.equal((await L.emit({ roomId: "legacy", type: "participant.joined", participantId: "p_new", text: "new" })).id, "ev_0121");
  assert.equal((await L.getRoom("legacy", { since: "ev_0120" })).events.length, 1);
  await L.resetRoom("legacy");
  assert.equal(await L.countParticipants("legacy"), 0);
  assert.equal(fake.kv.has("clawback:room:legacy"), false);
  assert.equal((await createRedisStore(fake).emit({ roomId: "legacy", type: "participant.joined", participantId: null, text: "x" })).id, "ev_0122");
  ok("legacy one-blob room: read through, ids continue after its seq, reset removes it and keeps seq");

  console.log(`\nall checks passed (${fake.calls} fake Redis calls)`);
}

main().catch((e) => { console.error("FAIL", e); process.exit(1); });

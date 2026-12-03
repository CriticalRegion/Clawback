#!/usr/bin/env node
// One-command stage win: picks Judge 1 in the room and posts the written demo offer (THE CLAW).
// ADMIN_TOKEN=... node scripts/post-win.mjs [--base URL] [--room demo] [--who "Judge 1"] [--dry-run]
// Plain Node 18, no deps. Never prints the token.
const PLAN = "FI:dna:huoleton-plus-5g-400m";
const OFFER = "DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan.";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : dflt;
};
const base = opt("base", "https://clawback-theta.vercel.app").replace(/\/+$/, "");
const room = opt("room", "demo");
const who = opt("who", "Judge 1");
const dry = args.includes("--dry-run");
const token = process.env.ADMIN_TOKEN || "";
const eur = (c) => `€${(c / 100).toFixed(2)}`;
const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };

async function call(url, init = {}) {
  let res;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
  } catch (e) {
    fail(`${init.method || "GET"} ${url}: ${e?.name === "TimeoutError" ? "no answer in 15 s" : e?.message || e}`);
  }
  const raw = await res.text();
  let json = null;
  try { json = JSON.parse(raw); } catch { /* not JSON */ }
  return { res, json, raw };
}

if (!token) console.warn("no ADMIN_TOKEN: only works where the guard is open (local dev)");

const st = await call(`${base}/api/rooms/${encodeURIComponent(room)}/state`);
if (!st.res.ok || !st.json) fail(`state ${st.res.status}: ${st.json?.error?.message ?? st.json?.error ?? st.raw.slice(0, 200)}`);
const people = st.json.participants ?? [];
const norm = (s) => String(s).trim().toLowerCase();
const pick =
  people.find((p) => norm(p.label) === norm(who)) ??
  people.find((p) => norm(p.label).startsWith(norm(who))) ??
  people.find((p) => p.planKey === PLAN && p.state !== "won");
if (!pick) fail(`no participant in room '${room}' matches "${who}" or is on ${PLAN} without a win (${people.length} in room)`);
console.log(`picked: ${pick.label} · ${pick.planKey} · pays ${eur(pick.youPayCents)}${pick.state === "won" ? " (already won: a repeat returns the first win)" : ""}`);

const url = `${base}/api/wins`;
const body = { roomId: room, planKey: pick.planKey, participantId: pick.id,
  label: `${pick.label} (demo offer)`, text: OFFER, receivedAt: new Date().toISOString() };
const headers = { "content-type": "application/json", ...(token ? { "x-admin-token": "<ADMIN_TOKEN>" } : {}) };
if (dry) {
  console.log(`DRY RUN: POST ${url}\n${JSON.stringify({ headers, body }, null, 2)}`);
  process.exit(0);
}

const r = await call(url, { method: "POST", headers: { ...headers, ...(token ? { "x-admin-token": token } : {}) }, body: JSON.stringify(body) });
if (!r.res.ok || !r.json?.win) fail(`POST /api/wins ${r.res.status}: ${r.json?.error?.message ?? r.json?.error ?? r.raw.slice(0, 300)}`);
const w = r.json.win;
const after = await call(`${base}/api/rooms/${encodeURIComponent(room)}/state`).catch(() => null);
const clawed = after?.json?.counters?.clawedBackCents;
console.log(
  `win ${w.id}: verified=${w.verified} fake=${w.fake} new price ${eur(w.newPriceCents)} · saved ${eur(w.savedCentsPerMonth)}/month` +
  (clawed != null ? ` · room clawed back total ${eur(clawed)}` : "") +
  ` · pay-forward code ${w.payForward?.code ?? "none (not minted)"}`,
);
if (!w.verified) fail("the offer was NOT verified, no claw. Check the offer text against the cached price.");

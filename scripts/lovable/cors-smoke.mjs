#!/usr/bin/env node
// CORS + response-shape smoke for every endpoint the Lovable UI calls (docs/LOVABLE-BRIEF.md, 16 endpoints).
//   node scripts/lovable/cors-smoke.mjs [BASE] [--origin https://x.lovable.app] [--room rehearsal]
//   BASE also from env BASE (default http://127.0.0.1:3071 = a local run of branch lovable-cors).
//   ADMIN_TOKEN=... only when the target sets ADMIN_TOKEN (never printed). Needs no other keys. Node 18, no deps.
// Writes to room `rehearsal` only (joins, a win, then resets it). Refuses room `demo`.
// One PASS/FAIL line per check; exit 1 on any FAIL.
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const BASE = (positional[0] || process.env.BASE || "http://127.0.0.1:3071").replace(/\/+$/, "");
const ORIGIN = opt("origin", "https://x.lovable.app");
const ROOM = opt("room", "rehearsal");
const TOKEN = process.env.ADMIN_TOKEN || "";
if (ROOM === "demo") { console.error("refusing to write to room demo (the stage)"); process.exit(2); }
const PLAN = "FI:dna:huoleton-plus-5g-400m";
const OFFER = "DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan.";

let pass = 0, fail = 0;
const out = (ok, name, note = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${name}${note ? `  (${note})` : ""}`); };

async function call(method, path, { body, origin = ORIGIN, headers = {}, admin = false, timeout = 40_000 } = {}) {
  const h = { ...headers };
  if (origin) h.Origin = origin;
  if (body !== undefined) h["content-type"] = "application/json";
  if (admin && TOKEN) h["x-admin-token"] = TOKEN;
  try {
    const res = await fetch(BASE + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(timeout) });
    const raw = await res.text();
    let json = null; try { json = JSON.parse(raw); } catch { /* not JSON */ }
    return { res, json, raw, status: res.status };
  } catch (e) {
    return { res: null, json: null, raw: "", status: 0, err: e?.name === "TimeoutError" ? "timeout" : e?.message || String(e) };
  }
}

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isInt = (v) => Number.isInteger(v);
const isStr = (v) => typeof v === "string";
const ERR_CODES = ["not_found", "bad_request", "no_gap", "creem_error", "keenable_error", "signature_invalid"];
const errShape = (j) => isObj(j) && isStr(j.error) && ERR_CODES.includes(j.code);

/** CORS on an actual response: the page's origin is echoed (not "*"), Vary includes Origin. */
function corsProblems(r) {
  if (!r.res) return [`no response: ${r.err}`];
  const p = [], g = (k) => r.res.headers.get(k);
  if (g("access-control-allow-origin") !== ORIGIN) p.push(`allow-origin=${g("access-control-allow-origin")}`);
  if (!/origin/i.test(g("vary") || "")) p.push(`vary=${g("vary")}`);
  return p;
}

/** Check one call: expected status (number or array), CORS headers, JSON shape (shape returns array of problems). */
function check(name, r, status, shape, note = "") {
  const p = corsProblems(r);
  const want = [].concat(status);
  if (r.res && !want.includes(r.status)) p.push(`status ${r.status}, want ${want.join("/")}: ${r.raw.slice(0, 120)}`);
  if (r.res && want.includes(r.status) && shape) {
    if (r.json === null) p.push("body is not JSON");
    else p.push(...shape(r.json, r.status));
  }
  out(p.length === 0, name, p.length ? p.join("; ") : note);
  return p.length === 0;
}
const need = (cond, msg) => (cond ? [] : [msg]);

/** OPTIONS preflight as a browser sends it before a POST with content-type json. */
async function preflight(path, { admin = false } = {}) {
  const r = await call("OPTIONS", path, { headers: {
    "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": admin ? "content-type,x-admin-token" : "content-type",
  } });
  const p = [], g = (k) => r.res?.headers.get(k) || "";
  if (!r.res) p.push(`no response: ${r.err}`);
  else {
    if (r.status < 200 || r.status > 299) p.push(`status ${r.status}`);
    if (g("access-control-allow-origin") !== ORIGIN) p.push(`allow-origin=${g("access-control-allow-origin") || "missing"}`);
    if (!/\bPOST\b/i.test(g("access-control-allow-methods"))) p.push(`allow-methods=${g("access-control-allow-methods") || "missing"}`);
    const ah = g("access-control-allow-headers").toLowerCase();
    if (!ah.includes("content-type")) p.push(`allow-headers lacks content-type (${ah || "missing"})`);
    if (admin && !ah.includes("x-admin-token")) p.push("allow-headers lacks x-admin-token");
  }
  out(p.length === 0, `preflight POST ${path}`, p.join("; "));
}

// ---------- shape checkers (contracts/types.ts) ----------
const planOpt = (p) => isObj(p) && isStr(p.planKey) && isStr(p.operatorId) && isStr(p.planName) && ["FI", "DE"].includes(p.country) && (p.listPriceCents === null || isInt(p.listPriceCents)) && typeof p.typical === "boolean";
const gapShape = (g) => isObj(g) ? [
  ...need(isInt(g.youPayCents) && isInt(g.newCustomerPriceCents) && isInt(g.monthlyGapCents) && isInt(g.months) && isInt(g.totalGapCents) && isInt(g.packPriceCents), "gap money fields not integer cents"),
  ...need(Array.isArray(g.sourceIds) && typeof g.proven === "boolean" && isStr(g.headline), "gap.sourceIds/proven/headline"),
] : ["gap missing"];
const participantShape = (p) => isObj(p) ? [
  ...need(isStr(p.id) && isStr(p.roomId) && isStr(p.label) && isStr(p.planKey) && isInt(p.youPayCents), "participant id/roomId/label/planKey/youPayCents"),
  ...need(["joined", "checkout", "paid", "won"].includes(p.state) && Array.isArray(p.mustKeeps) && (p.packId === null || isStr(p.packId)), "participant state/mustKeeps/packId"),
  ...gapShape(p.gap),
] : ["participant missing"];
const sourceShape = (s) => isObj(s) && isStr(s.id) && isStr(s.host) && isStr(s.url) && typeof s.isOperatorOwn === "boolean" && isObj(s.terms) && isObj(s.verbatim) && ["LIVE", "REPLAY"].includes(s.mode) && isStr(s.fetchedAt);
const eventShape = (e) => isObj(e) && isStr(e.id) && isStr(e.at) && isStr(e.type) && isStr(e.text);
const winShape = (w) => isObj(w) ? [
  ...need(isStr(w.id) && isStr(w.roomId) && isStr(w.planKey) && isObj(w.evidence) && isStr(w.evidence.text), "win id/roomId/planKey/evidence"),
  ...need(isInt(w.newPriceCents) && typeof w.verified === "boolean" && typeof w.fake === "boolean" && isInt(w.savedCentsPerMonth), "win newPriceCents/verified/fake/savedCentsPerMonth"),
] : ["win missing"];
const packShape = (k) => isObj(k) ? [
  ...need(isStr(k.id) && isStr(k.participantId) && isInt(k.priceCents) && ["pending", "paid", "refunded"].includes(k.status) && isObj(k.creem), "pack id/participantId/priceCents/status/creem"),
] : ["pack missing"];

async function main() {
  console.log(`# cors-smoke BASE=${BASE} Origin=${ORIGIN} room=${ROOM}${TOKEN ? " (admin token set)" : ""}`);
  const ping = await call("GET", "/api/plans?country=FI");
  if (!ping.res) { console.log(`FAIL base reachable  (${ping.err}) is a server running at ${BASE}?`); process.exit(1); }

  // ----- negative / policy checks -----
  for (const bad of ["https://evil.example", "https://evil-lovable.app", "https://lovable.app.evil.com", "http://x.lovable.app"]) {
    const r = await call("GET", "/api/plans?country=FI", { origin: bad });
    const v = r.res?.headers.get("access-control-allow-origin");
    out(r.res !== null && !v, `no CORS for foreign origin ${bad}`, v ? `allow-origin=${v}` : "");
  }
  const noOrigin = await call("GET", "/api/plans?country=FI", { origin: null });
  out(noOrigin.status === 200 && !noOrigin.res.headers.get("access-control-allow-origin"), "no Origin header: plain 200, no CORS headers (curl/server use unaffected)");
  const lh = await call("GET", "/api/plans?country=FI", { origin: "http://localhost:5173" });
  out(lh.res?.headers.get("access-control-allow-origin") === "http://localhost:5173", "Lovable preview dev origin http://localhost:5173 allowed");
  for (const o of ["https://abc-123.lovable.app", "https://id-preview--abc.lovable.app", "https://abc.lovableproject.com"]) {
    const r = await call("GET", "/api/plans?country=FI", { origin: o });
    out(r.res?.headers.get("access-control-allow-origin") === o, `allowed origin ${o}`);
  }

  // ----- preflights for every POST the UI makes (content-type json, admin ones also x-admin-token) -----
  for (const p of [`/api/rooms/${ROOM}/join`, "/api/join", "/api/mustkeep", "/api/packs/checkout", "/api/events", "/api/evidence/live"]) await preflight(p);
  for (const p of ["/api/wins", `/api/rooms/${ROOM}/reset`]) await preflight(p, { admin: true });
  const pfGet = await call("OPTIONS", "/api/rooms/x/state", { headers: { "Access-Control-Request-Method": "GET" } });
  out(pfGet.status >= 200 && pfGet.status < 300 && pfGet.res.headers.get("access-control-allow-origin") === ORIGIN, "preflight GET /api/rooms/{id}/state");

  // ----- #1 plans -----
  const plansFI = await call("GET", "/api/plans?country=FI");
  check("#1 GET /api/plans?country=FI", plansFI, 200, (j) => [
    ...need(Array.isArray(j.plans) && j.plans.length > 0 && j.plans.every(planOpt), "plans[] shape"),
    ...need(isStr(j.refreshedAt) && ["LIVE", "REPLAY"].includes(j.mode), "refreshedAt/mode"),
    ...need(j.plans.every((p) => p.country === "FI"), "non-FI plan in FI list"),
  ]);
  check("#1 GET /api/plans?country=DE", await call("GET", "/api/plans?country=DE"), 200, (j) => need(Array.isArray(j.plans) && j.plans.length > 0 && j.plans.every(planOpt), "plans[] shape"));

  // ----- reset (#14) first, so the walk starts from an empty room -----
  check("#14 POST /api/rooms/{room}/reset", await call("POST", `/api/rooms/${ROOM}/reset`, { admin: true }), 200, (j) => need(j.ok === true && j.roomId === ROOM, "{ok:true, roomId}"));
  check("#14 reset unknown room -> 404 + CORS + {error,code}", await call("POST", "/api/rooms/nope/reset", { admin: true }), 404, (j) => need(errShape(j) && j.code === "not_found", "error shape"));

  // ----- #2 join (typical), #2 join (explicit plan + price) -----
  const joinT = await call("POST", `/api/rooms/${ROOM}/join`, { body: { typical: true, country: "FI" } });
  let pid = null;
  check("#2 POST /api/rooms/{room}/join {typical}", joinT, 200, (j) => {
    pid = j.participant?.id;
    return [...participantShape(j.participant), ...need(j.gift === null || isObj(j.gift), "gift null|object"), ...need(j.participant?.gap?.proven === true, "typical DNA plan should be proven")];
  }, joinT.json?.participant?.keenable ? `keenable ${joinT.json.participant.keenable.mode}` : "");
  const joinP = await call("POST", `/api/rooms/${ROOM}/join`, { body: { planKey: PLAN, youPayCents: 4099, label: "Smoke 2" } });
  check("#2 POST /api/rooms/{room}/join {planKey, youPayCents, label}", joinP, 200, (j) => [...participantShape(j.participant), ...need(j.participant?.label === "Smoke 2", "label kept")]);
  check("#2 join bad price -> 400 + CORS + {error,code}", await call("POST", `/api/rooms/${ROOM}/join`, { body: { planKey: PLAN, youPayCents: -5 } }), 400, (j) => need(errShape(j), "error shape"));
  check("#2 join unknown room -> 404 + CORS + {error,code}", await call("POST", "/api/rooms/nope/join", { body: { typical: true, country: "FI" } }), 404, (j) => need(errShape(j) && j.code === "not_found", "error shape"));

  // ----- #3 saved-prices join (REPLAY) -----
  check("#3 POST /api/join (REPLAY)", await call("POST", "/api/join", { body: { typical: true, country: "FI", roomId: ROOM } }), 200, (j) => [
    ...participantShape(j.participant), ...need(j.mode === "REPLAY" && isStr(j.refreshedAt), "mode:'REPLAY' + refreshedAt"),
  ]);
  if (!pid) { out(false, "participant id available for the rest of the walk"); return; }

  // ----- #4 state -----
  check("#4 GET /api/rooms/{room}/state", await call("GET", `/api/rooms/${ROOM}/state`), 200, (j) => [
    ...need(j.roomId === ROOM && isStr(j.focusPlanKey) && Array.isArray(j.dots) && Array.isArray(j.participants) && Array.isArray(j.events), "roomId/focusPlanKey/dots/participants/events"),
    ...need(j.dots.every((d) => ["web", "you", "win"].includes(d.kind) && isInt(d.priceCents) && isStr(d.label)), "dots[] shape"),
    ...need(j.dots.filter((d) => d.kind === "web").every((d) => d.label.includes(" · ")), "web dot labels contain ' · '"),
    ...need(j.dots.some((d) => d.kind === "you"), "joined participant shows as a 'you' dot"),
    ...need(isObj(j.counters) && isInt(j.counters.loyaltyTaxYearCents) && isInt(j.counters.clawedBackCents) && isInt(j.counters.paidForwardCount), "counters ints"),
    ...need(j.events.every(eventShape) && j.events.length <= 50 && isStr(j.serverTime), "events/serverTime"),
  ]);
  check("#4 state unknown room -> 404 + CORS + {error,code}", await call("GET", "/api/rooms/nope/state"), 404, (j) => need(errShape(j) && j.code === "not_found", "error shape"));

  // ----- #5 participant -----
  check("#5 GET /api/participants/{id}", await call("GET", `/api/participants/${pid}`), 200, (j) => [...participantShape(j.participant), ...need(j.gift === null || isObj(j.gift), "gift null|object")]);
  check("#5 participant unknown -> 404 + CORS + {error,code}", await call("GET", "/api/participants/p_nope"), 404, (j) => need(errShape(j), "error shape"));

  // ----- #6 evidence -----
  check("#6 GET /api/evidence?planKey=", await call("GET", `/api/evidence?planKey=${encodeURIComponent(PLAN)}`), 200, (j) => [
    ...need(j.planKey === PLAN && Array.isArray(j.sources) && j.sources.length >= 2 && j.sources.every(sourceShape) && isStr(j.refreshedAt), "planKey/sources[>=2]/refreshedAt"),
    ...need(j.sources.some((s) => s.isOperatorOwn), "one source isOperatorOwn"),
  ]);

  // ----- #7 mustkeep -----
  check("#7 POST /api/mustkeep", await call("POST", "/api/mustkeep", { body: { participantId: pid, mustKeeps: ["eu_data_60gb", "no_contract"] } }), 200, (j) => [
    ...need(Array.isArray(j.kept) && Array.isArray(j.dropped), "kept[]/dropped[]"),
    ...need([...j.kept, ...j.dropped].every((o) => isStr(o.sourceId) && isStr(o.planName) && typeof o.kept === "boolean"), "OfferCheck shape"),
    ...need(j.dropped.every((o) => o.failed && isStr(o.failed.clause)), "dropped offers carry failed.clause"),
  ]);

  // ----- #8 checkout: without CREEM keys a clean creem_error is the expected PASS (CORS is what is under test) -----
  const co = await call("POST", "/api/packs/checkout", { body: { participantId: pid } });
  let packId = null;
  if (co.status === 200) {
    check("#8 POST /api/packs/checkout", co, 200, (j) => { packId = j.pack?.id; return [...packShape(j.pack), ...need(isStr(j.checkoutUrl), "checkoutUrl string")]; });
  } else {
    check("#8 POST /api/packs/checkout (no CREEM keys: clean creem_error)", co, 502, (j) => need(errShape(j) && j.code === "creem_error", "error {error, code:'creem_error'}"), "NOTE: no CREEM keys here, so expected 502 creem_error; CORS headers verified, success shape not");
  }
  check("#8 checkout bad body -> 400 + CORS + {error,code}", await call("POST", "/api/packs/checkout", { body: {} }), 400, (j) => need(errShape(j), "error shape"));

  // ----- #9 pack -----
  if (packId) check("#9 GET /api/packs/{id}", await call("GET", `/api/packs/${packId}`), 200, (j) => packShape(j.pack));
  else check("#9 GET /api/packs/{id} unknown -> 404 + CORS + {error,code}", await call("GET", "/api/packs/pack_nope"), 404, (j) => need(errShape(j) && j.code === "not_found", "error shape"), "no pack existed (no CREEM keys)");

  // ----- #10 events send.clicked: 409 unless paid -----
  check("#10 POST /api/events send.clicked (unpaid -> 409 + CORS + {error,code})", await call("POST", "/api/events", { body: { roomId: ROOM, participantId: pid, type: "send.clicked" } }), [409, 200], (j, s) => s === 200 ? need(j.ok === true && eventShape(j.event), "{ok, event}") : need(errShape(j), "error shape"));

  // ----- #15 live evidence -----
  const live = await call("POST", "/api/evidence/live", { body: { planKey: PLAN, roomId: ROOM } });
  if (live.status === 200) check("#15 POST /api/evidence/live", live, 200, (j) => [...need(sourceShape(j.source), "source shape"), ...need(eventShape(j.event), "event shape")]);
  else check("#15 POST /api/evidence/live (no Keenable key: clean error)", live, [502, 503, 504, 500], (j) => need(errShape(j), "error shape"), "NOTE: no Keenable key");

  // ----- #16 health: ok may be false without keys; shape and CORS are the test -----
  check("#16 GET /api/health", await call("GET", "/api/health"), [200, 503], (j) => [
    ...need(typeof j.ok === "boolean" && isStr(j.mode) && Array.isArray(j.checks) && j.checks.every((c) => isStr(c.name) && typeof c.ok === "boolean" && isInt(c.ms) && isStr(c.detail)), "{ok, mode, checks[{name,ok,ms,detail}]}"),
  ], "ok:false is fine without keys");

  // ----- #13 win, #11 win, #12 payforward -----
  const winR = await call("POST", "/api/wins", { admin: true, timeout: 45_000, body: { roomId: ROOM, planKey: PLAN, label: "Smoke 2", text: OFFER, receivedAt: new Date().toISOString(), participantId: pid } });
  let winId = null;
  if (winR.status === 401) out(false, "#13 POST /api/wins", "401: target sets ADMIN_TOKEN, run with ADMIN_TOKEN=...");
  else check("#13 POST /api/wins", winR, 200, (j) => { winId = j.win?.id; return winShape(j.win); }, winR.json?.win?.fake ? "win.fake: true (no Anthropic key, scripted read)" : "");
  check("#13 wins missing fields -> 400 + CORS + {error,code}", await call("POST", "/api/wins", { admin: true, body: { roomId: ROOM } }), [400, 401], (j) => need(errShape(j), "error shape"));
  if (winId) {
    check("#11 GET /api/wins/{id}", await call("GET", `/api/wins/${winId}`), 200, (j) => winShape(j.win));
    check("#12 GET /api/payforward/{winId}", await call("GET", `/api/payforward/${winId}`), [200, 404], (j, s) => s === 200
      ? [...need(isObj(j.payForward) && isStr(j.payForward.code) && isInt(j.payForward.redeemCount), "payForward code/redeemCount")]
      : need(errShape(j), "error shape"), "404 = no pay-forward minted (no CREEM keys)");
  } else {
    check("#11 GET /api/wins/{id} unknown -> 404 + CORS + {error,code}", await call("GET", "/api/wins/win_nope"), 404, (j) => need(errShape(j), "error shape"), "no win created");
    check("#12 GET /api/payforward/{winId} unknown -> 404 + CORS + {error,code}", await call("GET", "/api/payforward/win_nope"), 404, (j) => need(errShape(j), "error shape"), "no win created");
  }

  // ----- wall sees the win, then clean up -----
  check("#4 state after win has a win dot / win.verified event", await call("GET", `/api/rooms/${ROOM}/state`), 200, (j) => winId ? need(j.dots.some((d) => d.kind === "win") && j.events.some((e) => e.type === "win.verified"), "win dot + win.verified event") : []);
  check("#14 POST reset (cleanup)", await call("POST", `/api/rooms/${ROOM}/reset`, { admin: true }), 200, (j) => need(j.ok === true, "{ok:true}"));
}

try { await main(); } catch (e) { out(false, "script error", e?.stack || String(e)); }
console.log(`\n${fail === 0 ? "PASS" : "FAIL"}: ${pass} passed, ${fail} failed (BASE ${BASE})`);
process.exit(fail === 0 ? 0 : 1);

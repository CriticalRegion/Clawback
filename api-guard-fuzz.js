// api-guard fuzz: node api-guard-fuzz.js [base]   (room "rehearsal" only; creates its own participants, never resets)
const BASE = process.argv[2] || "http://127.0.0.1:3011";
const ROOM = "rehearsal", PLAN = "FI:dna:huoleton-plus-5g-400m";
let bad = 0, n = 0;
const huge = "A".repeat(100_000);

async function call(name, method, path, body, { raw, headers } = {}) {
  n++;
  const init = { method, headers: { ...(body !== undefined || raw !== undefined ? { "content-type": "application/json" } : {}), ...headers } };
  if (raw !== undefined) init.body = raw; else if (body !== undefined) init.body = JSON.stringify(body);
  let res, text;
  try { res = await fetch(BASE + path, init); text = await res.text(); }
  catch (e) { bad++; console.log(`FAIL ${name}: fetch threw ${e.message}`); return { status: 0 }; }
  let json = null; try { json = JSON.parse(text); } catch {}
  const trace = /\n\s+at |node_modules|\.tsx?:\d+|Internal Server Error/i.test(text);
  // Next itself answers 405 (wrong method), and 400/404 HTML for undecodable or empty path segments: not our routes, no stack.
  if (res.status === 405 || (!json && (res.status === 404 || res.status === 400) && method === "GET" && /^<!DOCTYPE html>/i.test(text) )) return { status: res.status, json };
  const ok = res.status < 500 && !trace && (res.status < 400 || json !== null) && (res.status < 400 || (json && typeof json.error === "string"));
  if (!ok) { bad++; console.log(`FAIL ${name}: ${method} ${path.slice(0, 60)} -> ${res.status} ${text.slice(0, 160)}`); }
  return { status: res.status, json };
}
const join = async (pay = 4099) => (await (await fetch(`${BASE}/api/rooms/${ROOM}/join`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ planKey: PLAN, youPayCents: pay }) })).json());

(async () => {
  const j = await join(); const pid = j.participant?.id;
  if (!pid) { console.log("cannot join", JSON.stringify(j).slice(0, 200)); process.exit(2); }
  const j2 = await join(); const pid2 = j2.participant?.id;

  const bodies = [
    ["missing body", undefined], ["invalid json", { raw: "{not json" }], ["empty string", { raw: "" }], ["null", { raw: "null" }],
    ["array", { raw: "[1,2]" }], ["number", { raw: "42" }], ["string", { raw: '"x"' }], ["empty obj", { body: {} }],
  ];
  const routes = [
    ["/api/events", { roomId: ROOM, participantId: pid, type: "send.clicked" }],
    ["/api/mustkeep", { participantId: pid, mustKeeps: ["eu_data_60gb"] }],
    ["/api/packs/checkout", { participantId: pid }],
    ["/api/wins", { roomId: ROOM, planKey: PLAN, text: "x" }],
  ];
  for (const [path] of routes) {
    for (const [label, o] of bodies) {
      if (o === undefined) await call(`${path} ${label}`, "POST", path);
      else if (o.raw !== undefined) await call(`${path} ${label}`, "POST", path, undefined, { raw: o.raw });
      else await call(`${path} ${label}`, "POST", path, o.body);
    }
    await call(`${path} no content-type`, "POST", path, undefined, { raw: '{"a":1}', headers: { "content-type": "text/plain" } });
    await call(`${path} GET`, "GET", path);
  }

  // wrong types / huge / weird values per field
  const weird = [null, 0, -1, NaN, 1e999, "", " ", huge, {}, [], true, ["a"], { $ne: 1 }, "__proto__", "../../etc/passwd", "\u0000"];
  for (const w of weird) {
    const t = typeof w === "string" ? `str${w.length}` : JSON.stringify(w);
    await call(`events participantId=${t}`, "POST", "/api/events", { roomId: ROOM, participantId: w, type: "send.clicked" });
    await call(`events roomId=${t}`, "POST", "/api/events", { roomId: w, participantId: pid, type: "send.clicked" });
    await call(`events type=${t}`, "POST", "/api/events", { roomId: ROOM, participantId: pid, type: w });
    await call(`mustkeep participantId=${t}`, "POST", "/api/mustkeep", { participantId: w, mustKeeps: [] });
    await call(`mustkeep mustKeeps=${t}`, "POST", "/api/mustkeep", { participantId: pid, mustKeeps: w });
    await call(`mustkeep mustKeeps[0]=${t}`, "POST", "/api/mustkeep", { participantId: pid, mustKeeps: [w] });
    await call(`checkout participantId=${t}`, "POST", "/api/packs/checkout", { participantId: w });
    await call(`checkout discountCode=${t}`, "POST", "/api/packs/checkout", { participantId: pid, discountCode: w });
    await call(`wins roomId=${t}`, "POST", "/api/wins", { roomId: w, planKey: PLAN, text: "offer" });
    await call(`wins planKey=${t}`, "POST", "/api/wins", { roomId: ROOM, planKey: w, text: "offer" });
    await call(`wins text=${t}`, "POST", "/api/wins", { roomId: ROOM, planKey: PLAN, text: w });
    await call(`wins label=${t}`, "POST", "/api/wins", { roomId: ROOM, planKey: PLAN, text: "fuzz offer 99,99 €/kk", label: w });
    await call(`wins participantId=${t}`, "POST", "/api/wins", { roomId: ROOM, planKey: PLAN, text: "fuzz offer 98,98 €/kk", participantId: w });
    await call(`wins receivedAt=${t}`, "POST", "/api/wins", { roomId: ROOM, planKey: PLAN, text: "fuzz offer 97,97 €/kk", receivedAt: w });
    await call(`join planKey=${t}`, "POST", `/api/rooms/${ROOM}/join`, { planKey: w, youPayCents: 4099 });
    await call(`join youPayCents=${t}`, "POST", `/api/rooms/${ROOM}/join`, { planKey: PLAN, youPayCents: w });
  }
  // prices: negative/zero/NaN/float/huge (join is @bhavin's: reported, not fixed)
  for (const p of [-1, 0, -4099, 0.5, 4099.5, 1e12, Number.MAX_SAFE_INTEGER, "40.99", "NaN", null])
    await call(`join price=${JSON.stringify(p)}`, "POST", `/api/rooms/${ROOM}/join`, { planKey: PLAN, youPayCents: p });
  await call("join unknown room", "POST", "/api/rooms/nope/join", { planKey: PLAN, youPayCents: 4099 });
  await call("join huge room id", "POST", `/api/rooms/${"r".repeat(5000)}/join`, { planKey: PLAN, youPayCents: 4099 });

  // GETs with bad ids
  const ids = ["nope", "", "%00", "%", "..%2f..%2fetc%2fpasswd", "a".repeat(5000), "__proto__", "constructor", "%E0%A4%A", "win_%", "null", "undefined"];
  for (const id of ids) {
    for (const base of ["/api/participants/", "/api/packs/", "/api/wins/", "/api/payforward/", "/api/rooms/", "/api/evidence/live?room="]) {
      const path = base === "/api/rooms/" ? `${base}${id}/state` : base + id;
      await call(`GET ${path.slice(0, 50)}`, "GET", path);
    }
  }
  await call("events POST huge body", "POST", "/api/events", undefined, { raw: JSON.stringify({ a: huge.repeat(20) }) }); // 2 MB

  // double submits in parallel (the demo path: double tap)
  const par = async (name, k, f) => {
    const rs = await Promise.all(Array.from({ length: k }, f));
    const codes = rs.map((r) => r.status).join(",");
    const uniq = new Set(rs.map((r) => r.json?.pack?.id ?? r.json?.event?.id ?? r.json?.win?.id).filter(Boolean));
    console.log(`  parallel ${name}: ${codes} distinct ids=${uniq.size}`);
  };
  await par("mustkeep x4", 4, () => call("par mustkeep", "POST", "/api/mustkeep", { participantId: pid2, mustKeeps: ["eu_data_60gb", "no_contract"] }));
  await par("checkout x3 same participant", 3, () => call("par checkout", "POST", "/api/packs/checkout", { participantId: pid2 }));
  await par("send.clicked x3 (unpaid -> 409)", 3, () => call("par send", "POST", "/api/events", { roomId: ROOM, participantId: pid2, type: "send.clicked" }));
  const wb = { roomId: ROOM, planKey: PLAN, label: "Fuzz (demo offer)", participantId: pid2, text: "DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan." };
  await par("wins x3 same participant", 3, () => call("par wins", "POST", "/api/wins", wb));
  await par("send.clicked x3 (now won)", 3, () => call("par send won", "POST", "/api/events", { roomId: ROOM, participantId: pid2, type: "send.clicked" }));
  // check one pack per participant after the parallel checkouts
  const p = await (await fetch(`${BASE}/api/participants/${pid2}`)).json();
  console.log(`  participant2 state=${p.participant?.state} packId=${p.participant?.packId}`);

  console.log(`${n} requests, ${bad} failures`);
  process.exit(bad ? 1 : 0);
})();

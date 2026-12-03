// QA walk of the demo path (docs/LOVABLE-BRIEF.md) against any frontend: the Lovable app or the Next.js app.
//   BASE=https://<app>.lovable.app node scripts/lovable/walk.mjs                       (backend: clawback-theta)
//   BASE=http://127.0.0.1:3011 API=http://127.0.0.1:3011 node scripts/lovable/walk.mjs (local + mock CREEM)
// Playwright is not in package.json: PLAYWRIGHT=/path/to/node_modules/playwright (or NODE_PATH via npx).
// It never pays on creem.io: on CREEM's hosted page the step is reported MANUAL for a person to finish.
// It never resets a room, so it is safe on rehearsal while others use it; checks compare before and after.
import { createRequire } from "node:module";
import fs from "node:fs";

const load = createRequire(import.meta.url);
const { chromium } = load(process.env.PLAYWRIGHT || "playwright");
const BASE = (process.env.BASE || "").replace(/\/$/, "");
if (!BASE) {
  console.error("set BASE to the frontend URL");
  process.exit(2);
}
const API = (process.env.API || "https://clawback-theta.vercel.app").replace(/\/$/, "");
const ROOM = process.env.ROOM || "rehearsal";
const PLAN = "FI:dna:huoleton-plus-5g-400m";
const OUT = process.env.OUT || "walk-out";
const CROSS = new URL(BASE).origin !== new URL(API).origin;
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const report = (id, status, note) => {
  results.push({ id, status, note });
  console.log(status.padEnd(6), id, "-", note);
};
const errors = new Set();
const watch = (page, name) => {
  page.on("pageerror", (e) => errors.add(`${name}: ${e.message.slice(0, 200)}`));
  page.on("console", (m) => m.type() === "error" && errors.add(`${name}: ${m.text().slice(0, 200)}`));
};
const text = async (page) => (await page.locator("body").innerText()).replace(/\s+/g, " ");
const waitText = (page, re, ms = 15000) =>
  page
    .waitForFunction(([s, f]) => new RegExp(s, f).test(document.body.innerText.replace(/\s+/g, " ")), [re.source, re.flags], { timeout: ms })
    .then(() => true, () => false);
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` }).catch(() => {});
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const getState = async () => (await fetch(`${API}/api/rooms/${ROOM}/state`, { cache: "no-store" })).json();

async function step(id, fn) {
  try {
    await fn();
  } catch (e) {
    report(id, "RED", `script stopped here: ${e.message.split("\n")[0].slice(0, 200)}`);
  }
}

async function join(ctx, name) {
  const page = await ctx.newPage();
  watch(page, name);
  await page.goto(`${BASE}/join?room=${ROOM}`, { waitUntil: "domcontentloaded" });
  await page.getByText("Huoleton Plus 5G 400M", { exact: false }).first().click({ timeout: 15000 });
  const price = page.locator('input[inputmode="decimal"]').first();
  const prefill = await price.inputValue();
  await price.fill("40,99");
  const t = Date.now();
  await page.getByRole("button", { name: /Check my plan/i }).click();
  await page.waitForURL(/\/p\//, { timeout: 20000 });
  await waitText(page, /over the campaign/i);
  const pid = new URL(page.url()).pathname.split("/")[2];
  return { page, pid, prefill, secs: ((Date.now() - t) / 1000).toFixed(1) };
}

// Clicks a checkout button and returns whichever page ends up on the checkout (popup or same tab).
async function openCheckout(ctx, page, name) {
  const popup = ctx.waitForEvent("page", { timeout: 20000 }).catch(() => null);
  const same = page.waitForURL((u) => /creem\.io|\/pay\/|\/pack/.test(u.href), { timeout: 20000 }).then(() => page, () => null);
  await page.getByRole("button", { name }).first().click();
  const first = await Promise.race([popup, same]);
  const co = first ?? (await same) ?? (await popup);
  if (!co) throw new Error("no checkout page opened");
  await co.waitForURL((u) => u.href !== "about:blank" && /creem\.io|\/pay\/|\/pack/.test(u.href), { timeout: 20000 });
  return co;
}

const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
const wallCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const wall = await wallCtx.newPage();
watch(wall, "wall");
let judge1;
let mockPay = false;

await step("0 backend", async () => {
  const health = await fetch(`${API}/api/health`).then((r) => r.json()).catch(() => null);
  report("0 health", health?.ok ? "GREEN" : "RED", health ? `mode=${health.mode} ${health.checks.filter((c) => !c.ok).map((c) => c.name).join(",") || "all checks ok"}` : "no /api/health");
  if (!CROSS) return;
  const origin = new URL(BASE).origin;
  const get = await fetch(`${API}/api/plans?country=FI`, { headers: { origin } });
  const pre = await fetch(`${API}/api/rooms/${ROOM}/join`, { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST", "access-control-request-headers": "content-type" } });
  const ok = [get, pre].every((r) => [origin, "*"].includes(r.headers.get("access-control-allow-origin")));
  report("0 CORS", ok ? "GREEN" : "RED", `GET allow-origin=${get.headers.get("access-control-allow-origin")} preflight=${pre.status} allow-origin=${pre.headers.get("access-control-allow-origin")}`);
});

await step("1 join", async () => {
  const before = await getState();
  await wall.goto(`${BASE}/wall/${ROOM}`, { waitUntil: "domcontentloaded" });
  const wallUp = await waitText(wall, /Loyalty tax/i);
  const drawn = await wall.waitForSelector("svg, canvas", { timeout: 8000 }).then(() => true, () => false);
  report("1a wall loads", wallUp && drawn ? "GREEN" : "RED", `counters visible=${wallUp}, ladder/QR drawn=${drawn}`);
  judge1 = await join(phoneCtx, "judge1");
  const after = await getState();
  const me = after.participants.find((p) => p.id === judge1.pid);
  const onWall = me ? await waitText(wall, new RegExp(me.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), 5000) : false;
  report("1b join", me && onWall ? "GREEN" : "RED", `price prefill=${judge1.prefill}, gap in ${judge1.secs}s, participant on wall=${onWall}, loyalty tax ${before.counters.loyaltyTaxYearCents} -> ${after.counters.loyaltyTaxYearCents}`);
  await shot(wall, "1-wall");
  await shot(judge1.page, "1-gap");
});

await step("2 prove", async () => {
  const p = judge1.page;
  await waitText(p, /LIVE|REPLAY/);
  const t = await text(p);
  const has = { price: /€34\.99/.test(t), total: /€72/.test(t), hosts: new Set(t.match(/[a-zäö-]+\.fi/gi) || []).size, chip: /(LIVE \d|REPLAY|cached)/.test(t), gloss: /month/i.test(t) };
  report("2a gap evidence", has.price && has.total && has.hosts >= 2 && has.chip ? "GREEN" : "RED", JSON.stringify(has));
  await wall.getByText("dna.fi", { exact: false }).first().click({ timeout: 5000, force: true });
  const opened = await waitText(wall, /Published|Read \d|dated|€\/kk/i, 5000);
  await shot(wall, "2-wall-proof");
  await wall.keyboard.press("Escape");
  report("2b wall source", opened ? "GREEN" : "RED", `proof panel text after tapping dna.fi=${opened} (check walk-out/2-wall-proof.png: a label click may not hit the dot)`);
});

await step("3 protect", async () => {
  const p = judge1.page;
  const seen = (await getState()).events.filter((e) => e.type === "mustkeep.applied").length;
  await p.getByRole("button", { name: /60 GB EU/i }).first().click();
  await p.waitForTimeout(1500);
  await p.getByRole("button", { name: /No contract/i }).first().click();
  await p.waitForTimeout(2500);
  const now = (await getState()).events.filter((e) => e.type === "mustkeep.applied");
  const t = await text(p);
  report("3 must-keeps", now.length > seen && /45 GB|Every cheaper offer|keeps what you need|dropped/i.test(t) ? "GREEN" : "RED", now.at(-1)?.text ?? "no mustkeep.applied event");
  await p.screenshot({ path: `${OUT}/3-mustkeep.png`, fullPage: true });
});

await step("4 pay", async () => {
  const p = judge1.page;
  const co = await openCheckout(phoneCtx, p, /Buy proof pack/i);
  if (/creem\.io/.test(co.url())) {
    await co.waitForTimeout(3000);
    await shot(co, "4-creem");
    report("4 pay", "MANUAL", `CREEM checkout opened (${new URL(co.url()).origin}${co === p ? ", same tab" : ", new tab"}). A person pays with the test card and checks the return page, signature line, Send button.`);
    return;
  }
  mockPay = true;
  await co.getByRole("button", { name: "Pay" }).click();
  const paid = await waitText(co, /Send it to .* now/i, 25000);
  const ev = (await getState()).events.filter((e) => e.type === "pack.paid").at(-1);
  report("4 pay (mock CREEM)", paid && ev ? "GREEN" : "RED", `pack open=${paid}, signatureVerified=${ev?.creem?.signatureVerified}`);
  await co.screenshot({ path: `${OUT}/4-pack.png`, fullPage: true });
  if (paid) {
    await co.evaluate(() => {
      const a = [...document.querySelectorAll("a")].find((x) => /Send it to/i.test(x.textContent || ""));
      a?.removeAttribute("href");
      a?.click();
    });
    await co.waitForTimeout(1500);
  }
});

await step("5 win and 6 pass on", async () => {
  if (!mockPay) {
    report("5 win", "MANUAL", "needs a paid pack and the admin token: post the offer at /presenter, watch the claw once, reload the wall (no replay)");
    report("6 pass on", "MANUAL", "second phone, same plan: gold gift, Redeem €0, Send, wall counter 'Proof paid forward 1'");
    return;
  }
  const before = await getState();
  const r = await fetch(`${API}/api/wins`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ roomId: ROOM, planKey: PLAN, participantId: judge1.pid, label: "Judge 1 (demo offer)", text: "DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan.", receivedAt: new Date().toISOString() }),
  });
  const body = await r.json();
  await wall.waitForTimeout(2000);
  await shot(wall, "5-claw");
  await wall.waitForTimeout(3000);
  await shot(wall, "5-after");
  const after = await getState();
  report("5 win", body.win?.verified && after.counters.clawedBackCents > before.counters.clawedBackCents ? "GREEN" : "RED", `HTTP ${r.status}, verified=${body.win?.verified}, clawed back ${before.counters.clawedBackCents} -> ${after.counters.clawedBackCents}`);
  const j2 = await join(phoneCtx, "judge2");
  const gift = await waitText(j2.page, /Redeem/i, 8000);
  await shot(j2.page, "6-gift");
  if (!gift) return report("6 pass on", "RED", "no gift on the second phone");
  const co = await openCheckout(phoneCtx, j2.page, /Redeem/i);
  if (!/\/pack/.test(co.url())) await co.getByRole("button", { name: "Pay" }).click();
  const open = await waitText(co, /Send it to .* now/i, 25000);
  if (open) {
    await co.evaluate(() => {
      const a = [...document.querySelectorAll("a")].find((x) => /Send it to/i.test(x.textContent || ""));
      a?.removeAttribute("href");
      a?.click();
    });
  }
  const counted = await waitText(wall, /Proof paid forward\s*[1-9]/i, 8000);
  report("6 pass on", open && counted ? "GREEN" : "RED", `free pack open=${open}, wall paid-forward counter up=${counted}`);
});

// "Any product" (POST /api/deals, page /deals): QUERY overrides the product searched.
await step("7 deals", async () => {
  const query = process.env.QUERY || "Sony WH-1000XM5";
  const t = Date.now();
  const r = await fetch(`${API}/api/deals`, { method: "POST", headers: { "content-type": "application/json", origin: new URL(BASE).origin }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(30000) }).catch((e) => ({ status: e.message }));
  const body = r.ok ? await r.json() : null;
  const shaped = Array.isArray(body?.offers) && body.offers.every((o) => o.shop && o.url && Number.isInteger(o.priceCents) && o.quote && o.readAt && ["LIVE", "REPLAY"].includes(o.mode));
  const best = !body?.offers?.length || Boolean(body.offers[body.best?.index]);
  report("7a deals API", shaped && best && body.offers.length ? "GREEN" : "RED", body ? `${body.offers?.length} offers in ${((Date.now() - t) / 1000).toFixed(1)}s, shape ok=${shaped}, best ok=${best}` : `HTTP ${r.status}`);
  const p = await phoneCtx.newPage();
  watch(p, "deals");
  await p.goto(`${BASE}/deals`, { waitUntil: "domcontentloaded" });
  await p.getByRole("textbox").first().fill(query, { timeout: 8000 });
  await p.getByRole("button", { name: /Find the best price/i }).click({ timeout: 8000 });
  const shown = await waitText(p, /Best deal/i, 35000);
  const chips = /(LIVE \d|REPLAY)/.test(await text(p));
  await p.screenshot({ path: `${OUT}/7-deals.png`, fullPage: true });
  report("7b deals page", shown && chips && (await overflowX(p)) <= 1 ? "GREEN" : "RED", `best deal shown=${shown}, LIVE/REPLAY chip=${chips}`);
  await p.close();
});

await step("x unknown room", async () => {
  const p = await phoneCtx.newPage();
  await p.goto(`${BASE}/wall/nope`, { waitUntil: "domcontentloaded" });
  const ok = await waitText(p, /doesn.t exist|not found|404|unknown/i, 8000);
  report("x unknown room", ok ? "GREEN" : "RED", (await text(p)).slice(0, 120));
  await p.close();
});

await step("x plans fail", async () => {
  const p = await phoneCtx.newPage();
  await p.route(/\/api\/plans/, (r) => r.abort());
  await p.goto(`${BASE}/join?room=${ROOM}`, { waitUntil: "domcontentloaded" });
  const ok = await waitText(p, /didn.t load|Retry|typical/i, 8000);
  const server = !CROSS && !(await p.getByText(/Retry/i).count());
  report("x plans fail", ok ? "GREEN" : "RED", server ? "page renders (plan list may be server-rendered here)" : (await text(p)).slice(0, 140));
  await p.close();
});

await step("x wall offline", async () => {
  await wall.route(/\/state/, (r) => r.abort());
  const lost = await waitText(wall, /Lost the room|Retrying|offline|reconnect/i, 12000);
  const kept = /Loyalty tax/i.test(await text(wall));
  await shot(wall, "x-offline");
  await wall.unroute(/\/state/);
  report("x wall offline", lost && kept ? "GREEN" : "RED", `says it lost the room=${lost}, keeps last state=${kept}`);
});

await step("x layout", async () => {
  const bad = [];
  for (const [w, h] of [[1920, 1080], [1280, 720]]) {
    await wall.setViewportSize({ width: w, height: h });
    await wall.waitForTimeout(1500);
    const over = await wall.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]);
    if (over[0] > 1 || over[1] > 1) bad.push(`wall ${w}x${h} scrolls ${over}`);
    await shot(wall, `x-wall-${w}`);
  }
  for (const w of [360, 430]) {
    await judge1.page.setViewportSize({ width: w, height: 800 });
    for (const path of [`/join?room=${ROOM}`, `/p/${judge1.pid}`]) {
      await judge1.page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
      await judge1.page.waitForTimeout(2500);
      const o = await overflowX(judge1.page);
      if (o > 1) bad.push(`${path.split("?")[0]} at ${w} overflows by ${o}px`);
    }
  }
  report("x layout", bad.length ? "RED" : "GREEN", bad.join("; ") || "no scroll on the wall at 1920/1280, no sideways scroll on the phone at 360/430");
});

await browser.close();

// The aborted requests above log their own network errors; only CORS and page crashes decide this check.
const serious = [...errors].filter((e) => /CORS|Access-Control|is not a function|undefined|Cannot read/i.test(e));
report("x console", serious.length ? "RED" : "GREEN", serious.slice(0, 5).join(" | ") || `no CORS errors or crashes (${errors.size} other console lines)`);

const table = results.map((r) => `| ${r.id} | ${r.status} | ${r.note.replace(/\|/g, "/")} |`).join("\n");
fs.writeFileSync(`${OUT}/walk-result.md`, `Frontend ${BASE}\nBackend ${API}\nRoom ${ROOM}, ${new Date().toISOString()}\n\n| Check | Result | Detail |\n|---|---|---|\n${table}\n`);
fs.writeFileSync(`${OUT}/console.txt`, [...errors].join("\n"));
process.exit(results.some((r) => r.status === "RED") ? 1 : 0);

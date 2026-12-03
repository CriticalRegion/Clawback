/**
 * CREEM sandbox checks for Clawback (docs/BUILD.md "Test first", docs/CREEM-TESTS.md).
 * Run: npx tsx scripts/creem-sandbox.ts
 *
 * - reads .env.local (CREEM_API_KEY, CREEM_STORE_ID, CREEM_PRODUCT_ID, CREEM_WEBHOOK_SECRET)
 * - if there is no key: POST /v1/sandboxes (no signup) and appends the key to .env.local
 * - creates (upserts by external_id) the EUR one-time "Clawback proof pack" product
 * - runs checks 1-4 (+ webhook secret + signature self-test) and prints PASS / FAIL / NEEDS-HUMAN
 * Secrets are never printed: every output line goes through redact().
 */
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createHmac, timingSafeEqual } from "node:crypto";
import { resolve } from "node:path";

const BASE = "https://test-api.creem.io/v1";
const UA = "clawback-hackathon/1.0";
const ENV_PATH = resolve(process.cwd(), ".env.local");

// ---------- env ----------
function loadEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(ENV_PATH)) return out;
  for (const line of readFileSync(ENV_PATH, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}
function appendEnv(k: string, v: string) {
  const prefix = existsSync(ENV_PATH) && !readFileSync(ENV_PATH, "utf8").endsWith("\n") ? "\n" : "";
  appendFileSync(ENV_PATH, `${prefix}${k}=${v}\n`);
}

const secrets = new Set<string>();
function redact(s: string): string {
  let r = s;
  for (const x of secrets) if (x) r = r.split(x).join("***");
  return r.replace(/creem_(test_|claim_)[A-Za-z0-9_-]+/g, "creem_$1***");
}
const log = (...a: unknown[]) => console.log(redact(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x, null, 2))).join(" ")));

// ---------- http ----------
let apiKey = "";
async function api(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "x-api-key": apiKey, "User-Agent": UA, "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* keep text */ }
  return { status: res.status, json, text };
}
const pick = (o: any, keys: string[]) => Object.fromEntries(keys.filter((k) => o && k in o).map((k) => [k, o[k]]));

type Verdict = "PASS" | "FAIL" | "NEEDS-HUMAN";
const results: { check: string; verdict: Verdict; note: string }[] = [];
const verdict = (check: string, v: Verdict, note: string) => { results.push({ check, verdict: v, note }); log(`\n=> ${check}: ${v}. ${note}`); };

// ---------- main ----------
async function main() {
  const env = loadEnv();
  apiKey = env.CREEM_API_KEY ?? "";
  if (apiKey) secrets.add(apiKey);
  if (env.CREEM_WEBHOOK_SECRET) secrets.add(env.CREEM_WEBHOOK_SECRET);

  // 0. key
  if (!apiKey) {
    const r = await fetch(`${BASE}/sandboxes`, { method: "POST", headers: { "User-Agent": UA } });
    const j: any = await r.json().catch(() => null);
    log("POST /sandboxes ->", r.status, j ? `keys: ${Object.keys(j).join(", ")}; expiresAt ${j.expiresAt}` : "no json");
    if (!r.ok || !j?.apiKey) throw new Error("sandbox creation failed");
    apiKey = j.apiKey; secrets.add(apiKey); secrets.add(j.claimToken ?? "");
    appendEnv("CREEM_API_KEY", j.apiKey);
    if (j.storeId) appendEnv("CREEM_STORE_ID", j.storeId);
    // claim token is a secret that lets a human keep the store (7 days); gitignored file only
    if (j.claimToken) appendEnv("CREEM_CLAIM_TOKEN", j.claimToken);
    log(`sandbox store ${j.storeId} created; key + claim token appended to .env.local (not printed)`);
  } else {
    log("using CREEM_API_KEY from .env.local (not printed); test key:", apiKey.startsWith("creem_test_"));
  }

  // 0b. product (upsert by external_id so reruns reuse it)
  const prod = await api("POST", "/products", {
    external_id: "clawback-proof-pack",
    name: "Clawback proof pack",
    description: "Dated evidence, must-keep protection and a send-ready request for the cheaper plan your operator sells to new customers.",
    price: 1440,
    currency: "EUR",
    billing_type: "onetime",
    tax_category: "digital-goods-service",
    tax_mode: "inclusive",
  });
  log("\nPOST /products ->", prod.status, pick(prod.json, ["id", "name", "price", "currency", "billing_type", "tax_mode", "status", "mode", "external_id"]), prod.json?.write_result ?? "");
  if (prod.status >= 300 || !prod.json?.id) { log(prod.text); throw new Error("product create failed"); }
  const productId: string = prod.json.id;
  if (env.CREEM_PRODUCT_ID !== productId) { appendEnv("CREEM_PRODUCT_ID", productId); log("CREEM_PRODUCT_ID appended to .env.local"); }

  // ---- Check 1: checkout with custom_price 1440 + request_id
  log("\n=== CHECK 1: checkout with custom_price (EUR 14.40) + request_id");
  const reqId = `pack:test-${Date.now()}`;
  const c1 = await api("POST", "/checkouts", { product_id: productId, request_id: reqId, custom_price: 1440, success_url: "http://localhost:3000/p/test" });
  log("POST /checkouts ->", c1.status, pick(c1.json, ["id", "status", "mode", "request_id", "custom_price", "checkout_url"]));
  const ok1 = c1.status === 200 && !!c1.json?.checkout_url && c1.json?.request_id === reqId && c1.json?.custom_price === 1440;
  verdict("1 checkout custom_price+request_id", ok1 ? "PASS" : "FAIL", ok1 ? `url + request_id echoed + custom_price 1440 (product currency ${prod.json.currency})` : c1.text.slice(0, 300));
  const lo = await api("POST", "/checkouts", { product_id: productId, request_id: "floor-test", custom_price: 50 });
  log("floor probe custom_price 50 ->", lo.status, lo.json?.message ?? lo.text.slice(0, 200));
  // distinct from the product's base price (1440) so a human can see custom_price win on the hosted page
  const c1b = await api("POST", "/checkouts", { product_id: productId, request_id: `pack:diff-${Date.now()}`, custom_price: 1234, success_url: "http://localhost:3000/p/test" });
  log("POST /checkouts custom_price 1234 ->", c1b.status, "pay this one (H1), it must show EUR 12.34:", c1b.json?.checkout_url ?? "-");
  const g1 = c1.json?.id ? await api("GET", `/checkouts?checkout_id=${c1.json.id}`) : null;
  if (g1) log("GET /checkouts?checkout_id ->", g1.status, pick(g1.json, ["id", "status", "request_id", "custom_price"]));

  // ---- Check 2: 100%-off single-use discount + checkout with it
  log("\n=== CHECK 2: 100%-off single-use discount, EUR 0 checkout");
  const code = `FWD${Date.now().toString(36).toUpperCase()}`;
  const expiry = new Date(Date.now() + 30 * 86400_000).toISOString();
  const d = await api("POST", "/discounts", {
    external_id: `forward:test-${Date.now()}`,
    name: "Clawback pay-forward (test)",
    code,
    type: "percentage",
    percentage: 100,
    duration: "once",
    max_redemptions: 1,
    expiry_date: expiry,
    applies_to_products: [productId],
  });
  log("POST /discounts ->", d.status, pick(d.json, ["id", "code", "status", "type", "percentage", "duration", "max_redemptions", "expiry_date", "applies_to_products", "redeem_count", "external_id", "mode", "write_result"]));
  const dOk = d.status === 200 && !!d.json?.id;
  let free: any = null;
  if (dOk) {
    // a) discount only (product price 14.40), b) custom_price 1440 + discount (our real call shape)
    const a = await api("POST", "/checkouts", { product_id: productId, request_id: `gift:a-${Date.now()}`, discount_code: code, success_url: "http://localhost:3000/p/test" });
    log("POST /checkouts {discount_code} ->", a.status, pick(a.json, ["id", "status", "request_id", "checkout_url", "discount", "order"]) , a.status >= 300 ? a.text.slice(0, 300) : "");
    const b = await api("POST", "/checkouts", { product_id: productId, request_id: `gift:b-${Date.now()}`, custom_price: 1440, discount_code: code, success_url: "http://localhost:3000/p/test" });
    log("POST /checkouts {custom_price + discount_code} ->", b.status, pick(b.json, ["id", "status", "request_id", "custom_price", "checkout_url", "discount"]), b.status >= 300 ? b.text.slice(0, 300) : "");
    free = a.status === 200 ? a : b;
    const aOk = a.status === 200 && !!a.json?.checkout_url;
    const bOk = b.status === 200 && !!b.json?.checkout_url;
    verdict("2 100%-off discount + checkout",
      dOk && (aOk || bOk) ? "PASS" : "FAIL",
      `discount ${d.status}; checkout(discount only) ${a.status}, checkout(custom_price+discount) ${b.status}. Creation of the checkout is accepted; whether the hosted page really charges EUR 0 (and completes without a card) can only be seen by opening the URL: see NEEDS-HUMAN H2.`);
    verdict("2h EUR 0 order completes", "NEEDS-HUMAN", "open the discount checkout URL, confirm total 0.00 and that it completes");
    log("redeem URL (discount only):", a.json?.checkout_url ?? "-");
    log("redeem URL (custom_price+discount):", b.json?.checkout_url ?? "-");
  } else {
    verdict("2 100%-off discount + checkout", "FAIL", d.text.slice(0, 300));
    // fallback probe: 99% so we know what CREEM accepts
    const d99 = await api("POST", "/discounts", { name: "probe 99", type: "percentage", percentage: 99, duration: "once", max_redemptions: 1, applies_to_products: [productId] });
    log("fallback probe 99% ->", d99.status, d99.text.slice(0, 200));
  }

  // ---- Check 3: redeem_count
  log("\n=== CHECK 3: read redeem_count back");
  if (dOk) {
    const byId = await api("GET", `/discounts?discount_id=${d.json.id}`);
    log("GET /discounts?discount_id ->", byId.status, pick(byId.json, ["id", "code", "status", "percentage", "max_redemptions", "redeem_count", "expiry_date", "applies_to_products", "external_id"]));
    const byCode = await api("GET", `/discounts?discount_code=${code}`);
    log("GET /discounts?discount_code ->", byCode.status, pick(byCode.json, ["id", "redeem_count"]));
    const has = byId.status === 200 && typeof byId.json?.redeem_count === "number";
    verdict("3 redeem_count readable", has ? "PASS" : "FAIL", has ? `redeem_count=${byId.json.redeem_count} before any redemption (field name confirmed)` : byId.text.slice(0, 300));
    verdict("3h redeem_count goes 0 -> 1 after a paid/free redemption", "NEEDS-HUMAN", "complete the discount checkout in a browser, then GET /discounts?discount_code=...");
  } else verdict("3 redeem_count readable", "FAIL", "no discount was created");

  // ---- Check 4: refund shape
  log("\n=== CHECK 4: refund endpoint shape");
  const tx = await api("GET", `/transactions/search?product_id=${productId}&page_size=5`);
  log("GET /transactions/search ->", tx.status, tx.json?.items ? `${tx.json.items.length} items` : (tx.text.slice(0, 160)));
  const txId: string | undefined = tx.json?.items?.[0]?.id;
  const rf = await api("POST", "/refunds", { transaction_id: txId ?? "tran_does_not_exist" });
  log("POST /refunds", txId ? "(real transaction)" : "(unknown transaction)", "->", rf.status, rf.text.slice(0, 300));
  verdict("4 refund", txId && rf.status === 200 ? "PASS" : "NEEDS-HUMAN",
    txId ? `refund status ${rf.json?.status}` : `no completed payment exists headlessly (endpoint reachable: ${rf.status}); documented shape POST /v1/refunds {transaction_id:"tran_..."} -> {status: pending|requiresAction|succeeded|failed|canceled}. A human must pay once with 4111 1111 1111 1111, then rerun.`);

  // ---- Check 5 (extra): webhook secret + signature recipe self-test
  log("\n=== CHECK 5: webhook endpoint + signature recipe");
  let secret = env.CREEM_WEBHOOK_SECRET ?? "";
  if (!secret) {
    const base = env.NEXT_PUBLIC_BASE_URL && env.NEXT_PUBLIC_BASE_URL.startsWith("https://") ? env.NEXT_PUBLIC_BASE_URL : "https://example.com";
    const w = await api("POST", "/webhooks", { url: `${base}/api/creem/webhook`, name: "clawback (placeholder URL: PATCH it to the real tunnel/Vercel URL)", events: ["checkout.completed", "refund.created"] });
    log("POST /webhooks ->", w.status, pick(w.json, ["id", "url", "status", "events", "mode"]), "keys:", w.json ? Object.keys(w.json).join(",") : w.text.slice(0, 200));
    if (w.status === 200 && w.json?.secret) {
      secret = w.json.secret; secrets.add(secret);
      appendEnv("CREEM_WEBHOOK_SECRET", secret);
      appendEnv("CREEM_WEBHOOK_ID", w.json.id);
      log("webhook secret appended to .env.local as CREEM_WEBHOOK_SECRET (not printed)");
    }
  }
  if (secret) {
    const raw = JSON.stringify({ id: "evt_selftest", eventType: "checkout.completed", created_at: 1, object: { request_id: "x" } });
    const sig = createHmac("sha256", secret).update(raw).digest("hex");
    const ok = verifyCreemSignature(raw, sig, secret) && !verifyCreemSignature(raw + " ", sig, secret);
    verdict("5 webhook secret + HMAC recipe self-test", ok ? "PASS" : "FAIL", "HMAC-SHA256 hex over the raw body, header creem-signature (recipe from docs; real delivery needs a public URL: NEEDS-HUMAN H3)");
  } else verdict("5 webhook secret", "FAIL", "no secret available");

  log("\n===== SUMMARY =====");
  for (const r of results) log(`${r.verdict.padEnd(12)} ${r.check}`);
}

/** Verify a CREEM webhook: HMAC-SHA256(secret, rawBody) hex === creem-signature header. Use the RAW body string. */
export function verifyCreemSignature(rawBody: string, signatureHeader: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}

main().catch((e) => { console.error(redact(String(e?.stack ?? e))); process.exit(1); });

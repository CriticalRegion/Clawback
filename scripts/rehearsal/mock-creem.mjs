// Local stand-in for the CREEM test API, for rehearsing demo steps 3-5 without real keys.
// Endpoints our code uses: POST /checkouts, GET /checkouts?checkout_id=, POST /discounts, GET /discounts?discount_id=.
// GET /pay/:id is the "hosted checkout": a Pay button that completes the checkout, sends a signed
// checkout.completed webhook (hex HMAC-SHA256 of the raw body) to WEBHOOK_URL, then redirects to success_url.
// MOCK_NO_WEBHOOK=1 skips the webhook so the app's 10 s poll fallback is exercised.
import http from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 3099);
const SECRET = process.env.CREEM_WEBHOOK_SECRET || "whsec_mock";
const WEBHOOK_URL = process.env.WEBHOOK_URL || "http://127.0.0.1:3011/api/creem/webhook";
const NO_WEBHOOK = process.env.MOCK_NO_WEBHOOK === "1";

const checkouts = new Map();
const discounts = new Map();
const id = (p) => `${p}_${crypto.randomBytes(6).toString("hex")}`;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((r) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => r(b));
  });
}

async function sendWebhook(co) {
  const d = co.discount_code ? [...discounts.values()].find((x) => x.code === co.discount_code.toUpperCase()) : null;
  const body = JSON.stringify({
    id: id("evt"),
    eventType: "checkout.completed",
    created_at: Date.now(),
    object: { ...co, discount: d ? { id: d.id, code: d.code } : null },
  });
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("hex");
  const r = await fetch(WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json", "creem-signature": sig }, body }).catch((e) => ({ status: `ERR ${e.message}` }));
  log("webhook", co.id, co.request_id, "->", r.status);
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const path = url.pathname.replace(/^\/v1/, "");
    if (!path.startsWith("/pay/") && !req.headers["x-api-key"]) return json(res, 401, { error: "x-api-key missing" });

    if (req.method === "POST" && path === "/checkouts") {
      const b = JSON.parse((await readBody(req)) || "{}");
      if (!b.product_id || !b.request_id || !b.success_url) return json(res, 400, { error: "product_id, request_id, success_url required" });
      if (b.custom_price !== undefined && (b.custom_price < 100 || !Number.isInteger(b.custom_price))) return json(res, 400, { error: "custom_price must be an integer >= 100" });
      if (b.discount_code) {
        const d = [...discounts.values()].find((x) => x.code === String(b.discount_code).toUpperCase());
        if (!d || d.redeem_count >= d.max_redemptions) return json(res, 400, { error: "discount not usable" });
      }
      const co = { id: id("ch"), status: "pending", mode: "test", request_id: b.request_id, custom_price: b.custom_price, discount_code: b.discount_code, success_url: b.success_url, metadata: b.metadata ?? null, order: null };
      co.checkout_url = `http://127.0.0.1:${PORT}/pay/${co.id}`;
      checkouts.set(co.id, co);
      log("checkout created", co.id, co.request_id, co.custom_price ?? `code ${co.discount_code}`);
      return json(res, 200, co);
    }
    if (req.method === "GET" && path === "/checkouts") {
      const co = checkouts.get(url.searchParams.get("checkout_id"));
      return co ? json(res, 200, co) : json(res, 404, { error: "not found" });
    }
    if (req.method === "POST" && path === "/discounts") {
      const b = JSON.parse((await readBody(req)) || "{}");
      const existing = [...discounts.values()].find((x) => x.external_id && x.external_id === b.external_id);
      if (existing) return json(res, 200, existing);
      const d = { id: id("dis"), code: String(b.code).toUpperCase(), status: "active", percentage: b.percentage, max_redemptions: b.max_redemptions, redeem_count: 0, expiry_date: b.expiry_date, external_id: b.external_id };
      discounts.set(d.id, d);
      log("discount minted", d.id, d.code);
      return json(res, 200, d);
    }
    if (req.method === "GET" && path === "/discounts") {
      const d = discounts.get(url.searchParams.get("discount_id"));
      return d ? json(res, 200, d) : json(res, 404, { error: "not found" });
    }
    if (path.startsWith("/pay/")) {
      const co = checkouts.get(path.slice(5));
      if (!co) return json(res, 404, { error: "no checkout" });
      if (req.method === "POST") {
        co.status = "completed";
        const amount = co.discount_code ? 0 : co.custom_price;
        co.order = { id: id("ord"), amount, amount_paid: amount, currency: "EUR", status: "paid", transaction: id("tran") };
        if (co.discount_code) {
          const d = [...discounts.values()].find((x) => x.code === co.discount_code.toUpperCase());
          if (d) d.redeem_count += 1;
        }
        log("paid", co.id, amount);
        if (!NO_WEBHOOK) await sendWebhook(co);
        res.writeHead(303, { location: co.success_url.replace("://localhost", "://127.0.0.1") });
        return res.end();
      }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(`<!doctype html><title>MOCK CREEM checkout</title><body style="font:20px system-ui;padding:24px"><p>MOCK CREEM test checkout ${co.id}</p><p>${co.discount_code ? `Code ${co.discount_code}: €0.00` : `€${(co.custom_price / 100).toFixed(2)}`}</p><form method="post"><button>Pay</button></form></body>`);
    }
    json(res, 404, { error: `no route ${req.method} ${path}` });
  })
  .listen(PORT, "127.0.0.1", () => log(`mock CREEM on :${PORT}, webhook -> ${NO_WEBHOOK ? "OFF" : WEBHOOK_URL}`));

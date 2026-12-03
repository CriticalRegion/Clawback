# CREEM sandbox checks (t1-creem-sandbox)

Run on 2026-12-03 with `npx tsx scripts/creem-sandbox.ts` against the **test** API. Re-runnable: the product is upserted by `external_id`, each run mints a fresh discount. No key, claim token or webhook secret appears here or in the script output (redacted); they live in `.env.local` only.

Sources read: docs.creem.io (`/llms.txt`, `/getting-started/test-mode.md`, `/code/webhooks.md`, `/api-reference/endpoint/{create-checkout,create-product,create-discount-code,get-discount-code,refund-payment,create-webhook}.md`) and creem.io/SKILL.md. Every field name below was also exercised against the live sandbox, except where marked NEEDS-HUMAN.

## Confirmed facts

| Thing | Value |
|---|---|
| Test base URL | `https://test-api.creem.io/v1` (prod `https://api.creem.io/v1`; keys are not interchangeable) |
| Auth header | `x-api-key: creem_test_...` (bad/missing key: 401/403) |
| Sandbox | `POST /v1/sandboxes`, no key, send a `User-Agent`. 201 -> `{apiKey, storeId, claimToken, claimUrl, expiresAt}`. **Expires 7 days after creation (this one: 2026-12-10)**; claim at https://creem.io/claim with the token (`CREEM_CLAIM_TOKEN` in `.env.local`) to keep it |
| Test card | `4111 1111 1111 1111`, any future expiry, any CVC, any billing info (declined `4507 9900 0000 0028`, insufficient funds `...0010`, bad CVC `...0044`) |
| Currency | `EUR` and `USD` only. Product `price` must be `0` or `>= 100`; checkout `custom_price` must be `100..99999999` (error: `custom_price must not be less than 100`) -> **EUR 1.00 floor, matches our `max(100, ...)`** |
| Amounts | integer cents everywhere |
| Responses | snake_case (`checkout_url`, `request_id`, `custom_price`, `redeem_count`); the SDK is camelCase |

Store `sto_3Y0V4Z6Q9YHPju3UbqoUQx` (test). **Product id for `.env.local`: `CREEM_PRODUCT_ID=prod_1dwwcZJAJqBAd2VgtBOQSx`** ("Clawback proof pack", EUR 14.40 base, one-time, tax-inclusive; already appended by the script, together with `CREEM_API_KEY`, `CREEM_STORE_ID`, `CREEM_CLAIM_TOKEN`, `CREEM_WEBHOOK_SECRET`, `CREEM_WEBHOOK_ID`).

## Results

| # | Check | Result |
|---|---|---|
| 1 | Checkout with `custom_price` 1440 (EUR 14.40) + `request_id` | **PASS** |
| 2 | 100%-off single-use discount; checkout created with its code | **PASS** (creation); **NEEDS-HUMAN** (EUR 0 page really completes) |
| 3 | `redeem_count` readable on the discount | **PASS** (field exists, 0); **NEEDS-HUMAN** (goes 0 -> 1 after redeeming) |
| 4 | Refund | **NEEDS-HUMAN** (needs a completed payment); request shape recorded, endpoint reachable |
| 5 | Webhook secret + signature recipe (extra) | **PASS** (self-test); **NEEDS-HUMAN** (real delivery) |

### 1. custom_price + request_id: PASS
```
POST /checkouts {product_id, request_id:"pack:test-...", custom_price:1440, success_url}
-> 200 {"id":"ch_4e5Z3mvfRSLE0Jcd2F8vCS","status":"pending","mode":"test",
        "request_id":"pack:test-1796294094284","custom_price":1440,
        "checkout_url":"https://creem.io/test/checkout/prod_1dwwcZJAJqBAd2VgtBOQSx/ch_4e5Z3mvfRSLE0Jcd2F8vCS"}
GET /checkouts?checkout_id=ch_...  -> 200, same id/status/request_id/custom_price
POST /checkouts {custom_price:50}  -> 400 ["custom_price must not be less than 100"]
```
`custom_price` is accepted for a EUR one-time product and echoed back; `request_id` is echoed back and also arrives in the webhook (`object.request_id`), so use our pack id as `request_id` to match the payment. `custom_price` is **per unit** and one-time products only. Keep `units` unset (=1). The `request_id` format `pack:<id>` worked (any string).

### 2. 100%-off discount + EUR 0 checkout: PASS (API), NEEDS-HUMAN (hosted page)
```
POST /discounts {external_id:"forward:test-...", name, code:"FWDMX7F4I1U", type:"percentage",
                 percentage:100, duration:"once", max_redemptions:1,
                 expiry_date:"<+30d ISO>", applies_to_products:["prod_1dww..."]}
-> 200 {"id":"dis_2IHQyR7rW1mwVioOkMkSoj","code":"FWDMX7F4I1U","status":"active","type":"percentage",
        "percentage":100,"duration":"once","max_redemptions":1,"expiry_date":"2027-01-02T10:34:54.690Z",
        "applies_to_products":["prod_1dww..."],"redeem_count":0,"external_id":"forward:test-...",
        "write_result":{"result":"created"}}
POST /checkouts {product_id, request_id:"gift:a-...", discount_code:"FWDMX7F4I1U"}
-> 200 {"id":"ch_pUsuQJrCQQoKygy5inwQD","status":"pending","checkout_url":"https://creem.io/test/checkout/prod_1dww.../ch_pUsuQJrCQQoKygy5inwQD"}
POST /checkouts {..., custom_price:1440, discount_code:"FWDMX7F4I1U"}   (our real call shape)
-> 200 {"id":"ch_7VnHHYLGwkiVG9H8mJMdRG","status":"pending","custom_price":1440,"checkout_url":"..."}
```
- A 100% discount is accepted (no cap below 100), and `max_redemptions: 1`, `expiry_date`, `applies_to_products`, `external_id` (charset: letters, digits, `_ - . :`, so `forward:<win-id>` is fine) are all stored.
- The code is stored **upper-cased**; if you omit `code` CREEM generates one. Pass the code to checkout as **`discount_code`** (not the discount id).
- `external_id` makes `POST /discounts` an upsert: retrying a mint for the same win does not create a second discount. Use it as the idempotency key.
- A discount can't change type/percentage once redeemed (409 `discount_redeemed`); irrelevant for us.
- The checkout response shows `discount` only after the code is applied on the hosted page; the **total shown there is not visible headlessly**. That is H2 below.

### 3. redeem_count: PASS (field), NEEDS-HUMAN (increment)
```
GET /discounts?discount_id=dis_...   -> 200 {..., "max_redemptions":1, "redeem_count":0, "status":"active", ...}
GET /discounts?discount_code=FWD...  -> 200 {..., "redeem_count":0}
```
Query params are `discount_id` OR `discount_code`. `redeem_count` is a number, 0 at creation. Whether it moves to 1 after a EUR 0 redemption, and how fast, is not provable without a human completing the checkout.

### 4. Refund: NEEDS-HUMAN
No completed payment exists (`GET /transactions/search?product_id=...&page_size=5` -> 200, 0 items; note the pagination params are `page_number`/`page_size`, `limit` is rejected with 400). With a bogus id the endpoint answers `404 {"message":["Transaction not found"]}`, so route and body are right.
```
POST /v1/refunds  {"transaction_id":"tran_..."}      (full refund only; no amount field)
-> 200 {"status":"succeeded"}   // enum: pending | requiresAction | succeeded | failed | canceled
```
`transaction_id` = `order.transaction` in the `checkout.completed` payload (e.g. `tran_5yMaWz...`), also listed by `GET /v1/transactions/search`. A `refund.created` webhook follows. The script refunds the newest transaction of the product when one exists, so after H1 simply rerun it.

### 5. Webhook signature
- Header: **`creem-signature`**. Algorithm: **HMAC-SHA256, key = webhook secret, message = the raw request body, hex digest**. Compare timing-safe against the header. Verify against the raw string (`await req.text()`), not re-serialised JSON.
- Secret: `POST /v1/webhooks {url, name, events}` returns `secret` once (also `GET /v1/webhooks/{id}/secret`). I created `wh_test_7ZUPS8ED9UcWYvVcaZebLq` for events `checkout.completed`, `refund.created`; secret is in `.env.local` as `CREEM_WEBHOOK_SECRET`. **Its URL is a placeholder (`https://example.com/api/creem/webhook`): `PATCH /v1/webhooks/wh_test_...` with `{url}` once we have a tunnel/Vercel URL.** Empty `events` = every event.
- Payload (`checkout.completed`): `{id:"evt_...", eventType:"checkout.completed", created_at: <ms>, object:{id:"ch_...", request_id, order:{id, amount, amount_paid, currency, status:"paid", transaction:"tran_..."}, product, customer, discount?, metadata}}`. Dedupe on the event `id` (same event can arrive more than once; retries at 30 s, 5 min, 30 min, 6 h; respond 200 fast).
- Local dev: `creem listen --forward-to http://localhost:3000/api/creem/webhook` (CLI) forwards real signed events with no tunnel and prints its own signing secret.

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyCreemSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody).digest("hex"));
  const got = Buffer.from(header);
  return expected.length === got.length && timingSafeEqual(expected, got);
}
// route: const raw = await req.text(); if (!verifyCreemSignature(raw, req.headers.get("creem-signature"), process.env.CREEM_WEBHOOK_SECRET!)) return new Response("bad signature", { status: 401 });
```
The script self-tests this recipe with the real secret (sign, verify, tamper -> reject): PASS. The SDK alternative is `verifyWebhookSignature(rawBody, headers, {secret})` from `creem/webhooks`.

## What a human must do (about 3 minutes)

Test mode, nothing is charged. Fresh URLs come from running the script (it prints "redeem URL" lines); the two from today's run are below and stay valid until the sandbox expires (2026-12-10) unless the checkout session itself times out; if a link says expired, rerun the script and use the new URLs.

- **H1: paid checkout (enables the refund check and the webhook payload).** Open `https://creem.io/test/checkout/prod_1dwwcZJAJqBAd2VgtBOQSx/ch_27L68tjDfLUg3MXWorarJn`. This session was created with `custom_price: 1234` while the product's base price is 1440, so the page must show **EUR 12.34** (proves custom_price overrides the price on the hosted page). Pay with `4111 1111 1111 1111`, any future date, any CVC. Then run `npx tsx scripts/creem-sandbox.ts` again: check 4 refunds that transaction and prints the refund `status`.
- **H2: EUR 0 redemption.** Open `https://creem.io/test/checkout/prod_1dwwcZJAJqBAd2VgtBOQSx/ch_pUsuQJrCQQoKygy5inwQD` (discount code applied from the checkout, total should read **0.00**). Record: (a) does the page show EUR 0.00 and a "complete"/pay button without asking for a card, (b) does it land on `success_url`. If the card form still insists on a card, enter 4111 1111 1111 1111 (nothing is charged) and note it. If the code is not pre-applied, type `FWDMX7F4I1U`.
- **H3: redeem_count + webhook.** After H2: `GET /v1/discounts?discount_code=FWDMX7F4I1U` (header `x-api-key`) -> `redeem_count` should be 1. Then try the same code on a second checkout: it should be refused (single use). For the webhook, point the placeholder webhook at our tunnel (PATCH above) or use `creem listen`, repeat H1, and confirm our route sees `creem-signature` and the signature verifies against `CREEM_WEBHOOK_SECRET`.
- Optional: claim the store at https://creem.io/claim (token in `.env.local` as `CREEM_CLAIM_TOKEN`) before 2026-12-10 so the product and keys survive past the 7 days. The hackathon demo needs a fresh enough sandbox, so claim it or recreate and rerun the script on the day.

## Recommendations

1. **Pay-forward price: EUR 0 via a 100%-off single-use discount, with a EUR 1 fallback.** The API accepts everything needed (100% percentage, `max_redemptions: 1`, +30 d expiry, product-scoped, `external_id` upsert) and creates the EUR 0 checkout. Build the happy path on it because "free for the next person" is the story and CREEM keeps the single-use rule for us. Gate the demo on H2: if the hosted page refuses to complete a 0.00 order, switch the redeem to **no discount + `custom_price: 100` (the EUR 1.00 floor)**. Note a 99% discount does *not* produce EUR 1 (14.40 -> 0.14, and `custom_price` cannot go below 100 anyway), so the fallback is the plain EUR 1 custom_price checkout, and the single-use rule then lives in our store (one redeemed-code flag per win).
2. **redeem_count source: our own webhook log is the source of truth; read CREEM's `redeem_count` as a cross-check, not as the wall number.** The wall needs the number within a second of the redeem, on every poll, with no extra API call or rate-limit risk, and it must still work in the EUR 1 fallback where there is no discount. Count `checkout.completed` events whose `request_id` starts with `gift:` (dedupe on event id). In addition `GET /v1/discounts?discount_id=...` once per redeem and show "CREEM confirms: 1 redeemed" on the pack screen if it matches (this is where the "CREEM counts redemptions" claim is true and live). Until H3 shows CREEM's counter moves on a EUR 0 order, say "counted from our webhook log" in the README rather than claiming CREEM's counter.

## Gotchas for the integrator
- Always send a `User-Agent` (default Python UAs get a 403; Node fetch is fine).
- Checkout GET is `GET /v1/checkouts?checkout_id=...` (query, not path); discount GET takes `discount_id` or `discount_code` (query).
- Error bodies are `{trace_id, status, error, message:[...], timestamp}`: log `trace_id`.
- Sandbox keys: `creem_test_` prefix; do not point a test key at `api.creem.io`.
- Idempotency: product/discount/webhook creates accept `external_id` (upsert); `Idempotency-Key` is deprecated for discounts.

## Results: H1-H3 (2026-12-03 ~12:45 UTC, test sandbox, run by @abhi)

Paid headless with Playwright 1.48.2 on CREEM's hosted test checkout (card form is a y.uno iframe `sdk-web-card.prod.y.uno/.../card-form.html`: `input[name=number|expirationDate|cvv]`, plus `input[name=cardHolderName]` on the page, then the submit button "Pay €…"). So the paid step needs no human, for tests and for a recorded run.

| Test | Result | Evidence |
|---|---|---|
| H1 paid checkout, custom_price | **PASS** | `ch_27L68tjDfLUg3MXWorarJn` showed **€12.34** (subtotal €10.28 + 20% VAT €2.06: custom_price is VAT-inclusive), paid with 4111…, redirected to `success_url` with `order_id=ord_6f3D2HvqBOQc65oH5EI1nA` and a `signature` param |
| H1 refund (check 4) | **PASS** | `GET /transactions/search` found the transaction; `POST /refunds` → 200 `{"status":"pending"}` |
| H2 EUR 0 redemption | **PASS** | `ch_35ZcIoFI2gtOZF17kEc1Ia`: code `FWDMX7JR828` pre-applied, "100% off", Total **FREE**, button "Pay €0.00"; after email+name it went straight to "Thanks for your order!" (order `ORD-1A23BEF8FB9C1369`), **no card form**, then to `success_url` |
| H3 redeem_count | **PASS** | `GET /discounts?discount_code=FWDMX7JR828` → `redeem_count: 1`, `max_redemptions: 1` (was 0 before) |

Not run: single-use refusal of a second redemption, and the webhook to a public URL (no tunnel/Vercel yet; locally the pack opens by the poll fallback).

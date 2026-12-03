# Deploying Clawback to Vercel

Vercel runs each API route as a serverless function: memory is not shared between invocations, and two requests can land on two instances. So the room state, packs, pay-forward redeem log and the "mark pack paid" lock live in Upstash Redis there. Locally (no Upstash variables) nothing changes: everything stays in one Node process's memory.

## 1. Environment variables (Vercel project, Settings, Environment Variables)

| Variable | What it is |
|---|---|
| `KEENABLE_API_KEY` | Live Keenable search/fetch (the cache replays without it). |
| `ANTHROPIC_API_KEY` | Claude reads the written offer / bill. Without it the scripted parse is used and labelled fake. |
| `CREEM_API_KEY` | CREEM sandbox key (`x-api-key`). |
| `CREEM_PRODUCT_ID` | The proof-pack product (`prod_...`). |
| `CREEM_WEBHOOK_SECRET` | Secret of the CREEM webhook (step 3); the `creem-signature` HMAC is checked against it. |
| `NEXT_PUBLIC_BASE_URL` | The public origin, e.g. `https://clawback.vercel.app` (no trailing slash). Used for CREEM's `success_url` and the wall's QR code. Set it before the build: `NEXT_PUBLIC_` values are inlined at build time. |
| `UPSTASH_REDIS_REST_URL` | From the Upstash database (step 2). |
| `UPSTASH_REDIS_REST_TOKEN` | From the Upstash database (step 2). |

Optional: `CREEM_API_BASE` (defaults to the test API `https://test-api.creem.io/v1`) and `CREEM_GIFT_FALLBACK`. Values are in `.env.local` on the dev machine; copy them in the Vercel dashboard, never into git.

## 2. Free Upstash Redis (Vercel Marketplace)

1. Vercel project, Storage tab (or Marketplace), pick **Upstash** then **Redis**, create a free database (any region near your functions, e.g. Frankfurt).
2. Connect it to the project. The integration injects the REST credentials. If it names them `KV_REST_API_URL` / `KV_REST_API_TOKEN`, add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` with the same values: those two names are what the code reads.
3. Redeploy. There is no schema or seed step: keys are created on first write under the `clawback:` prefix (`room:<id>`, `pack:<id>`, `redeem:<CODE>`, `lock:<key>`).
4. Reset the stage before going live with `POST /api/rooms/demo/reset` (clears the room's participants, wins, events and their packs in Redis).

Quick check after deploy: `curl https://<domain>/api/rooms/rehearsal/state`, then join twice and confirm the participant count survives (a memory-only deploy would flap between instances).

## 3. Point the CREEM webhook at the deployed URL

The sandbox webhook was created by `scripts/creem-sandbox.ts` with a placeholder URL (`https://example.com/api/creem/webhook`). Its id is `CREEM_WEBHOOK_ID` in `.env.local` (and its secret is already `CREEM_WEBHOOK_SECRET`). PATCH the URL once the Vercel domain exists:

```bash
set -a; . ./.env.local; set +a
curl -sS -X PATCH "https://test-api.creem.io/v1/webhooks/$CREEM_WEBHOOK_ID" \
  -H "x-api-key: $CREEM_API_KEY" -H "content-type: application/json" \
  -d '{"url":"https://<domain>/api/creem/webhook"}'
```

(If the PATCH is refused, `docs/CREEM-TESTS.md` lists the other route: delete and `POST /v1/webhooks` with `{url, name, events: ["checkout.completed","refund.created"]}`, then put the returned `secret` in `CREEM_WEBHOOK_SECRET`.) Do not echo the key or the secret in logs.

Test it: pay a pack with card `4111 1111 1111 1111`; the pack should flip to paid with "signature verified" within a second or two. If the webhook is slow, `GET /api/packs/:id` falls back to polling CREEM after 10 s.

## 4. What persists, and what is best effort per instance

- Durable in Redis: participants, wins, events (and their ids), packs, the pay-forward redeem log (`redeemCount`, `paidForwardCount`), and the lock that makes "mark pack paid" run once when the webhook and the poll race.
- Per instance only: the webhook event-id dedupe set and the CREEM poll rate limit. A replayed webhook that reaches another instance is still harmless: the pack is no longer `pending`, so nothing is marked or emitted twice.
- Writes to a room are a read-modify-write under a 3 s Redis lock (`SET NX PX`); the data is tiny, so this is plenty for a room of a few dozen phones.
- Verify the Redis path offline any time: `npm run smoke:store` (in-process fake Redis, no network).

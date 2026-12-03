# Clawback: architecture

Clawback shows a mobile customer what their operator charges new customers for the same plan, sells them the proof for 20% of that gap, and lets a win be passed on to the next person.

One Next.js app serves the phone screens, the wall and the API. Everything below was read from the code on 3 Dec 2026.

## Diagram

```mermaid
flowchart LR
  subgraph screens["Screens"]
    phone["Phone<br/>/join and /p/:id"]
    wall["Wall<br/>/wall/:roomId"]
  end

  subgraph server["Next.js server"]
    join["Join and gap<br/>/api/rooms/:roomId/join<br/>/api/join (saved prices)"]
    live["Live check<br/>/api/evidence/live"]
    pay["Pack and payment<br/>/api/packs/checkout<br/>/api/packs/:id<br/>/api/creem/webhook"]
    win["Win and pay-forward<br/>/api/wins<br/>/api/payforward/:winId"]
    evidence["lib/evidence<br/>parse, prove, script"]
    store["lib/store<br/>memory, or Upstash Redis"]
    cache[("data/cache/evidence.json")]
  end

  refresh["scripts/refresh-cache.ts<br/>run before the demo"]
  keenable["Keenable<br/>search and fetch"]
  creem["CREEM test API<br/>checkout and discounts"]
  claude["Claude<br/>reads the written offer"]

  phone --> join
  phone --> pay
  wall -- "polls room state" --> store
  wall -- "Check live button" --> live

  refresh --> keenable
  refresh --> cache
  cache --> evidence
  join --> evidence
  live --> keenable
  live --> evidence
  join --> store
  pay -- "create and read checkout" --> creem
  creem -- "signed webhook" --> pay
  pay --> store
  win --> claude
  win --> evidence
  win -- "mint 100% discount" --> creem
  win --> store
```

## How it works

1. **Join.** The phone sends a plan and the monthly price paid. The server computes the gap from cached price pages and records the participant. (`components/phone/JoinForm.tsx`, `app/api/rooms/[roomId]/join/route.ts`)
2. **Prove.** A gap is claimed only when at least two allowed hosts quote the same new-customer price on pages that count as proof, and the campaign length is stated. Otherwise the app says there is not enough proof. (`computeGap` in `lib/evidence/index.ts`)
3. **Pay.** The fee is 20% of the total gap, at least €1, charged through a CREEM test checkout. (`lib/evidence/index.ts`, `app/api/packs/checkout/route.ts`)
4. **Pack.** Once paid, the phone shows the sources and a ready-to-send message to the operator. (`app/api/packs/[id]/route.ts`, `lib/creem/pack.ts`, `components/phone/PackView.tsx`)
5. **Win.** A written offer from the operator is posted to the API, read, and checked in code against the cached prices. (`app/api/wins/route.ts`, `lib/wins/read.ts`)
6. **Pay forward.** A verified win mints a single-use discount that makes the next proof pack on that plan free. (`lib/creem/discounts.ts`)
7. **Wall.** The wall polls the room state and shows participants, events and where each number came from. The presenter can re-read one price page live with its "Check live" button. (`components/wall/useRoomState.ts`, `app/api/rooms/[roomId]/state/route.ts`, `components/wall/ShowYourWork.tsx`, `components/wall/LiveCheck.tsx`)

## Sponsor tech on the live path

### CREEM (test mode)

| What | How | Where |
|---|---|---|
| Checkout | `POST /v1/checkouts` with the computed fee as `custom_price` and the pack id as `request_id` | `app/api/packs/checkout/route.ts`, `lib/creem/client.ts` |
| Webhook | `creem-signature` is checked as an HMAC-SHA256 of the raw body, events are deduplicated by id, and `checkout.completed` marks the pack paid | `app/api/creem/webhook/route.ts`, `lib/creem/client.ts` |
| Fallback when no webhook arrives | After 10 s the pack route reads the checkout from CREEM and marks the pack paid, recorded as `via: "poll"` and not as signature verified | `app/api/packs/[id]/route.ts` |
| Pay-forward | `POST /v1/discounts`: 100% off, one redemption, 30 days, limited to the proof pack product | `lib/creem/discounts.ts` |
| Redeem count | The number shown comes from our own webhook and poll log; CREEM's `redeem_count` is returned beside it as a cross-check | `lib/creem/pack.ts`, `app/api/payforward/[winId]/route.ts` |

### Keenable

| What | How | Where |
|---|---|---|
| Finding pages | Search per allowed host, limited to recently published results | `scripts/refresh-cache.ts`, `lib/evidence/keenable.ts` |
| Reading pages | Fetch with `max_age_hours: 0`; prices and terms are parsed from the page text by deterministic code, each with a verbatim quote | `lib/evidence/keenable.ts`, `lib/evidence/parse.ts` |
| What the demo reads | The cache written by the refresh script, labelled `REPLAY` | `data/cache/evidence.json`, `lib/evidence/index.ts` |
| One live check | The wall's "Check live" button calls `POST /api/evidence/live`, which re-reads one page with a 12 s limit and falls back to the cache, labelled `REPLAY` | `components/wall/LiveCheck.tsx`, `app/api/evidence/live/route.ts`, `lib/evidence/live.ts` |
| Dates | An old third-party page does not count as proof; the operator's own price page counts and is shown with the date we read it | `lib/evidence/dates.ts` |

### Claude

| What | How | Where |
|---|---|---|
| Reading the written offer | One Messages API call (`claude-sonnet-5-5`) with a forced tool call that returns the plan name and monthly price; the offer text is passed as data | `lib/wins/read.ts` |
| Deciding if the win is real | Plain code compares the price with a quoted source; the model does not decide | `lib/wins/read.ts` |
| Without a key, or on a timeout or bad answer | A scripted parser reads the offer and the result is marked `fake: true` | `lib/wins/read.ts` |

## Limits of this build

- **State is in memory by default.** It is then lost on restart and the app has to run as one Node server. With both Upstash variables set, the store uses Redis instead. (`lib/store/backend.ts`, `lib/store/redis.ts`)
- **CREEM runs against the test API.** No real money moves. (`lib/creem/client.ts`)
- **Refunds are not automated.** The pack screen offers money back within 30 days, but no route in the app calls CREEM's refund endpoint. (`components/phone/PackBuy.tsx`, `docs/CREEM-TESTS.md`)
- **No screen posts a win.** It is an API call. (`app/api/wins/route.ts`, `scripts/rehearsal/demo-path.mjs`)
- **Two rooms exist,** `demo` and `rehearsal`. (`lib/store/index.ts`)
- **German plans have list prices only,** so no gap is claimed for them. (`data/cache/evidence.json`)

## Run it

```bash
npm install
npm run dev
```

This serves `http://127.0.0.1:3000` (`package.json`). Gaps work without any key, because they come from the cache; the live check can use Keenable's keyless endpoints, and the offer reader has the scripted fallback. Checkout and pay-forward need `CREEM_API_KEY` and `CREEM_PRODUCT_ID`, and `NEXT_PUBLIC_BASE_URL` set to the address you serve on. The demo setup, including the webhook secret and the demo port, is in [DEMO-RUNBOOK.md](DEMO-RUNBOOK.md).

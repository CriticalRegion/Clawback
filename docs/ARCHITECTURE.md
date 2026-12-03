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
    live["Live check<br/>/api/evidence/live<br/>runs once on the first join"]
    pay["Pack and payment<br/>/api/packs/checkout<br/>/api/packs/:id<br/>/api/creem/webhook"]
    win["Win and pay-forward<br/>/api/wins (admin token)<br/>/api/participants/:id/offer (paid pack)<br/>/api/payforward/:winId"]
    more["/more previews (not on sale)<br/>/api/more/subscriptions<br/>/api/more/perks<br/>cached read, Check live"]
    moreData[("data/more/*.json")]
    evidence["lib/evidence<br/>parse, prove, script"]
    store["lib/store<br/>memory, or Upstash Redis"]
    cache[("data/cache/evidence.json")]
  end

  refresh["scripts/refresh-cache.ts<br/>run before the demo"]
  keenable["Keenable<br/>search and fetch"]
  creem["CREEM test API<br/>checkout and discounts"]
  claude["Claude Haiku 5.5<br/>reads the written offer"]

  phone --> join
  phone --> pay
  wall -- "polls room state" --> store
  wall -- "auto on first join, or Check live button" --> live

  refresh --> keenable
  phone -- "preview, no checkout" --> more
  more --> moreData
  more -- "Check live: one fetch" --> keenable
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
  win -- "verified in code, not by the model" --> evidence
  win -- "mint 100% discount" --> creem
  win -- "owned by the winner: their red dot goes gold" --> store
```

## How it works

1. **Join.** The phone sends a plan and the monthly price paid. The server tries a live Keenable search and fetch of the plan's price pages within 2.8 s and computes the gap from it; if that fails or is slow it uses the cached price pages, labelled `REPLAY`. It records the participant. The first join also makes the wall read one operator page live (below). (`lib/evidence/live.ts`) (`components/phone/JoinForm.tsx`, `app/api/rooms/[roomId]/join/route.ts`)
2. **Prove.** A gap is claimed only when at least two allowed hosts quote the same new-customer price on pages that count as proof, and the campaign length is stated. Otherwise the app says there is not enough proof. Must-keeps drop offers that break a term, with a plain-English reason and the clause quoted. (`computeGap` in `lib/evidence/index.ts`, `lib/evidence/mustkeep.ts`)
3. **Pay.** The fee is 20% of the total gap, at least €1 and at most €29 (€14.40 for the DNA demo), charged through a CREEM test checkout. (`lib/evidence/index.ts`, `app/api/packs/checkout/route.ts`)
4. **Pack.** Once paid, the phone shows the proof first, then the message to the operator (Finnish for Finnish plans, with an English toggle), the price after the campaign, a "what you get" block with the 20% math and the 30-day money-back promise, and the CREEM receipt link and order id. (`app/api/packs/[id]/route.ts`, `lib/creem/pack.ts`, `components/phone/PackView.tsx`, `components/phone/PackBuy.tsx`)
5. **Win.** A person pastes the operator's written offer on their own paid pack screen ("Got an offer from your operator?"), which calls `POST /api/participants/:id/offer`: no admin token, so it takes only their own plan and room, only after a paid pack (a €0 gift counts), one win per person, up to 4,000 characters, one read every 5 s. The presenter's `POST /api/wins` does the same for a named participant but needs the admin token. Both run one shared pipeline (`lib/wins/post.ts`). `claude-haiku-5-5` reads the plan and price out of the text; plain code then checks them against the cached prices. The win is tied to the participant it was posted for, so the wall's claw carries that person's own red dot down to gold and the phone shows "€72 back". The demo offer is one our team wrote and is labelled "demo offer". (`app/api/participants/[id]/offer/route.ts`, `app/api/wins/route.ts`, `lib/wins/post.ts`, `lib/wins/read.ts`, `components/phone/PackView.tsx`)
6. **Pay forward.** A verified win mints a single-use discount that makes the next proof pack on that plan free; that person's gift card shows "Their written offer". (`lib/creem/discounts.ts`, `components/phone/GiftHero.tsx`)
7. **Wall.** The wall polls the room state and shows participants, a four-line event feed (tags such as `MUST-KEEP`, `KEENABLE LIVE` and CREEM ids), the loyalty tax (it falls as the clawed-back total rises) and where each number came from. When the first person joins, the live Keenable read runs by itself: that dot gets a cyan ring and "live 0.6 s". "Check live" re-runs it. (`components/wall/useRoomState.ts`, `app/api/rooms/[roomId]/state/route.ts`, `components/wall/Wall.tsx`, `components/wall/Ladder.tsx`, `components/wall/Counters.tsx`, `components/wall/LiveCheck.tsx`, `components/wall/ShowYourWork.tsx`)

## Sponsor tech on the live path

### CREEM (test mode)

| What | How | Where |
|---|---|---|
| Checkout | `POST /v1/checkouts` with the computed fee as `custom_price` and the pack id as `request_id` | `app/api/packs/checkout/route.ts`, `lib/creem/client.ts` |
| Webhook | `creem-signature` is checked as an HMAC-SHA256 of the raw body, events are deduplicated by id, and `checkout.completed` marks the pack paid | `app/api/creem/webhook/route.ts`, `lib/creem/client.ts` |
| Fallback when no webhook arrives | After 4 s (`WEBHOOK_GRACE_MS`) the pack route reads the checkout from CREEM and marks the pack paid, recorded as `via: "poll"` and not as signature verified | `app/api/packs/[id]/route.ts` |
| Receipt and ids | A paid pack keeps CREEM's order id and customer id; the route asks CREEM for a customer portal link (the receipt), and a failure there never blocks the pack. The wall feed tags CREEM events with their ids | `app/api/packs/[id]/route.ts`, `lib/creem/client.ts`, `components/phone/PackView.tsx` |
| Pay-forward | `POST /v1/discounts`: 100% off, one redemption, 30 days, limited to the proof pack product | `lib/creem/discounts.ts` |
| Redeem count | The number shown comes from our own webhook and poll log; CREEM's `redeem_count` is returned beside it as a cross-check | `lib/creem/pack.ts`, `app/api/payforward/[winId]/route.ts` |

### /more previews (not on sale)

`/more/subscriptions` does the same for Spotify, Adobe Creative Cloud and ChatGPT Plus: 15 quoted sources on 11 pages (official price pages on spotify.com, adobe.com, openai.com; people's retention-offer reports on reddit.com), failed quotes dropped, savings from official prices only, `GET`/`POST /api/more/subscriptions` for the cached read and "Check live" (6 s). (`scripts/more/subscriptions.mjs`, `data/more/subscriptions.json`, `app/api/more/subscriptions/route.ts`, `components/more/subscriptions/SubsPicker.tsx`)

`/more/perks` is a preview of the same engine on perks a university email already gives. `scripts/more/perks.mjs` fetches 11 official pages with Keenable (`max_age_hours: 0`), checks in code that every quote is verbatim and every number is inside its quote, and writes `data/more/perks.json`; `GET /api/more/perks` serves it labelled `REPLAY`, and `POST /api/more/perks` re-fetches one page (6 s) for "Check live". No model, no CREEM, no pack on sale. (`app/more/perks/page.tsx`, `components/more/perks/PerksPicker.tsx`, `app/api/more/perks/route.ts`)

### Clawback Watch

The monthly re-check is a FAKE demo stub: only the CREEM subscription checkout and webhook are real, and `recheckWatch` in `lib/creem/watch.ts` runs no cron and sends no mail.

### Keenable

| What | How | Where |
|---|---|---|
| Finding pages | Search per allowed host, limited to recently published results | `scripts/refresh-cache.ts`, `lib/evidence/keenable.ts` |
| Reading pages | Fetch with `max_age_hours: 0`; prices and terms are parsed from the page text by deterministic code, each with a verbatim quote | `lib/evidence/keenable.ts`, `lib/evidence/parse.ts` |
| What the demo reads | The cache written by the refresh script (44 reads, 22 plans, 6 hosts, refreshed 3 Dec 15:46 Helsinki), labelled `REPLAY` on the wall and "cached 15:46" on the phone | `data/cache/evidence.json`, `lib/evidence/index.ts` |
| One live check | It runs by itself when the first person joins, and the "Check live" button re-runs it. It calls `POST /api/evidence/live`, which re-reads one page (teleoperaattori.fi) with a 12 s limit and falls back to the cache, labelled `REPLAY`. A real live read shows a cyan ring, its time and a `KEENABLE LIVE` feed tag | `components/wall/LiveCheck.tsx`, `app/api/evidence/live/route.ts`, `lib/evidence/live.ts` |
| Dates | An old third-party page does not count as proof; the operator's own price page counts and is shown with the date we read it | `lib/evidence/dates.ts` |

### Claude

| What | How | Where |
|---|---|---|
| Reading the written offer | One Messages API call (`claude-haiku-5-5`, 10 s budget) with a forced tool call that returns the plan name and monthly price; the offer text is passed as data | `lib/wins/read.ts` |
| Deciding if the win is real | Plain code compares the price with a quoted source; the model does not decide | `lib/wins/read.ts` |
| Without a key, or on a timeout or bad answer | A scripted parser reads the offer and the result is marked `fake: true` | `lib/wins/read.ts` |

## Limits of this build

- **State is in memory by default.** It is then lost on restart and the app has to run as one Node server. With both Upstash variables set, the store uses Redis instead. (`lib/store/backend.ts`, `lib/store/redis.ts`)
- **CREEM runs against the test API.** No real money moves. (`lib/creem/client.ts`)
- **Refunds are not automated.** The pack screen offers money back within 30 days, but no route in the app calls CREEM's refund endpoint. (`components/phone/PackBuy.tsx`, `docs/CREEM-TESTS.md`)
- **A pasted offer is checked against public prices, not proven to come from the operator.** The pack screen's offer box needs no admin token; the guards are own plan, paid pack, one win per person and a rate limit. The demo win is a demo offer our team wrote ("Use the demo offer"), not a reply from DNA. (`app/api/participants/[id]/offer/route.ts`, `components/phone/PackView.tsx`, `scripts/rehearsal/demo-path.mjs`)
- **Two rooms exist,** `demo` and `rehearsal`. (`lib/store/index.ts`)
- **German plans are not proven,** only list prices with no dated new-customer price, so no gap is claimed for them: the phone says "We can't prove what Telekom charges new customers for your plan yet" and "No dated sources found for this plan yet". (`data/cache/evidence.json`)

## Run it

```bash
npm install
npm run dev
```

This serves `http://127.0.0.1:3000` (`package.json`). Gaps work without any key, because they come from the cache; the live check can use Keenable's keyless endpoints, and the offer reader has the scripted fallback. Checkout and pay-forward need `CREEM_API_KEY` and `CREEM_PRODUCT_ID`, and `NEXT_PUBLIC_BASE_URL` set to the address you serve on. The demo setup, including the webhook secret and the demo port, is in [DEMO-RUNBOOK.md](DEMO-RUNBOOK.md).

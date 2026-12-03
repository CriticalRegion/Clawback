# Clawback

**Your operator sells your exact plan cheaper. Claw it back.**

**Live:** https://clawback-theta.vercel.app (wall [`/wall/demo`](https://clawback-theta.vercel.app/wall/demo), phone [`/join?room=demo`](https://clawback-theta.vercel.app/join?room=demo); CREEM test mode)

If you've kept the same phone plan for years, you probably pay more than someone who signed up yesterday for the same plan. Clawback proves it from the operator's own page and comparison sites, quoted word for word with dates. It sells you the proof and a ready-to-send request for 20% of the gap, at most €29. Each win then pays for the next person's proof.

Example from the demo: DNA Huoleton Plus 5G 400M costs a long-time customer €40.99/month. DNA sells it to new customers for €34.99 on a 12-month campaign, so the gap is **€72**. The proof pack costs **€14.40**. DNA's price page carries a 2025 date; we read €34.99 on it on 3 Dec, and the app says both.

## Demo path (90 s)

| # | Phone (a judge) | Wall (projector) | Sponsor call |
|---|---|---|---|
| 1 | Scan the QR, pick the plan, type the price | Red dot appears high above three dated white dots; "Loyalty tax in this room" climbs | Keenable search and fetch, live on each join; cached and labelled `REPLAY` if that fails or is slow |
| 2 | Tap must-keeps ("Keep 60 GB EU data", "No contract") | Offers that break them drop out, clause quoted | Keenable fetch + parser |
| 3 | Buy proof pack €14.40, test card 4111 | "Fee paid ✓", pack opens with sources and the message to DNA; "Send it to DNA now" | CREEM checkout (`custom_price`) + signed webhook |
| 4 | The judge pastes the operator's written offer into the pack screen's offer box (or taps "Use the demo offer") | **The claw**: red dot → gold at €34.99; "Clawed back €72"; a pay-forward is minted | `POST /api/participants/:id/offer` (own plan, paid pack, one win per person): Claude reads, code verifies; CREEM discount |
| 5 | Judge 2 joins the same plan: "Someone on your plan just won. They paid for your proof." Redeem €0 | "Proof paid forward 0 → 1" | CREEM 100%-off single-use discount, `redeem_count` |

**Demo videos:** [`Demo/clawback-demo-1080p.mp4`](Demo/clawback-demo-1080p.mp4) (113 s, the live app end to end) and [`Demo/clawback-lovable-1530.mp4`](Demo/clawback-lovable-1530.mp4) (the Lovable UI). **Lovable UI:** https://price-proof-pay-forward.lovable.app (frontend only, calls the same live API).

The pitch script, Q&A and backup-video shots are in [`.hackathon/PITCH.md`](.hackathon/PITCH.md). The stage checklist and fallbacks are in [`docs/DEMO-RUNBOOK.md`](docs/DEMO-RUNBOOK.md).

Phone plans come first. [`/more/subscriptions`](app/more/subscriptions/page.tsx), [`/more/perks`](app/more/perks/page.tsx) and [`/more/big-buys`](app/more/big-buys/page.tsx) (Sony WH-1000XM5: €420 at sony.fi, €239 at power.fi and gigantti.fi, €181 less, plus a "search any product" box on `POST /api/deals`) are previews of the same idea, read with Keenable, with packs not on sale yet. Details in [`docs/SUBMISSION.md`](docs/SUBMISSION.md).

## Sponsor tech on the live path

- **CREEM:** test checkout with the fee set per person (`custom_price`), `creem-signature` HMAC webhook verified on the live deploy, with a poll fallback after 4 s, 100%-off single-use pay-forward discounts, and `redeem_count` read back.
- **Keenable:** search and fetch of allowlisted operator and comparison pages; prices parsed with a verbatim quote and a date. Each join reads live, and the wall's "Check live" re-reads one page (once by itself after the first join, then on the button).
- **Claude:** reads the price out of a free-text operator offer (forced tool call). Plain code decides whether the win is real.

Diagram and file-by-file detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#diagram) and [sponsor tech on the live path](docs/ARCHITECTURE.md#sponsor-tech-on-the-live-path).

## What we tested (3 Dec 2026, CREEM test mode)

- **Full demo path, steps 1-5, on real CREEM:** the €14.40 card payment, pack opening, claw, pay-forward minted, €0 redemption, `paidForwardCount` 1, no console errors. Rerun with `REAL_CREEM=1` ([`scripts/rehearsal/`](scripts/rehearsal/README.md)).
- **CREEM checks:** `custom_price` shown on the hosted page (€12.34), refund call accepted (`pending`), a €0 discount checkout completes without a card, and `redeem_count` goes 0 → 1. Results in [`docs/CREEM-TESTS.md`](docs/CREEM-TESTS.md).
- **Store:** `npm run smoke:store` checks the Redis store across two instances, including concurrent joins and once-only "pack paid".

## Run it

```bash
npm install
npm run dev                   # http://127.0.0.1:3000, wall /wall/rehearsal, phone /join?room=rehearsal
```

Keys (`.env.local`): `KEENABLE_API_KEY`, `CREEM_API_KEY`, `CREEM_PRODUCT_ID`, `CREEM_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_BASE_URL` (use `http://localhost:<port>`, because CREEM rejects an IP host). Without keys, the rehearsal runs against a mock CREEM: see [`scripts/rehearsal/README.md`](scripts/rehearsal/README.md). Also read: `ADMIN_TOKEN` (guards room reset and win posting), `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` and `KV_REST_API_TOKEN`), and optionally `WIN_MODEL`, `CREEM_API_BASE`, `CREEM_GIFT_FALLBACK`, `KEENABLE_LIVE_JOIN`, `NEXT_PUBLIC_CREEM_TEST_MODE`. Vercel + Upstash deploy: [`docs/DEPLOY.md`](docs/DEPLOY.md), then `scripts/smoke-deploy.sh <url>`.

## Honest limits

- **Win offer:** a win is posted from the paid pack screen (`POST /api/participants/:id/offer`, no admin token). The offer is checked against public prices, not proven to come from the operator; the demo offer is written by our team and labelled "demo offer". Without `ANTHROPIC_API_KEY` a scripted parser reads it and the win is marked `fake: true`.
- **Live reads:** a join waits up to 2.8 s for a live Keenable read. If it fails or is slow, the gap comes from the cache and is labelled `REPLAY` with its time; "Use saved prices" and `KEENABLE_LIVE_JOIN=0` always use the cache.
- **Payments and refunds:** CREEM runs in test mode, so no real money moves. The money-back promise is honoured manually (the refund call works, but no route automates it).
- **Storage:** state is in memory unless the Upstash variables are set.
- **Coverage:** Finland's three operators only; German plans are not proven (list prices, no dated new-customer price): the app says so and claims no gap.

## Credits

- **APIs:** [Keenable](https://docs.keenable.ai) (search, fetch), [CREEM](https://docs.creem.io) (checkout, webhooks, discounts, refunds, test mode), [Anthropic Claude](https://docs.anthropic.com) (`claude-haiku-5-5`, reads the written offer).
- **Libraries:** Next.js, React, TypeScript, Tailwind CSS, lucide-react, qrcode.react, @upstash/redis, ESLint (`@eslint/eslintrc`, `eslint-config-next`), PostCSS, Autoprefixer, `@types/node`, `@types/react`, `@types/react-dom`.
- **Hosting and store:** Vercel, Upstash Redis.
- **Price sources:** the operators' own pages, teleoperaattori.fi, puhelinliittymat.fi.
- Built from scratch at the NS27 Arctic Express Hackathon (CREEM × Keenable track), Helsinki, 3 Dec 2026.

## Team

Abhiram (@abhi) · Bhavin (@bhavin) · Naman (@naman) · @csanjiv · Sankar (@criticalregion)

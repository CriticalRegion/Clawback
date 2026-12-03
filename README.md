# Clawback

**Your operator sells your exact plan cheaper. Claw it back.**

If you've kept the same phone plan for years, you probably pay more than someone who signed up yesterday for the same plan. Clawback proves it from the operator's own pages, dated and quoted. It sells you the proof and a ready-to-send request for 20% of the gap. Each win then pays for the next person's proof.

Example from the demo: DNA Huoleton Plus 5G 400M costs a long-time customer €40.99/month. DNA sells it to new customers for €34.99 on a 12-month campaign, so the gap is **€72**. The proof pack costs **€14.40**.

## Demo path (90 s)

| # | Phone (a judge) | Wall (projector) | Sponsor call |
|---|---|---|---|
| 1 | Scan the QR, pick the plan, type the price | Red dot appears high above three dated white dots; "Loyalty tax in this room" climbs | Keenable (cached reads, `REPLAY`) |
| 2 | Tap must-keeps ("Keep 60 GB EU data", "No contract") | Offers that break them drop out, clause quoted | Keenable fetch + parser |
| 3 | Buy proof pack €14.40, test card 4111 | "Fee paid ✓", pack opens with sources and the message to DNA; "Send it to DNA now" | CREEM checkout (`custom_price`) + signed webhook |
| 4 | Teammate's written offer arrives | **The claw**: red dot → gold at €34.99; "Clawed back €72"; a pay-forward is minted | Claude reads the offer, code verifies it; CREEM discount |
| 5 | Judge 2 joins the same plan: "Someone on your plan just won. They paid for your proof." Redeem €0 | "Proof paid forward 0 → 1" | CREEM 100%-off single-use discount, `redeem_count` |

The pitch script, Q&A and backup-video shots are in [`.hackathon/PITCH.md`](.hackathon/PITCH.md). The stage checklist and fallbacks are in [`docs/DEMO-RUNBOOK.md`](docs/DEMO-RUNBOOK.md).

## Screenshots

Taken on 3 Dec 2026 from the live deploy, room `rehearsal`, CREEM test mode. The written offer is a demo offer. Shot numbers follow [`docs/SCREENSHOTS.md`](docs/SCREENSHOTS.md).

![Wall: three dated price pages at €34.99, a QR code and counters at zero](docs/screenshots/01-wall-ladder.png)

**1.** What new customers pay today, from three dated pages.

<img src="docs/screenshots/02-gap.png" width="390" alt="Phone: new customers pay €34.99, you pay €40.99, €72 over the campaign, three quoted sources">

**2.** Your operator sells your exact plan to new customers for less.

![Wall: a red dot at €40.99, €6.00 a month above the quoted price, and a live re-read of one source](docs/screenshots/03-wall-live-check.png)

**3.** Your price lands on the ladder; one source is re-read live with Keenable.

<img src="docs/screenshots/04-must-keep.png" width="390" alt="Phone: both must-keeps on, two offers kept and two dropped with the quoted clause">

**4.** Offers that break what you need drop out, with the page's own words.

![Wall: a gold dot at €34.99 and €72 clawed back](docs/screenshots/06-claw.png)

**6.** A written offer, checked against a quoted price: the claw brings you down to it. (Demo offer.)

<img src="docs/screenshots/08-gift.png" width="390" alt="Phone: someone on your plan just won €6 a month, redeem your proof pack for €0">

**8.** One win pays for the next person's proof.

## Sponsor tech on the live path

- **CREEM:** test checkout with the fee set per person (`custom_price`), `creem-signature` HMAC webhook with a 10 s poll fallback, 100%-off single-use pay-forward discounts, and `redeem_count` read back.
- **Keenable:** search and fetch of allowlisted operator and comparison pages; prices parsed with a verbatim quote and a date. The wall's "Check live" button re-reads one page live.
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

Keys (`.env.local`): `KEENABLE_API_KEY`, `CREEM_API_KEY`, `CREEM_PRODUCT_ID`, `CREEM_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_BASE_URL` (use `http://localhost:<port>`, because CREEM rejects an IP host). Without keys, the rehearsal runs against a mock CREEM: see [`scripts/rehearsal/README.md`](scripts/rehearsal/README.md). Vercel + Upstash deploy: [`docs/DEPLOY.md`](docs/DEPLOY.md), then `scripts/smoke-deploy.sh <url>`.

## Honest limits

- **Win offer:** in the demo the teammate's written offer is staged and posted through the API; no screen posts a win. Without `ANTHROPIC_API_KEY` a scripted parser reads it and the win is marked `fake: true`.
- **Live reads:** prices come from a Keenable cache refreshed before the demo (labelled `REPLAY`); only the "Check live" button reads live.
- **Payments and refunds:** CREEM runs in test mode, so no real money moves. The money-back promise is honoured manually (the refund call works, but no route automates it).
- **Storage:** state is in memory unless the Upstash variables are set.
- **Coverage:** Finland's three operators only; German plans have list prices only, so no gap is claimed for them.

## Credits

- **APIs:** [Keenable](https://docs.keenable.ai) (search, fetch), [CREEM](https://docs.creem.io) (checkout, webhooks, discounts, refunds, test mode), [Anthropic Claude](https://docs.anthropic.com) (`claude-sonnet-5-5`, reads the written offer).
- **Libraries:** Next.js, React, TypeScript, Tailwind CSS, lucide-react, qrcode.react, @upstash/redis, ESLint, PostCSS, Autoprefixer.
- **Price sources:** the operators' own pages, teleoperaattori.fi, puhelinliittymat.fi.
- Built from scratch at the NS27 Arctic Express Hackathon (CREEM × Keenable track), Helsinki, 3 Dec 2026.

## Team

Abhiram (@abhi) · Bhavin (@bhavin) · Naman (@naman) · @csanjiv · Sankar (@criticalregion)

# Submission form text (NS27 Arctic Express, CREEM × Keenable track)

Ready to paste. Every claim points to the file that backs it. Due 18:00 EET: 2-minute YouTube video, short description, public GitHub repo, all libraries and APIs credited (`.hackathon/PLAN.md`, Event).

## Project name

Clawback

## Tagline (9 words)

Your operator sells your exact plan cheaper. Claw it back.

## Short description (≈195 words)

Long-time mobile customers often pay more than new customers for the exact same plan. Clawback proves the gap and sells you the proof.

Pick your plan and type what you pay. Clawback shows what your operator charges new customers today, from the operator's own page and comparison sites read with Keenable, each price quoted word for word with its date. In the demo: DNA Huoleton Plus 5G 400M is €34.99 a month for new customers on a 12-month campaign against €40.99 for a long-time customer, €72 over the campaign. Tap what you must keep (EU data, no contract) and offers that break it drop out, with the clause quoted.

The proof pack costs 20% of the gap (€14.40), paid through a CREEM checkout priced from the evidence and opened by CREEM's signed webhook. It holds the sources, their dates and a ready message to your operator, money-back if no lower offer arrives in 30 days.

When a written offer for the same plan is checked in code against the operator's own price, the room's projector wall drops the red dot to gold and CREEM mints a single-use code: the next person on that plan gets their proof free.

## How we used CREEM

- **Checkout priced per person:** each pack is a CREEM test checkout with `custom_price` set to 20% of that person's proven gap, at least €1 (`app/api/packs/checkout/route.ts`, `lib/creem/`). CREEM's hosted page showed the custom price, VAT included (`docs/CREEM-TESTS.md`, H1).
- **Signed webhook:** `checkout.completed` is checked as an HMAC-SHA256 of the raw body (`creem-signature`); forged events get 401, repeated event ids are ignored; if no webhook arrives in 10 s the app asks CREEM for the checkout instead (`app/api/creem/webhook/route.ts`, `docs/DEMO-RUNBOOK.md` Fallbacks).
- **Pay-forward discounts:** a verified win mints a 100%-off, single-use discount for the same plan; the next person redeems it in a €0 checkout that asks for no card, and `redeem_count` is read back to the wall's "Proof paid forward" counter (`lib/creem/discounts.ts`, `app/api/payforward/[winId]/route.ts`, `docs/CREEM-TESTS.md` H2).
- **Refunds:** the refund call works in test mode (`pending`); the money-back promise is honoured by hand today (`README.md`, Honest limits).

## How we used Keenable

- **Search and fetch on an allowlist:** operator pages and comparison sites (dna.fi, teleoperaattori.fi, puhelinliittymat.fi, telekom.de, teltarif.de); each price is kept with a verbatim quote, the page's date and the time we read it (`scripts/refresh-cache.ts`, `lib/evidence/`).
- **Proof rule in code:** a gap counts only when at least two hosts quote the same new-customer price with a stated campaign length; an old third-party page is shown but not counted, while the operator's own page, edited in place, counts from the day we read it (`computeGap` in `lib/evidence/index.ts`, `lib/evidence/dates.ts`).
- **Cache and one live read:** 43 reads across 22 plans, refreshed on 3 Dec and labelled `REPLAY` on screen; the wall's "Check live" button re-reads one page live and falls back to the cache if Keenable doesn't answer (`data/cache/evidence.json`, `app/api/evidence/live/route.ts`, `components/wall/LiveCheck.tsx`).
- **Must-keeps:** fetched plan terms (EU data allowance, contract length) drop offers that break what the customer needs, quoting the clause (`lib/evidence/mustkeep.ts`).

## How we built it

One Next.js 15 app (TypeScript, Tailwind) serves the phone screens (`/join`, `/p/:id`), the projector wall (`/wall/:roomId`) and the API; state lives in memory or in Upstash Redis (`docs/ARCHITECTURE.md`). Claude (`claude-sonnet-5-5`, one forced tool call) only reads the plan and price out of a free-text operator offer; plain code decides whether the win is verified (`lib/wins/read.ts`). The wall is a price ladder in SVG: white dots are web prices, red dots are what people in the room pay, gold dots are verified wins; a verified win plays "the claw", which carries the red dot down to the gold price (`components/wall/`).

## Honest limits

- The win in the demo is a written offer posted through the API by a teammate; no screen posts a win. Without an Anthropic key a scripted parser reads it and the win is marked `fake: true` (`README.md`).
- CREEM runs in test mode: no real money moves.
- Prices come from a cache refreshed before the demo; only "Check live" reads live.
- Finland's operators only; German plans have list prices only, so no gap is claimed there.

## What's next

Automated refunds through CREEM when no lower offer is logged in 30 days; a reminder before the campaign price ends; reading bills and screenshots with the same verified-in-code check; more operators and countries by adding hosts to the allowlist (`.hackathon/PITCH.md`, Not built).

## Built with

Next.js, React, TypeScript, Tailwind CSS, lucide-react, qrcode.react, @upstash/redis, Keenable (search, fetch), CREEM (checkout, webhooks, discounts, refunds, test mode), Anthropic Claude (`claude-sonnet-5-5`). Price sources: the operators' own pages, teleoperaattori.fi, puhelinliittymat.fi.

## Links

- **Repo:** https://github.com/CriticalRegion/Clawback (must be public before 18:00)
- **Video (2 min, YouTube):** _paste the link once the backup video is recorded and uploaded_
- **Live URL:** https://clawback-theta.vercel.app (wall `/wall/demo`, phone `/join?room=demo`; CREEM test mode, `docs/DEPLOY.md`)

## Team

Abhiram (@abhi) · Bhavin (@bhavin) · Naman (@naman) · @csanjiv · Sankar (@criticalregion)

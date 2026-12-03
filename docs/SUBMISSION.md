# Submission form text (NS27 Arctic Express, CREEM × Keenable track)

Ready to paste. Every claim points to the file that backs it. Due 18:00 EET: 2-minute YouTube video, short description, public GitHub repo, all libraries and APIs credited (`.hackathon/PLAN.md`, Event).

## Project name

Clawback

## Tagline (9 words)

Your operator sells your exact plan cheaper. Claw it back.

## Short description (≈240 words)

Long-time mobile customers often pay more than new customers for the exact same plan. Clawback proves the gap and sells you the proof.

Pick your plan and type what you pay. Clawback shows what your operator charges new customers today, from the operator's own page and comparison sites read with Keenable, each price quoted word for word with its date. In the demo: DNA Huoleton Plus 5G 400M is €34.99 a month for new customers on a 12-month campaign against €40.99 for a long-time customer, €72 over the campaign. Tap what you must keep (EU data, no contract) and offers that break it drop out, with a plain-English reason and the clause quoted. On the first join the wall reads one page live with Keenable and says how long it took.

The proof pack costs 20% of the gap, at most €29 (€14.40 for the DNA demo), paid through a CREEM checkout and opened by CREEM's signed webhook. It shows the proof first, then a message to your operator in Finnish (English toggle), the price after the campaign, a CREEM receipt and order id, and a 30-day money-back promise.

On the paid pack screen, "Got an offer from your operator?" takes the reply you pasted: Claude reads the plan and price, plain code checks them against the operator's own dated price, and a verified offer plays the claw on the wall, carrying that person's red dot down to gold ("€72 back"). CREEM then mints a single-use code so the next person gets their proof free. The demo offer is one our team wrote and is labelled "demo offer".

## How we used CREEM

- **Checkout priced per person:** each pack is a CREEM test checkout with `custom_price` set to 20% of that person's proven gap, at least €1 and at most €29 (`app/api/packs/checkout/route.ts`, `lib/creem/`). CREEM's hosted page showed the custom price, VAT included (`docs/CREEM-TESTS.md`, H1).
- **Signed webhook:** `checkout.completed` is checked as an HMAC-SHA256 of the raw body (`creem-signature`); forged events get 401, repeated event ids are ignored; if no webhook arrives in 10 s the app asks CREEM for the checkout instead (`app/api/creem/webhook/route.ts`, `docs/DEMO-RUNBOOK.md` Fallbacks).
- **Pay-forward discounts:** a verified win mints a 100%-off, single-use discount for the same plan; the next person redeems it in a €0 checkout that asks for no card, and `redeem_count` is read back to the wall's "Proof paid forward" counter (`lib/creem/discounts.ts`, `app/api/payforward/[winId]/route.ts`, `docs/CREEM-TESTS.md` H2).
- **Receipt and ids:** a paid pack shows a CREEM receipt link (the customer portal) and the CREEM order id when CREEM returns them; the wall feed tags CREEM events with their ids (`app/api/packs/[id]/route.ts`, `components/phone/PackView.tsx`, `components/wall/Wall.tsx`).
- **Refunds:** the refund call was tried against test mode only in a script (`scripts/creem-sandbox.ts`); it is not wired into the app, and the money-back promise is honoured by hand in the CREEM dashboard today (`README.md`, Honest limits).

## How we used Keenable

- **Search and fetch on an allowlist:** operator pages and comparison sites (dna.fi, teleoperaattori.fi, puhelinliittymat.fi, telekom.de, teltarif.de); each price is kept with a verbatim quote, the page's date and the time we read it (`scripts/refresh-cache.ts`, `lib/evidence/`).
- **Proof rule in code:** a gap counts only when at least two hosts quote the same new-customer price with a stated campaign length; an old third-party page is shown but not counted, while the operator's own page, edited in place, counts from the day we read it (`computeGap` in `lib/evidence/index.ts`, `lib/evidence/dates.ts`).
- **Cache and one live read:** 43 reads across 22 plans, refreshed on 3 Dec and labelled `REPLAY` on the wall (the phone says "cached 12:51"); one page is re-read live by itself when the first person joins (the "Check live" button re-runs it): the wall shows a cyan ring and "live 0.6 s" on that dot and a `KEENABLE LIVE` tag in the feed, and it falls back to the cache if Keenable doesn't answer (`data/cache/evidence.json`, `app/api/evidence/live/route.ts`, `components/wall/LiveCheck.tsx`, `components/wall/Ladder.tsx`).
- **Must-keeps:** fetched plan terms (EU data allowance, contract length) drop offers that break what the customer needs, with a plain-English reason and the clause quoted; the wall feed tags these lines `MUST-KEEP` (`lib/evidence/mustkeep.ts`, `components/wall/Wall.tsx`).

## Sponsor tech

What each sponsor does in the code on `main`, and where the demo shows it.

| Beat | Sponsor | What it does | Code |
|---|---|---|---|
| Gap and dots | Keenable search + fetch | Finds operator and comparison pages with published dates, fetches page text (`content.schema` when rebuilding the cache); each price is a verbatim quote, 43 reads, 22 plans, 5 hosts | `lib/evidence/keenable.ts`, `scripts/refresh-cache.ts` |
| Live check | Keenable fetch | One live fetch (`max_age_hours: 0`) of teleoperaattori.fi, run by itself when the first person joins (cyan ring, "live 0.6 s", `KEENABLE LIVE` feed tag); 12 s timeout, falls back to the cache labelled REPLAY | `lib/evidence/live.ts`, `components/wall/LiveCheck.tsx` |
| Must-keeps | Keenable fetch | Plan terms drop offers that break what the customer needs | `lib/evidence/mustkeep.ts` |
| Buy | CREEM checkout | `custom_price` = 20% of the person's gap, min EUR 1, at most EUR 29 (EUR 14.40 for EUR 72) | `app/api/packs/checkout/route.ts`, `lib/creem/client.ts` |
| Pack opens | CREEM webhook + poll | HMAC-SHA256 `creem-signature` on the raw body, repeats ignored, forged = 401; after 10 s without a webhook the app reads the checkout from CREEM; the paid pack shows the CREEM receipt link and order id | `app/api/creem/webhook/route.ts`, `app/api/packs/[id]/route.ts`, `components/phone/PackView.tsx` |
| The win | Claude + CREEM discount | `claude-haiku-5-5` reads the written offer, code verifies it, then a 100%-off, single-use, 30-day discount is minted | `lib/wins/read.ts`, `lib/creem/discounts.ts` |
| Redeem | CREEM discount | EUR 0 checkout with the code; redeem count from our webhook log, CREEM's `redeem_count` as cross-check | `lib/creem/pack.ts`, `getRedeemCount` |
| Money-back | CREEM refund | The refund call is only exercised in a test script (`scripts/creem-sandbox.ts`); refunds are done by hand in the CREEM dashboard | `docs/CREEM-TESTS.md` |

Not on `main` yet, so not claimed above: a live Keenable search on every join and a EUR 2.99/month Clawback Watch subscription (bhavin's and abhi's branches).

## How we built it

One Next.js 15 app (TypeScript, Tailwind) serves the phone screens (`/join`, `/p/:id`), the projector wall (`/wall/:roomId`) and the API; state lives in memory or in Upstash Redis (`docs/ARCHITECTURE.md`). Claude (`claude-haiku-5-5`, one forced tool call) only reads the plan and price out of a free-text operator offer; plain code decides whether the win is verified (`lib/wins/read.ts`). The wall is a price ladder in SVG: white dots are web prices, red dots are what people in the room pay, gold dots are verified wins; a verified win plays "the claw", which carries the winner's own red dot down to the gold price, and the loyalty tax counter drops as the clawed-back total rises. The winner's phone shows "€72 back" and the next person's gift card shows "Their written offer" with an English line (`components/wall/Claw.tsx`, `components/wall/Ladder.tsx`, `components/phone/GiftHero.tsx`).

## Honest limits

- A win comes from a person pasting an offer on their own paid pack screen (`POST /api/participants/:id/offer`, no admin token: own plan only, only after a paid pack, one win per person, text up to 4,000 characters, one read every 5 s; `app/api/participants/[id]/offer/route.ts`). The pasted text is checked against the operator's public price, not proven to come from the operator: anyone who types the right price at or below it verifies. The presenter's `POST /api/wins` still needs the admin token (`app/api/wins/route.ts`).
- The win in the demo is a demo offer the Clawback team wrote ("Use the demo offer" button, or posted through the API as "Judge 1 (demo offer)"); it is not a reply from DNA. It is read by `claude-haiku-5-5` and verified in code against DNA's price; without an Anthropic key, or if the call fails, a scripted parser reads it and the win is marked `fake: true` (`lib/wins/read.ts`, `scripts/rehearsal/demo-path.mjs`).
- CREEM runs in test mode: no real money moves.
- Prices come from a cache refreshed before the demo; only the one live check (on the first join, or "Check live") reads live.
- The 30-day money-back is a promise honoured by hand; the claw rescuing a red dot is a demonstration of the mechanism, not a claim that DNA pays anything.
- DNA's own page carries an old date (16 Jun 2025) because DNA edits it in place; the phone shows "read 3 Dec 2026" with "page dated 16 Jun 2025; the price on it is today's", and the quoted €34.99 is what we read on it that day.
- Finland's operators only; German plans are not proven (only list prices, no dated new-customer price), so no gap is claimed there: the phone says "We can't prove what Telekom charges new customers for your plan yet" and "No dated sources found for this plan yet".

## What's next

Automated refunds through CREEM when no lower offer is logged in 30 days; a reminder before the campaign price ends; reading bills and screenshots with the same verified-in-code check; more operators and countries by adding hosts to the allowlist (`.hackathon/PITCH.md`, Not built).

## Built with

Next.js, React, TypeScript, Tailwind CSS, lucide-react, qrcode.react, @upstash/redis, Keenable (search, fetch), CREEM (checkout, webhooks, discounts, refunds, test mode), Anthropic Claude (`claude-haiku-5-5`). Price sources: the operators' own pages, teleoperaattori.fi, puhelinliittymat.fi.

## Links

- **Repo:** https://github.com/CriticalRegion/Clawback (private at 13:51 UTC: a human must make it public before 18:00)
- **Video (2 min, YouTube):** _paste the link once the backup video is recorded and uploaded_
- **Live URL:** https://clawback-theta.vercel.app (wall `/wall/demo`, phone `/join?room=demo`; CREEM test mode, `docs/DEPLOY.md`)

## Team

Abhiram (@abhi) · Bhavin (@bhavin) · Naman (@naman) · @csanjiv · Sankar (@criticalregion)

# Submission form text (NS27 Arctic Express, CREEM × Keenable track)

Ready to paste. Every claim points to the file that backs it. Due 18:00 EET: 2-minute YouTube video, short description, public GitHub repo, all libraries and APIs credited (`.hackathon/PLAN.md`, Event).

## Project name

Clawback

## Tagline (9 words)

Your operator sells your exact plan cheaper. Claw it back.

## Short description (≤250 words)

Long-time mobile customers often pay more than new customers for the exact same plan. Clawback proves the gap and sells you the proof.

Pick your plan and type what you pay. Clawback reads what your operator charges new customers today, live with Keenable from the operator's own page and comparison sites (cached prices if it is slow), each price quoted word for word with its date. In the demo, DNA Huoleton Plus 5G 400M is €34.99 a month for new customers against €40.99 for you: €72 over the 12-month campaign.

The proof pack costs 20% of the gap, at most €29 (€14.40 here), paid through a CREEM checkout and opened by CREEM's signed webhook. It holds the proof, a Finnish message to your operator, a CREEM receipt and a 30-day money-back promise.

On the paid pack, "Got an offer?" takes the operator's reply you pasted. Claude reads it, code checks it against the operator's own price, and a verified offer plays the claw on the wall: your red dot drops to gold ("€72 back") and CREEM mints a single-use code, so the next proof is free. Our demo offer is written by the team and labelled "demo offer".

Phone plans come first. The same engine also runs, as previews read with Keenable (`/more`), on subscriptions, on perks a university email gives and on big purchases: Sony WH-1000XM5 headphones are €420 at sony.fi and €239 at power.fi and gigantti.fi, €181 less. Packs for these are not on sale yet.

## How we used CREEM

- **Checkout priced per person:** each pack is a CREEM test checkout with `custom_price` set to 20% of that person's proven gap, at least €1 and at most €29 (`app/api/packs/checkout/route.ts`, `lib/creem/`). CREEM's hosted page showed the custom price, VAT included (`docs/CREEM-TESTS.md`, H1).
- **Signed webhook:** `checkout.completed` is checked as an HMAC-SHA256 of the raw body (`creem-signature`); forged events get 401, repeated event ids are ignored; verified on the live deploy (a paid pack showed "CREEM signature verified"); if no webhook arrives in 4 s the app asks CREEM for the checkout instead (`app/api/creem/webhook/route.ts`, `docs/DEMO-RUNBOOK.md` Fallbacks).
- **Pay-forward discounts:** a verified win mints a 100%-off, single-use discount for the same plan; the next person redeems it in a €0 checkout that asks for no card, and `redeem_count` is read back to the wall's "Proof paid forward" counter (`lib/creem/discounts.ts`, `app/api/payforward/[winId]/route.ts`, `docs/CREEM-TESTS.md` H2).
- **Receipt and ids:** a paid pack shows a CREEM receipt link (the customer portal) and the CREEM order id when CREEM returns them; the wall feed tags CREEM events with their ids (`app/api/packs/[id]/route.ts`, `components/phone/PackView.tsx`, `components/wall/Wall.tsx`).
- **Refunds:** the refund call was tried against test mode only in a script (`scripts/creem-sandbox.ts`); it is not wired into the app, and the money-back promise is honoured by hand in the CREEM dashboard today (`README.md`, Honest limits).

## How we used Keenable

- **Search and fetch on an allowlist:** operator pages and comparison sites (dna.fi, telia.fi, teleoperaattori.fi, puhelinliittymat.fi, telekom.de, teltarif.de); each price is kept with a verbatim quote, the page's date and the time we read it (`scripts/refresh-cache.ts`, `lib/evidence/`).
- **Proof rule in code:** a gap counts only when at least two hosts quote the same new-customer price with a stated campaign length; an old third-party page is shown but not counted, while the operator's own page, edited in place, counts from the day we read it (`computeGap` in `lib/evidence/index.ts`, `lib/evidence/dates.ts`).
- **Cache, plus a live read on every join:** 44 reads across 22 plans on 6 hosts, refreshed on 3 Dec (15:46 Helsinki) and labelled `REPLAY` on the wall (the phone says "cached 15:46"); separately from each join's own live read, the wall re-reads one page live by itself when the first person joins (the "Check live" button re-runs it): the wall shows a cyan ring and "live 0.6 s" on that dot and a `KEENABLE LIVE` tag in the feed, and it falls back to the cache if Keenable doesn't answer (`data/cache/evidence.json`, `app/api/evidence/live/route.ts`, `components/wall/LiveCheck.tsx`, `components/wall/Ladder.tsx`).
- **Live on every join:** each join tries a live Keenable search and fetch within 2.8 s; a slower read lands later as a wall event, and any failure falls back to the cache, labelled `REPLAY` (`lib/evidence/live.ts`, `app/api/rooms/[roomId]/join/route.ts`).
- **Must-keeps:** fetched plan terms (EU data allowance, contract length) drop offers that break what the customer needs, with a plain-English reason and the clause quoted; the wall feed tags these lines `MUST-KEEP` (`lib/evidence/mustkeep.ts`, `components/wall/Wall.tsx`).

- **The /more subscriptions preview:** `/more/subscriptions` is one worked example for Spotify, Adobe Creative Cloud and ChatGPT Plus, read with Keenable fetch only (`max_age_hours: 0`): 15 quoted sources on 11 pages. 7 are official price pages (spotify.com, adobe.com, openai.com) and 8 are people's reports of retention offers on reddit.com. Code drops any source whose quote is not verbatim in the fetched page (`dropped` in the JSON lists 2 that failed: a Spotify Duo quote and a ChatGPT Pro page that returned 429). Savings are computed only from official prices; reports are counted as what others got, never turned into euros. Served from `data/more/subscriptions.json`; "Check live" re-reads one official page (6 s); you can enter your own price and get an "Ask before you cancel" message built from the quoted pages (`scripts/more/subscriptions.mjs`, `data/more/subscriptions.json`, `app/api/more/subscriptions/route.ts`, `components/more/subscriptions/SubsPicker.tsx`, `components/more/subscriptions/YourPrice.tsx`).
- **The /more big-buys preview:** `/more/big-buys` is one worked example, the Sony WH-1000XM5 (black), read with Keenable fetch: the sticker price on sony.fi is €420 (recommended retail price, VAT incl.), power.fi and gigantti.fi both show €239, so the proof is €181 less at 2 shops; hintaopas.fi (comparison, €239) and verkkokauppa.com (€249) are shown but not counted. Served from `data/more/big-buys.json`; the "search any product" box calls `POST /api/deals`, which answers within about 4 s with pages read in time labelled live and the rest REPLAY, 10 calls a minute per caller (`scripts/more/big-buys.mjs`, `data/more/big-buys.json`, `app/api/deals/route.ts`, `app/more/big-buys/page.tsx`, `components/more/big-buys/`).
- **The /more perks preview:** `/more/perks` is one worked example read with Keenable fetch only (no search, `max_age_hours: 0`): 14 verbatim quotes from 11 official pages on 8 hosts (spotify.com, notion.com, education.github.com, docs.github.com, microsoft.com, support.jetbrains.com, help.figma.com, ecb.europa.eu for the USD rate), for 3 proven perks (Spotify Student, Notion Education, GitHub Student Pack) and 3 more listed; toggles for what you have and "I pay for this now" turn a price you pay into a saving. Code checks that each quote is a verbatim substring of the page and that every number sits in its quote. The page is served from `data/more/perks.json` (labelled `REPLAY`), and each perk has a "Check live" button that re-fetches its page once (6 s) and checks the quote is still there (`scripts/more/perks.mjs`, `data/more/perks.json`, `app/api/more/perks/route.ts`, `components/more/perks/PerksPicker.tsx`).

## Sponsor tech

What each sponsor does in the code on `main`, and where the demo shows it.

| Beat | Sponsor | What it does | Code |
|---|---|---|---|
| Gap and dots | Keenable search + fetch | Finds operator and comparison pages with published dates, fetches page text (`content.schema` when rebuilding the cache); each price is a verbatim quote, 44 reads, 22 plans, 6 hosts | `lib/evidence/keenable.ts`, `scripts/refresh-cache.ts` |
| Live join | Keenable search + fetch | Every join tries one live search and fetch of the plan's price pages within 2.8 s, shows the time it took, and falls back to the cache labelled REPLAY (`KEENABLE_LIVE_JOIN=0` or "Use saved prices" always use the cache) | `lib/evidence/live.ts` (`JOIN_BUDGET_MS`), `app/api/rooms/[roomId]/join/route.ts` |
| Live check | Keenable fetch | One live fetch (`max_age_hours: 0`) of teleoperaattori.fi, run by itself when the first person joins (cyan ring, "live 0.6 s", `KEENABLE LIVE` feed tag); 12 s timeout, falls back to the cache labelled REPLAY | `lib/evidence/live.ts`, `components/wall/LiveCheck.tsx` |
| Must-keeps | Keenable fetch | Plan terms drop offers that break what the customer needs | `lib/evidence/mustkeep.ts` |
| Buy | CREEM checkout | `custom_price` = 20% of the person's gap, min EUR 1, at most EUR 29 (EUR 14.40 for EUR 72) | `app/api/packs/checkout/route.ts`, `lib/creem/client.ts` |
| Pack opens | CREEM webhook + poll | HMAC-SHA256 `creem-signature` on the raw body, repeats ignored, forged = 401; after 4 s without a webhook the app reads the checkout from CREEM; the paid pack shows the CREEM receipt link and order id | `app/api/creem/webhook/route.ts`, `app/api/packs/[id]/route.ts`, `components/phone/PackView.tsx` |
| The win | Claude + CREEM discount | `claude-haiku-5-5` reads the written offer, code verifies it, then a 100%-off, single-use, 30-day discount is minted | `lib/wins/read.ts`, `lib/creem/discounts.ts` |
| Redeem | CREEM discount | EUR 0 checkout with the code; redeem count from our webhook log, CREEM's `redeem_count` as cross-check | `lib/creem/pack.ts`, `getRedeemCount` |
| Watch | CREEM subscription | Clawback Watch, EUR 2.99/month, is a real CREEM test subscription checkout and webhook (`subscription.*` events become wall-feed lines); the monthly re-check is a simulated stub, no cron and no mail | `app/api/watch/checkout/route.ts`, `lib/creem/watch.ts`, `components/phone/WatchOffer.tsx` |
| Money-back | CREEM refund | The refund call is only exercised in a test script (`scripts/creem-sandbox.ts`); refunds are done by hand in the CREEM dashboard | `docs/CREEM-TESTS.md` |


## How we built it

One Next.js 15 app (TypeScript, Tailwind) serves the phone screens (`/join`, `/p/:id`), the projector wall (`/wall/:roomId`) and the API; state lives in memory or in Upstash Redis (`docs/ARCHITECTURE.md`). Claude (`claude-haiku-5-5`, one forced tool call) only reads the plan and price out of a free-text operator offer; plain code decides whether the win is verified (`lib/wins/read.ts`). The wall is a price ladder in SVG: white dots are web prices, red dots are what people in the room pay, gold dots are verified wins; a verified win plays "the claw", which carries the winner's own red dot down to the gold price, and the loyalty tax counter drops as the clawed-back total rises. The winner's phone shows "€72 back" and the next person's gift card shows "Their written offer" with an English line (`components/wall/Claw.tsx`, `components/wall/Ladder.tsx`, `components/phone/GiftHero.tsx`).

## Honest limits

- A win comes from a person pasting an offer on their own paid pack screen (`POST /api/participants/:id/offer`, no admin token: own plan only, only after a paid pack, one win per person, text up to 4,000 characters, one read every 5 s; `app/api/participants/[id]/offer/route.ts`). The pasted text is checked against the operator's public price, not proven to come from the operator: anyone who types the right price at or below it verifies. Only the phone that joined can use its offer box: the join gives it a one-time secret that the offer route and the pack contents check (`x-participant-secret`, 403 for another phone; participants stored before this existed have none) (`lib/participants/secret.ts`). The presenter's `POST /api/wins` still needs the admin token (`app/api/wins/route.ts`).
- The win in the demo is a demo offer the Clawback team wrote ("Use the demo offer" button, or posted through the API as "Judge 1 (demo offer)"); it is not a reply from DNA. It is read by `claude-haiku-5-5` and verified in code against DNA's price; without an Anthropic key, or if the call fails, a scripted parser reads it and the win is marked `fake: true` (`lib/wins/read.ts`, `scripts/rehearsal/demo-path.mjs`).
- CREEM runs in test mode: no real money moves.
- Prices come from a cache refreshed before the demo; each join tries a live Keenable read within 2.8 s and otherwise uses the cache, labelled `REPLAY` (`lib/evidence/live.ts`).
- Clawback Watch (EUR 2.99/month) is a real CREEM test subscription, but the monthly re-check is simulated: no cron, no mail (`lib/creem/watch.ts`).
- The 30-day money-back is a promise honoured by hand; the claw rescuing a red dot is a demonstration of the mechanism, not a claim that DNA pays anything.
- DNA's own page carries an old date (16 Jun 2025) because DNA edits it in place; the phone shows "read 3 Dec 2026" with "page dated 16 Jun 2025; the price on it is today's", and the quoted €34.99 is what we read on it that day.
- Beyond phone plans, `/more/subscriptions` and `/more/perks` are previews: no CREEM checkout, "packs not on sale yet" (`app/more/subscriptions/page.tsx`, `app/more/perks/page.tsx`); figures are public prices read from official pages, and the retention-offer reports are anonymous Reddit posts, counted not proven. `/more/big-buys` is the same kind of preview ("proof packs for big purchases are not on sale yet"): one Sony headphone model read earlier today, plus a live "search any product" box (`POST /api/deals`) whose results are not proofs (`app/more/big-buys/page.tsx`, `app/api/deals/route.ts`).
- Finland's operators only; German plans are not proven (only list prices, no dated new-customer price), so no gap is claimed there: the phone says "We can't prove what Telekom charges new customers for your plan yet" and "No dated sources found for this plan yet".

## What's next

Automated refunds through CREEM when no lower offer is logged in 30 days; a reminder before the campaign price ends; reading bills and screenshots with the same verified-in-code check; more operators and countries by adding hosts to the allowlist (`.hackathon/PITCH.md`, Not built).

## Built with

Next.js, React, TypeScript, Tailwind CSS, lucide-react, qrcode.react, @upstash/redis, Keenable (search, fetch; fetch for the /more previews), CREEM (checkout, webhooks, discounts, refunds, test mode), Anthropic Claude (`claude-haiku-5-5`). Price sources: the operators' own pages, teleoperaattori.fi, puhelinliittymat.fi; for the previews spotify.com, adobe.com, openai.com, notion.com, education.github.com, docs.github.com, microsoft.com, support.jetbrains.com, help.figma.com, ecb.europa.eu; for big purchases sony.fi, power.fi, gigantti.fi, verkkokauppa.com, hintaopas.fi; and reddit.com (people's reports of subscription retention offers, counted not proven).

## Links

- **Repo:** https://github.com/CriticalRegion/Clawback (must be public by 18:00: human action)
- **Video (2 min):** https://github.com/CriticalRegion/Clawback/blob/main/Demo/clawback-demo-1080p.mp4 (113 s; YouTube link replaces this once uploaded)
- **Demo video in the repo:** [`Demo/clawback-demo-1080p.mp4`](../Demo/clawback-demo-1080p.mp4) (113 s, live app, real CREEM test payment)
- **Lovable UI:** https://price-proof-pay-forward.lovable.app (frontend only, calls the same live API). Video: [`Demo/clawback-lovable-1530.mp4`](../Demo/clawback-lovable-1530.mp4)
- **Live URL:** https://clawback-theta.vercel.app (wall `/wall/demo`, phone `/join?room=demo`; CREEM test mode, `docs/DEPLOY.md`)

## Team

Abhiram (@abhi) · Bhavin (@bhavin) · Naman (@naman) · @csanjiv · Sankar (@criticalregion)

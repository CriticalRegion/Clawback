# Hostile-judge drill (round 1, 18:15)

Three hostile judges attack `docs/PITCH-DRAFT.md` §A and our written answers (`docs/QA-DRILL.md`, PITCH-DRAFT Q&A top 10). Checked against `origin/main` 6eb557e at ~17:00 EET. Verdicts: **survives**, **weak** (true but leaves the judge an opening), **fails** (no written answer, or the written answer is contradicted by the code or the script). Every "better" line is ≤25 words and uses only facts in the repo docs or code.

**Fail today (fix first):** A3 (who funds the €0 gift), C2 (Finnish revenue ceiling), C3 ("per plan, not per person" margin).

---

## Judge A: CREEM engineer (payments, webhooks, merchant of record, discounts)

**A1. "'CREEM priced this checkout for this one person.' No: you computed a number and passed `custom_price`. As merchant of record we add VAT. Who sets the price, and who holds the card?"**
- Current: §A 0:28 "**CREEM** priced this checkout for this one person, **€14.40**"; QA S1 "One checkout priced per person with custom_price, a signed webhook, and 100%-off single-use codes…"
- Verdict: **weak.** The stage line credits CREEM with our pricing logic, the one thing a CREEM engineer will correct. The written answer is right; the stage line is not.
- Better (24 words): "We compute 20% of the proven gap; CREEM charges exactly that through `custom_price`, VAT included, on its hosted checkout. We never touch the card."
- Source: `app/api/packs/checkout/route.ts` (`custom_price`), `docs/CREEM-TESTS.md` H1 (VAT included), QA E3 (card goes into CREEM's hosted checkout).

**A2. "How does 'signature verified' get on the pack? What if the webhook never arrives: can a poll or a forged POST mark a pack paid?"**
- Current: QA S2 if pushed: "HMAC-SHA256 on the raw body, forged gets 401, repeats ignored. If the webhook is late we ask CREEM directly, marked 'poll', not 'signature verified'."
- Verdict: **survives**, one word off: the screen does not say "poll". The pack says "Paid €14.40 via CREEM, signature verified." with a badge; the poll path says "Fee paid ✓ confirmed by CREEM" (`lib/creem/pack.ts:180`, `components/phone/PackView.tsx:374`).
- Better (25 words): "The pack shows 'signature verified' only after HMAC-SHA256 checks the raw body. Forged: 401; repeats ignored. Late webhook: we ask CREEM, labelled 'confirmed by CREEM'."
- On stage: the pack now shows "signature verified", so at 0:28 P may say "**CREEM** confirmed the payment, signature verified" only if the badge line is on J1's screen.

**A3. "'CREEM minted a single-use code: their win paid for your proof.' A 100% code is a €0 order. The winner paid nothing extra. Who funds the gift, and who honours your 'money back'?"**
- Current: §A 1:02 "their win paid for your proof"; QA B5 "Every verified win mints a free proof pack for the next person…"; B7 "We do: money back within 30 days… Today by hand in the CREEM dashboard."
- Verdict: **fails** on the gift (no written answer says who funds it; the stage line implies the winner did), **survives** on the refund (honest: manual, refund call tested only in a script).
- Better (24 words): "We fund it: a 100%-off, single-use code on our own product, paid from pack fees. It's our acquisition cost; `redeem_count` measures it."
- Source: `lib/creem/discounts.ts` (percentage 100, `max_redemptions: 1`, `applies_to_products`), SUBMISSION "Pay-forward discounts". If pushed on refunds, keep B7 as written.
- Stage fix (optional, same length): "**CREEM** minted a single-use code: your win pays the next person's proof." (We fund it; the win triggers it.)

---

## Judge B: Keenable / search engineer (scraping, freshness, legal limits)

**B1. "'Keenable searched 40 pages just now in 1.5 s.' Those are search hits on two sites. How many pages did you actually fetch, and did the price on screen come from them or from your cache?"**
- Current: §A 0:15 "**Keenable** searched 40 pages just now in 1.5 s"; QA T3 "Every join tries a live Keenable read for 2.8 s; otherwise our cache answers: 44 reads, 22 plans, 6 hosts, refreshed today, labelled REPLAY."
- Verdict: **weak.** "Searched" is the count of unique URLs in the search hits from 2 site searches (`SEARCH_SITES` FI = puhelinliittymat.fi, teleoperaattori.fi; `lib/evidence/live.ts:112`); the feed also prints "M fetched". "40" and "1.5 s" are written into the script; the feed will say its own N and s.
- Better (25 words): "Two site searches return N hits; we fetch M pages, parse the price, and only those replace the cache. Otherwise it's labelled REPLAY with time."
- Source: `lib/evidence/live.ts` ("live pages replace their cached copies, same proof rules"; feed text `Keenable: N pages searched, M fetched, s`).

**B2. "DNA's page is dated June 2025, and teleoperaattori.fi and puhelinliittymat.fi are comparison sites that copy each other. Two hosts agreeing isn't two independent proofs."**
- Current: QA T6 "DNA edits that page in place. We read €34.99 on it today, and two comparison sites dated 29 Nov and today quote the same."; T4 "Three hosts quote DNA's €34.99… Proof needs any two."
- Verdict: **survives** on freshness, **weak** on independence (nothing answers "they copy each other").
- Better (23 words): "Here one of the three is DNA's own page, read today. The comparison sites corroborate it; an old third-party page is shown, never counted."
- Source: `data/cache/evidence.json` (dna.fi 34,99, `publishedAt` 2025-06-16; puhelinliittymat.fi 2026-11-29; teleoperaattori.fi 2026-12-03), `lib/evidence/dates.ts`.

**B3. "Did you check those sites' terms? You're reselling their price data for €14.40. Comparison sites have deals; you don't."**
- Current: QA E1 "We read public price pages through Keenable, on an allowlist of 7 hosts, and keep a short quote, link and date: what comparison sites do." If pushed: "no legal review yet".
- Verdict: **weak.** "What comparison sites do" invites the reply above. Also "7 hosts" (allowlist) next to "6 hosts" (cache) sounds like a mistake unless explained.
- Better (25 words): "We sell the customer's message, not the data: one short dated quote and link per price. No login, no personal data. Legal review before scaling."
- If asked 6 vs 7: 7 hosts allowed (`ALLOWED_HOSTS`), 6 appear in today's cache.

---

## Judge C: VC (has seen 50 "comparison site" pitches)

**C1. "This is comparison site number 51."**
- Current: Q&A 9 "Comparison sites help you switch. We start from the plan you already have and get you the new-customer price without switching."
- Verdict: **weak.** True, but it describes the user flow, not why the business differs.
- Better (25 words): "Comparison sites need you to switch. We monetise staying: dated proof of your own operator's price, a ready message, paid only on a proven gap."

**C2. "Your own regulator says the passive gap averages €1.34 a month. 20% of €16 a year is about €3. Your own estimate leaves €16–38M on the table in Finland. That's a €3–8M ceiling."**
- Current: QA E2 "Right: on average the gap is €1.34 a month, 15%. It's not spread evenly: it sits where the offer ends and price jumps to list."; B3 "Traficom counts 9 million mobile subscriptions…"
- Verdict: **fails.** Both answers defend that the gap is real; neither answers the revenue ceiling the VC just computed from `docs/MARKET-FACTS.md`.
- Better (24 words): "Finland proves the engine; the money is at offer end, €72 here. Broadband and insurance are next: Britain measured £4.1 billion a year."
- Source: MARKET-FACTS #4 (price jumps at month 12/24), #6 (Citizens Advice, 5 markets incl. broadband and home insurance). Say "next", never "we do".

**C3. "You say 'each extra customer is nearly pure margin' and 'every win makes the next one free'. Free customers are zero margin. And you run a live search per join plus a Claude read per offer: that's per person, not per plan. One-time €14.40, refundable. Where's the LTV?"**
- Current: §A 1:16 "Proof costs us per plan, so each extra customer is nearly pure margin."; Q&A 4 / QA B4 "Proof costs per plan, not per person, so margin grows per customer."; if pushed: "44 Keenable reads cover all 22 plans for everyone; one Haiku read per offer. Recurring: Clawback Watch, €2.99 a month… re-check is simulated."
- Verdict: **fails.** The code contradicts "per plan, not per person": every join runs 2 Keenable searches plus fetches (`lib/evidence/live.ts` `readLive`, on unless `KEENABLE_LIVE_JOIN=0`), and the €0 gift is revenue we give away. The Keenable judge can confirm the first point in the same Q&A.
- Better (23 words): "Proof is cached per plan; the per-join live read can be switched off. One fee funds the next €0 pack. Recurring: Watch, €2.99/month."
- If pushed: "Watch is a real CREEM test subscription today; its monthly re-check is next."

---

## The one line in §A most likely to lose points

**1:16-1:30:** "Proof costs us per plan, so each extra customer is nearly pure margin."

Why: it is the business close, two of three judges can refute it on the spot (the live Keenable read runs per join; the gift is a €0 sale), and it contradicts the very next sentence ("Every win makes the next one free").

**Replace with (8 words, shorter, same beat):** "We earn only when the gap is proven."

Full closing line: "Britain's loyalty penalty: £4 billion a year. In this room: **€X**. We earn only when the gap is proven. Every win makes the next one free."

**Runners-up (fix if time allows):**
- 0:15 "Keenable searched 40 pages just now in 1.5 s" → "**Keenable** checked N pages just now in s" (read N and s off the feed; never the written 40 / 1.5).
- 0:28 "CREEM priced this checkout for this one person" → "**CREEM** charges exactly this person's price, **€14.40**".
- QA-DRILL B4 and PITCH-DRAFT Q&A 4: replace "Proof costs per plan, not per person" with the C3 line above.

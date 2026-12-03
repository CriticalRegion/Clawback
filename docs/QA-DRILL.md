# Q&A drill: the 25 hardest questions (round 1, 18:15)

Round 1 Q&A is 1:30 with 8 judges (CREEM × Keenable track: technical, sponsor use, business, creativity, demo). Expect 4 to 6 questions. This extends the Q&A top 10 in `docs/PITCH-DRAFT.md` and never contradicts it: where a question is already there, the answer here is the same.

**How to use it:** say the **Say** line from memory (≤25 words). Use **If pushed** only when they come back. The **Source** is where a judge, or you, can check it.

**Rules from the stage script still apply:** say "live" only next to a cyan LIVE chip; never "DNA paid out" or "a real DNA reply"; never "we do subscriptions/perks"; say "signature verified" only if the pack shows it.

---

## The 5 to memorise

1. **"Isn't the demo offer fake?"**
   Say: "Yes, and we say so on stage. The team wrote it; the wall labels it 'demo offer'. The checks it passes are real code."
2. **"Could anyone type 34,99 and win?"**
   Say: "Yes, after buying a pack. Code checks the price, not the sender. One win per person, own phone only. DNA pays nothing either way."
3. **"Why pay €14.40 after I've seen the gap for free?"**
   Say: "The gap is free so you trust it. €14.40 buys the ready-to-send Finnish message with dated proof, money back if DNA offers nothing lower."
4. **"What's live and what's cached?"**
   Say: "Every join tries a live Keenable read for 2.8 s; otherwise our cache answers: 44 reads, 22 plans, 6 hosts, refreshed today, labelled REPLAY."
5. **"Why would DNA ever agree?"**
   Say: "DNA already sells this exact plan for €34.99 on its own dated page. Matching keeps a customer it would otherwise lose to its own campaign."

Follow-ups for these five are below (marked ★).

---

## Business (7)

**B1 ★ Why pay €14.40 after I've seen the gap for free?**
- Say: "The gap is free so you trust it. €14.40 buys the ready-to-send Finnish message with dated proof, money back if DNA offers nothing lower."
- If pushed: "Yes, you could do it yourself, free, in an evening. We charge 20%, at most €29, and only when the gap is proven."
- Source: `docs/ARCHITECTURE.md` step 4 (pack contents); `lib/evidence/index.ts:90` (20%, €1 to €29); `app/api/packs/checkout/route.ts:25` (no checkout unless the gap is proven and above 0).

**B2 ★ Why would DNA ever agree?**
- Say: "DNA already sells this exact plan for €34.99 on its own dated page. Matching keeps a customer it would otherwise lose to its own campaign."
- If pushed: "Not proven with DNA yet: no reply so far, hence money back. KKV 2023: Finns often stay once their own operator makes a good offer."
- Source: `data/cache/evidence.json` (dna.fi "34,99 €/kk/12 kk", "Jatkossa" price €40.99 after the campaign); `docs/MARKET-FACTS.md` #10 (KKV p. 18); `docs/PITCH-DRAFT.md` Q&A 2 and 7. Backup: in the Adobe preview 3 of 4 Reddit reports got a retention offer (`data/more/subscriptions.json`).

**B3 How big is this?**
- Say: "Traficom counts 9 million mobile subscriptions in Finland. When an offer ends, the price jumps to list, and 45% still haven't moved four months later."
- If pushed: "UK: Citizens Advice put the loyalty penalty at £4.1 billion a year across five markets. Ofcom: mobile overpayment fell from £182m to £83m after end-of-contract notices."
- Source: `docs/MARKET-FACTS.md` #1 (Traficom), #4 (KKV p. 26: 55% switch within 4 months), #6, #7. Our own Finnish € estimates are in its "Market size" section, marked **estimate**: say "estimate" if you use them.

**B4 How do you make money?**
- Say: "The customer pays 20% of the proven gap, at most €29, money back. Proof costs per plan, not per person, so margin grows per customer."
- If pushed: "44 Keenable reads cover all 22 plans for everyone; one Haiku read per offer. Recurring: Clawback Watch, €2.99 a month, a real CREEM test subscription; its re-check is simulated."
- Source: `docs/PITCH-DRAFT.md` Q&A 4; `lib/creem/watch.ts` (re-check is a stub, no cron, no mail).

**B5 How do you get customers?**
- Say: "Every verified win mints a free proof pack for the next person on that plan, so each win recruits the next customer."
- If pushed: "The gift is a CREEM 100%-off, single-use, 30-day code; the wall counts 'Proof paid forward'. We haven't measured conversion yet: this room is the first."
- Source: `lib/creem/discounts.ts` (percentage 100, max_redemptions 1); `app/api/payforward/[winId]/route.ts`.

**B6 Why 20%, and why cap it at €29?**
- Say: "You keep 80% of what you win. The €29 cap keeps big gaps an easy yes; the €1 floor covers small ones. €14.40 here."
- If pushed: "It's one line of code and CREEM's custom_price per checkout, so we can test other splits without new CREEM products."
- Source: `lib/evidence/index.ts:90`; `app/api/packs/checkout/route.ts` (`custom_price`).

**B7 Who eats the refund when DNA says no?**
- Say: "We do: money back within 30 days if DNA offers nothing lower, at most €29 a pack. Today by hand in the CREEM dashboard."
- If pushed: "CREEM's refund call was accepted in test mode, in a script; wiring it to the 30-day timer is next."
- Source: `docs/CREEM-TESTS.md`; `scripts/creem-sandbox.ts`; README "Honest limits"; `docs/PITCH-DRAFT.md` Q&A 8.

---

## Technical and trust (6)

**T1 ★ Isn't the demo offer fake?**
- Say: "Yes, and we say so on stage. The team wrote it; the wall labels it 'demo offer'. The checks it passes are real code."
- If pushed: "No DNA reply yet. The CREEM test payment, the Keenable proof and the Claude read are real calls; only the offer text is ours."
- Source: `lib/wins/demo.ts` (`DEMO_LABEL_SUFFIX`); `app/api/participants/[id]/offer/route.ts` (the demo text always gets the label, whatever the client says); `docs/PITCH-DRAFT.md` Q&A 7.

**T2 ★ Could anyone type 34,99 and win?**
- Say: "Yes, after buying a pack. Code checks the price, not the sender. One win per person, own phone only. DNA pays nothing either way."
- If pushed: "Each join gets a one-time phone secret, 403 without it; 5 tries, one read per 5 s; a €0 gift pack counts as paid. Reading bills and screenshots is next."
- Source: `app/api/participants/[id]/offer/route.ts`; `lib/participants/secret.ts` (offer-secret, merged to main in 42c4e71: check it is deployed before saying "own phone only"); SUBMISSION "Honest limits" and "What's next".

**T3 ★ What's live and what's cached?**
- Say: "Every join tries a live Keenable read for 2.8 s; otherwise our cache answers: 44 reads, 22 plans, 6 hosts, refreshed today, labelled REPLAY."
- If pushed: "Live: each join, the wall's Check live (cyan ring, KEENABLE LIVE tag), the CREEM checkout, the Claude read. Cached: prices refreshed 15:46 today, and the /more previews."
- Source: `lib/evidence/live.ts` (`JOIN_BUDGET_MS`); `data/cache/evidence.json` (`refreshedAt` 13:46 UTC = 15:46 Helsinki, 44 sources); `components/wall/LiveCheck.tsx`.

**T4 What stops DNA blocking you?**
- Say: "Three hosts quote DNA's €34.99: dna.fi and two comparison sites. Proof needs any two. And the customer sends the message, not us."
- If pushed: "We read through Keenable and keep every quote with its date; if a live read fails, the dated cache answers, labelled REPLAY. The pack links DNA's own contact page."
- Source: `data/cache/evidence.json` (dna.fi, teleoperaattori.fi, puhelinliittymat.fi all quote 34,99); `computeGap` in `lib/evidence/index.ts`; `lib/evidence/script.ts` (DNA contact page, no invented e-mail).

**T5 What if Claude misreads the price?**
- Say: "Claude only reads plan and price. Code then checks the price against DNA's quote, within 5 cents, and finds the plan name in the text."
- If pushed: "Forced tool call, offer passed as data, 10 s budget. No key or a timeout: a scripted parser reads it and the win is marked fake: true."
- Source: `lib/wins/read.ts` (`matchEvidence`: at most 1 cent above, at most 5 cents below; `namesPlan`; `scriptedRead`).

**T6 DNA's page is dated 2025. Isn't that price stale?**
- Say: "DNA edits that page in place. We read €34.99 on it today, and two comparison sites dated 29 Nov and today quote the same."
- If pushed: "The phone says both: 'page dated 16 Jun 2025; the price on it is today's'. An old third-party page is shown but never counted."
- Source: `data/cache/evidence.json` (dna.fi `publishedAt` 2025-06-16, puhelinliittymat.fi 2026-11-29, teleoperaattori.fi 2026-12-03); `lib/evidence/dates.ts`.

---

## Sponsors (4)

**S1 Why CREEM?**
- Say: "One checkout priced per person with custom_price, a signed webhook, and 100%-off single-use codes that make the pay-forward a real €0 checkout."
- If pushed: "CREEM's hosted page showed the custom price with VAT included; redeem_count goes 0 to 1 and feeds the wall; Watch is a CREEM subscription."
- Source: `docs/CREEM-TESTS.md` (H1, H2); `lib/creem/discounts.ts`; `lib/creem/watch.ts`; `docs/PITCH-DRAFT.md` Q&A 6.

**S2 Is the payment real?**
- Say: "Real CREEM API calls in test mode: the hosted checkout, signed webhook and discount are CREEM's. No real money moves; the card is 4111."
- If pushed: "HMAC-SHA256 on the raw body, forged gets 401, repeats ignored. If the webhook is late we ask CREEM directly, marked 'poll', not 'signature verified'."
- Source: `app/api/creem/webhook/route.ts`; `app/api/packs/[id]/route.ts` (`WEBHOOK_GRACE_MS` = 4 s in code).

**S3 What does Keenable do that a scraper wouldn't?**
- Say: "Search with published dates plus page fetch, fast enough to try live on every join. The dates are what make our proof rule possible."
- If pushed: "A gap counts only when two hosts quote the same new-customer price with a stated campaign. 44 reads, 22 plans, 6 hosts, each a verbatim quote."
- Source: `lib/evidence/keenable.ts`; `computeGap` in `lib/evidence/index.ts`; `docs/PITCH-DRAFT.md` Q&A 6.

**S4 What's next with each sponsor?**
- Say: "CREEM: automated refunds after 30 days and the €2.99 Watch subscription. Keenable: a reminder before the campaign ends, and more operators by adding hosts."
- If pushed: "Watch is already a real CREEM test subscription with webhooks to the wall; only its monthly re-check is a stub: no cron, no mail."
- Source: SUBMISSION "What's next"; `lib/creem/watch.ts`; `app/api/watch/checkout/route.ts`.

---

## Breadth and /more (4)

**M1 Isn't this just phone plans?**
- Say: "Phone plans first. Same engine on perks, €180 a year *(show `/more/perks`)*, and subscriptions: Adobe €685.92 a year less, official plan. Not on sale yet."
- If pushed: "Perks: 14 verbatim quotes from 11 official pages; code checks each quote is in its page. Spotify Student €66 plus Notion €114 is €180."
- Source: `docs/PITCH-DRAFT.md` Q&A 1; `data/more/perks.json` (annualEur 66 and 114); `data/more/subscriptions.json` (adobe 68592 cents a year).

**M2 Are the /more numbers proven like the phone ones?**
- Say: "Savings come only from official price pages, quoted word for word. Reddit retention reports are counted as what others got, never turned into euros."
- If pushed: "Code dropped 2 sources whose quote failed: a Spotify Duo quote and a ChatGPT Pro page that returned 429. ChatGPT stays in dollars."
- Source: `data/more/subscriptions.json` (`dropped`, chatgpt `savingCurrency` USD); `scripts/more/subscriptions.mjs`.

**M3 Why not just a browser extension?**
- Say: "Your gap is between your bill and a page you never visit. Type your price once; we fetch the proof and sell the message."
- If pushed: "Payment, the pay-forward codes and the room's wall need a server anyway. An extension could be a later front door."
- Source: `app/api/rooms/[roomId]/join/route.ts` (the price you pay is typed, the proof is fetched); `docs/ARCHITECTURE.md` diagram.

**M4 What comes after phones?**
- Say: "Anything with a new-customer price: broadband, energy, insurance. Germany is cached already, but we claim no gap there without a dated new-customer price."
- If pushed: "A new operator is new hosts on the allowlist, 7 today, plus a parser. The big-purchases preview exists; we don't pitch it."
- Source: `lib/evidence/index.ts:13` (`ALLOWED_HOSTS`); `docs/CONTEXT.md` "Room to grow"; README "Coverage". Don't quote big-buys figures: its XM6 sticker quote is from the pink model page (LOG 14:32).

---

## Ethics and legal (4)

**E1 Is scraping operator pages legal?**
- Say: "We read public price pages through Keenable, on an allowlist of 7 hosts, and keep a short quote, link and date: what comparison sites do."
- If pushed: "No login, no personal data from those pages. Honestly, we've had no legal review yet; before scaling, that's first."
- Source: `lib/evidence/index.ts:13` (`ALLOWED_HOSTS`); `lib/evidence/parse.ts` (each number with its page substring).

**E2 Your own Finnish regulator says loyal customers don't pay more?**
- Say: "Right: on average the gap is €1.34 a month, 15%. It's not spread evenly: it sits where the offer ends and price jumps to list."
- If pushed: "We don't claim Finns are robbed. KKV says the market works while enough people ask; we make asking one tap. €72 is one plan, not an average."
- Source: `docs/MARKET-FACTS.md` "The hard question" (KKV 4/2023 foreword p. 8), #3 (p. 17), #4 (p. 18); `app/api/packs/checkout/route.ts:25` (no pack without a proven gap). Never quote the UK £877 as Finnish.

**E3 What do you keep about me?**
- Say: "A first name or 'Judge 1', your plan, what you pay. Card and email go into CREEM's hosted checkout; we keep CREEM's order id."
- If pushed: "State lives in Upstash Redis on the live site, in memory locally. The offer you paste is read once by Claude Haiku."
- Source: `contracts/types.ts` (`Participant`, `ProofPack.creem`); `docs/ARCHITECTURE.md` "Limits of this build".

**E4 Aren't you helping people game DNA?**
- Say: "We only ask DNA for a price DNA already publishes, and DNA decides. A faked win fools our wall, never DNA's billing."
- If pushed: "And it costs the faker a pack: offers post only from a paid pack, once per person. Proving the sender, by reading bills and screenshots, is next."
- Source: `app/api/participants/[id]/offer/route.ts`; SUBMISSION "Honest limits", "What's next".

---

**Never say:** "DNA paid out", "a real DNA reply", "we do subscriptions/perks", "signature verified" unless the pack shows it, "live" over a REPLAY chip, a Finnish euro market size without the word "estimate", any number not in `docs/MARKET-FACTS.md`, any big-buys XM6 figure.

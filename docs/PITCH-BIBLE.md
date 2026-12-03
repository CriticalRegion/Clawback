# Clawback pitch bible

One place for the presenter: the story, what to say, what to show, what never to say. The stage script with exact timings is `docs/PITCH-DRAFT.md` (§A round 1, §B final); this file explains it. Every number here comes from the repo's docs and data files.

Live: https://clawback-theta.vercel.app

---

## 0. Read this at 18:05

**Three sentences to remember**

1. "Kept the same phone plan for years? You probably pay more than someone who joined yesterday."
2. "Clawback shows you the gap for free, then sells you the proof: dated quotes from the company's own pages, and a message asking for the new-customer price."
3. "You pay 20% of a proven gap, money back if it fails, and every win makes the next person's proof free."

**Five features, in this order**

1. **The gap** (free). Judge 1 scans, picks DNA Huoleton Plus 5G 400M, types 40,99. New customers pay €34.99. **Keenable** read the pages.
2. **The proof pack**. **CREEM** prices the checkout for this one person: €14.40. The pack shows "CREEM signature verified".
3. **The win**. A demo offer we wrote. Code checks the price. The claw moves on the wall.
4. **Pay it forward**. CREEM mints a single-use code. Judge 2 redeems the pack for €0.
5. **Same engine, other prices**. Point at the wall strip: €685 a year on Adobe, €180 a year in student perks. Previews.

**Three numbers**

| Number | What it is |
|---|---|
| **€72** | The gap: €40.99 vs €34.99 = €6 a month, over 12 months |
| **€14.40** | The proof pack: 20% of the gap, money back |
| **€0** | The next person's pack after a win |

**Do NOT say**

- "DNA replied" or "DNA paid out". It is **a demo offer we wrote**. Say those words.
- "We sell subscriptions" or "we do perks". They are **previews**, not on sale.
- "Live" over a chip that says REPLAY. Say "a dated quote".
- "Signature verified" unless the pack shows it. Otherwise: "CREEM confirmed the payment".
- Any ChatGPT price. Not verified.
- No live typing in Round 1. Don't open Name anything or Type anything on stage.

**If something breaks**

| What breaks | Do this |
|---|---|
| Pack is slow after Pay | Keep talking: "CREEM is confirming the payment." Don't tap again. |
| Demo offer box fails or hangs over 5 s | Don't tap twice. Teammate sends the backup win. Say: "Same demo offer we wrote, sent by my teammate. Watch the wall." |
| Judge 2 tapped Buy early | "Judge 2, close that tab; your gift arrives by itself." |
| Redeem refused or slow | "The €0 checkout is in our video." Move on. |
| A judge's phone fails | Take your own phone, do it yourself, keep talking. |
| Wifi or the site is dead | Play the backup video muted and say the same lines over it. |

Before you walk up: wall at 100% browser zoom, at least 1280 wide. Rooms reset by the teammate (rehearsal 18:11, demo 18:13).

---

## 1. The story

The person in the story is made up: a composite, not a customer. Never give them a name, never say "one of our users". Say "a student in Helsinki", "your mum", or "you". The only real numbers in the story are DNA's two prices.

**10 seconds** (the opening line of the script)

> "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Same plan, same network."

**30 seconds**

> "Picture a student in Helsinki. Same phone plan for three years. Never late with a bill. She pays €40.99 a month. Today the same operator sells that exact plan to a stranger for €34.99. That's €72 over the twelve-month offer, for being loyal. She could call and ask for the new-customer price. She doesn't. She has no proof, and it feels awkward. Clawback gives her the proof."

**60 seconds**

> "Think of your mum. Same phone plan for years. Same gym. Same insurance. She never switches, because switching is a hassle and she likes things that work.
>
> Here is what happens when you stay. The offer you joined on ends, and the price goes up to list price. Meanwhile the company puts the same plan on its website for new customers, cheaper. One real example, read today: DNA Huoleton Plus 5G 400M. The existing customer pays €40.99. The new customer pays €34.99. Six euros a month, €72 over the twelve-month offer. Call it a loyalty tax.
>
> Everyone knows the fix: ring up and ask for the new-customer price. Almost nobody does it. You don't know the number. You have nothing to point at. And it's an awkward call.
>
> Clawback makes that call easy. It finds the gap for free. It builds the proof: the company's own page, quoted word for word, with the date. It writes the message. And when one person wins, the next person on that plan gets their proof free."

Keep it honest: Finland's regulator found the *average* gap is small (€1.34 a month). The €72 is one plan at the moment an offer ends, not a Finnish average. Never say "Finns overpay hundreds".

---

## 2. What Clawback actually does

**One sentence:** Clawback finds the gap between what you pay and what the same company charges new customers for the same plan, proves it with dated quotes, and sells you a ready-to-send message asking for that price, for 20% of the gap, money back.

**The loop, step by step**

| Step | What happens | What the user sees |
|---|---|---|
| 1. Gap (free) | Scan the QR, pick your plan, type what you pay. Keenable reads the price pages. Code checks each quote is really on the page. A gap counts only when two sites quote the same price. | "DNA sells your exact plan to new customers for €34.99", €72, €6.00 a month. Each price has a chip with its date: LIVE or REPLAY. On the wall: a red dot at €40.99. |
| 2. Must-keeps | Tap what you can't lose. Keenable fetched the plan terms; offers that break them drop. | Chips above Buy: "Keep 60 GB EU data", "No contract". |
| 3. Proof pack | Buy for 20% of the gap (at least €1, at most €29). CREEM runs the checkout at this person's price and confirms the payment. | "Buy proof pack for €14.40". Then the pack: dated proof, a message to DNA in Finnish, "Paid €14.40 via CREEM, signature verified". |
| 4. Ask | The customer sends the message to DNA. When DNA answers, they paste the answer in. | "Got an offer from DNA?" box. On stage: "Use the demo offer" (an offer we wrote). |
| 5. Win | Claude reads the plan and price from the pasted text. Code decides if it matches DNA's own dated page. | Phone: "€72 back". Wall: the claw. Red dot turns gold at €34.99, the room's loyalty tax drops by €72, "Clawed back" counts to €72. |
| 6. Pay it forward | Every win makes CREEM mint a single-use 100% code for the next person on that plan. | Judge 2's phone: "Someone on your plan just won €72 back", "Redeem your proof pack, €0". Wall: "Proof paid forward 1". |

Also there: a share-your-win card (a page and picture for each win), and Watch, €2.99 a month, a CREEM subscription that re-checks your price (the re-check is simulated today).

---

## 3. The features to talk about

**LIVE** = deployed and working on the live site. **PREVIEW** = on the live site, real numbers, nothing on sale. **BRANCH** = not deployed, don't show it.

### Core: phone plans, the full loop (LIVE, on sale in CREEM test mode)

| Feature | What it does | Number on screen | Sponsor doing the work | Say (≤15 words) |
|---|---|---|---|---|
| The gap | Finds the new-customer price for your exact plan | €40.99 vs €34.99, €6 a month, €72 | **Keenable**: 44 reads, 22 plans, 6 hosts | "Same plan, same network: new customers pay €72 less. We prove it." |
| Dated proof | Every price is a word-for-word quote with its date, checked in code | "34,99 €/kk" on the dna.fi dot | **Keenable** | "Every number is a quote with its date." |
| Must-keeps | Drops offers that break what you need | "Keep 60 GB EU data", "No contract" | **Keenable** (plan terms) | "Tap what you can't lose. Offers that break it drop." |
| Proof pack | Proof plus a ready message to DNA | €14.40 (20% of €72; cap €29) | **CREEM**: per-person price, signed webhook | "You pay 20% for proof DNA can't argue with. Money back." |
| The win | Checks a pasted offer against DNA's own page | €72 back; loyalty tax falls by €72 | Claude reads, code decides | "A demo offer we wrote. Code checks the price. Watch the wall." |
| Pay it forward | A win makes the next pack free | €0; "Proof paid forward 1" | **CREEM**: single-use 100% code | "Their win made your proof free." |
| Watch | Monthly subscription to keep checking | €2.99 a month | **CREEM** subscription | "Watch is a real CREEM subscription; the re-check is next." |
| Share your win | A card to share for each win | The win amount | none | "Every win has a card to share." |

### Breadth: same engine, other prices (PREVIEW, no checkout)

| Feature | Status | What it does | Number on screen | Who reads the price | Say (≤15 words) |
|---|---|---|---|---|---|
| Subscriptions (`/more/subscriptions`) | PREVIEW | Finds a cheaper official plan for what you already pay for | Adobe: €685.92 a year less. Spotify Student: €66 a year | **Keenable**, official price pages | "Adobe's own page: €685 a year less on the plan you actually use." |
| Perks (`/more/perks`) | PREVIEW | Adds up what your student status already gets you | €180 a year (Spotify €66 + Notion €114) | **Keenable**, official pages | "Your student status already saves you €180 a year. Official pages, dated." |
| Big buys (`/more/big-buys`) | PREVIEW | Sticker price vs the best shop price, quoted | Sony XM5: €420 → €239, €181 less | **Keenable** | "Sony says €420. Two Finnish shops say €239, quoted today." |
| Electricity (`/more/energy`) | PREVIEW | Compares electricity contracts quoted on the sellers' own pages | €203 a year (Oomi) | Read straight from the sellers' own pages, **not Keenable** | "Electricity: €203 a year, read from the sellers' own pages." |
| Wall strip | LIVE | Cycles these figures under the wall feed all through the demo | €685.92, €181, €180, €203 | same as above | "Same engine, other prices. Previews, not on sale yet." |
| Type anything + "I'm a student" switch (`/more`) | LIVE but flaky | Type what you pay for; Keenable searches, code checks each quote | whatever it finds | **Keenable** | Q&A or final only. If asked, type "Spotify Premium". |
| Name anything (on the wall, press `/`) | LIVE but flaky, takes ~10 s | Same search, shown on the wall as quotes landing one by one | whatever it finds | **Keenable** | **Not in Round 1.** Final only if the team calls it. |
| Photo → price | BRANCH, not deployed, Claude vision untested | Photo of a product → name → same check | none | none | Don't mention it. If asked: "Built on a branch, not tested live." |

In Round 1 the breadth is one sentence and a finger pointing at the wall strip. No phone, no typing.

---

## 4. What stands out

1. **Proof, not promises.** Every price is a word-for-word quote with its date, and code checks the quote is on the page. A gap needs two sites to agree.
2. **We start from the plan you already have.** Comparison sites earn when you switch. We help you stay and pay the new-customer price.
3. **A price for one person.** The fee is 20% of *your* proven gap. CREEM charges exactly that amount for that checkout. No fixed price list.
4. **Every win pays the next one forward.** A win mints a single-use CREEM code, so the next person on that plan pays €0. Student discount apps and cashback apps give you a fixed deal; here customers unlock it for each other.
5. **No gap, no sale.** There is no checkout unless the gap is proven, and it's money back if the company offers nothing lower.

---

## 5. Demo structure

Timings and lines are copied from `docs/PITCH-DRAFT.md`. If that file changes, that file wins. P = presenter, J1 = Judge 1 (pays and wins), J2 = Judge 2 (redeems the gift). "€X" = the red "Loyalty tax in this room" figure on the wall: read it off the wall.

**Before the clock:** pick two judges, phones out. "You're Judge 1, you're Judge 2. Checkout opens a new tab; it comes back by itself. Judge 2: scan when I say, then wait, don't tap Buy."

### Round 1 (1:30)

| Time | Say | On screen | Sponsor | If it fails |
|---|---|---|---|---|
| 0:00-0:08 | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Judge 1, scan this." | Wall with the QR | none | QR won't scan: P joins on their own phone. |
| 0:08-0:15 | "Same plan, same network. Judge 2, scan too, then wait." | J1 picks DNA Huoleton Plus 5G 400M, types 40,99, taps Check my plan. J2 joins, taps nothing. | none | J1 is slow: P takes the phone and types. |
| 0:15-0:28 | "New customers pay €34.99 for your exact plan: €72 over the campaign. Keenable read three pages for this price today; each is a dated quote." | Phone: €34.99, €72, €6.00 a month. Wall: red dot at €40.99, Keenable feed line. | **Keenable** | No feed line or REPLAY chips: "Each price is a quote Keenable read today, with its date." Never "live". |
| 0:28-0:48 | "Seeing the gap is free. You pay 20% for proof DNA can't argue with: CREEM priced this checkout for this one person, €14.40, money back if DNA offers nothing lower." (pack loading) "CREEM confirmed the payment. The pack: dated proof and a message to DNA." | J1 taps Buy proof pack for €14.40. P types the test card and pays. Pack opens. | **CREEM** | Slow: "CREEM is confirming the payment; if the webhook is late, we ask CREEM directly." Checkout won't open: tap Buy once more, then the video. |
| 0:48-0:57 | "DNA writes back. This is a demo offer we wrote; DNA did not send it." (J1 taps) "Code checks the price. Watch the wall." | J1 taps Use the demo offer once. Phone jumps to "€72 back". | Claude reads, code decides | Fails or over 5 s: don't tap twice. Teammate sends the backup win. "Same demo offer we wrote, sent by my teammate. Watch the wall." |
| 0:57-1:02 | (silence) | The claw: red dot to gold at €34.99, loyalty tax drops by €72, Clawed back €72. | none | No claw: say the next line anyway and point at "Clawed back". |
| 1:02-1:10 | "The room's loyalty tax fell by €72. CREEM minted a single-use code: their win made your proof free." | J2: "Someone on your plan just won €72 back", taps Redeem your proof pack, €0. | **CREEM** | Refused or slow: "The €0 checkout is in our video." J2 tapped Buy early: "Close that tab; your gift arrives by itself." |
| 1:10-1:16 | "Same engine, other prices: €685 a year on Adobe, €180 a year in student perks. Previews, not on sale yet." | P points at the wall strip. No tap, no typing. | **Keenable** | Strip not visible: say the line anyway. |
| 1:16-1:30 | "Britain's loyalty penalty: £4 billion a year. In this room: €X. You pay 20% of a proven gap, €14.40 here, money back. One proof serves everyone on that plan, and every win brings the next customer free." | Wall: red Loyalty tax in this room. | both | Short on time: cut the Britain sentence. End on "free". |

### Final (2:30)

| Time | Say | On screen | Sponsor | If it fails |
|---|---|---|---|---|
| 0:00-0:08 | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Judge 1, scan this." | Wall with the QR | none | P joins on their own phone. |
| 0:08-0:15 | "Same plan, same network. Judge 2, scan too, then wait." | J1: DNA Huoleton Plus 5G 400M, 40,99, Check my plan. J2 joins, taps nothing. | none | P takes the phone. |
| 0:15-0:28 | "New customers pay €34.99 for your exact plan: €72 over the campaign. Keenable searched for it just now; each price is a dated quote." | Phone: €34.99, €72, €6.00 a month. Wall: red dot, Keenable feed. | **Keenable** | Chips say REPLAY: use the Round 1 line, "Keenable read three pages for this price today". |
| 0:28-0:38 | "Every number is a quote with its date. A gap only counts when two sites quote the same price." | P clicks the dna.fi dot: "34,99 €/kk" with its dates. | **Keenable** | Panel won't open: skip the click, point at the white dots. |
| 0:38-0:47 | "Judge 1, tap what you can't lose. Keenable fetched the plan terms; offers that break them drop." | J1 taps Keep 60 GB EU data and No contract. | **Keenable** | Nothing drops: "Your plan keeps both, so nothing drops." |
| 0:47-1:09 | "Seeing the gap is free. You pay 20% for proof DNA can't argue with: CREEM priced this checkout for this one person, €14.40, money back if DNA offers nothing lower." (pack loading) "CREEM confirmed the payment. The pack: dated proof and a message to DNA, in Finnish." | J1 taps Buy; P types the test card; pack opens. Don't tap "Send it to DNA now". | **CREEM** | Same as Round 1. |
| 1:09-1:18 | "When DNA answers, you paste it here. For the stage, this is a demo offer we wrote; DNA did not send it." | J1 taps Use the demo offer once. | none | Teammate sends the backup win. |
| 1:18-1:23 | "Claude reads the plan and price; code decides. Watch the wall." | Phone jumps to "€72 back". | Claude | Same. |
| 1:23-1:28 | (silence) | The claw. | none | Point at "Clawed back". |
| 1:28-1:37 | "The room's loyalty tax fell by €72. CREEM minted a single-use 100% code: their win made your proof free." | J2 redeems for €0. Proof paid forward 0 → 1. | **CREEM** | "The €0 checkout is in our video." |
| 1:37-1:52 | "Phone plans first. The same engine runs on subscriptions, €685 a year less on Adobe, and on any product you buy. €180 a year your student status already saves you, read from the official pages with Keenable. Packs not on sale yet." | P's phone on `/more/perks`: €180 a year, Spotify €66, Notion €114. | **Keenable** | Page slow: stay on `/more` or the wall strip, same line. |
| 1:52-2:01 | "Britain measured the loyalty penalty: £4 billion a year. Nobody measures it here; we measure it per plan, with Keenable." | P walks to the wall. | **Keenable** | none |
| 2:01-2:05 | "Loyalty tax in this room: €X a year." | Red figure on the wall. | none | none |
| 2:05-2:23 | "Who pays? You do, only for proof: 20% of the gap, money back if it fails. We earn only when the gap is proven. Every win makes the next customer free: that's our acquisition." | Wall: Clawed back €72, Proof paid forward 1. | **CREEM** | none |
| 2:23-2:30 | "Keenable proves the price is real. CREEM turns the proof into money. Clawback: claw it back." | End. | both | none |

In a big room, say at setup: "Only the two judges scan, please." If the whole thing is dead: backup video, muted, same lines.

---

## 6. How we sell and why people pay

**Who pays:** the customer. Nobody else. Seeing the gap is free.

**How much:** 20% of the proven gap. At least €1, at most €29. In the demo: 20% of €72 = €14.40. The customer keeps 80%.

**Why it's fair:**
- No proven gap, no checkout. We can't sell a pack on a guess.
- Money back if the company offers nothing lower within 30 days.
- What you buy is the work: the dated proof and a ready-to-send message in Finnish. Yes, you could do it yourself in an evening.

**Recurring:** Watch, €2.99 a month, a CREEM subscription. The checkout and webhook are real (test mode). The monthly re-check is simulated today.

**Unit economics, in honest words:**
- Proof is cached per plan: 44 Keenable reads cover 22 plans for everyone on them.
- Each join also tries a live Keenable read. That costs Keenable calls per person. It can be switched off.
- Each pasted offer costs one Claude read.
- The €0 gift is ours to fund: a 100% code on our own product, paid from pack fees. It is our customer acquisition cost.
- Don't say "pure margin" or "per plan, not per person". Say: "We earn only when the gap is proven."

**Growth loop:** every win makes the next person's pack free, and the gift shows up on their phone by itself. Every win also has a share card. Each win is an advert with a real number on it.

**Next categories, and why the same engine fits:** the engine is always the same three steps. Keenable reads a price from the seller's own dated page. Code checks the quote. CREEM charges 20% of the proven gap and pays wins forward.
- Built as previews today: subscriptions, student perks, big buys, electricity.
- Next, not built: broadband (same operators, same kind of page), insurance renewals, gym memberships, banking fees. Say "next", never "we do".

**Market numbers**

| Number | Source | Measured or estimate |
|---|---|---|
| 9 million mobile subscriptions in Finland | Traficom | Measured |
| People who shop around yearly pay €1.34 a month (15%) less | KKV, Finland's competition authority, 2023 | Measured |
| Price jumps at month 12 and 24, when the offer ends; 55% move within four months | KKV 2023 | Measured |
| UK loyalty penalty: £4.1 billion a year across five markets | Citizens Advice, 2018 | Measured (UK, not Finland) |
| UK mobile overpayment more than halved after end-of-contract notices, £182m to £83m | Ofcom, 2021 | Measured (UK) |
| About 350,000 degree students in Finland | Statistics Finland (two figures added by us) | Estimate (our sum) |
| About €1.9 billion a year spent on voice-plus-data plans in Finland | Our arithmetic from Traficom and one operator's report | Estimate |
| About €16-38 million a year left on the table in Finnish mobile | Our arithmetic from KKV | Estimate |

**What we have not measured:** how often an operator says yes, how many people buy a pack after seeing the gap, how many redeem a gift. This room is the first test. If asked for a number we don't have: "I don't have a verified number for that."

---

## 7. Judges

### How to work with them

1. **Before the clock**, pick two judges who already have a phone in their hand. Give them roles out loud: "You're Judge 1. You're Judge 2."
2. **Judge 1:** scan, pick DNA Huoleton Plus 5G 400M, type 40,99, tap **Check my plan**. Later: **Buy proof pack for €14.40**, then **Use the demo offer** (once).
3. **Judge 2:** scan, join the same plan, then wait. "Don't tap Buy. Your gift arrives by itself." Then tap **Redeem your proof pack, €0**.
4. **The card:** P types it. Test card 4111 1111 1111 1111, 12/30, 123. Tell them: "Test mode, no real money."
5. **Tell them once:** "Checkout opens a new tab; it comes back by itself."
6. **If a phone fails** (no camera, no signal, wrong page): don't debug. Take your own phone, do that judge's part yourself, keep talking. If both fail, the teammate sends the backup win, or play the video.
7. **Never** let a judge type into Name anything or Type anything in Round 1.
8. In Q&A, if they ask about breadth, hand them your phone on `/more/perks` or `/more/subscriptions`. Not big-buys typing.

### The 12 likely questions (answers ≤25 words)

The three hardest are 1, 2 and 3.

1. **Isn't the demo offer fake?** "Yes, and we say so on stage. We wrote it; the wall labels it 'demo offer'. The checks it passes are real code."
2. **Why pay €14.40 for a price that's public?** "The gap is free so you trust it. €14.40 buys the ready-to-send Finnish message with dated proof, money back if DNA offers nothing lower."
3. **What's live and what's REPLAY?** "Every join tries a live Keenable read; after 2.8 seconds it shows our cache: 44 reads, 22 plans, 6 hosts, labelled REPLAY with times."
4. **Why would DNA match it?** "DNA already sells this exact plan for €34.99 on its own dated page. Matching keeps a customer it would otherwise lose to its own campaign."
5. **Has DNA actually replied?** "Not yet. The gold dot on stage is a demo offer we wrote, and the wall and phone label it 'demo offer'."
6. **Could anyone type 34,99 and win?** "Yes, after buying a pack. Code checks the price, not the sender. One win per person, own phone only. DNA pays nothing either way."
7. **How do you make money?** "The customer pays 20% of the proven gap, at most €29, money back. One fee funds the next free pack. Recurring: Watch, €2.99 a month."
8. **Who pays for the €0 gift?** "We do: a 100%-off, single-use code on our own product, paid from pack fees. It's our acquisition cost."
9. **Isn't this a comparison site?** "Comparison sites need you to switch. We monetise staying: dated proof of your own operator's price, a ready message, paid only on a proven gap."
10. **Isn't this just phone plans?** "Phone plans first. Same engine on subscriptions and perks: Adobe €685.92 a year less, perks €180 a year. Previews, not on sale yet."
11. **Your regulator says the average gap is €1.34 a month. Small market?** "Right, on average. The money is where an offer ends: €72 here. Broadband and insurance are next: Britain measured £4.1 billion a year."
12. **What if DNA says no?** "Money back if DNA offers nothing lower in 30 days. Today we refund by hand in the CREEM dashboard; automating it is next."

**If a sponsor engineer pushes**

- CREEM, "who sets the price?": "We compute 20% of the proven gap; CREEM charges exactly that on its hosted checkout. We never touch the card."
- CREEM, "what does 'signature verified' mean?": "The pack says it only after the webhook signature checks out. If the webhook is late we ask CREEM, and the pack says 'confirmed by CREEM'."
- Keenable, "live or cache?": "Live pages replace their cached copies under the same rules. Otherwise the chip says REPLAY with the time."
- Keenable, "are you allowed to read these pages?": "Public price pages, a short dated quote and a link. No login, no personal data. Legal review before scaling."
- "Why these two sponsors?": "Keenable is the proof: dated pages quoted word for word. CREEM is the money: per-person price, payment confirmation, single-use codes that pay forward."

More: `docs/QA-DRILL.md` (25 questions) and `docs/HOSTILE-QA.md`.

---

## 8. Honest limits (say them before anyone asks)

- **No real DNA reply yet.** The win on stage is a demo offer we wrote. The screen says so and so do we.
- **We prove the price, not the sender.** Code checks a pasted offer matches DNA's own dated page. It does not prove DNA sent it.
- **CREEM is in test mode.** No real money moves. Refunds are done by hand in the CREEM dashboard.
- **Watch's monthly re-check is simulated.** The €2.99 subscription itself is real (test mode).
- **REPLAY is a cache.** Many prices on screen are dated quotes from today's cache, not read this second. The chip says which.
- **Everything under /more is a preview.** Real numbers, no checkout. Electricity is read straight from the sellers' pages, not through Keenable.
- **Type anything and Name anything are flaky.** They sometimes find nothing. That's why there's no live typing in Round 1.
- **Photo → price is on a branch.** Not deployed, not tested with a real photo.
- **The €72 is not forever, and not an average.** It's €6 a month over DNA's 12-month offer, on one plan. Finland's average gap is €1.34 a month.
- **We have no conversion numbers.** Nobody has measured how often operators say yes to this. Hence money back.

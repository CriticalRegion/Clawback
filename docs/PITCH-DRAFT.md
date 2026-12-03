# Pitch draft: depth first, then breadth (proposal for @bhavin)

A proposal only. `.hackathon/PITCH.md` is @bhavin's: take what you like. Written 3 Dec, 14:20 UTC, against main `b4b4ad7`. **v2:** round 1 trimmed after a strict judge said the path was overloaded.

**Legend:** **P** = presenter says (quoted, at 2.5 words/s per docs/PITCH-TIMING.md). **J1 / J2 / J3** = what a judge does on their own phone. **W** = what the wall shows. Every spoken line names the sponsor doing the work.

**What's merged (checked 14:20 UTC):**
- On main: the whole phone-plan path, the live Keenable read on every join (REPLAY after 2.8 s), and the `/more` index page (three cards and the "not on sale yet" line).
- Built but not on main yet: the "Got an offer from DNA?" box with the "Use the demo offer" button (`components/phone/PackView.tsx`, `app/api/participants/[id]/offer/route.ts`, local and uncommitted at 14:20).
- In the repo (`ls app/more`): `/more/perks` and `/more/subscriptions`. There is no `/more/big-buys` page, so the final reveals perks then subscriptions only. Check both are on live before the stage.
- Lines marked **(if merged)** depend on those two pieces. The fallback for each is on the same line.

---

## A. Round 1, 18:15: 1:30 pitch and demo (then 1:30 Q&A)

About 160 spoken words in 90 s; the rest of the time is judges tapping.

| Time | Who | Line or action |
|---|---|---|
| 0:00-0:08 | **P** | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Same plan. Judge 1, scan this." |
| | **W** | QR on the wall from second 0. |
| 0:08-0:22 | **J1** | Picks DNA Huoleton Plus 5G 400M, types 40,99, taps Check my plan. |
| | **P** | "Keenable read that live as you joined: DNA sells your exact plan to new customers for €34.99. Dated, quoted word for word. €6 a month, €72 over the campaign." |
| | **W** | The red dot (Judge 1) above the white dots, Keenable LIVE in the feed. |
| 0:22-0:28 | **J1** | Taps "Keep 60 GB EU data" and "No contract". |
| | **P** | "Keenable fetched the terms. Offers that break your must-keeps drop out." |
| 0:28-0:42 | **J1** | Taps Buy proof pack €14.40. **Presenter types 4111 1111 1111 1111 on Judge 1's phone** while **J2** scans the QR and joins (the card wait uses the time the old `/more` beat took). |
| | **P** | "CREEM priced this checkout for this one person: 20% of €72. CREEM's signed webhook opens the pack." (keep talking if the poll takes ~10 s) |
| 0:42-0:56 | **P** | "Now DNA writes back. This is a **demo offer we wrote**, DNA did not send it." *(Say "demo offer" before the claw.)* |
| | **J1** | Scrolls to "Got an offer from DNA?" and taps **Use the demo offer** **(if merged)**. Fallback: the teammate runs `post-win.mjs`, same words. |
| | **P** | "Code checks the plan and price against DNA's own dated page that Keenable read." |
| | **W** | THE CLAW drops Judge 1's red dot to gold at €34.99; Clawed back €72. |
| | **P** | "Clawed back, €72. CREEM just minted a single-use 100% code." |
| 0:56-1:06 | **J2** | Scans; the phone says "Someone on your plan just won €72 back"; taps Redeem; €0 checkout. |
| | **P** | "Their win paid for your proof: a CREEM €0 checkout." |
| | **W** | Proof paid forward 0 → 1. |
| 1:05-1:10 | **P** | "Phone plans first. The same engine works on any price someone else pays less for: subscriptions, big purchases, perks you already have." (one spoken line, no tap) |
| 1:10-1:30 | **P** | "Britain measured the loyalty penalty at £4 billion a year. Nobody measures it here, so we measure it per plan, live, with Keenable." Point at the wall: **"Loyalty tax in this room: €X"**. |

Keep `/more` open on the presenter's phone for Q&A. "Isn't this just phone plans?" → show `/more/perks`: "€180 a year your student email already pays for, read from the official pages with Keenable." (Spotify student €66 + Notion €114, both exact in `data/more/perks.json`; GitHub's €110.54 is marked approximate and is not in the €180.)

Re-time on rehearsal: the 1:06-1:20 `/more` beat is gone, so the rows above may finish earlier than their stamps.

---

## B. Final, 20:00: 2:30 on stage

Same depth path with more room for the proof rule and the honesty, a 15 s `/more` reveal (perks, then subscriptions), and 20 s of business. About 290 spoken words.

| Time | Who | Line or action |
|---|---|---|
| 0:00-0:12 | **P** | "If you've kept the same phone plan for years, you probably pay more than someone who joined yesterday. Same plan, same network, a higher price for being loyal. Judge 1, scan this." |
| 0:12-0:32 | **J1** | DNA Huoleton Plus 5G 400M, 40,99, Check my plan. |
| | **P** | "Keenable searched and read the pages live as you joined, in about two seconds. DNA sells your exact plan to new customers for €34.99 a month. That's €6 a month, €72 over the campaign." |
| | **W** | Presenter taps the dna.fi dot: the verbatim "34,99 €/kk", with the read date. |
| | **P** | "Every number is a quote with its date. A gap only counts when two sites quote the same price." |
| 0:32-0:42 | **J1** | Taps the two must-keeps. |
| | **P** | "Keenable fetched the plan terms: the offers that drop your EU data or lock you in fall away, and the clause is quoted." |
| 0:42-1:00 | **J1** | Buy €14.40, CREEM test card. |
| | **P** | "CREEM prices each checkout per person: 20% of the proven gap, at most €29. Money-back if no lower offer comes in 30 days. CREEM's signed webhook unlocks the proof and the message to DNA, in Finnish." |
| | **J1** | Taps Send it to DNA now. **W:** "Judge 1 just asked DNA for €72 back, with proof". |
| 1:00-1:20 | **P** | "When DNA answers, you paste it here. For the stage we use a **demo offer we wrote**, DNA did not send it." |
| | **J1** | Taps **Use the demo offer** in "Got an offer from DNA?" **(if merged; fallback `post-win.mjs`)**. |
| | **P** | "Claude reads the plan and price out of the text, and code decides: same plan, at or below DNA's own dated price." |
| | **W** | THE CLAW: red dot to gold at €34.99, Clawed back €72. |
| | **P** | "€72 clawed back. And CREEM minted a single-use 100% code for the next person on this plan." |
| 1:20-1:35 | **J2** | Scans; "Someone on your plan just won €72 back"; Redeem; €0 checkout. |
| | **P** | "Their win paid for your proof. CREEM, €0, no card." **W:** Proof paid forward 0 → 1. |
| 1:35-1:50 | **P** | "Phone plans first. The same engine works on any price someone else pays less for." |
| | **J3** | Opens `/more/perks`, then back and `/more/subscriptions` (about 15 s). |
| | **P** | "Perks: €180 a year your student email already pays for, read from the official pages with Keenable. Subscriptions: the cheaper official plans, each with its source. Packs not on sale yet." |
| | Fallback | If a sub-page 404s on live: stay on `/more` and read the cards aloud. |
| 1:50-2:05 | **P** | "We measure the loyalty tax per plan, live. The wall shows it: Loyalty tax in this room, €X." |
| 2:05-2:30 | **P** | "Britain measured the loyalty penalty at £4 billion a year. Nobody measures it here, so we measure it per plan, live, with Keenable. We take 20% of the gap we prove, only once it's proven, and every win pays the next proof forward. Keenable proves the price is real, CREEM turns the proof into money. Clawback: your operator sells your exact plan cheaper. Claw it back." |

---

## The market number (checked 14:20 UTC)

**On stage (v2):** "Britain measured the loyalty penalty at £4 billion a year. Nobody measures it here, so we measure it per plan, live, with Keenable." No year and no "Put us through" unless asked. Source detail below.

**Detail:** "£4.1 billion a year", Citizens Advice super-complaint to the CMA, press release of 27 Sep 2018: "British consumers lose £4.1 billion a year to the loyalty penalty", across "5 essential markets (mobile, broadband, home insurance, mortgages and savings)"; on average £877 per affected household a year. Source: citizensadvice.org.uk, "Citizens Advice issues super-complaint as loyal customers continue to be penalised by over £4 billion a year". The CMA's own response (19 Dec 2018, "Tackling the loyalty penalty") says "around £4 billion" for the same five markets. If a judge pushes, say "around £4 billion, the CMA agreed".

**Don't use as the headline (Finland):** KKV *Tutkimusraportteja 4/2023*, "Kilpailuttamiskäyttäytyminen yksityisasiakkaiden mobiililiittymämarkkinoilla". It finds that consumers who shop around once a year or more pay on average €1.34 a month (15%) less than passive ones, and €1.67 (18%) less if they shopped around even once in 3 years. The same report's foreword says passive customers do not pay a significantly higher price on average. That cuts against us, so use it only if asked "is this a thing in Finland?": "Finland's competition authority measured 15% for people who shop around; we get you that price without switching." No Traficom or BEREC loyal-vs-new figure was found, so none is claimed.

---

## Q&A addendum (the new parts, 6 questions)

1. **"Isn't this just phone plans?"** Phone plans are the first because the gap is cleanest there: the operator publishes the new-customer price for your exact plan. The engine is three parts that don't care about phones: Keenable proves a price someone else pays, CREEM prices the proof and mints the pay-forward code, and code checks a win. `/more/perks` and `/more/subscriptions` show the next ones, each read with Keenable today. Their packs are not on sale yet, so say "next", never "we do".
2. **"Why would DNA match an intro price?"** Because the alternative is losing you to its own campaign: DNA sells the same plan to a new customer for €34.99 today, dated on DNA's own page. The pack asks DNA to keep a customer it already has at a price it already offers, with the proof attached and the message written. We have no real DNA reply yet, so don't claim one. If no lower offer comes in 30 days, the €14.40 is refunded (by hand in the CREEM dashboard today).
3. **"How do you verify an offer someone pastes? Can't I type anything?"** Claude only reads the plan and price out of the text. Code checks that plan and price against the operator's own dated page that Keenable read: a different plan is rejected, and the price must be at or below the quoted new-customer price. One win per person, only after a paid pack (a €0 gift counts), on your own plan only, rate-limited. It proves the offer matches DNA's public price, not that DNA sent it, and we say so. That's why the stage one is labelled "demo offer".
4. **"How do the `/more` previews make money?"** Same model as phone plans once they're on sale: 20% of the proven gap, at most €29, through a CREEM checkout. For a subscription that's the cheaper official plan or a retention offer, and for a big purchase the gap between the sticker price and the cheapest shop. Today they are previews with no checkout. Affiliate fees on switches would be a second line (estimate, not built).
5. **"What's live and what's cached?"**
   - Live: every join runs a Keenable search and fetch for that plan (about 2-3 s), and the card says LIVE with the time. After 2.8 s, or if Keenable is down, it falls back to the cache, labelled REPLAY with the read time.
   - Cached: the cache is 44 reads, 22 plans, 6 hosts, refreshed today. The `/more` pages show a cached Keenable read with one "Check live" (if merged).
   - CREEM is live in test mode: real checkout, real signed webhook, real discount, no real money.
6. **"Why CREEM and Keenable?"**
   - Keenable is the proof: dated pages we can quote word for word, search plus fetch, fast enough to run on every join.
   - CREEM is the money: a per-person `custom_price`, a signed webhook that unlocks the pack, merchant of record for EU consumer sales, and single-use 100% discount codes, which are the pay-forward loop. The wall counts them from CREEM's checkout events.
   - The win ties the two together: Keenable's page is what the offer is checked against, and CREEM's code is what the win mints.

**Don't say:** "DNA paid out", "a real DNA reply", "we do subscriptions", or that the `/more` packs are on sale.

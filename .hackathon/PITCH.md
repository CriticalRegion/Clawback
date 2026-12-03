# Pitch: Clawback (1.5 min demo + 1.5 min Q&A)

Tagline: Your operator sells your exact plan cheaper. Claw it back.
Judges: no JUDGES.md for this event, so the script is cut to the five equal criteria (technical, CREEM + Keenable, business, creativity, demo): every beat names which sponsor call the judge is watching.
Stage notes: wall on the projector from the public host if the deploy is up (runbook "Phones and the QR"), two judges' phones, rooms reset, backup video open in a tab once recorded. Round 1 is this script (1:30). Final (2:30): same beats, plus 30 s on business and 30 s on the pay-forward loop.

## Script
Every beat names the sponsor doing the work on screen. Words per beat are kept at the dry-run length in docs/PITCH-TIMING.md (cut 1-6 applied), total 90 s.
- 0:00-0:10 Opening: "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Scan this." (QR on the wall from second 0.)
- 0:10-0:25 Judge 1, KEENABLE: they pick DNA Huoleton Plus 5G 400M and type €40.99. Phone: "DNA sells your exact plan for €34.99. That is €6 a month, €72 over the campaign." Say: "Keenable just read DNA's own page, and two more." The wall rings one dot in cyan with "live 0.6 s" and a KEENABLE LIVE feed line (the live read runs by itself when the first person joins; it is a Keenable fetch of teleoperaattori.fi, so say "Keenable just read this page live", not "DNA's page"). Tap the dna.fi dot for the verbatim "34,99 €/kk", dated, labelled REPLAY (cached Keenable read).
- 0:25-0:32 Must-keeps, KEENABLE FETCH: they tap "Keep 60 GB EU data" and "No contract". Say: "Keenable fetched the plan terms: DNA's own 20M drops, only 50 GB EU data." DNA 400M and Elisa 400M stay at €34.99.
- 0:32-0:44 Buy, CREEM: Judge 1 taps "Buy proof pack for €14.40"; presenter fills test card 4111 1111 1111 1111 while saying: "CREEM priced this checkout for this person: 20% of €72, €14.40." Then: "CREEM verified the signature, and the pack opens." They tap "Send it to DNA now"; the wall shows "Judge 1 just asked DNA for €72 back, with proof". (On localhost CREEM's checkout is polled after 10 s: keep talking.)
- 0:44-0:54 The win (THE CLAW), teammate posts it by API: "A written offer for the same plan, a demo one we wrote." Code checks it against the price Keenable read on DNA's own page; the claw sets the red dot down gold at €34.99; "Clawed back" counts to €72. Say: "CREEM minted a 100% code from that win." (Say "a real DNA reply" only if confirmed.)
- 0:54-1:04 Judge 2, CREEM discount: already joined during checkout; taps Redeem, presenter types e-mail and name. Say: "Someone on your plan just won and paid for your proof. That is a CREEM 100% code, single use, €0 checkout." The wall ticks "Proof paid forward 0 → 1", counted from CREEM's checkout events.
- 1:04-1:12 Why now: "DNA sells this plan for €34.99 to new customers today, and Keenable lets us prove that per plan, dated and quoted, for cents a day."
- 1:12-1:20 The ask: "Keenable proves the gap, CREEM takes the €14.40 and pays it forward. Put us through, and by the final there will be more real wins on the wall."

## Q&A
1. Q: Why would DNA give money back because of a €14.40 pack? A: The pack doesn't ask for a favour: it shows DNA's own page selling your exact plan for €34.99 today, dated and quoted, plus the message to send; and if no lower offer comes within 30 days, we refund the €14.40 by hand in the CREEM dashboard. (We have no proven real case yet unless the team confirms the written offer is a real DNA reply; otherwise say the gold dot is a demo win.)
2. Q: Why would anyone pay after they've seen the gap? A: The gap is free; the dated evidence, the links and the message to the operator only unlock when the pack is paid, and it's money-back.
3. Q: Isn't this a comparison site? A: Comparison sites help you switch to a new plan; we start from the plan you already have and arm you to get the new-customer price from your own operator.
4. Q: Where do the prices come from, and what if they're stale? A: A cache of 43 Keenable reads across 22 plans from 5 allowlisted hosts, refreshed today at 12:51 and labelled REPLAY; a gap only counts as proven when at least two hosts quote the same price and the campaign length is stated, and an old third-party page is shown but not counted. German plans have list prices only, so we claim no gap there.
5. Q: What if Keenable or the wifi fails on stage? A: Every price comes from the cache labelled REPLAY with its read time; the one live call gives up after 12 seconds at most and shows the cached source as REPLAY, and we play the backup video if the app itself is unreachable. (Say the video line only once it is recorded.)
6. Q: Why CREEM and not Stripe? A: CREEM is merchant of record for consumer sales in the EU, the price is set per person from the evidence (custom_price), and a verified win mints a CREEM discount whose redemption we count from CREEM's checkout events, with CREEM's own counter as a cross-check.
7. Q: How do you know the webhook is real? A: We verify the creem-signature HMAC on the raw body and ignore repeated event ids; a forged signature gets 401 and changes nothing.
8. Q: How is the win verified, is an LLM deciding? A: The model only reads the plan name and price out of the free-text offer; plain code decides: an offer naming a different plan is rejected, and the price must be at or below a new-customer price quoted on a cached page, the operator's own first. It does not prove the offer is genuine.
9. Q: Is the €72 permanent savings? A: No: it's the gap over the 12-month campaign, and we say so on the card.
10. Q: How do you make money beyond the pack? A: 20% of the proven gap per pack (at most €29); later the same engine covers other countries and categories, with operator affiliate fees on switches as a second line (estimate, not built).
11. Q: Why Keenable? A: The product is evidence, and Keenable gives us dated pages we can quote: search finds the operator and comparison pages with their published dates, fetch (with content.schema when we rebuild the cache) returns the page text, and every price on the wall is a verbatim quote from that read. 43 reads, 22 plans, 5 hosts. The live check is one real Keenable fetch with max_age_hours 0 that runs when the first person joins and falls back to the cache labelled REPLAY after 12 s.
12. Q: Why CREEM? A: Three things CREEM does in the money path. It prices each checkout per person (custom_price = 20% of that person's proven gap, at most €29). It tells us the payment happened by signed webhook, with a poll of the checkout after 10 s as fallback. And it mints a single-use 100%-off discount per verified win, which is the pay-forward loop; the redeem count on the wall is from CREEM's checkout events with CREEM's own counter as a cross-check. Take CREEM out and there is no pack, no unlock and no loop.
13. Q: Could this run without both sponsors? A: Not the demo: without Keenable the numbers are unquoted claims; without CREEM nothing is priced, paid or paid forward. Keenable is the proof, CREEM is the money, and the win ties them: Keenable's page is the price a win is checked against, and CREEM's discount is what the win mints.
Not built (room to grow is judged):
- Automated refunds: the CREEM refund call is only exercised by a test script (scripts/creem-sandbox.ts, CHECK 4), not wired into the app; today a refund is done by hand in the CREEM dashboard. How we'd add it: CREEM refund on the order's transaction id when no lower offer is logged in 30 days.
- Public deploy with persistent rooms: the Upstash Redis store adapter is built; the Vercel project and keys are not set up yet (docs/DEPLOY.md). Drop this line if the deploy is live by the pitch.
- Reading bills or screenshots: how we'd add it: the same win reader on an uploaded image, still verified in code against the evidence.
- Reminder before the campaign price ends: how we'd add it: a dated job per paid pack that re-checks the plan a month before the term ends.
- More operators and countries: how we'd add it: add hosts to the allowlist and plans to the refresh script; the gap logic is per plan, not per country.
- Sending the message for the customer: how we'd add it: today it's a mailto with the script; next is the operator's own contact form, still sent by the customer.

If merged (not in main today: do not say on stage unless the branch is merged and checked):
- bhavin keenable-live: a live Keenable search + fetch on every join. Today only one live fetch runs, on the first join.
- abhi creem-deep: CREEM products, a customer portal link and a EUR 2.99/month "Clawback Watch" subscription. Today there is one one-time product; no portal link, no subscription.

## Commercial line
The customer pays 20% of the proven gap, at most €29 (€14.40 to claim €72 on DNA Huoleton Plus 5G 400M), money-back if no lower offer arrives in 30 days (refunded by hand in the CREEM dashboard today), with CREEM as merchant of record; evidence costs per plan, not per user (about $1-2 a day for 20-50 plans, estimate).

## Backup video shots
1. Wall on screen, empty room, QR visible. Said: "If you've kept the same phone plan for years, you're probably paying more than someone who signed up yesterday."
2. Phone: pick DNA Huoleton Plus 5G 400M, type 40,99, Check my plan; the gap card "€34.99 … €72 over the campaign"; cut to the wall's red dot above three dated white dots. Said: "Keenable reads DNA's own page and two others, dated and quoted."
3. Wall: tap the dna.fi dot; tap "Check live", then the show-your-work panel with "34,99 €/kk" underlined and the REPLAY time. Said: "One read live; every number is a verbatim quote with its date."
4. Phone: tap the two must-keeps; two offers drop with their clause. Said: "Keep what you need; offers that break it drop out."
5. Phone: Buy proof pack €14.40, CREEM test checkout, card 4111, pack opens, Send it to DNA now; wall feed line. Said: "CREEM's signed webhook unlocks the proof and the message."
6. Wall: THE CLAW grabs the red dot at €40.99 and sets it down gold at €34.99; Clawed back counts to €72. Said: "A written offer for the same plan, a demo one, checked in code against DNA's own price."
7. Second phone: gift screen, Redeem €0, pack opens; wall Proof paid forward 0 → 1. Said: "Every win pays for the next person's proof."
8. Wall, final state. Said: "Clawback. Your operator sells your exact plan cheaper. Claw it back."

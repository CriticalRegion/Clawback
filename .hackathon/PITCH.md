# Pitch: Clawback (1.5 min demo + 1.5 min Q&A)

Tagline: Your operator sells your exact plan cheaper. Claw it back.
Judges: no JUDGES.md for this event, so the script is cut to the five equal criteria (technical, CREEM + Keenable, business, creativity, demo): every beat names which sponsor call the judge is watching.
Stage notes: wall on the projector from the public host (runbook "Phones and the QR"), two judges' phones, rehearsal room reset, backup video open in a tab. Round 1 is this script (1:30). Final (2:30): same beats, plus 30 s on business and 30 s on the pay-forward loop.

## Script
- 0:00-0:10 Opening: "If you've kept the same phone plan for years, you're probably paying more than someone who signed up yesterday, for the exact same plan. Who here is on a Finnish plan? Scan this."
- 0:10-0:25 Live demo, Judge 1 (Keenable): they pick DNA Huoleton Plus 5G 400M and type €40.99. Their phone: "DNA sells your exact plan to new customers for €34.99. €72 over the campaign." The wall: their red dot high, three white dots below with host and date, DNA's own page first; tap one to show the verbatim "34,99 €/kk" Keenable read.
- 0:25-0:32 Must-keeps (Keenable Fetch + schema): they tap "Keep 60 GB EU data" and "No contract". Two cheaper offers drop with the clause quoted ("EU Data 50 Gt"). DNA's own €34.99 stays.
- 0:32-0:44 Buy (CREEM): "Buy proof pack for €14.40", 20% of the €72, test card 4111. CREEM's signed webhook opens the pack: sources, dates and the message for DNA. They tap "Send it to DNA now"; the wall shows "Judge 1 just asked DNA for €72 back, with proof". (On localhost the pack opens by the 10 s poll: keep talking.)
- 0:44-0:54 The win (THE CLAW): "This morning our teammate's written offer came in for the same plan." Code checks it against DNA's own page; the claw drops, grabs the red dot at €40.99 and sets it down gold at €34.99; "Clawed back" counts to €72. CREEM mints a single-use pay-forward from that win.
- 0:54-1:04 Judge 2 (CREEM discount): scans, same plan: "Someone on your plan just won. They paid for your proof." Redeem, €0 checkout, pack opens; the wall ticks "Proof paid forward 0 → 1".
- 1:04-1:17 Why now: operators are in campaign season right now (DNA €34.99 for 12 months, Telekom's Black Days until 7 Dec), and Keenable lets us prove a price per plan, dated and quoted from allowlisted pages, for cents a day instead of per user.
- 1:17-1:30 The ask: "Judge 1 just paid €14.40 to ask for €72 back. Put us through, and by the final we'll have more real wins on the wall."

## Q&A
1. Q: Why would DNA give money back because of a €14.40 pack? A: The pack doesn't ask for a favour: it shows DNA's own page selling your exact plan for €34.99 today, dated and quoted, plus the message to send; and if no lower offer comes within 30 days, the €14.40 is refunded. (Lead with the teammate's written offer only if the team confirms it's a real DNA reply; otherwise say the gold dot is a demo win.)
2. Q: Why would anyone pay after they've seen the gap? A: The gap is free; the dated evidence, the links and the message to the operator only unlock when the pack is paid, and it's money-back.
3. Q: Isn't this a comparison site? A: Comparison sites are paid by operators to sell new plans to new customers; we start from the plan you already have and arm you to get the new-customer price from your own operator.
4. Q: Where do the prices come from, and what if they're stale? A: 43 Keenable reads across 22 plans from 5 allowlisted hosts, refreshed this morning; a gap only counts as proven when at least two hosts quote the same price with a stated campaign length, and an old third-party page is shown but not counted.
5. Q: What if Keenable or the wifi fails on stage? A: Every price comes from the cache labelled REPLAY with its read time; the one live call falls back to the cached source in milliseconds, and a backup video is ready.
6. Q: Why CREEM and not Stripe? A: CREEM is merchant of record for consumer sales in the EU, the price is set per person from the evidence (custom_price), and every win mints a CREEM discount whose redemption we read back.
7. Q: How do you know the webhook is real? A: We verify the creem-signature HMAC on the raw body and ignore repeated event ids; a forged signature gets 401 and changes nothing.
8. Q: How is the win verified, is an LLM deciding? A: The model only reads the price out of the free-text offer; plain code decides: same plan, price at or below a dated new-customer price quoted on the operator's own page.
9. Q: Is the €72 permanent savings? A: No: it's the gap over the 12-month campaign, and we say so on the card.
10. Q: How do you make money beyond the pack? A: 20% of the proven gap per pack; later the same engine covers other countries and categories, with operator affiliate fees on switches as a second line (estimate, not built).
Not built (room to grow is judged):
- Refund flow on stage: how we'd add it: CREEM refund on the order's transaction id when no lower offer is logged in 30 days.
- Persistent rooms and a public deploy: how we'd add it: the Upstash Redis store adapter behind the same Store API, on Vercel.
- Reading bills or screenshots: how we'd add it: the same win reader on an uploaded image, still verified in code against the evidence.
- Reminder before the campaign price ends: how we'd add it: a dated job per paid pack that re-checks the plan a month before the term ends.
- More operators and countries: how we'd add it: add hosts to the allowlist and plans to the refresh script; the gap logic is per plan, not per country.
- Sending the message for the customer: how we'd add it: today it's a mailto with the script; next is the operator's own contact form, still sent by the customer.

## Commercial line
The customer pays 20% of the proven gap (€14.40 to claim €72 on DNA Huoleton Plus 5G 400M), money-back if no lower offer arrives in 30 days, with CREEM as merchant of record; evidence costs per plan, not per user (about $1-2 a day for 20-50 plans, estimate).

## Backup video shots
1. Wall on screen, empty room, QR visible. Said: "If you've kept the same phone plan for years, you're probably paying more than someone who signed up yesterday."
2. Phone: pick DNA Huoleton Plus 5G 400M, type 40,99, Check my plan; the gap card "€34.99 … €72 over the campaign"; cut to the wall's red dot above three dated white dots. Said: "Keenable reads DNA's own page and two others, dated and quoted."
3. Wall: tap the dna.fi dot; the show-your-work panel with "34,99 €/kk" underlined and the REPLAY time. Said: "Every number is a verbatim quote with its date."
4. Phone: tap the two must-keeps; two cheaper offers drop with their clause. Said: "Keep what you need; offers that break it drop out."
5. Phone: Buy proof pack €14.40, CREEM test checkout, card 4111, pack opens, Send it to DNA now; wall feed line. Said: "CREEM's signed webhook unlocks the proof and the message."
6. Wall: THE CLAW grabs the red dot at €40.99 and sets it down gold at €34.99; Clawed back counts to €72. Said: "A written offer for the same plan, checked in code against DNA's own price."
7. Second phone: gift screen, Redeem €0, pack opens; wall Proof paid forward 0 → 1. Said: "Every win pays for the next person's proof."
8. Wall, final state. Said: "Clawback. Your operator sells your exact plan cheaper. Claw it back."

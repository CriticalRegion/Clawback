# Clawback stage script (round 1 1:30, final 2:30, Q&A top 10)

**Rehearse from this; `.hackathon/PITCH.md` is superseded.** v4, 3 Dec, re-timed from the dress run (tmp/dress/TIMINGS.md, prod build, mock CREEM) plus ~6 s per checkout for real CREEM. Speech at 2.5 words/s, numbers counted as spoken ("€34.99" = 4 words).

**Roles:** P = presenter (talks, drives the wall). J1 = pays and wins. J2 = redeems the gift. Teammate (@csanjiv or @abhi) holds `ADMIN_TOKEN`, resets `demo` at 18:13, runs the backup win; never on screen. P's phone has `/more/perks` open for Q&A.

**Say only what the screen shows.** Numbers: €40.99, €34.99, €6 a month, €72, €14.40, €0, €180 a year (perks), "€X" = the wall's red "Loyalty tax in this room". Counts: 44 reads, 22 plans, 6 hosts. Say "live" only next to a cyan LIVE chip; over REPLAY say "a dated quote". Say "CREEM confirmed the payment"; say "signature verified" only if the pack shows "CREEM signature verified".

**Setup, before the clock (while the wall loads):** pick two judges, phones out. "You're Judge 1, you're Judge 2. Checkout opens a new tab; it comes back by itself. Judge 2: scan when I say, then wait, don't tap Buy."

**Measured (dress):** join → gap 0.95 s; wall tax 2.0 s; Buy → pack ~9 s on live CREEM (0.2 s mock); demo offer → "€72 back" 0.12 s + Claude read 1-4 s live; claw starts 0.3 s after, lasts 3.4 s; J2's gift appears ≤2 s after the win, no reload; Redeem → pack ~9 s live, "paid forward 1" 0.5 s later.

---

## A. Round 1, 18:15: 1:30 (~195 spoken words, ~78 s, the rest is waits)

| Time | SAY (P) | DO / SCREEN |
|---|---|---|
| 0:00-0:08 | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Judge 1, scan this." | Wall: QR from 0:00. P points at the QR on "scan this". |
| 0:08-0:15 | "Same plan, same network. Judge 2, scan too, then wait." | J1 scans, picks DNA Huoleton Plus 5G 400M, types 40,99, taps **Check my plan** (gap 1 s). J2 scans and joins, taps nothing (they see "Buy proof pack" until the win). |
| 0:15-0:28 | "New customers pay **€34.99** for your exact plan: **€72** over the campaign. **Keenable** read three pages for this price today; each is a dated quote." | J1's phone: "DNA sells your exact plan to new customers for €34.99", €72, €6.00 a month. Wall: red dot at €40.99; feed "Keenable: N pages searched … s": read N and s off the feed. |
| 0:28-0:48 | "Seeing the gap is free. You pay 20% for proof DNA can't argue with: **CREEM** priced this checkout for this one person, **€14.40**, money back if DNA offers nothing lower." *(pack loading)* "**CREEM** confirmed the payment. The pack: dated proof and a message to DNA." | J1 taps **Buy proof pack for €14.40** (new tab). P takes the phone: 4111 1111 1111 1111, 12/30, 123, judge@example.com, Pay (~8 s). Pack opens ~9 s after Pay. Hand it back. |
| 0:48-0:57 | "DNA writes back. This is a **demo offer we wrote**; DNA did not send it." *(J1 taps)* "Code checks the price. Watch the wall." | J1 scrolls to **Got an offer from DNA?**, taps **Use the demo offer** once. Page jumps to "€72 back" at the top after the read (1-4 s). |
| 0:57-1:02 | *(silence: 2 s after the claw lands)* | Wall: THE CLAW (3.4 s): red dot to gold at €34.99, loyalty tax drops €144 → €72, Clawed back counts to €72. P points, says nothing. |
| 1:02-1:10 | "The room's loyalty tax fell by **€72**. **CREEM** minted a single-use code: their win made your proof free." | J2's phone (≤2 s, no reload): "Someone on your plan just won €72 back"; J2 taps **Redeem your proof pack, €0** (new tab, comes back). Don't wait: "Proof paid forward 0 → 1" lands during the next lines. |
| 1:10-1:16 | "Same engine, other prices: **€685** a year on Adobe, **€180** a year in student perks. Previews, not on sale yet." | No tap. P points at the wall's bottom line "Same engine, other prices". No live typing in round 1. |
| 1:16-1:30 | "Britain's loyalty penalty: £4 billion a year. In this room: **€X**. You pay 20% of a proven gap, **€14.40** here, money back. One proof serves everyone on that plan, and every win brings the next customer free." | P points at the wall's red **Loyalty tax in this room** and reads it. End on "free" at 1:30. |

**If it fails, say this (round 1)**
- **0:15 no Keenable feed line, or REPLAY chips:** drop the "40 pages" clause: "Each price is a quote **Keenable** read today, with its date." Never "live" over REPLAY.
- **0:28 pack slow (>12 s after Pay):** "**CREEM** is confirming the payment; if the webhook is late, we ask CREEM directly." Keep going. "CREEM checkout didn't open": tap Buy once more; still nothing → video.
- **0:48 offer box fails** ("Not verified", error, no box) **or read >5 s:** don't tap twice. Teammate runs `ADMIN_TOKEN=$T node scripts/post-win.mjs --room demo` once. Say: "Same demo offer we wrote, sent by my teammate. Watch the wall."
- **0:48 J2 already tapped Buy:** "Judge 2, close that tab; your gift arrives by itself."
- **1:02 Redeem refused or slow:** "The €0 checkout is in our video." Go to 1:10.
- **Wifi or Vercel dead:** play `.hackathon/demo/demo.mp4` muted, say the same lines over it, stop it at the claw if short on time.

---

## B. Final, 20:00: 2:30 (~327 spoken words, ~131 s, the rest is waits)

| Time | SAY (P) | DO / SCREEN |
|---|---|---|
| 0:00-0:08 | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Judge 1, scan this." | Wall: QR from 0:00. |
| 0:08-0:15 | "Same plan, same network. Judge 2, scan too, then wait." | J1: DNA Huoleton Plus 5G 400M, 40,99, **Check my plan**. J2 joins, taps nothing. |
| 0:15-0:28 | "New customers pay **€34.99** for your exact plan: **€72** over the campaign. **Keenable** searched for it just now; each price is a dated quote." | Phone: €34.99, €72, €6.00 a month. Wall: red dot, feed "Keenable: N pages searched". |
| 0:28-0:38 | "Every number is a quote with its date. A gap only counts when two sites quote the same price." | P clicks the **dna.fi** dot on the wall: verbatim "34,99 €/kk" with its dates. |
| 0:38-0:47 | "Judge 1, tap what you can't lose. **Keenable** fetched the plan terms; offers that break them drop." | Chips sit above Buy (phone-polish merged 328c4a2): J1 taps **Keep 60 GB EU data** and **No contract**. |
| 0:47-1:09 | "Seeing the gap is free. You pay 20% for proof DNA can't argue with: **CREEM** priced this checkout for this one person, **€14.40**, money back if DNA offers nothing lower." *(pack loading)* "**CREEM** confirmed the payment. The pack: dated proof and a message to DNA, in Finnish." | J1 taps **Buy proof pack for €14.40** (new tab); P types the test card, Pay; pack ~9 s after Pay. Don't tap "Send it to DNA now" (it leaves the page). |
| 1:09-1:18 | "When DNA answers, you paste it here. For the stage, this is a **demo offer we wrote**; DNA did not send it." | J1 scrolls to **Got an offer from DNA?**, taps **Use the demo offer** once. |
| 1:18-1:23 | "Claude reads the plan and price; code decides. Watch the wall." | Claude read 1-4 s; page jumps to "€72 back". |
| 1:23-1:28 | *(silence: 2 s after the claw lands)* | THE CLAW: red dot to gold at €34.99, loyalty tax €144 → €72, Clawed back €72. P points, says nothing. |
| 1:28-1:37 | "The room's loyalty tax fell by **€72**. **CREEM** minted a single-use 100% code: their win made your proof free." | J2: "Someone on your plan just won €72 back", **Redeem your proof pack, €0** (new tab, comes back). Proof paid forward 0 → 1 lands ~10 s later. |
| 1:37-1:52 | "Phone plans first. The same engine runs on subscriptions, **€685** a year less on Adobe, and on any product you buy. **€180** a year your student status already saves you, read from the official pages with **Keenable**. Packs not on sale yet." | P's phone on `/more/perks` (mirrored, or handed to a judge): "€180 a year", Spotify €66, Notion €114, REPLAY chips with dates. |
| 1:52-2:01 | "Britain measured the loyalty penalty: £4 billion a year. Nobody measures it here; we measure it per plan, with **Keenable**." | P walks to the wall. |
| 2:01-2:05 | "Loyalty tax in this room: **€X** a year." | P points at the red figure. |
| 2:05-2:23 | "Who pays? You do, only for proof: 20% of the gap, money back if it fails. We earn only when the gap is proven. Every win makes the next customer free: that's our acquisition." | Wall stays up: Clawed back €72, Proof paid forward 1. |
| 2:23-2:30 | "**Keenable** proves the price is real. **CREEM** turns the proof into money. Clawback: claw it back." | End. |

**If it fails, say this (final):** the round 1 lines, plus:
- **0:28 dot panel won't open:** skip the click, say the line pointing at the white dots.
- **0:38 nothing drops:** "Your plan keeps both, so nothing drops." Move on.
- **1:37 `/more/perks` 404 or slow:** stay on `/more`, say the same line. Never "we do perks". If someone taps Check live, use Spotify (~0.5 s live); Adobe always falls back to REPLAY.

---

## Q&A top 10 (ranked by likelihood; each answer ≤25 words)

1. **Isn't this just phone plans?** Phone plans first. Same engine on perks, €180 a year *(show `/more/perks`)*, and subscriptions: Adobe €685.92 a year less, official plan. Not on sale yet.
2. **Why would DNA match it?** DNA already sells this exact plan for €34.99 on its own dated page. Matching keeps a customer it would otherwise lose to its own campaign.
3. **How do you verify a pasted offer?** Claude only reads plan and price. Code checks them against DNA's own dated page. It proves the price matches, not that DNA sent it.
4. **How do you make money?** The customer pays 20% of the proven gap, at most €29, money back. Proof costs per plan, not per person, so margin grows per customer.
5. **What's live and what's cached?** Every join tries a live Keenable read; after 2.8 s it shows our cache: 44 reads, 22 plans, 6 hosts, labelled REPLAY with times.
6. **Why CREEM? Why Keenable?** Keenable is the proof: dated pages quoted word for word. CREEM is the money: per-person price, payment confirmation, single-use codes that pay forward.
7. **Has DNA ever actually replied?** Not yet. The gold dot on stage is a demo offer we wrote, and the wall and phone label it "demo offer".
8. **What if DNA says no?** Money back if DNA offers nothing lower in 30 days. Today we refund by hand in the CREEM dashboard; automating it is next.
9. **Isn't this a comparison site?** Comparison sites help you switch. We start from the plan you already have and get you the new-customer price without switching.
10. **Is the €72 permanent?** No: €6 a month over DNA's 12-month campaign, and the gap card says "over the campaign". The reminder before it ends is next.

**Backup facts for /more:** `/more/subscriptions` (on main): Adobe CC Pro €685.92 a year less on an official cheaper plan, Spotify €66 a year on Student, ChatGPT $144 a year (USD only); "What do you pay?", an "Ask before you cancel" message, dated Reddit retention reports. `/more/big-buys`: check any product live, best shop price with its quote (mention only if it's up on live). All previews, no checkout.

**Don't say:** "DNA paid out", "a real DNA reply", "we do subscriptions/perks", "signature verified" unless the pack shows it, "live" over a REPLAY chip.

**Market source (if asked):** Citizens Advice super-complaint to the CMA, 27 Sep 2018: "£4.1 billion a year" across mobile, broadband, home insurance, mortgages and savings; the CMA (19 Dec 2018) said "around £4 billion". Finland: KKV 4/2023 found people who shop around pay ~15% less; its foreword says passive customers don't pay significantly more on average, so use it only if asked.

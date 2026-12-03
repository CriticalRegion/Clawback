# Clawback stage script (round 1 1:30, final 2:30, Q&A top 10)

**Rehearse from this; `.hackathon/PITCH.md` is superseded.** v3, 3 Dec, timed at 2.5 spoken words/s (numbers counted as spoken: "€34.99" = 4 words) plus real waits. Waits are estimates until the dress run (tmp/dress/TIMINGS.md) lands; real CREEM is budgeted ~6 s slower than the mock.

**Roles:** P = presenter (talks, drives the wall). J1 = pays and wins. J2 = redeems the gift. Teammate (@csanjiv or @abhi) holds `ADMIN_TOKEN`, resets `demo` at 18:13, runs the backup win; never on screen. Presenter's phone has `/more/perks` open for Q&A.

**Say only what the screen shows.** Numbers: €40.99, €34.99, €6 a month, €72, €14.40, €0, €180 a year (perks), "€X" = the wall's "Loyalty tax in this room". Counts: 44 reads, 22 plans, 6 hosts. Say "live" only next to a cyan LIVE chip; over REPLAY say "a dated quote". Say "CREEM confirmed the payment"; say "signature verified" only if the pack screen shows "CREEM signature verified".

---

## A. Round 1, 18:15: 1:30 (~195 spoken words, ~78 s, the rest is waits)

| Time | SAY (P) | DO / SCREEN |
|---|---|---|
| 0:00-0:08 | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Judge 1, scan this." | Wall: QR from 0:00. P points at the QR on "scan this". |
| 0:08-0:16 | "Same plan, same network, a higher price for staying." | J1 scans, picks DNA Huoleton Plus 5G 400M, types 40,99, taps **Check my plan** (gap ~2-3 s). J2 scans now too. |
| 0:16-0:29 | "New customers pay **€34.99** for your exact plan: **€72** over the campaign. **Keenable** searched 40 pages just now in 1.5 s; each price is a dated quote." | J1's phone: "DNA sells your exact plan to new customers for €34.99", €72, €6.00 a month. Wall: J1's red dot at €40.99 above the white dots; feed line "Keenable: N pages searched … s". Read N and s off the feed. |
| 0:29-0:47 | "Seeing the gap is free. Proof DNA can't argue with costs 20% of it: **CREEM** priced this checkout for this one person, **€14.40**, money back if DNA offers nothing lower." *(pack loading)* "**CREEM** confirmed the payment. The pack: dated proof and a message to DNA." | J1 taps **Buy proof pack for €14.40**. P takes the phone, types 4111 1111 1111 1111, 12/30, 123, judge@example.com, Pay (~8 s). Pack opens ~9 s after Pay. Hand the phone back. |
| 0:47-0:56 | "DNA writes back. This is a **demo offer we wrote**; DNA did not send it." *(J1 taps)* "Code checks it against DNA's own price." | J1 scrolls to **Got an offer from DNA?**, taps **Use the demo offer** (once). "Reading your offer…" ~3 s. |
| 0:56-1:01 | *(silence: 2 s after the claw lands)* | Wall: THE CLAW (~3 s) drops J1's red dot to gold at €34.99; Clawed back €72. J1's phone: "€72 back". P points at the wall, says nothing. |
| 1:01-1:07 | "**€72** back. **CREEM** minted a single-use code: their win paid for your proof." | J2's phone: "Someone on your plan just won €72 back"; J2 taps **Redeem your proof pack, €0** (~5 s). Wall: Proof paid forward 0 → 1. |
| 1:07-1:13 | "Phone plans first. The same engine works on any price someone else pays less for." | No tap. P holds up own phone (`/more/perks`), puts it away. |
| 1:13-1:30 | "Britain's loyalty penalty: £4 billion a year. Loyalty tax in this room: **€X**. Proof costs us per plan, not per person, so every extra customer is nearly pure margin, and every win makes the next one free." | P points at the wall's red **Loyalty tax in this room** figure and reads it. End on "free" at 1:30. |

**If it fails, say this (round 1)**
- **0:16 gap slow or no Keenable feed line:** skip the "40 pages" clause; say "Each price is a quote **Keenable** read today, with its date." Never "live" over REPLAY.
- **0:29 pack slow (>12 s after Pay):** "**CREEM** is confirming the payment; if the webhook is late, we ask CREEM directly." Keep going. "CREEM checkout didn't open": tap Buy once more; still nothing → video.
- **0:47 offer box fails** ("Not verified", error, or no box): don't tap twice. Teammate runs `ADMIN_TOKEN=$T node scripts/post-win.mjs --room demo` once. Say the same line: "a demo offer we wrote".
- **1:01 Redeem refused or slow:** "The €0 checkout is in our video." Move on to 1:07.
- **Wifi or Vercel dead:** play `.hackathon/demo/demo.mp4` muted, say the same lines over it, stop it at the claw if short on time.

---

## B. Final, 20:00: 2:30 (~320 spoken words, ~128 s, the rest is waits)

| Time | SAY (P) | DO / SCREEN |
|---|---|---|
| 0:00-0:08 | "Kept the same phone plan for years? You probably pay more than someone who joined yesterday. Judge 1, scan this." | Wall: QR from 0:00. |
| 0:08-0:16 | "Same plan, same network, a higher price for staying." | J1 scans, DNA Huoleton Plus 5G 400M, 40,99, **Check my plan**. J2 scans now too. |
| 0:16-0:29 | "New customers pay **€34.99** for your exact plan: **€72** over the campaign. **Keenable** searched 40 pages just now in 1.5 s; each price is a dated quote." | Phone: €34.99, €72, €6.00 a month. Wall: red dot, feed "Keenable: N pages searched". |
| 0:29-0:39 | "Every number is a quote with its date. A gap only counts when two sites quote the same price." | P clicks the **dna.fi** dot on the wall: verbatim "34,99 €/kk" with its dates. |
| 0:39-0:47 | "**Keenable** fetched the plan terms too. Offers that drop your EU data or lock you in fall away." | J1 taps **Keep 60 GB EU data** and **No contract**; offers drop with the clause quoted. |
| 0:47-1:08 | "Seeing the gap is free. Proof DNA can't argue with costs 20% of it: **CREEM** priced this checkout for this one person, **€14.40**, money back if DNA offers nothing lower." *(pack loading)* "**CREEM** confirmed the payment. The pack: dated proof and a message to DNA, in Finnish." | J1 taps **Buy proof pack for €14.40**; P types the test card, Pay; pack ~9 s after Pay. Don't tap "Send it to DNA now" (it leaves the page). |
| 1:08-1:18 | "When DNA answers, you paste it here. For the stage, this is a **demo offer we wrote**; DNA did not send it." | J1 scrolls to **Got an offer from DNA?**, taps **Use the demo offer**. |
| 1:18-1:22 | "Claude reads the plan and price. Code decides." | "Reading your offer…" ~3 s. |
| 1:22-1:27 | *(silence: 2 s after the claw lands)* | THE CLAW: red dot to gold at €34.99, Clawed back €72. P points, says nothing. |
| 1:27-1:35 | "**€72** clawed back. **CREEM** minted a single-use 100% code: their win paid for your proof. No card." | J2: "Someone on your plan just won €72 back", **Redeem your proof pack, €0**. Wall: Proof paid forward 0 → 1. |
| 1:35-1:51 | "Phone plans first. The same engine works on any price someone else pays less for. Perks: **€180** a year your student email already pays for, read from the official pages with **Keenable**. Packs not on sale yet." | P's phone on `/more/perks` (mirrored, or handed to Judge 3): "€180 a year", Spotify €66, Notion €114, REPLAY chips with dates. |
| 1:51-2:00 | "Britain measured the loyalty penalty: £4 billion a year. Nobody measures it here; we measure it per plan, with **Keenable**." | P walks to the wall. |
| 2:00-2:04 | "Loyalty tax in this room: **€X** a year." | P points at the red figure. |
| 2:04-2:23 | "Who pays? You do, only for proof: 20% of the gap, money back if it fails. Proof costs us per plan, not per person, so every extra customer on a plan is nearly pure margin. Every win makes the next customer free: that's our acquisition." | Wall stays up: Clawed back €72, Proof paid forward 1. |
| 2:23-2:30 | "**Keenable** proves the price is real. **CREEM** turns the proof into money. Clawback: claw it back." | End. |

**If it fails, say this (final):** same lines as round 1, plus:
- **0:29 dot panel won't open:** skip the click, say the line pointing at the white dots.
- **0:39 must-keeps don't drop anything:** "Your plan keeps both, so nothing drops." Move on.
- **1:35 `/more/perks` 404 or slow:** stay on `/more`, say the same line; €180 is the perks card figure. Never say "we do perks".

---

## Q&A top 10 (ranked by likelihood; each ≤25 words)

1. **Isn't this just phone plans?** Phone plans first: operators publish the new-customer price. Same engine on perks: €180 a year your student email already pays. *(Show `/more/perks`.)* Not on sale yet.
2. **Why would DNA match it?** DNA already sells this exact plan for €34.99 on its own dated page. Matching keeps a customer it would otherwise lose to its own campaign.
3. **How do you verify a pasted offer?** Claude only reads plan and price. Code checks them against DNA's own dated page. It proves the price matches, not that DNA sent it.
4. **How do you make money?** The customer pays 20% of the proven gap, at most €29, money back. Proof costs per plan, not per person, so margin grows per customer.
5. **What's live and what's cached?** Every join tries a live Keenable read; after 2.8 s it shows our cache: 44 reads, 22 plans, 6 hosts, labelled REPLAY with times.
6. **Why CREEM? Why Keenable?** Keenable is the proof: dated pages quoted word for word. CREEM is the money: per-person price, payment confirmation, single-use codes that pay forward.
7. **Has DNA ever actually replied?** Not yet. The gold dot on stage is a demo offer we wrote, and the wall and phone label it "demo offer".
8. **What if DNA says no?** Money back if DNA offers nothing lower in 30 days. Today we refund by hand in the CREEM dashboard; automating it is next.
9. **Isn't this a comparison site?** Comparison sites help you switch. We start from the plan you already have and get you the new-customer price without switching.
10. **Is the €72 permanent?** No: €6 a month over DNA's 12-month campaign, and the gap card says "over the campaign". The reminder before it ends is next.

**Don't say:** "DNA paid out", "a real DNA reply", "we do subscriptions/perks", "signature verified" unless the pack shows it, "live" over a REPLAY chip.

**Market source (if asked):** Citizens Advice super-complaint to the CMA, 27 Sep 2018: "£4.1 billion a year" across mobile, broadband, home insurance, mortgages and savings; the CMA (19 Dec 2018) said "around £4 billion". Finland: KKV 4/2023 found people who shop around pay ~15% less; its foreword says passive customers don't pay significantly more on average, so use it only if asked.

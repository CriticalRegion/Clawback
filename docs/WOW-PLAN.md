# Clawback: how we make it a wow and qualify for the final

Read with docs/FINAL-MASTER.md. 3 Dec 2026, ~13:00 EET. No new idea: everything below uses what we already have.

## Where we stand
Blind panel on the plan: mean 62/100 (CTO 56, infra 64, VC 60, hands-on 59, tired judge 72). Everyone kept it; nobody would remember it tomorrow yet. The two weakest feelings: "it's a comparison number" and "the CREEM part is a coupon". To qualify we must be top of an 8-team room, which means **one moment the judges repeat at dinner**.

## The 5 upgrades (priority order)

### 1. Prove it works: our own results from today (biggest lever)
Before 15:00 each of us (and anyone we can message: flatmates, family) sends their operator Clawback's proof pack through the operator's chat or email: "New customers get my exact plan for €X today (links). Please match it."
- Open the pitch with the result: **"This morning five of us sent Clawback's proof to our operators. Three said yes: €216 a year back, in four hours."** (use the real numbers, whatever they are; "2 of 5" is still a stark, true number).
- Show one real chat screenshot (names blurred) as the gold dot's evidence.
- Why it scores: business (people actually get money), demo (a real outcome, not a mock), creativity (nobody else will have results from the same day).

### 2. Every judge gets their own number, including the Berlin judges
- Finland (cached, VERIFIED): DNA Huoleton Plus 5G 400M new customers €34.99 for 12 months vs list €40.99.
- **Add Germany, 3 plans.** Keenable today: Telekom MagentaMobil M is €49.95/month on the tariff page, and during **Magenta Black Days (18 Nov - 7 Dec 2026, i.e. right now)** new customers get unlimited for an effective €39.95 (netz-trends.de 21 Nov, golem.de 20 Nov, teltarif.de 22 Nov). A judge on Telekom sees: **"Telekom is selling your plan to new customers this week for €10 a month less. Offer ends Sunday."** Timely, true, personal.
- Bring back the room number, honestly: **"Loyalty tax in this room: €X/year"** = the sum of the gaps of the judges who actually joined (each one their own plan). It is a live, true number that grows as phones join.

### 3. Make the climax human, not a coupon
Judge 2's phone should not say "100% off". It should say:
> "Someone on your plan just won €6/month. Here's the exact message they sent, and DNA's reply. Their win paid for your proof."
The CREEM mechanics stay (the win mints the single-use pack for the next person; redemptions read back), but the judge feels **a stranger's win landing in their hand**. Say the tagline right after.

### 4. "Show your work" for the CTO and the infra engineer (3 seconds, big score gain)
Tap any dot → overlay: the Keenable call, latency ("1.8 s live"), the page with the price highlighted verbatim, the date. Tap the gold seal → the CREEM webhook with "signature verified", the checkout id, the minted discount id and its redeem_count. Technical (11-14/20 today) and integration (12-14/20) are where the panel was lowest; this is the cheapest fix.

### 5. The operator's own page is the hero evidence
Lead the evidence with **the operator's own price page or PDF** (dna.fi price PDF, telekom.de tariff page), then the comparison sites. Line: **"We're not quoting a blog. We're quoting DNA."** It's the strongest proof and the hardest to argue with.

## New 90 seconds

| Time | Beat |
|---|---|
| 0-12 s | "This morning five of us sent Clawback's proof to our operators. Three said yes: €216 a year back, in four hours." Real chat screenshot. |
| 12-30 s | Judges scan. Each phone: "[Operator] sells your exact plan to new customers for €X less today" (FI or DE). Wall: red dots + **"Loyalty tax in this room: €X/year"** climbing. |
| 30-42 s | One judge taps must-keeps; cheaper plans that drop EU data or add a contract fall away with the clause. DNA's own price page stays. Tap a dot: "Keenable, live 1.8 s, verbatim". |
| 42-58 s | That judge buys their proof pack (20% of their gap) with 4111. Signed webhook: "Fee paid ✓". The pack opens with the message to send. |
| 58-78 s | A teammate's real win from this morning seals: the red dot falls into the gold. Judge 2's phone: "Someone on your plan just won. Here's what they sent. Their win paid for your proof." Judge 2 taps; the wall: **"Proof paid forward: 0 → 1"**. |
| 78-90 s | "One person gets a better price. The next person walks in with proof." |

## Cut to make room
Beam and shatter animations (unless solid by 15:30), the Yle line (moves to Q&A as backup), the refund guarantee on stage (Q&A only), any third screen.

## Who does what extra
- Everyone, now: send the proof to your own operator; screenshot replies; count.
- Keenable owner: add 3 German plans (Telekom MagentaMobil M, Vodafone GigaMobil M, O2 Mobile M) to the cache, operator page first.
- CREEM owner: expose the webhook/discount data for the "show your work" overlay.
- UI owner: room loyalty-tax number, tap-to-inspect overlay, the gift screen copy.

## Interactive wow (added ~13:20 EET)

### A. "Send it now": the judge really claws back their own money (do this)
After the judge sees their gap, their phone shows one button: **Send it to DNA now**. It opens their own email (or the operator's chat/contact form) pre-filled: their plan, "new customers get it for €34.99 today", the 3 dated links, and "please match it". The judge decides to press send. The wall: **"Judge 2 just asked DNA for €72 back, with proof."**
- Real, not staged: a judge leaves the room with a real request in flight. Promise to show them the reply later.
- Build: a mailto / contact link with a pre-filled body. About an hour. Non-Finnish judges: the same for Telekom / Vodafone (DE).

### B. The claw: one visual that makes the name unforgettable
The ladder stays, but the motion moment is a **claw** that drops from the top of the wall, grabs the judge's red dot off the high price and sets it down at the fair price, with the euro amount streaming back into a counter. It moves only when the proof is verified (Keenable) and the pack is paid (CREEM signed webhook), and says so in small print.
- The tired 19:00 judge remembers "the claw team".
- Replaces the beam and the shatter (one expressive motion moment only).

### C. The room counter with sound
"Loyalty tax in this room: €X/year" climbs with a soft register tick as each phone joins; "Clawed back: €Y" climbs when wins seal. Two numbers, top of the wall.

### D. Bonus, only if it works in rehearsal: the operator answers live
Send a teammate's proof pack to the operator's chat 5 minutes before we walk in. If the reply arrives during Q&A, show it: "DNA just replied." If not, show this morning's reply. Never wait for it on stage.

### The 90 seconds with A-C
0-12 s real results from this morning · 12-30 s judges scan, own gaps, room counter climbs · 30-42 s must-keeps, offers drop with clauses · 42-58 s Judge 1 buys the proof pack (4111, signed webhook) · 58-72 s **the claw** moves the teammate's verified win into gold; Judge 2's phone gets the pay-forward · 72-84 s **Judge 2 presses "Send it to DNA now"**; the wall: "Judge 2 just asked DNA for €72 back" · 84-90 s "Claw back what loyalty cost you."

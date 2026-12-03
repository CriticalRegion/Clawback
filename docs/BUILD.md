# Clawback: what we implement (locked ~13:30 EET, 3 Dec)

Source of truth for the build. Plan and reasons: docs/FINAL-MASTER.md and docs/WOW-PLAN.md.

## MUST (in the demo)

### 1. Phone app (owner 1)
- [ ] QR join → pick operator + plan (from the cache) → type what you pay; or "be a typical DNA customer"
- [ ] Gap card: "[Operator] sells your exact plan to new customers for €X less today", 3 dated sources (operator's own page first)
- [ ] Must-keep chips (EU data, no contract)
- [ ] Buy proof pack → CREEM checkout → pack screen (links, quotes, the message to send)
- [ ] **"Send it to [operator] now"** button: pre-filled email/contact link
- [ ] Gift screen: "Someone on your plan just won. Here's what they sent. Their win paid for your proof." → Redeem

### 2. Keenable evidence (owner 2)
- [ ] Allowlist: operator page/PDF, teleoperaattori.fi, puhelinliittymat.fi (+ telekom.de, teltarif.de for DE)
- [ ] Search (`published_after` 60 d) + Fetch (`max_age_hours: 0`, `content.schema`: plan, campaign price, months, price after, binding, EU data)
- [ ] Rules in code: same operator + plan name, verbatim number in page, ≥2 allowlisted hosts, null → "not stated"
- [ ] Cache: 20 FI plans + 3 DE plans, refreshed at 15:00, labelled REPLAY with time; one live call on stage with latency shown
- [ ] Must-keep knock-out with the quoted clause

### 3. CREEM + backend (owner 3)
- [ ] Proof-pack checkout: `custom_price` = 20% of the proven gap over the campaign term (min €1)
- [ ] Webhook `checkout.completed`, `creem-signature` verified, idempotent; polling fallback
- [ ] Verified win (teammate's written offer, read by Claude, compared in code) → `POST /v1/discounts` 100% single-use for the next person on that plan
- [ ] Redeem → €0 checkout (fallback €1) → read `redeem_count` (fallback: our webhook log)
- [ ] Websocket phone ↔ wall; event log for the "show your work" overlay

### 4. Wall UI (owner 4, UI owner)
- [ ] Price ladder for one plan: white dots (dated web prices), red (you), gold (wins)
- [ ] **The claw**: grabs the red dot, sets it at the fair price; only on verified proof + signed payment
- [ ] Two counters: "Loyalty tax in this room" and "Clawed back"
- [ ] "Show your work" overlay: tap a dot → Keenable call, latency, verbatim highlight; tap the seal → CREEM webhook "signature verified", discount id, redeem_count
- [ ] Theme: near-black, cyan/red/gold/white, monospace €; readable from the back row; reduced-motion static

## Everyone, now
- [ ] Send the proof to your own operator (chat/email), screenshot the reply. Count yeses for the opening line.

## STRETCH (only after the slice works)
- [ ] Operator replies live during Q&A (sent 5 min before we walk in)
- [ ] Sound on the counters

## NOT building
Other categories, perks, bank links, spending charts, Guardian subscription, refund flow on stage (Q&A only), SELECT, beam/shatter animations, a third screen.

## Test first (sandbox, before building on it)
1. `custom_price` checkout completes with 4111 1111 1111 1111
2. 100%-off discount on the pack product → €0 checkout completes (else €1 "paid forward")
3. `GET /v1/discounts/{id}` shows `redeem_count` after a redemption
4. Keenable Fetch + schema on each allowlisted host (vertaaheti.fi returned 502 for the judges: not on the allowlist)

## Timeline
Slice (join → gap → pack checkout → claw → gift redeem) **14:30** · feature stop **15:30** · projector test 15:30 · freeze **17:15** · video **17:30** · submit **18:00** (repo must be public).

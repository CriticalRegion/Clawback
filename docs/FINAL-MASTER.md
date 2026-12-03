# Clawback: FINAL MASTER v2 (NS27 Arctic Express, CREEM x Keenable)

Merged from Abhiram's master summary, Bhavin's review and Claude's scrutiny, then **stress-tested by a blind 5-judge panel** (CREEM CTO 56, infra 64, VC 60, hands-on judge 59, tired 19:00 judge 72; mean 62, all KEEP) and fixed. 3 Dec 2026, ~12:40 EET.
Tags: **VERIFIED** (tested live today), **DOCS** (sponsor docs), **TEST** (sandbox before it goes in the pitch).
History: v1 of this file is in git (commit dcb8746); panel output in deep/v8/PANEL-v1.md.

---

## 1. The idea in one breath

**One line:** New customers get your exact phone plan cheaper than you pay. Clawback proves it with dated sources, finds the deal that keeps what you need, and every saving pays for the next person's proof.

**Tagline:** "One person gets a better price. The next person walks in with proof."

**Villain:** the loyalty penalty. Opening (true wording): *"Last month Yle got former Telia, Elisa and DNA sellers to describe how they pushed customers into plans and add-ons they didn't need."* (yle.fi/a/74-20256201, 11 Nov 2026, VERIFIED; it is about sales tactics, so don't say it is about loyalty pricing.)

**One idea:** Finnish mobile plans. One flow: **prove → protect → pay → pass it on.**

---

## 2. What the panel broke, and the fix

| Panel finding (who) | Fix in v2 |
|---|---|
| **Fee on the honour system:** the user sees the price for free, switches, never pays (all 5) | **Charge at the moment of value.** The dated evidence pack + the exact script unlock through a CREEM checkout, priced from the evidence. Money-back via CREEM refund if no lower bill or written offer within 30 days (a guarantee line, not the product). |
| **Wrong numbers:** €26.99 was the 20M plan, not 400M (CTO, VC, infra) | **Real like-for-like numbers, VERIFIED today** (section 6). DNA Huoleton Plus 5G 400M: new customers €34.99 for 12 months, list €40.99 → €6/month, €72 over the campaign → pack €14.40. |
| **"Comparison sites never show this" is false:** vertaaheti.fi shows the after-campaign price (CTO, VC) | **New differentiator:** comparison sites sell new plans to new customers. Clawback starts from **your current plan** and shows the gap against what **your own operator** charges strangers for the same plan today, which is the ammunition to ask for it. Drop the false claim. |
| **Live Fetch fragile:** vertaaheti.fi 502 twice; null fields on puhelinliittymat.fi (CTO, infra, hands-on) | **Allowlist + cache.** Sources: teleoperaattori.fi (one live Fetch gave 28 plans with campaign price, months, after-price, binding and EU data, all numbers verbatim in 5.2 s, VERIFIED), the operator's own price PDF, puhelinliittymat.fi. Pre-cache 20 plans; on stage, one live call with its latency shown; any null shows "not stated"; cached results labelled REPLAY. |
| **Clones pass the 2-host rule** (vet.fi SEO copies) (infra) | Count only allowlisted hosts; `exclude_domains` for known clones. |
| **Non-Finnish judges can't take part** (all 5) | One tap: **"I'm not on a Finnish plan: be a typical DNA customer"** loads a real cached plan. Ask first who has a Finnish plan. |
| **Money doesn't move because of the judge** (hands-on) | **Judge 1 buys their own proof pack** on their phone (4111). **Judge 2 redeems** the pay-forward code live; the counter ticks 0 → 1 on the wall. |
| **Coupon = Stripe promo code** (CTO) | The pass-on is now **pay-it-forward**: every verified saving mints a **100%-off, single-use proof pack** for the next person on that plan ("your win paid for their proof"). Honest CREEM case in section 4. |
| **Too many animations; the clever bit arrives too late** (cold) | One named visual: **your red dot falls into the gold.** The pay-forward is the climax. Beam/shatter only if solid by 15:30. |
| **"Locked in" overstated; month 13** (cold) | Say "for the 12 months of the campaign". After that Clawback reminds you before the price returns (free). |
| **Same-day new bill implausible** (cold) | The teammate pair is a **written offer received** this morning (chat/email), labelled as such. |
| **Stripe MoR wording overstated** (infra, hands-on) | "With Stripe *you* are the seller of record: VAT OSS filings, consumer-law duties, chargebacks. CREEM is merchant of record." |

---

## 3. The product: one flow

1. **Join (phone).** Scan the QR. Pick operator + plan (list built from the cached Keenable data) and type what you pay, or tap "be a typical DNA customer".
2. **Prove (Keenable).** Your plan vs. what the same operator charges new customers **for the same plan name** today, from allowlisted hosts, dated (`published_after` last 60 days), numbers verbatim in the page. Free teaser on the phone: **"New customers pay €6/month less for your exact plan. Over the campaign: €72."**
3. **Protect (Keenable).** Tap must-keeps (60 GB EU data, no contract). Fetch with a fixed schema reads each offer's terms; an offer that breaks a must-keep drops out with the clause quoted: e.g. DNA Huoleton Plus 20M is €26.99 but **EU data 45 GB**; Telia Rehti 5G 400M is €34.99 but **"Määräaika 12 kk"** (VERIFIED in today's extraction).
4. **Pay (CREEM).** Unlock the **proof pack**: the dated evidence (links, quotes, dates) + the exact script for your operator + the matched offer. Price = 20% of the proven gap over the campaign term, computed in code (`custom_price`), minimum €1 (CREEM minimum, DOCS). Signed `checkout.completed` → pack unlocks.
5. **Pass it on (CREEM).** When a lower bill or written offer is uploaded (Claude reads it; code compares it with the evidence), the win becomes a gold dot, and the webhook mints a **100%-off single-use code** for the next person on that plan (`POST /v1/discounts`, `max_redemptions: 1`, `expiry_date` +30 d, `applies_to_products: [proof-pack]`, `external_id: forward:<win-id>`). Its redemptions are read back from CREEM (`redeem_count`, DOCS) to show "your win paid for N people's proof".

---

## 4. Why both sponsors are central

| | Keenable | CREEM |
|---|---|---|
| **One sentence** | "Keenable is how we prove the price is real." | "CREEM turns proof into a price, and every win into the next person's proof." |
| **What it does** | Finds every allowlisted page selling your exact plan today, dated; reads the official terms live with a fixed schema; knocks out offers on the clause | Evidence-priced checkout (`custom_price`), signed webhook, pay-forward codes minted from wins, redemption count as the lineage, money-back via refund API, merchant of record for consumer sales across the EU |
| **Swap test** | curl needs URLs you don't have and can't filter by date; Google has no extraction; the model's prices are months old | Stripe can do the checkout and coupons, but makes *you* the seller of record for small consumer sales across the EU (OSS filings, consumer law, chargebacks). Honest: CREEM is the lighter half; its load-bearing parts are MoR + the evidence-priced checkout + the minted pay-forward |
| **Calls** | `POST /v1/search/public` (`published_after`, `site`/`exclude_domains`); `POST /v1/fetch/public` (`retrieval.max_age_hours: 0`, `content.schema`) | `POST /v1/checkouts` (`custom_price`, `request_id`); webhook `checkout.completed` (`creem-signature`); `POST /v1/discounts`; `GET /v1/discounts/{id}`; `POST /v1/refunds` |

Loop: a Keenable fact sets the CREEM price; a CREEM payment (and a verified win) mints the code that carries Keenable's evidence to the next person.

---

## 5. The UI: one hero screen and the phone

**Theme:** near-black; cyan (scan), red (you), gold (verified wins), white (dated web prices). Huge monospace €. Readable from the back row, sound off. Static under reduced motion.

**THE PRICE LADDER (wall):** one plan, a tall €/month axis. White dots = where your operator sells the plan today (tap → source + date). Red = you. Gold = wins.
- Must-keep tap: non-matching offers fade out, the clause appears beside each.
- **The one visual to remember: your red dot falls into the gold.**
- Counter in the corner: **"Proof paid forward: 0 → 1"** (from CREEM).
- Under each live number: source host + "live 1.8 s" or "REPLAY 12:05".

**PHONE:** join → teaser ("€72 more than new customers") → must-keeps → buy pack (4111) → pack with links and script → the **gift screen**: "Someone on your plan just won. They paid for your proof."

Build: D3 SVG ladder, Framer Motion for the fall, websocket phone↔wall. Projector test 15:30.

---

## 6. The 90-second demo

Numbers VERIFIED today (teleoperaattori.fi live Fetch): DNA Huoleton Plus 5G 400M, new customers **€34.99 for 12 months, then €40.99**, 60 GB EU data, no contract. Replace with the teammate's real pair if it's better.

| Time | What happens | Sponsor |
|---|---|---|
| 0-8 s | "Last month Yle got former Telia, Elisa and DNA sellers to describe how they pushed customers into things they didn't need. Who here is on a Finnish plan?" | — |
| 8-25 s | Judge 1 scans, picks DNA Huoleton Plus 5G 400M, types €40.99 (or taps "typical DNA customer"). **Their phone:** "DNA sells your exact plan to new customers for €34.99 today. €72 over the campaign." Red dot appears high on the wall, white dots below with hosts and dates; one live call shows its latency. | Keenable |
| 25-38 s | Judge 1 taps **Keep 60 GB EU data** and **No contract**. The €26.99 plan drops out ("EU data 45 GB"), Telia's €34.99 drops out ("Määräaika 12 kk"). DNA's own €34.99 stays. | Keenable: Fetch + schema |
| 38-55 s | Judge 1 buys their proof pack on their phone: **€14.40** (20% of €72), test card 4111. Signed webhook → pack opens: links, dates, the script for DNA. | CREEM: custom_price + webhook |
| 55-75 s | Our teammate's **written offer received this morning** for the same plan (labelled): code matches it to the evidence → **the red dot falls into the gold**. The webhook mints a pay-forward code. | CREEM: discount minted from a win |
| 75-87 s | **Judge 2's phone:** "Someone on your plan just won. They paid for your proof." Judge 2 taps Redeem → €0 checkout → the wall counter ticks **Proof paid forward: 0 → 1**. | CREEM: redemption read back |
| 87-90 s | "One person gets a better price. The next person walks in with proof." | — |

Backup: recorded run with sound; cached evidence labelled REPLAY. Rehearse with two people playing judges, 5 times, timed.

---

## 7. Business

- **Proof pack:** 20% of the proven gap over the campaign term, paid up front, money-back if no lower bill/offer in 30 days. DNA 400M example: €72 gap → **€14.40**; CREEM fee 3.9% + €0.40 = €0.96. Elisa 5G+ 400M (24-month campaign €34.99 vs €42.99): €192 → €38.40.
- **Pay-forward cost:** one free pack per verified win; marginal cost is cached evidence (~€0.05). It is our customer acquisition, and it's visible.
- **Cost of evidence:** per plan, not per user, cached and refreshed daily: ~20-50 plans × ~10 calls ≈ $1-2/day.
- **Why people pay:** €14 to save €72 with proof in hand; Rocket Money takes 35-60% and does the negotiating itself (say that honestly); comparison sites are free because operators pay them to sell *new* plans, not to help you keep yours cheaper.
- **Later (slide):** other countries and categories on the same engine; the operator affiliate fee on switches as a second revenue line.

---

## 8. Build plan (from now)

| Who | Owns | Done when |
|---|---|---|
| 1 | Phone: QR join, plan picker + "typical customer", teaser, must-keeps, pack screen, gift screen | Judge sees their gap in < 15 s |
| 2 | Keenable: allowlist, search + fetch with schema, verbatim check, null → "not stated", cache for 20 plans, latency label | A must-keep drops an offer with the clause shown |
| 3 | CREEM + backend: proof-pack checkout (`custom_price`), webhook signature, mint pay-forward code, redeem + read-back, refund call, websocket | Judge 2's redeem ticks the wall counter |
| 4 (UI owner) | The ladder, the fall into gold, counter, REPLAY/latency labels, phone styling | Readable from the back row on the projector |

Slice (join → gap → must-keep → pack checkout → gift redeem) by **13:30** · feature stop **15:30** · freeze **17:15** · video **17:30** · submit **18:00**.

**Test first (sandbox, by 13:00):** (1) `custom_price` checkout; (2) 100% discount on the pack product → €0 checkout completes (if €0 is refused, use a €1 "paid forward" price); (3) `GET /v1/discounts/{id}` returns `redeem_count` after a redemption (if not, count redemptions from our own webhook log and say so); (4) refund call on a test order.
**Do now:** each teammate asks their own operator for the new-customer price on their plan and saves the written reply.

---

## 9. Not adding

Other categories, perks, bank connections, spending charts, agents calling operators, a Guardian subscription, SELECT unless the key works, a third screen, a "room overpays" total.

---

## 10. The hardest questions (answers the panel will accept)

- **"Why would anyone pay after they've seen the gap?"** They don't get the evidence or the script until they pay, and it's money-back if no lower offer arrives in 30 days.
- **"Isn't this a comparison site?"** They sell new plans to new customers and are paid by operators. We start from your current plan, show the gap with your own operator, and hand you the proof to ask for it.
- **"Is the loyalty tax permanent?"** No: it's the gap for the campaign term, and we say so. We remind you before it ends.
- **"Why CREEM, not Stripe?"** CREEM is merchant of record for consumer sales across the EU; the price is set from evidence; and every win mints a pay-forward that CREEM counts.
- **"What if Fetch fails on stage?"** Allowlisted hosts, a cache refreshed this morning labelled REPLAY, and one live call shown with its latency.
- **"Who's Judge 2?"** Anyone. If they're not on a Finnish plan they get a typical DNA customer's proof; the gift and the redeem are real.

---

## 11. Honest score

Panel mean on v1: **62/100.** The fixes target the four lowest marks: business (fee collection, real numbers), integration (judge-driven CREEM beats), demo (non-Finnish judges, live fragility) and creativity (pay-it-forward as the climax). Expected after a clean rehearsal: **high 60s to low 70s**, which wins a room of 8 where four teams built CREEM's own examples. What moves it further is execution: the live latency label, a real written offer, and Judge 2's counter ticking on the wall.

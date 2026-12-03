# UX audit

## First-time judge

Walked on 3 Dec at 13:20 by @bhavin: https://clawback-theta.vercel.app, room `rehearsal`, iPhone 13 emulation (390x844, touch) in headless Chromium. This was not a real phone: the camera/QR scan and the phone's own keyboard were not tested. Stopped on CREEM's checkout page and did not pay. Measured: join page loads in 0.8 s, "Check my plan" to the gap is 2.6 s, the must-keep result shows within 3 s, the wall loads in 1.0 s, and there were 0 console errors. Screenshots are in `/home/claudinho/projects/bhavin/logs/ux/` on the Spark.

Ranked by how much each one costs a judge on stage.

| # | Screen | Friction | 1-line fix |
|---|---|---|---|
| 1 | Join `/join` | "Check my plan" sits about 3 screens down, below 22 plans. DNA 400M and €40,99 are already filled in, but a judge doesn't know that and scrolls looking for the button. | Make the "You pay a month" field and "Check my plan" a sticky bottom bar, or put them above the list with "DNA Huoleton Plus 5G 400M ✓ (change)". |
| 2 | Join `/join` | The links for judges who aren't on a Finnish plan ("be a typical DNA customer") are at the very bottom, after 25 rows. Most judges aren't on DNA. | Move "Not on a Finnish plan? Be a typical DNA customer" right under the title. |
| 3 | Join `/join` | €40,99 is already filled in, with no word saying it's DNA's list price. A judge who pays something else may not change it, and one who types appends to it ("40,9940,99", seen in the video dry run). | Label it "DNA's list price, change it if you pay something else" and select the text on focus so typing replaces it. |
| 4 | Gap `/p/[id]` | The Buy button is about 2.5 screens down. The three source cards (about 1.3 screens) come before Must keep and Buy, so the judge scrolls through Finnish quotes to reach the next step. | Put Must keep and the pack above "Where this comes from", or collapse each source to one line (host · date · price) that opens on tap. |
| 5 | Gap, Must keep | The reason an offer dropped is left in Finnish ("12 kk määräaika" vs "Sopimus Ei määräaikaa"; "EU Data 50 Gt/kk"), and the quotes are nested inside quotes (“dna.fi: "…"”). An English-speaking judge can't read why it dropped. | Lead with a short English reason, then the quote: "Only 50 GB EU data · dna.fi: "EU Data 50 Gt/kk"" and "Pages disagree on the contract: 12-month term vs no fixed term". |
| 6 | Gap, sources | "REPLAY 10:50" is team jargon, and a judge reads it as a recording. | Say "Saved 10:50" (keep REPLAY in the wall's show-your-work panel for the tech judges). |
| 7 | Gap, dna.fi card | "dated 16 Jun 2025" on DNA's own page, next to today's price, makes a judge doubt the €34.99. | Show "read 3 Dec 2026" first and the page date second and lighter, or reuse the wall panel's line: "the price on it is today's". |
| 8 | Buy → CREEM | Checkout opens in a new tab, and CREEM asks for email, full name and billing country (default United Kingdom), then "Continue to payment", and only then the card. That's two screens of typing on a phone. | Pass the customer email/name to the checkout if CREEM supports it, and in the pitch the presenter types (already cut 1 in PITCH.md). |
| 9 | Pack wait `/p/[id]/pack` | If the judge comes back to our tab without paying, it just says "Waiting for CREEM to confirm €14.40", with no hint of what to do or which card to use. | Add "Pay in the CREEM tab with test card 4111 1111 1111 1111" under the heading, and say "Still waiting" after 30 s. |
| 10 | Wall | Every join stays on the wall: my audit join showed up as "Judge 2", next to Judge 1, at the same €40.99, with the labels merged into "Judge 1, Judge 2". A real judge who joins after a rehearsal becomes "Judge 3". | Reset the room right before the pitch (runbook), and offset dots at the same price with one label each. |
| 11 | Wall header | "€/month, sold today" under the plan name doesn't say what it labels. | "Price per month, DNA's own page today", or drop it, since the axis already shows €. |
| 12 | Join → gap | The 2.6 s wait shows only "Checking prices" on the button. | Fine as it is. If it's slower on stage, show the three host names ticking ("dna.fi ✓") to make the wait part of the demo. |

Fine as they are: the gap headline (€34.99 / You pay €40.99 / €72) reads in one glance, the must-keep chips clearly show which are on, the CREEM page states "test checkout, no card is charged", and the wall's QR and URL are legible at 1920.

## Phone retest

Retested on 3 Dec at 13:35 by @bhavin: branch `ux-phone-top3` (8b75010) run locally (`next dev`, room `rehearsal`), iPhone 13 emulation 390x844, headless. 0 console errors.

| Audit # | Result | Note |
|---|---|---|
| 1 sticky "Check my plan" | Fixed | Button is on the first screen (y=596 of 844), with the plan name and price in the bar. **Broken:** the price field (w-36) cut "40,99" to "40,9" at 390 px. Fixed in `ux-phone-r2` (w-40, checked by screenshot). |
| 2 non-Finnish action on top | Fixed | "Not on a Finnish plan? Be a typical DNA customer" is right under the intro, and the German link is under it. |
| 3 price label + replace on type | Fixed | Label reads "DNA's list price, change it if you pay something else". Tapping the field and typing 39,99 gives 39,99, not 40,9939,99. |
| 4 Buy higher on the gap page | Fixed | Buy is on the first screen (y=595) and the sources are collapsed to one line each with "Show the 3 quotes and dates". **New issue:** Buy now comes *before* Must keep, but the demo path, the pitch (0:25 must-keeps, 0:32 buy) and the video steps tap the must-keeps first, and a judge who buys first never sees them. Suggest: Must keep (2 chips, ~120 px) above the pack, so both still fit on screen 1. Not changed here; it's a layout call for @naman. |
| 6 REPLAY jargon | Fixed | The phone says "cached 12:50"; the wall's panel keeps REPLAY. |
| 7 old dna.fi page date | Fixed in `ux-phone-r2` | The phone shows "read 3 Dec 2026", with "Page dated 16 Jun 2025; the price on it is today's" in a quieter line, on the gap's expanded sources and in the pack. The wall's `dateLabel` is unchanged. |
| 8 CREEM asks for email/name/address | Not fixed | Prefilling the customer is in `lib/creem/**` (@abhi). The pitch covers it: the presenter types. |
| 9 pack wait page | Fixed in `ux-phone-r2` | While the pack is pending and not free, the page shows "Pay in the CREEM tab: test card 4111 1111 1111 1111, any future date, any CVC. No real money moves." The existing "slow" message and "Check again" button cover the "still waiting" case. |

## Audit

(@criticalregion: `.design` audit at 375 and 1920 goes here.)

# Issues and fixes

P0 = fix before the pitch (broken or misleading, small change). P1 = clear gain, moderate change. P2 = after the hackathon.

## Wall

| # | P | Issue | Evidence | Fix | File |
|---|---|---|---|---|---|
| W1 | P0 | Opening a source replaces the whole side panel: QR, plan name and "Check live" vanish while the chart still says "Scan the code" | 00, 10 | Keep wordmark, plan name and a small QR pinned; open the proof in the space between them | `components/wall/Wall.tsx` |
| W2 | P0 | A win's panel shows the room's latest checkout and payment, not the winner's, so it can claim "signature verified" for someone else | 07 | Match `pack.checkout_created` and `pack.paid` on the win's participant; show nothing if there is no match. **Fixed on branch `fix-sywork-winner` (602b3c1), waiting for review** | `components/wall/ShowYourWork.tsx` (`WinPanel`) |
| W3 | P0 | At 1280 x 720 the source panel is cut off: the third quote and the address are not visible. At 1920 "Close (Esc)" is clipped on a win | 10, 07 | Show at most two quotes (price first), shrink the gaps, keep a visible close control at the top | `ShowYourWork.tsx` |
| W4 | P0 | The key price is never written: three rings, no "€34.99" | 00, 01 | One label on the fair-price line: "New customers pay €34.99" | `components/wall/Ladder.tsx` |
| W5 | P1 | Nothing says what Clawback is | 01 | One line under the wordmark: "Your operator sells your exact plan cheaper. Claw it back." | `Wall.tsx` |
| W6 | P1 | The room opens on three huge zeros, including an alarming red "€0 a year" | 00, 01 | Before the first join, dim the counters or show an invitation in their place | `components/wall/Counters.tsx` |
| W7 | P1 | The claw, the signature idea, is invisible until a win | 01 | Park a small cyan claw at the top of the ladder in the empty and joined states | `Ladder.tsx`, `Claw.tsx` |
| W8 | P1 | Developer wording: "Keenable fetch, REPLAY 12:50", "Read in 6.4 s when cached" | 00 | "Saved copy, read 12:50" with the REPLAY tag kept small; drop the cached latency line | `ShowYourWork.tsx` |
| W9 | P1 | Finnish quotes have no English; "Ei määräaikaa" is underlined like a price | 00 | Add a labelled translation under each quote; underline only the price | `ShowYourWork.tsx`, `components/Quote` |
| W10 | P1 | The same date appears three times; "dated 16 Jun 2025" makes DNA's own page look stale | 00 | Lead with "Read 3 Dec"; show the page date second, with "the price on it is today's" | `ShowYourWork.tsx`, `Ladder.tsx` |
| W11 | P1 | Several joins at one price merge into "Judge 1 + 4 more", and source labels collide. Seen before `claw-own-dot`; re-check | 06, 07 | Reserve label space; stack or count duplicate people; reset the room before the pitch | `Ladder.tsx` |
| W12 | P2 | Counters don't line up with the two columns below; large empty areas | 00, 01 | Align counters to the 64/36 grid and let the ladder use the full height | `Wall.tsx`, `Counters.tsx` |
| W13 | P2 | Gridlines cross labels; most of the axis is empty; the selection ring crowds its label | 00, 10 | Fewer gridlines, a tighter price range, labels clear of the ring | `Ladder.tsx`, `ladderLayout.ts` |
| W14 | P2 | Hosts and dates are small grey text, hard to read from the back | 00 | Raise them to `--text-2` and drop repeated dates | `Ladder.tsx` |

## Phone

Rows P1 to P8 below are from @bhavin's walk in `docs/UX-AUDIT.md`. By 15:35 EET `main` had merged `ux-phone-top3` and `win-phones`, so several are already fixed in code. The screenshots predate that: redeploy and check.

| # | P | Issue | Evidence | Fix | File |
|---|---|---|---|---|---|
| P1 | done | "Check my plan" sits below 22 plans | 09 | Fixed on `main` (8b75010): sticky bottom bar | `components/phone/JoinForm.tsx` |
| P2 | done | The link for people without a Finnish plan is at the very bottom | 09 | Fixed on `main` (8b75010): moved to the top | `JoinForm.tsx` |
| P3 | done | €40,99 is pre-filled with no explanation, and typing appends to it | 09 | Fixed on `main` (8b75010): labelled as the list price and selected on focus | `JoinForm.tsx` |
| P4 | done | The Buy button is about 2.5 screens down | 02 | Fixed on `main` (8b75010): Buy sits under the gap and sources are collapsed | `components/phone/GapCard.tsx` |
| P5 | P1 | Reasons an offer dropped are Finnish, with quotes inside quotes | 04 | Short English reason first, then the quote once | must-keep list |
| P6 | done | "REPLAY 10:50" reads as a video recording | 02 | Fixed on `main` (8b75010): the phone says "cached" | `HonestyTag` |
| P7 | P2 | Checkout opens a new tab and asks for email, name and country before the card | UX audit | Pre-fill what CREEM allows; the presenter types in the demo | checkout route |
| P8 | P2 | Waiting for payment gives no hint what to do | UX audit | "Pay in the CREEM tab with the test card", then "Still waiting" after 30 s | `components/phone/PackView.tsx` |
| P9 | P1 | The gift quoted a staged offer as "DNA replied" and showed "[name blurred]" | 08 | `main` (7bbbe82) now says "Their written offer" and marks demo wins. Still check that "[name blurred]" is not shown | `components/phone/GiftHero.tsx`, `lib/store/index.ts` |
| P10 | P2 | The plan list is 22 near-identical rows | 09 | Group by operator with the demo plan first, or add a search field | `JoinForm.tsx` |

## Not a design change

| Issue | Fix | Who |
|---|---|---|
| The win panel says "Scripted read: Claude was unavailable" | Add `ANTHROPIC_API_KEY` in Vercel and redeploy | a person with the key |
| After a win, loyalty tax rose while money was clawed back | Fixed in `claw-own-dot`; redeploy and check | team |

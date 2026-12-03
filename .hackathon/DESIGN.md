# Clawback design

Status: LOCKED 12:40 EET
UI owner: @naman
Builders: wall (`app/wall/**`, `components/wall/**`) @naman; phone (`app/join/**`, `app/p/**`, `components/phone/**`) @csanjiv. Both build against this file; tokens, type, copy and layout here win.
Revisions: none

## Who and the job

- **User:** a long-time mobile customer (on stage: a judge holding their own phone) who pays more than their operator charges new customers for the same plan.
- **Moment:** 90 seconds in a room of 8, the wall on a projector with the sound off, the judge's phone in hand. Two places to look: the wall (everyone) and the phone (one person).
- **What a judge must see first (10 s):** on the wall, a red dot sitting high above three white dots on a tall €/month ladder, and the gap between them in red euros. On the phone: "DNA sells your exact plan to new customers for €34.99 today. €72 over the campaign."
- **What they repeat at dinner:** the claw dropping from the top of the wall, grabbing the red dot and setting it down at the fair price in gold.

## Screens (demo-path order)

Three screens on two surfaces. **Wall** = screen 1 (projector, @naman). **Phone** = screens 2 and 3 (390 wide, @csanjiv); the gift is a state of screen 2 for the next person. Shared between surfaces: the tokens, `components/Quote`, `HonestyTag`, `formatEur`, `formatDate`.

### Screen 1: The wall `/wall/[roomId]` (projector, 1280-1920 wide, 16:9)

**Job:** make the room's loyalty tax visible, show where the proof comes from, and stage THE CLAW. No primary button: it is watched, tapped only by the presenter for show-your-work.

```
+----------------------------------------------------------------------------------------------+
| Loyalty tax in this room          Clawed back                 Proof paid forward              |
| €144 a year          (red)        €72          (gold)         1        (white, smaller)       |
|                                                                                              |
+-------------------------------------------------------------+--------------------------------+
| €45 -                                                       | Clawback                       |
|                                                             | DNA Huoleton Plus 5G 400M      |
|                                    (claw parks above here)  | €/month, sold today            |
| €40 -  - - - - - - - - - - - - - - - - - - - ●  €40.99      |                                |
|                                              |  Judge 1     |   +----------------------+     |
|                                              |              |   |                      |     |
|                                              | €6.00 a month|   |      QR code         |     |
|                                              | €72 over 12  |   |      (white on ink)  |     |
| €35 -  ○        ○        ○  - - - - - - - - -+ €34.99   ◉   |   |                      |     |
|       dna.fi   teleop-   puhelin-                 Teammate  |   +----------------------+     |
|       3 Dec    eraattori liittymat.fi             written   |   Scan to check your plan      |
|                28 Nov    20 Nov                   offer     |   clawback.app/join            |
| €30 -                                                       |                                |
+-------------------------------------------------------------+--------------------------------+
| ● 18:21:30  Judge 2 just asked DNA for €72 back, with proof                                  |
+----------------------------------------------------------------------------------------------+
```

- **Grid:** counters band 22% of height; ladder 64% wide x 66% high; right rail 36% wide; feed line 8% high. Outer margin 3vw. Everything left-aligned. Counters are three figures in a row with uneven widths (loyalty tax and clawed back at `wall-figure`, paid forward at `wall-figure-s`), no boxes around them.
- **Ladder (React-rendered SVG):** y = €/month. Domain, y mapping and ticks come from the existing `components/wall/ladderLayout.ts` (`ladderDomain`: at least €6 of axis plus 35% headroom, whole euros; `yForCents`; `ladderTicks`: whole-euro 1/2/5 steps, at most 6). Do not change that file; the wireframe's €30-€45 is illustrative. Ticks in `wall-meta` figure font, `text-3`, hairline rungs. x = columns: web sources first (operator's own leftmost), then one column per participant, then wins. Dot shapes carry meaning as well as colour (colour-blind safe):
  - white web price: hollow ring r=14, stroke 4, `--web`; label below in two lines: host, date ("dna.fi" / "3 Dec"). Split the contract's `"dna.fi · 3 Dec"` label at " · " or use `host` + `publishedAt`; never render the middle dot.
  - red you: solid disc r=18 `--you`; label below "Judge 1"; price callout to the right "€40.99" in `wall-body` figure font, red.
  - gold win: solid disc r=18 `--win` with a seal ring r=28 stroke 3 `--win`; label "Teammate, written offer".
  - the gap: for the newest red dot, a 4px red vertical line from the dot to the fair-price rung, a dashed white rung extension at €34.99 across to it, and the red caption "€6.00 a month" / "€72 over 12 months" (`wall-body`).
- **Right rail:** wordmark "Clawback" (`wall-body`, text-2), plan name (`wall-title`), "€/month, sold today" (`wall-meta`, text-3), QR to `/join?room=<roomId>` at 30% of rail width min 240px, white modules on ink, "Scan to check your plan" (`wall-body`), the short URL (`wall-meta`, text-3). The show-your-work panel replaces the rail content (the ladder stays visible, the tapped dot gets a 3px cyan selection ring).
- **Feed line:** newest `RoomEvent.text`, one line, ellipsis. Left of it a static 12px cyan disc = polling is live (never pulsing) and the time `hh:mm:ss` in text-3.

**Real copy:** counter labels "Loyalty tax in this room", "Clawed back", "Proof paid forward". Figures: "€144" + " a year" (suffix in text face, `wall-body`, text-2), "€72", "1". Feed lines verbatim from events: "Judge 1 joined: DNA Huoleton Plus 5G 400M at €40.99", "DNA sells it to new customers for €34.99: €72 over the campaign", "Kept 60 GB EU data + no contract: 2 offers dropped", "Proof pack €14.40 (20% of €72)", "Fee paid ✓ signature verified", "Teammate's written offer matches DNA's own price: €6/month clawed back", "Win paid forward: single-use proof pack minted", "Judge 2 redeemed the pay-forward", "Judge 2 just asked DNA for €72 back, with proof", "Keenable fetch teleoperaattori.fi: live 1.8 s".

**Show-your-work panel (rail swap, opens in 150 ms fade, closes on tap outside or Esc):**
- Web dot: heading "teleoperaattori.fi" (`wall-title`). Line "Keenable fetch, live 1.8 s" (cyan, LIVE) or "Keenable fetch, REPLAY 12:05" (white tag "REPLAY 12:05" in a 1px hairline chip; read latency below in text-3: "Read in 5.2 s when cached"). "Published 28 Nov 2026" / "Read 3 Dec 2026, 12:05". Then each `verbatim` quote in a `--surface` block, page text in white, the number we use underlined 4px cyan: `34,99 €/kk`, `jonka jälkeen 40,99 €/kk`, `60 Gt EU/ETA`, `ei määräaikaa`. URL last, `wall-meta`, text-3. Operator's own page gets the line "DNA's own price page" under the heading.
- Gold seal: heading "Verified win: €6.00 a month back" (gold figure). The written offer quoted with the price underlined cyan: "DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan. [name blurred]", "Written offer received 09:41", "Matches dna.fi, 3 Dec 2026". CREEM block: "Webhook signature verified" (with a lucide `BadgeCheck`, cyan), then ids in figure font `wall-meta`: "Checkout ch_test_1", "Order ord_test_1", "Pay-forward discount dis_test_1", "Redeemed 1 time, read from CREEM" (or "from our webhook log" when `redeemCountSource = webhook_log`). If `win.fake`: a line "Scripted read: Claude was unavailable" in white, never hidden.
- Red dot: "Judge 1 pays €40.99. DNA sells it for €34.99." / "€72 over 12 months" / proof pack state "Proof pack paid, signature verified" or "No proof pack yet".

**States:**
- Loading (no state yet): axis frame, rail with QR, counters show no figures, feed "Connecting to room demo".
- Empty (`room-empty.json`): the three white dots, counters "€0 a year", "€0", "0"; in the participant area of the ladder, `wall-body` text-2: "Scan the code. Your price lands here." Feed: "Waiting for the first phone".
- No plan (`plan: null`): ladder area says "The ladder shows the first person's plan. Scan to start."
- Error (3 polls failed): keep the last state on screen; the cyan disc turns `text-3`; feed "Lost the room at 18:21:04. Retrying every second". Never blank the wall.
- Success: `room-joined.json` (red dot, gap caption, loyalty tax), `room-won.json` (claw has run: gold dot with seal, clawed back €72, paid forward 1).
- Must-keep applied: if dots for dropped offers exist, they fade to 40% in 200 ms and show their clause beside them ("EU data 45 GB"); with today's contract (no such dots) only the feed line changes.

### Screen 2: Check my plan `/join?room=demo` then `/p/[id]` (phone, 390 wide)

**Job:** from scan to "you overpay €72" in under 15 seconds, then must-keeps, then buy the proof pack. One column, left-aligned, 16px side margins, content max 358px.

`/join`:
```
+--------------------------------------+
| Clawback                             |
|                                      |
| Do new customers pay less            |
| for your plan?                       |
| Pick your plan and what you pay.     |
| We check the operator's own page.    |
|                                      |
| Your plan                            |
| +----------------------------------+ |
| | DNA  Huoleton Plus 5G 400M     ◉ | |
| | DNA  Huoleton Plus 20M         ○ | |
| | Elisa  5G+ 400M                ○ | |
| | Telia  Rehti 5G 400M           ○ | |
| | Telekom  MagentaMobil M        ○ | |
| | Vodafone  GigaMobil M          ○ | |
| | O2  O2 Mobile M                ○ | |
| +----------------------------------+ |
| You pay a month                      |
| [ €  40,99                        ]  |
|                                      |
| [        Check my plan            ]  |
|                                      |
| I'm not on a Finnish plan:           |
| be a typical DNA customer            |
+--------------------------------------+
```
- Plan rows: 56px tall, operator name in text-2, plan name exactly as the operator writes it, radio on the right; a row with `listPriceCents` pre-fills the price when picked. Grouped "Finland" / "Germany" as plain sentence-case group headings.
- Price input: `inputmode="decimal"`, accepts "40,99" and "40.99", figure font 32px.
- Primary action label: **Check my plan** (white button, black text, 56px tall, full width).
- Secondary text button: "I'm not on a Finnish plan: be a typical DNA customer" (loads the `typical: true` FI plan at €40.99 and joins).

`/p/[id]` (gap, must-keeps, buy):
```
+--------------------------------------+
| DNA Huoleton Plus 5G 400M            |
|                                      |
| DNA sells your exact plan to new     |
| customers for                        |
| €34.99            (white, figure)    |
| today. You pay €40.99. (red figure)  |
|                                      |
| €72               (red, figure 64)   |
| over the campaign                    |
| €6.00 a month for 12 months          |
|                                      |
| Where this comes from                |
| +----------------------------------+ |
| | dna.fi  DNA's own price page     | |
| | "34,99 €/kk 12 kk"   3 Dec 2026  | |
| | REPLAY 12:05                     | |
| +----------------------------------+ |
| | teleoperaattori.fi   28 Nov 2026 | |
| | "34,99 €/kk"                     | |
| | puhelinliittymat.fi  20 Nov 2026 | |
| | "34,99 €/kk"                     | |
| +----------------------------------+ |
|                                      |
| Must keep                            |
| [Keep 60 GB EU data] [No contract]   |
|  Huoleton Plus 20M  €26.99           |
|  "EU data 45 GB"                     |
|  Telia Rehti 5G 400M  €34.99         |
|  "Määräaika 12 kk"                   |
|                                      |
| Your proof pack: €14.40              |
| 20% of the €72 gap. Money back if    |
| DNA offers you nothing lower within  |
| 30 days.                             |
| [   Buy proof pack for €14.40     ]  |
+--------------------------------------+
```
- The gap block is the hero: `--fs-figure` (64px) Martian Mono figures, €34.99 white (a dated web price), €40.99 and €72 red (you, overpaying). The headline sentence is the contract's `gap.headline` rendered with figures swapped into the figure font, no single-word accent tricks.
- Sources: one `--surface` block, operator's own first, each row: host (text), "DNA's own price page" for `isOperatorOwn`, date "3 Dec 2026" (or "date not stated"), the verbatim quote in quotes with the number underlined cyan, the honesty tag "REPLAY 12:05" or "live 1.8 s" (cyan when live). Tap a row opens the URL.
- Must-keep chips: toggles, radius 6, off = hairline outline + text-2, on = white fill + black text. Dropped offers listed under the chips at 40% opacity with the price struck through and their clause quoted in full white. Kept offer keeps full opacity.
- Primary action label: **Buy proof pack for €14.40**. Line under it in text-3: "Paid with CREEM. Test card 4111 1111 1111 1111." only in test mode.

**Gift state (Judge 2, `gift.available`):** replaces the gap hero at the top of `/p/[id]`:
```
+--------------------------------------+
| Someone on your plan just won        |
| €6 a month        (gold, figure)     |
|                                      |
| Here's what they sent                |
| +----------------------------------+ |
| | They sent DNA the proof. DNA     | |
| | replied: "We can offer your      | |
| | Huoleton Plus 5G 400M at €34.99/ | |
| | month for 12 months."            | |
| +----------------------------------+ |
| Their win paid for your proof.       |
|                                      |
| [   Redeem your proof pack, €0    ]  |
| Single-use, from their win           |
+--------------------------------------+
  (gap card and sources follow below)
```
- Primary action label: **Redeem your proof pack, €0** (white button; the gold lives only in the €6 figure and a 4px gold rule left of the quote block).
- Copy: `gift.headline` ("Someone on your plan just won €6/month. Their win paid for your proof.") split as above, `gift.winSummary` verbatim in the block.

**States:**
- Join loading plans: the list area shows "Loading plans" in text-3, the typical-customer button already works.
- Join plans error / empty: "The plan list didn't load. Retry, or check as a typical DNA customer." with a "Retry" text button.
- Join submitting: button reads "Checking dna.fi" with a 2px cyan bar under it moving left to right (static full bar under reduced motion); below, the three hosts appear as they are read: "dna.fi: 34,99 €/kk found".
- Join error: "We couldn't read DNA's prices just now. Try again, or use the saved prices from 12:05." with buttons "Try again" and "Use saved prices" (saved = REPLAY, labelled).
- Gap not proven (`proven: false`): "Only one site shows this price. We need two that agree before we sell you proof." No buy button.
- No gap (`monthlyGapCents = 0`): "DNA sells your plan to new customers for €40.99 today, the same as you pay. Nothing to claw back on this plan." No buy button.
- Must-keep loading: chips disabled, line "Checking 2 offers". Error: "Couldn't check the offers. Your gap still stands." Empty (nothing dropped): "Every cheaper offer keeps what you need."
- Buy loading: button "Opening CREEM checkout". Error: "CREEM checkout didn't open. Tap Buy proof pack again."
- Gift redeem loading: "Redeeming with CREEM". Gift error (code used): "That gift was already used. Your proof pack is €14.40." and the normal buy button.

### Screen 3: Your proof pack `/p/[id]` once a pack exists (phone, 390 wide)

**Job:** turn the paid pack into a sent message. The send button is the biggest thing on the phone.

```
+--------------------------------------+
| Your proof pack                      |
| DNA Huoleton Plus 5G 400M            |
| Paid €14.40. CREEM signature         |
| verified.            (cyan check)    |
|                                      |
| [                                  ] |
| [     Send it to DNA now           ] |  72px tall, white
| [                                  ] |
| Opens your email to                  |
| asiakaspalvelu@dna.fi                |
|                                      |
| The message                          |
| +----------------------------------+ |
| | Hello DNA,                       | |
| | I'm on Huoleton Plus 5G 400M and | |
| | pay €40.99 a month. Today you    | |
| | sell the same plan to new        | |
| | customers for €34.99 a month for | |
| | 12 months:                       | |
| | - dna.fi (your own price page),  | |
| |   3 Dec 2026                     | |
| | ...                              | |
| +----------------------------------+ |
| [Copy message]                       |
|                                      |
| The proof                            |
|  dna.fi  3 Dec 2026  "34,99 €/kk.."  |
|  teleoperaattori.fi  28 Nov 2026     |
|  puhelinliittymat.fi  20 Nov 2026    |
|                                      |
| Kept offer                           |
|  DNA Huoleton Plus 5G 400M  €34.99   |
+--------------------------------------+
```
- Primary action label: **Send it to DNA now** (the operator name comes from the plan: "Send it to Telekom now"). `href = contents.mailto`, or `contactUrl` when no email.
- Message block: `contents.script` verbatim, text face 16/24 in a `--surface` block, radius 16. "Copy message" secondary button (hairline outline, lucide `Copy`).
- Proof list: `contents.sources`, operator's own first, host, date, quote, external-link icon (lucide `ExternalLink`, 16px, text-2).

**States:**
- Pending (`pack-pending.json`): heading "Waiting for CREEM to confirm €14.40", cyan 2px bar, text-2 "This page opens your pack the moment the payment lands." Secondary: "Open checkout again".
- Pending over 60 s: "CREEM hasn't confirmed the payment yet. If you paid, it lands here within a minute." Buttons "Check again", "Open checkout again".
- Paid (`pack-paid.json`): as wireframe. Redeemed gift pack says "Paid €0 with a gift from a win. CREEM signature verified."
- Sent (after tapping send): button stays; line under it "Your email app has the message. Press send there." The wall feed shows the send.
- Refunded: "Refunded: €14.40 back to your card." Contents stay readable.
- Error loading pack: "This pack didn't load. Pull to refresh, or open the link from your CREEM receipt."

## References

Hack Design (`.design/`) was not available: the clone was blocked on this machine, so these are two products I know from use, not registry entries.
- **Kahoot! host screen + phone join.** Taken: the projector screen is built for the back row (one huge number, short words, a join code/QR that stays on screen the whole time), and the phone does only one thing per screen. Our rail keeps the QR up for Judge 2; the counters are the projector's big numbers.
- **Wise's price comparison ("compare us with banks") table.** Taken: every competitor price carries where it came from and when it was collected, with the provider's own figure listed first; the saving is stated as one euro amount, not a percentage. Our source rows (host, date, verbatim quote, REPLAY tag, operator first) and the single red €72.

## Direction

A black room where only four colours speak, each with one fixed meaning (cyan the system, red you, gold the win, white the web's dated prices), and huge Martian Mono euros you can read from the back row; the boldness goes into one place: **THE CLAW**, a cyan line-drawn arcade claw that drops from the top of the wall, grabs a red dot and sets it down gold at the fair price. Everything else is quiet and static.

## Tokens

Tailwind v3 (Next 15.5, Node 18). Values live in `app/globals.css` as CSS custom properties (plus `--*-rgb` channels so opacity modifiers like `bg-you/40` work); `tailwind.config.ts` maps them in `theme.extend` (colors, fontFamily, fontSize incl. the projector scale, spacing, borderRadius, transitionTimingFunction/Duration, animation). The claw `@keyframes` are in `globals.css`.

**Colour** (four meanings plus black; contrast on ink / on surface):

| Token | Hex | Role | Text contrast |
|---|---|---|---|
| `--ink` | #000000 | page, wall and phone (true black: on a projector it reads as the room) | |
| `--surface` | #15181C | the one raised step: show-your-work rail, quote and message blocks | |
| `--scan` cyan | #2ED3EE | system at work: live call, loading bar, focus ring, highlight of a verbatim number, THE CLAW | 11.7 / 9.9 |
| `--you` red | #FF4F3F | you, overpaying: your dot, your price, the gap | 6.4 / 5.5 |
| `--win` gold | #FFC233 | verified wins, clawed-back money, the seal, the gift amount | 13.0 / 11.0 |
| `--web` / `--text` white | #F2F2EE | dated web prices (ring dots) and all text | 18.7 / 15.9 |

Support (not colours, steps of the white ramp): `--text-2` #B4B6B8 (10.3 / 8.8), `--text-3` #8B8E92 (6.4 / 5.4), `--surface-2` #202429 (pressed/selected), `--line` white at 14% (hairlines; stronger than 8% because projectors wash out).
Rules: red is never an error or warning colour (errors are white text that says what to do); cyan never fills a button; gold appears only after a verified win; no other hue anywhere, including charts and icons.

**Type**
- Text: **Atkinson Hyperlegible Next** (Braille Institute, OFL; drawn for legibility, which is the brief: a projector at the back of a room). Weights 400 and 500 only.
- Figures: **Martian Mono** (Evil Martians, OFL), weight 500 for figures, 400 for ids; `tabular-nums slashed-zero`. Used only for euro amounts, prices on the ladder axis and machine ids (checkout, order, discount). Hosts, dates and labels stay in the text face.
- Loading: `next/font/google` in `app/layout.tsx` (owned by @abhi; he pastes the snippet below), self-hosted by Next at build, `display: swap`. Until he does, `globals.css` falls back through `var(--font-atkinson, "Atkinson Hyperlegible Next")` to system-ui, and figures to ui-monospace, so nothing breaks. If Next 15.5's font list lacks `Atkinson_Hyperlegible_Next`, use `Atkinson_Hyperlegible` (weights 400, 700; use 400 only) with the same variable name.

```tsx
// app/layout.tsx (scaffold owner pastes this; nothing else in the layout is styled)
import { Atkinson_Hyperlegible_Next, Martian_Mono } from "next/font/google";
const text = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], weight: ["400", "500"], variable: "--font-atkinson", display: "swap" });
const figure = Martian_Mono({ subsets: ["latin", "latin-ext"], weight: ["400", "500"], variable: "--font-martian", display: "swap" });
// <html lang="en" className={`${text.variable} ${figure.variable}`}>  (keep metadata and <body> as they are)
```

**Type scale**
- Phone (Tailwind `text-*`): meta 14/20, small 16/24, body 18/28, title 24/32, head 32/40, figure-s 40, figure 64. Line length under 60 characters at 390.
- Projector (Tailwind `text-wall-*`, fluid with `vw` so the physical size on the screen is the same at 1280 and 1920; px at 1920): wall-meta 24, wall-body 32, wall-title 44, wall-figure-s 80, wall-figure 128. Floor: nothing on the wall below wall-meta (24px at 1920 is the smallest a back-row reader resolves at ~6 m). Headings weight 500, never bolder.

**Spacing:** 4px grid, Tailwind default steps: 4, 8, 12, 16, 24, 32, 48, 64, 96. Phone side margin 16, gap between blocks 32, inside blocks 12. Wall margin 3vw, gaps in vw multiples of 1.25vw.

**Radius** (by size, never one radius for all): chip 6 (must-keep chips, tags), control 10 (buttons, inputs, plan rows), sheet 16 (quote/message blocks, wall rail panel). Dots are circles. No full pills.

**Shadow:** none. Depth = `--surface` on `--ink` plus a `--line` hairline.

**Motion:** one expressive moment, THE CLAW (spec below). Everything else answers a tap: 150 ms opacity fade for overlay and state swaps (`--ease-out`), 200 ms fade of dropped offers to 40%. Numbers change in place without rolling, except "Clawed back", which streams during the claw. No hover scale, no pulses, no entrance animations. Under `prefers-reduced-motion: reduce` everything is static: the claw is not drawn, the dot appears gold at the fair price, counters show final values (enforced in `globals.css` and by components checking `matchMedia`).

### The claw

Trigger: the wall sees a new `win.verified` event (`id` greater than the last one handled; never replay on reload: store the handled id in `sessionStorage`). The target: the win's dot column. Before the claw runs, render the winner's dot red at the price they paid (`plan.listPriceCents`, €40.99, labelled "Teammate, written offer"); the claw carries it to `win.newPriceCents` (€34.99) and it becomes the gold `win` dot. Judge 1's red dot stays red: they are next.

Drawing: cyan `--scan`, stroke 4, line art, no fill, no glow: a cable from above the top edge of the wall to a 40px hub, two prongs 48px long hinged at the hub (`.claw-prong`, origin at top). Class `claw` on the group, `claw-dot` on the carried dot, `claw-seal` on the seal ring. Set `--claw-start-y` (above the counters band, negative), `--claw-grab-y` and `--claw-drop-y` (dot centre y in px; the SVG viewBox equals its pixel size, measured with a ResizeObserver) inline.

| ms | What happens | Easing |
|---|---|---|
| 0-700 | claw descends from above the wall to the red dot, prongs open | ease-out cubic(.3,0,.2,1) |
| 700-950 | prongs close on the dot | ease-out |
| 950-1150 | hold (the room sees it is grabbed) | |
| 1150-2350 | claw carries the dot down from €40.99 to €34.99; "Clawed back" streams 0 to €72 in sync (rAF tween, figure font) | ease-in-out cubic(.65,0,.35,1) |
| 2350-2600 | prongs open, dot fill red to gold, seal ring scales 0.6 to 1 | ease-out |
| 2600-3400 | claw retracts up out of view | ease-in |

Total 3400 ms (`--claw-total`). Classes (Tailwind, from `tailwind.config.ts`) `animate-claw-travel`, `animate-claw-prong-l`, `animate-claw-prong-r`, `animate-claw-dot`, `animate-claw-seal`. On `animationend` swap to the final static gold dot and unmount the claw. Under reduced motion: final state only. Small print in the feed afterwards (the event text) is the proof it moved for a reason.

## Components

Library: **shadcn/ui** (new-york style, Tailwind v3 variant) re-skinned by the variables already in `globals.css`; **lucide-react** icons, 16px (phone) / 1.25vw (wall), stroke 1.5, coloured by their text role. No D3 needed: `components/wall/ladderLayout.ts` already does the scale and ticks; React renders the SVG. `qrcode.react` (`QRCodeSVG`) for the wall's QR. No animation library needed: the claw is CSS keyframes from `globals.css`.

Adding shadcn (phone only; the wall needs none): `npx shadcn@2.3.0 init` (the last CLI line for Tailwind v3) rewrites `app/globals.css` and `tailwind.config.ts`; after it runs, restore both (`git checkout app/globals.css tailwind.config.ts`) and keep the generated `components.json` and `lib/utils.ts`. Then add `button toggle input radio-group`. Copying the component source by hand is fine too: the colour names it uses (`bg-primary`, `text-muted-foreground`, `ring-ring`, `border-input`) already resolve.

| Screen | Components |
|---|---|
| 1 Wall (@naman) | `components/wall/Counters`, `components/wall/Ladder` (SVG, positions from the existing `ladderLayout.ts`), `components/wall/useRoomState` (exists), `components/wall/Claw`, `components/wall/Rail` (QR + show-your-work panel), `components/wall/FeedLine`; shadcn `Sheet` is not used on the wall (the panel is a rail swap) |
| 2 Check my plan (@csanjiv) | shadcn `RadioGroup` (plan rows), `Input` (price), `Button`, `Toggle` (must-keep chips); `components/phone/GapHero`, `components/phone/SourceList`, `components/phone/DroppedOffer`, `components/phone/GiftHero`, `components/Quote` (verbatim text with the number underlined cyan; shared with the wall panel) |
| 3 Proof pack (@csanjiv) | shadcn `Button` (Send, Copy); `components/phone/MessageBlock`, `SourceList`, `components/phone/PendingBar` (the cyan 2px bar, shared with join submitting) |

Shared helpers: `formatEur(cents)` ("€34.99", "€72" when whole on counters and gap totals, "€6.00 a month" for monthly gaps), `formatDate` ("3 Dec 2026"), `HonestyTag` ("REPLAY 12:05" / "live 1.8 s").

Tailwind utilities (v3, from `tailwind.config.ts`, verified to compile): colours `bg-ink bg-surface bg-surface-2 border-line text-text text-text-2 text-text-3 text-scan text-you text-win text-web fill-you fill-win stroke-scan`, with opacity `bg-you/40`; fonts `font-text font-figure`; sizes `text-meta text-small text-body text-title text-head text-figure-s text-figure text-wall-meta text-wall-body text-wall-title text-wall-figure-s text-wall-figure`; radius `rounded-chip rounded-control rounded-sheet`; spacing `p-wall-margin gap-wall-gap px-phone`; easing `ease-out ease-carry`, `duration-ui duration-fade`; animations `animate-claw-travel animate-claw-prong-l animate-claw-prong-r animate-claw-dot animate-claw-seal`.

## Bans

- Purple or any hue gradients, gradient text, decorative glows (including around dots, the claw or counters), glassmorphism, blurred blobs, coloured shadows.
- Any fifth colour, red for errors, cyan buttons, gold before a verification.
- Emoji as icons or in headings (the "✓" inside a contract event line is text and stays).
- Uppercase tracked labels, eyebrow labels over headings, '→' on buttons, middle-dot meta strings ("dna.fi · 3 Dec" is split into two lines), spaced em-dash labels.
- Identical card grids: the counters are bare figures of uneven size; sources are rows in one block.
- Mono for small labels (only euros and machine ids are mono).
- Pulsing/pinging "live" dots, hover scale, fade-and-rise entrances, parallax, a second expressive animation, sound.
- Weights above 500, italics for emphasis, exclamation marks, hype words, lorem ipsum or invented numbers (every number comes from a fixture or the API).

Review against the guide and unslop's signs: changed the default "mono for every data label" to text face for hosts/dates, the three counter cards to bare uneven figures, red errors to white instructions, the cyan primary button to white, and tinted #0B0B0B to true black for the projector.

## Demo moment

The wall, ladder area, 55-75 s into the demo: on `win.verified` the cyan claw drops from above the counters into the participant columns, grabs the red dot at €40.99, carries it down to the €34.99 rung where the three white dots sit, opens, and the dot is gold with a seal; at the same time "Clawed back" streams from €0 to €72 in gold. Then Judge 2's phone turns to the gift, and the wall's "Proof paid forward" changes from 0 to 1 with no animation, just the new figure.

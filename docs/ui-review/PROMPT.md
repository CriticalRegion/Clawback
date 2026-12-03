# Full prompt

Attach these from `screenshots/`: `00-your-wall.webp`, `02-gap.png`, `04-must-keep.png`, `06-claw.png`, `07-show-your-work-bug.png`, `08-gift.png`, `09-join-phone.png`, `10-wall-source-open-1280.png`. Then paste everything in the block.

```text
You are a senior product designer and front-end engineer. The attached screenshots are the UI of Clawback from this afternoon; the phone code has moved on since, so read the files first and skip anything already fixed. It looks unfinished. Fix it and make it striking and instantly understandable, keeping its theme.

PRODUCT
Mobile operators sell the same plan to new customers for less than long-time customers pay. A person scans a QR code, picks a plan and enters what they pay. Clawback proves the gap from dated, quoted web pages, sells that proof for 20% of the gap, and each verified win pays for the next person's proof. Demo: DNA Huoleton Plus 5G 400M, you pay €40.99, new customers pay €34.99, €72 over 12 months, proof costs €14.40.

AUDIENCE
About 8 hackathon judges. A 16:9 projector (the wall), sound off, and a judge's own phone, in a 90-second demo. Within 5 seconds they must understand what it is, what to scan and where the money gap is.

STACK
Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v3, SVG chart. Wall: app/wall, components/wall (Wall.tsx, Ladder.tsx, Counters.tsx, Claw.tsx, ShowYourWork.tsx, LiveCheck.tsx). Phone: app/join, app/p, components/phone (JoinForm.tsx, GapCard.tsx, PackBuy.tsx, PackView.tsx). Tokens: app/globals.css. Design spec: .hackathon/DESIGN.md. Read the files before changing them. No new dependencies. Do not change API routes or data contracts.

THEME (keep exactly)
Mood: a pure black, flat, data-first board. No gradients, glows, shadows, emoji or stock icons. Left-aligned.
Colours: background #000000; surfaces #15181c and #202429; hairlines rgba(242,242,238,0.14); text #f2f2ee, #b4b6b8, #8b8e92.
#ff4f3f = you, overpaying, the gap (never errors). #ffc233 = verified wins, money back. #2ed3ee = live system activity, selection, quote underline, the claw. White = dated web prices.
Fonts: Atkinson Hyperlegible Next for words; Martian Mono, tabular with slashed zero, for figures.
Wall sizes at 1920: 24 (minimum), 32, 44, 80, 128 px. Phone at 390: 14, 16, 18, 24, 32, 40, 64 px.
Shapes: hollow white ring = web price; solid red disc = you; gold disc with seal ring = win. Radius 6/10/16 px.
Wall layout: counters across the top (22% high), price ladder left (64%), side panel right (36%), one-line event feed at the bottom.
Motion: one main animation, the claw lowering the red dot to the fair price and turning it gold. Respect prefers-reduced-motion.

FIX THESE FIRST (broken or misleading)
1. Opening a source on the wall hides the QR, plan name and "Check live" while the chart still says "Scan the code". Keep them visible.
2. A win's panel must show only the winner's own checkout and "signature verified". A fix is on branch fix-sywork-winner; if it is not merged, merge or repeat it.
3. The source panel is cut off at 1280x720, and "Close (Esc)" is clipped at 1920. Nothing may overflow.
4. The price new customers pay is never written on the ladder. Label it large: "New customers pay €34.99".
5. Phone join and gap: a sticky "Check my plan" bar, the non-Finnish option on top, a labelled price field and Buy under the gap are already on main. Verify them at 390x844 and fix only what is broken.
6. Phone gift: confirm it says "Their written offer", marks a demo offer as a demo, and never shows the "[name blurred]" placeholder.

THEN IMPROVE
7. Add one headline on the wall: "Your operator sells your exact plan cheaper. Claw it back."
8. Replace the three-zero opening with a calm, inviting empty state.
9. Show the claw parked at the top of the ladder before any win.
10. Plain words: "Saved copy, read 12:50" instead of "Keenable fetch, REPLAY" and "Read in 6.4 s when cached". Keep a small REPLAY tag on the wall.
11. Keep each Finnish quote and add an English line marked as a translation. Underline only prices. On dropped offers, give the English reason first and no quotes inside quotes.
12. Lead with the date we read a page; show its own older date second.
13. Handle many people at the same price without merged or colliding labels.
14. On the phone, translate the reasons must-keeps drop an offer into plain English.
15. While waiting for payment, say what to do and add "Still waiting" after 30 seconds.
16. Align the counters to the 64/36 grid, cut gridline clutter, tighten the price range, and make small grey text readable from the back of a room.

STATES TO DESIGN
Wall: empty, first person joined (show the gap huge), source open, win, pay-forward redeemed, connection lost.
Phone: join, checking, gap, must-keeps applied, waiting for payment, paid pack, gift.

HONESTY RULES (do not break)
Cached data stays labelled as saved or REPLAY with its read time. Only a real live read may say "live". Keep original quotes verbatim. Never invent prices, wins, users or testimonials. Say "signature verified" only when that person's payment event says so. Say when an offer was read by the scripted parser, and when an offer is a demo.

WORK ORDER
1. Short critique and an ASCII wireframe for each changed state.
2. Fixes 1 to 6, one commit each, smallest possible change.
3. Then 7 to 16, only if asked to continue.
4. After each change run the typecheck, lint and build, and screenshot the wall at 1920x1080 and 1280x720 and the phone at 390x844.
5. End with what changed, file by file, and anything you could not verify.
```

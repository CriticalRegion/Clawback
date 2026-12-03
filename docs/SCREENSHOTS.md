# Screenshot shot list

Nine shots along the demo path in `contracts/README.md`, in capture order. Each shot builds on the room state left by the one before.

## Before you start

- Use room `rehearsal` on your own server. Not `:3001` while the backup video is being recorded.
- Reset first: `curl -X POST <base>/api/rooms/rehearsal/reset`.
- Shots 5 to 9 need real CREEM test keys (`docs/DEMO-RUNBOOK.md`). Don't use the mock CREEM (`scripts/rehearsal/README.md`): its page says MOCK CREEM.
- Never use `?fixture=` pages: those are placeholder data.
- Viewports: **wall** 1920 × 1080, **phone** 390 wide (390 × 844).
- Run the production build (`npm run build && npm start`), so no development badge is in the corner.
- Check every shot for tokens, keys, email inboxes and browser bookmarks before it goes anywhere public.

## Shots

| # | Route | Room state (how to get there) | Viewport | Must be visible | Caption |
|---|---|---|---|---|---|
| 1 | `/wall/rehearsal` | Just reset | wall | Three white dots with host and date, QR, counters at zero | "What new customers pay today, from three dated pages." |
| 2 | `/p/<judge1>` | Join at `/join?room=rehearsal`: DNA Huoleton Plus 5G 400M, 40,99, "Check my plan" | phone, full page | €34.99, "You pay €40.99", €72 over the campaign, sources with quotes and REPLAY times | "Your operator sells your exact plan to new customers for less." |
| 3 | `/wall/rehearsal` | After shot 2. Tap "Check live" and wait for the answer | wall | Red dot, "€6.00 a month", loyalty tax €72, the live result on the button (cyan) | "Your price lands on the ladder; one source is re-read live with Keenable." Use only if the button says "live"; if it says REPLAY, drop the second half. |
| 4 | `/p/<judge1>` | Tap "Keep 60 GB EU data" and "No contract" | phone | Kept and dropped offers with the quoted clause | "Offers that break what you need drop out, with the page's own words." |
| 5 | `/p/<judge1>/pack?pack=<id>` | "Buy proof pack for €14.40", pay with the CREEM test card, wait for the pack | phone, full page | "Paid €14.40", "Send it to DNA now", the message, the sources | "€14.40 through CREEM (test mode) unlocks the proof and the message." Say "signature verified" only if the screen does. |
| 6 | `/wall/rehearsal` | Post the written offer with `POST /api/wins` (text below). Wait for the claw to finish | wall | Gold dot with seal at €34.99, "Clawed back" €72 | "A written offer, checked against a quoted price: the claw brings you down to it. (Demo offer.)" |
| 7 | `/wall/rehearsal` | Tap the gold dot | wall | The offer text, "Verified win: €6.00 a month back", the CREEM ids. "Scripted read" if there is no Claude key | "Show your work: the offer, the match and the pay-forward discount." |
| 8 | `/p/<judge2>` | Second phone joins the same plan at `/join?room=rehearsal` | phone | "Someone on your plan just won", "Redeem your proof pack, €0" | "One win pays for the next person's proof." |
| 9 | `/wall/rehearsal` | Judge 2 redeems, then taps "Send it to DNA now" | wall | "Proof paid forward" 1, the send line in the feed | "Proof paid forward." |

Offer text for shot 6, the same as `scripts/rehearsal/demo-path.mjs`:

```text
DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan. [name blurred]
```

## If you only have time for three

Shots 2, 6 and 8: the gap, the claw and the pay-forward.

## Where they go

Save as `docs/screenshots/NN-name.png` (for example `02-gap.png`). `README.md` belongs to the submission task; hand its owner the files and captions.

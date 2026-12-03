# Pitch timing: dry run of .hackathon/PITCH.md against the 1:30 slot

Run on 3 Dec against `.hackathon/PITCH.md` as of main 0ad06bf (Round 1: 1:30 pitch+demo, then 1:30 Q&A). `hk pitch time` is a live countdown for a person speaking, so this dry run times each beat from two things instead:

- **Speech:** the quoted lines in the script at 150 words a minute (2.5 words/s), plus the presenter's narration where the beat has no quote.
- **Hands and app:** measured on the Spark (rehearsal room, `scripts/rehearsal/demo-path.mjs`, quick-tunnel test in DEMO-RUNBOOK) or from `docs/CREEM-TESTS.md`; a figure marked *est.* is not measured.

Talk runs over the app where it can, so a beat takes the longer of the two, not the sum.

## Per beat

| Beat | Slot | Speech | Hands and app | Realistic | Over |
|---|---|---|---|---|---|
| Opening | 10 s | 33 words: 13 s | — | 13 s | +3 s |
| Judge 1 joins, gap, Check live, tap dna.fi dot | 15 s | 18 quoted words + narration: ~15 s | QR scan and page open ~5 s *est.* (the join form already selects DNA Huoleton Plus 5G 400M at €40.99, so it is one tap); gap on phone 2.5 s local, 4.5 s via tunnel; "Check live" up to 12 s if Keenable is slow (0.5 s measured); tap the dot 2 s | 20 s | +5 s |
| Must-keeps | 7 s | 11 words: 4 s + naming the two dropped offers ~4 s | two taps, offers drop in ~2.5 s | 9 s | +2 s |
| Buy the pack (CREEM) | 12 s | 20 words: 8 s | real CREEM hosted checkout: card number, expiry, CVC, cardholder name, maybe e-mail typed on a judge's phone, ~30 s *est.*; webhook opens the pack ~1-2 s (10-13 s by poll if the webhook can't reach us); tap "Send it to DNA now" 2 s | 35 s | **+23 s** |
| The win (THE CLAW) | 10 s | 23 words: 9 s | teammate posts the offer ~1 s; claw 3.4 s, "Clawed back" counts 1.15-2.35 s inside it | 10 s | 0 |
| Judge 2 redeems | 10 s | 17 words: 7 s | QR scan ~5 s *est.* + one tap + gap 2.5 s; Redeem → CREEM €0 checkout asks e-mail and name (no card, CREEM-TESTS H2) ~12 s *est.*; wall "Proof paid forward 0 → 1" within 1 s of the webhook | 22 s | **+12 s** |
| Why now | 13 s | 38 words of narration: ~15 s | — | 15 s | +2 s |
| The ask | 13 s | 25 words: 10 s | — | 10 s | -3 s |
| **Total** | **90 s** | | | **~134 s** | **+44 s** |

## Overruns, biggest first, with a suggested cut

1. **Buy the pack, +23 s.** A judge typing a card on CREEM's hosted form is the slowest thing on stage. Cut: Judge 1 taps "Buy proof pack", then the presenter takes the phone and fills the test card (4111 1111 1111 1111, practised, or saved in that phone's browser autofill) while saying the line. Saves ~15 s. Keep the webhook reachable (tunnel) so the pack opens in 1-2 s, not by the 10 s poll.
2. **Judge 2, +12 s.** Cut: Judge 2 scans and joins during Judge 1's checkout (step 4), so on their beat they only see the gift and tap Redeem; the presenter types the e-mail and name. Saves ~10 s.
3. **Why now, +2 s, and it overlaps the ask.** Cut for Round 1: fold it into one sentence of the ask ("DNA sells this plan for €34.99 to new customers today, and we can prove it for cents a day."). Keep the full beat for the 2:30 final. Saves ~10 s.
4. **Judge 1 join, +5 s.** Cut: drop "Check live" from Round 1 (the dna.fi dot already shows the quote, REPLAY and read time; keep Check live for Q&A #5 or the final). Saves ~4 s and the 12 s worst case.
5. **Opening, +3 s.** Cut: "Kept the same phone plan for years? You probably pay more than someone who joined yesterday, for the exact same plan. Scan this." (22 words, 9 s). Saves ~4 s; the QR is on the wall from second 0, so judges can scan while you talk.
6. **Must-keeps, +2 s.** Cut: name one dropped offer, not both ("DNA's own 20M drops: only 50 GB EU data"). Saves ~2 s.

With cuts 1-6: ~134 s − ~45 s ≈ **89 s**, inside 1:30 with no margin. A judge fumbling the QR is the first thing that pushes it over, so rehearse with two people playing judges and time it with `hk pitch time` in a terminal.

## Not measured here

- The real CREEM card form typed by hand on a phone (CREEM-TESTS paid it headless only), and CREEM's webhook delivery time over the tunnel (needs the keys: the ASK to @abhi on the board).
- QR scan time on a judge's own phone camera.
- Anyone speaking the script out loud: run `hk pitch time` after the cuts and log the real number.

## Measured on live, 3 Dec 15:50 EET

Real CREEM test mode on clawback-theta.vercel.app, room rehearsal, 390x844 headless phone, card 4111 typed by script (live-e2e agent).

| Beat | Measured |
|---|---|
| Join DNA Huoleton Plus 5G 400M at 40,99 → gap €34.99 / €72 | 1.8 s (tap Check my plan → "over the campaign") |
| Two must-keeps | 0.06 s of taps |
| Click Pay on CREEM → pack open ("Send it to DNA now") | 8.9 s |
| Pack: "Paid €14.40. CREEM signature verified.", Order id, CREEM receipt link | all present; webhook pack.paid carried ch_ id, signatureVerified true |
| Second phone, gift / Redeem | not shown: no win in the room (needs POST /api/wins, not allowed here) |
| Typical DE join | 200, but MagentaMobil M shows "can't prove" with no gap |

Pay→pack at 8.9 s is the 4-10 s poll, not a 1-2 s webhook: budget ~9 s of the pitch for it. The wall feed line carries "CREEM ch_…" but only stays among the last four lines, so other joins push it off fast.

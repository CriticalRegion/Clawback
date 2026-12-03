# If we advance: 18:45 → 20:00 plan for the final (2:30)

Advisor output, 3 Dec. Script: docs/PITCH-DRAFT.md §B. Nothing merges after 19:30.

## Top 3 moves
1. **CREEM signed webhook on live** (@abhi, small). Set the CREEM dashboard webhook to `https://clawback-theta.vercel.app/api/creem/webhook` with the same secret as the Vercel env, then make one test payment in room rehearsal. The pack should say "CREEM signature verified", not "confirmed by CREEM" (the poll fallback costs 4-9 s per checkout). Not green by 19:15 → keep "CREEM confirmed the payment", never say "signature".
2. **Two timed runs of §B on prod** (@bhavin presents, @criticalregion as Judge 1 and Judge 2, @csanjiv resets and holds `post-win.mjs` as the backup). Use room rehearsal, never demo. First add every round-1 judge question to the Q&A. Cut lines, not beats, wherever it runs past 2:30. The final adds 3 beats round 1 never ran (dna.fi dot at 0:28, must-keeps at 0:38, perks at 1:37).
3. **big-buys data fix** (@naman, 3 min, only if @csanjiv agrees): branch `buys-datafix` drops the XM6 item (its "black" sticker is quoted from the pink model's page), strips `**` from quotes, and the /more card shows €181. Or merge `buys-revert`.

## Don't touch
/more code, the Lovable/ui-glass theme swap, claw/wall animation, JoinForm/PackView, author-email history rewrite, new features. offer-secret and wall-copy go out only if deployed and walked GREEN by 19:00.

## Sponsor lines
- **CREEM:** "CREEM isn't our payment button, it's our business model: a checkout priced for one person, a signed webhook, a single-use 100% code minted by every win, and Watch at €2.99 a month as a subscription."
- **Keenable:** "Every euro on the wall is an exact Keenable quote with its read time (44 reads, 22 plans, 6 hosts). A gap counts only when two sites quote the same price, and Keenable also reads the plan terms that drop offers breaking your must-keeps."

## Timeline
| Time | What |
|---|---|
| 18:45 | Debrief: log every round-1 question and stumble (@bhavin). @csanjiv confirms the prod hash = main and checks room state. |
| 18:50 | @abhi move 1, @naman move 3. |
| 19:00 | §B run 1 on prod (room rehearsal), timed. |
| 19:10 | Trim lines, add new Q&A answers. |
| 19:20 | Last push + deploy. |
| 19:30 | FREEZE. @criticalregion walks live prod GREEN: join → pack → claw → gift → /more. |
| 19:35 | §B run 2 on the final room's projector and wifi if allowed. Wall at 1920; QR scans from the back row. |
| 19:48 | @csanjiv resets demo, opens /wall/demo and /api/health (warms the functions), types the post-win command ready. |
| 19:52 | Presenter's phone on /more/perks, demo.mp4 queued muted, ADMIN_TOKEN terminal open. |
| 19:55 | At stage. |

## Risk
In a big room the audience scans too. Under a burst of 20, joins take p50 5.6 s and max 8.2 s (0.95 s normally), plus ~9 s per live CREEM checkout. At setup say "only the two judges scan, please" and warm the functions at 19:48. If Judge 1's gap card hasn't appeared after 10 s, run `post-win.mjs` and say the "my teammate sent it" fail line.

## Close
Keep the 2:23 line as the last words: "Keenable proves the price is real. CREEM turns the proof into money." Don't dilute it with /more.

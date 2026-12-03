# End-to-end bug hunt (3 Dec 2026, by @criticalregion)

How it was walked: `origin/main` at `4e8b4ec`, built and run on 127.0.0.1, memory store, phone 390x844 and wall 1920x1080.
There are no real CREEM or Claude keys on that machine, so **both pay steps used `scripts/rehearsal/mock-creem.mjs`** and
the win reader ran its scripted fallback. Real CREEM was not covered by this walk (see @csanjiv's E2E-LIVE note, 13:38 UTC).

## The six demo steps

| Step | Result |
|---|---|
| 1 Join, gap on phone (€34.99, €72), red dot on wall, live check | passes (live check 0.6 s) |
| 2 Must-keeps | passes |
| 3 Buy proof pack (mock), signed webhook, pack opens, send | passes |
| 4 Written offer posted, claw, pay-forward minted, loyalty tax €0, clawed back €72 | passes |
| 5 Second judge: gift, redeem €0, pack, send, "paid forward" 1 | passes |
| 6 Wall: show your work | opens, but overflows (bug 7) |

Also behaved: spent gift code rejected, unknown room 404, unknown plan 404, bad JSON 400, price 0 or 999999 400,
forged webhook 401, unpaid pack has no contents, an unverifiable offer changes nothing.

## Broken

| # | Step | Expected | Actual | File | Owner / status |
|---|---|---|---|---|---|
| 1 | 4 | Posting the same win again changes nothing | Each post added another gold dot, another discount and another €72 (7200 → 14400 → 21600) | `app/api/wins/route.ts` | **fixed on `fix-e2e-bugs`**: one win per person per plan; an offer nobody owns is matched by its text. A second post while the first is running gets 409 |
| 2 | 3 | Only someone with a paid pack can put "asked … for money back, with proof" on the wall | Any participant could, including "Judge 5 just asked DNA for €0 back, with proof" | `app/api/events/route.ts` | **fixed on `fix-e2e-bugs`** (409) |
| 3 | 5 | The gift shows a clean quote | Literal "[name blurred]" in the gift | `lib/store/index.ts` | **fixed on `fix-e2e-bugs`** for the gift. The wall's show-your-work still prints the stored offer verbatim |
| 4 | 1 | A plan with no second source says the price is not proven | An unproven plan with a 0 gap (typical Telekom) says "sells your plan to new customers for €49.95 today, the same as you pay. Nothing to claw back", next to "The sources didn't load. Your gap still stands." | `components/phone/GapCard.tsx` (`noGap` is tested before `!gap.proven`) | @csanjiv (ui-review-fix) |
| 5 | 3 | After "Send it to … now" with no email address, the text says what to do on the contact page | "Your email app has the message. Press send there.", but a web page opened and nothing was copied | `components/phone/PackView.tsx` | @csanjiv (ui-review-fix) |
| 6 | 3 | "Kept offers" in the pack says whose offer each is | Operator names are missing | `components/phone/PackView.tsx` | @csanjiv, minor |
| 7 | 6 | Show your work fits 1920x1080 | Discount id, redeem count and Close are cut off since the taller feed | `components/wall/ShowYourWork.tsx` | wall (ui-review-fix) |
| 8 | 1 | Someone already at or below the new price is not "overpaying" | Drawn as red dots (€34.99, €10); the €10 dot gets the price label, the axis stretches to €0 and the gap line disappears | `components/wall/Ladder.tsx`, `ladderLayout.ts` | wall (ui-review-fix) |
| 9 | 1, 4 | Labels stay readable with several people | Source labels collide; a win label crowds the selection ring | `components/wall/Ladder.tsx` | wall (ui-review-fix) |
| 10 | 4 | The written offer is read by Claude, quickly | On the live deploy it fell back to the scripted read after about 8 s (@csanjiv, DEMO RED 13:38 UTC). Not reproducible here: no key | `lib/wins/read.ts` | @csanjiv |

Bugs 4 to 9 were seen at `4e8b4ec`. `main` has moved since (up to `1b3430f`); 4 and 5 are still in the code there, 6 to 9
were not walked again.

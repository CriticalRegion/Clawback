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

## Live re-walk (13:46 to 13:50 UTC)

https://clawback-theta.vercel.app, room `rehearsal`, no mock. I have no card or admin token, so I stopped at CREEM's
test checkout page and could not post a win. `main` was redeployed around the walk (`f02b6fe` to `11f1843`).

| Step | Result |
|---|---|
| 1 Join as a typical DNA customer | passes: gap €34.99 / €72 on the phone in under 5 s, red dot on the wall, live Keenable read 0.5 s |
| 2 Must-keeps | passes: two offers dropped, reasons in English |
| 3 Buy | passes up to CREEM: test checkout "Clawback proof pack €14.40"; the phone waits, and offers "Check again" after about 30 s. Payment not done by me |
| 4 Written offer | not walked (admin token). @csanjiv: green at 13:48, `fake:false`, about 3.9 s |
| 5 Gift and redeem | not walked (needs a win). @csanjiv: full path 1 to 5 green at 13:48 on `11f1843` |
| 6 Show your work | opens; overflows (bug 7, below) |

| Bug | State on live |
|---|---|
| 1 repeat win adds money | fixed on `main`; not re-tested live (admin token) |
| 2 send without a paid pack | fixed: 409 |
| 3 "[name blurred]" in the gift | fixed on `main`; not re-tested live |
| 4 unproven plan claims nothing to claw back | fixed: says it cannot prove the price yet |
| 5, 6 send-button text, operator names | fixed on `main` (`1b9345b`); not re-tested (needs a paid pack) |
| 7 show your work overflows | **still broken** at 1920 and 1280; `ui-review-fix` claims it |
| 8 non-overpayer drawn red | fixed: a €10 join draws no red dot |
| 9 label collisions | **still broken** for two wins at one price |
| 10 win read falls back to scripted | fixed (@csanjiv, 13:47) |

| # | | Step | Expected | Actual | File | Owner |
|---|---|---|---|---|---|---|
| 11 | | 4 | Two wins stay readable | Labels of two wins at €34.99 print on top of each other | `components/wall/Ladder.tsx` | ui-review-fix |
| 12 | | 1 | The wall fits 1280x720 | The join address runs into the event feed | `components/wall/Wall.tsx` | ui-review-fix |
| 13 | | 1 | "Be a typical Telekom customer" leads to a gap | "We can't prove what Telekom charges ... No dated sources found for this plan yet": a dead end offered at the top of the join page. Honest, but do not demo it | `components/phone/JoinForm.tsx`, `data/cache` | @csanjiv / @bhavin |

`51e05d1` (naman, merged after this walk) says ladder labels never collide, which covers 9 and 11; not re-checked.

The wall list for the projector is in `docs/ui-review/PROJECTOR.md`.

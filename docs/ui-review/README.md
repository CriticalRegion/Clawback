# Clawback UI review (3 Dec 2026)

| File | What is in it |
|---|---|
| [THEME.md](THEME.md) | The look in your screenshot, in full detail |
| [ISSUES.md](ISSUES.md) | Every issue found, with the fix, the file and the priority |
| [PROMPT.md](PROMPT.md) | One complete prompt to paste into Claude, with the images to attach |
| `screenshots/` | Your wall screenshot and captures from the live deploy |

## Screenshots

| File | Shows | Build |
|---|---|---|
| `00-your-wall.webp` | Your screenshot: empty room with a source open | live, about 15:12 EET |
| `01-wall-ladder.png` | Empty wall, 1920 | live, about 15:19 |
| `02-gap.png` | Phone: the gap, full page | live, about 15:20 |
| `03-wall-live-check.png` | Wall: first person joined, live re-read | live, about 15:19 |
| `04-must-keep.png` | Phone: must-keeps applied | live, about 15:20 |
| `06-claw.png` | Wall: win, with several test joins | live, before `claw-own-dot` |
| `07-show-your-work-bug.png` | Wall: win panel showing another person's checkout id | live, before `claw-own-dot` |
| `08-gift.png` | Phone: pay-forward gift | live, about 15:21 |
| `09-join-phone.png` | Phone: join page, full length | live, about 15:28 |
| `10-wall-source-open-1280.png` | Wall at 1280 x 720 with a source open | live, about 15:28 |

Not captured: the paid proof pack and the €0 redeem. Both need a CREEM checkout completed by a person.

## Before changing anything

- `.hackathon/DESIGN.md` is locked and @naman owns the UI. Share this with them first.
- The feature stop was 15:30 EET, the freeze is 17:15 and submission is 18:00.
- The UI is still moving. `claw-own-dot` changed the win on the wall, and `ux-phone-top3` and `win-phones` changed the phone, after most of these captures. Re-check on a fresh deploy.
- The live site now needs an admin token to post a win or reset a room.

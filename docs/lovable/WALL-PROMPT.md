# Lovable prompt: the projector wall `/wall/:roomId`

This is for `lv-wall` (the paste fallback if the Lovable repo can't take files; `docs/lovable/WALL.md` on `lv-wall` is csanjiv's code notes). Paste everything under the line into Lovable, as a follow-up after the main prompt (`docs/lovable/PROMPT.md` on `lovable-brief`), so `src/api.ts`, the `:root` tokens, the fonts and `.card` already exist. It uses the same glass look as that prompt. The flat black version in `docs/ui-review/THEME.md` is the old Next.js wall; the colours keep the same meanings (you = orange/red, win = gold, system = cyan, web prices = white).

Check before pasting: the backend sends CORS for `*.lovable.app` (`lovable-cors`), and `GET https://clawback-theta.vercel.app/api/rooms/rehearsal/state` answers.

---

Build the projector wall at `/wall/:roomId`. It's shown on a 16:9 projector at 1920x1080 and must also look right at 1280x720. It fills the viewport exactly and never scrolls. Use the existing `API` constant, the `:root` tokens, `.card` (wall panels use `backdrop-filter: blur(26px)` and radius `1.6vw`), Atkinson Hyperlegible Next for words and Martian Mono (tabular) for all euro figures, times and ids. English only. No emoji, no uppercase tracked labels, no pulsing, no hover scale. Size everything in `vw` so 1280 and 1920 look identical: at 1920 wide, meta text 24 px, body 32 px, titles 44 px, small figures 80 px, big figures 128 px. Never go below 24 px at 1920.

## Data

Poll `GET {API}/api/rooms/{roomId}/state` once immediately, then 1 s after each response arrives (`setTimeout`, never overlapping). Keep the last good state on screen. The response:

```ts
type RoomState = {
  roomId: string; focusPlanKey: string;
  plan: { planKey: string; operatorId: string; planName: string; listPriceCents: number | null } | null;
  dots: { id: string; kind: "web" | "you" | "win"; priceCents: number; label: string;
          sourceId: string | null; participantId: string | null; winId: string | null }[];
  participants: { id: string; label: string; youPayCents: number; state: "joined" | "checkout" | "paid" | "won";
                  packId: string | null; planKey: string;
                  gap: { newCustomerPriceCents: number; monthlyGapCents: number; months: number; totalGapCents: number; proven: boolean };
                  keenable?: { mode: "LIVE" | "REPLAY"; text: string } }[];
  counters: { loyaltyTaxYearCents: number; clawedBackCents: number; paidForwardCount: number };
  events: { id: string; at: string; type: string; participantId: string | null; text: string;
            keenable?: { host: string; latencyMs: number; mode: "LIVE" | "REPLAY"; searched?: number; fetched?: number } }[];
  lastEventId: string | null; serverTime: string;
};
```

Money is integer euro cents: `3499` is `€34.99`, and big totals use whole euros (`7200` is `€72`). Times show as `hh:mm:ss` in Europe/Helsinki.

## Layout (three bands, left-aligned, 3vw outer margin)

```
| Loyalty tax in this room     Clawed back        Proof paid forward        |  22% high
| €144 a year (orange)         €0 (gold)          0 (white, smaller)        |
|--------------------------------------------+------------------------------|
| price ladder (glass card)                  | rail (glass card)            |  66% high
|                                            | Clawback          Check live |
|                                            | plan name, QR, join address  |
|--------------------------------------------+------------------------------|
| (cyan disc) 15:12:35  newest event in one line                            |  8% high
              ladder 64% wide                      rail 36% wide
```

### 1. Counters (top band)
Three figures with no cards around them:
- "Loyalty tax in this room": `counters.loyaltyTaxYearCents` as `€144` in `--you` at 128 px, with " a year" in 32 px `--text-2`.
- "Clawed back": `counters.clawedBackCents` in `--win` at 128 px. Shows `€0` until a win.
- "Proof paid forward": `counters.paidForwardCount` in white at 80 px.

Labels are 32 px `--text-2`, above the figures. When a number changes, count to the new value over 600 ms.

### 2. Price ladder (left card)
An SVG chart of euros per month:
- **Axis.** The y range is the lowest to highest dot price, at least €6 wide, plus 35% headroom. Ticks fall on whole euros in steps of 1, 2 or 5, at most 6 ticks, labelled in mono `--text-3` with hairline gridlines in `--line`.
- **Dots.** One per `dots[]`, in array order, in evenly spaced columns.
  - `web`: hollow white ring, r 14, stroke 4. Its label sits below in two lines: split `label` at " · " and never show the middle dot. For example "dna.fi" over "dated 16 Jun 2025, read 3 Dec".
  - `you`: solid `--you` disc, r 18. Its label (e.g. "Judge 1") sits below, with the price `€40.99` in orange mono to the right.
  - `win`: solid `--win` disc, r 18, with a gold seal ring (r 28, stroke 3).
  - Several dots at the same price move apart by 1.5vw each, so their labels never merge.
- **Gap line.** For the newest `you` dot, draw a 4 px `--you` line down to a dashed white rung at the cheapest web price. Beside it, caption "€6.00 a month" with "€72 over 12 months" under it, from that participant's `gap`.
- **Wins.** If a participant's `state` is `won`, their dot is shown gold at the new price (the API already sends it as `kind: "win"`).

### 3. Right rail (right card)
- **Top row.** Wordmark "Clawback" in 32 px `--text-2`, and a ghost pill button **Check live** on the right. The button calls `POST {API}/api/evidence/live` with `{ planKey: focusPlanKey, roomId }`. While it runs it says "Reading with Keenable", with a thin `--scan` bar. Afterwards it shows "{host} €34.99 live 0.8 s" in `--scan`, or "{host} REPLAY 12:50" in `--text-2` if it fell back. It never hangs: give up after 15 s and show "Keenable didn't answer. The cached prices stand."
- **Plan.** `plan.planName` at 44 px, then "€/month, sold today" in `--text-3`.
- **QR.** A large QR (`qrcode.react` `QRCodeSVG`, at least 240 px at 1920, dark modules on a light rounded tile) pointing to `${window.location.origin}/join?room=${roomId}`. Under it "Scan to check your plan", then the address in mono `--text-3`.
- **Proof panel.** Clicking a dot swaps the rail for its proof with a 150 ms fade, and puts a 3 px `--scan` ring on the dot. Esc, a click outside or "Close" goes back.
  - **Web dot.** Fetch `GET {API}/api/evidence?planKey={focusPlanKey}` and find the source with `id === dot.sourceId`. Show:
    - the host at 44 px
    - "DNA's own price page" when `isOperatorOwn`
    - the chip `LIVE 0.8 s` in `--scan`, or `REPLAY 12:50` in neutral glass, from `mode`, `latencyMs` and `fetchedAt`
    - "Read 3 Dec 2026", plus "Page dated 16 Jun 2025; the price on it is today's" when the page date is older
    - each non-empty `verbatim` quote in a `.card` block, with the euro number underlined in `--scan`, and the matching `english` line beneath it in `--text-2`
  - **You dot.**
    - "Judge 1 pays €40.99. DNA sells it for €34.99."
    - "€72 over 12 months" in orange.
    - "Proof pack paid" when `state` is paid or won, "Proof pack at checkout", or "No proof pack yet".
    - `keenable.text` (e.g. "Keenable: 40 pages searched, 3 fetched, 2.1 s") in `--text-3`.
  - **Win dot.** Fetch `GET {API}/api/wins/{winId}`. Show:
    - a gold heading "Verified win: €6.00 a month back"
    - the offer text quoted
    - "Matches dna.fi"
    - a `FAKE` chip and "Demo offer, not from a real operator" when `win.fake`
    - "Proof paid forward: {redeemCount}" from `GET {API}/api/payforward/{winId}`, when present

### 4. Feed (bottom band)
- **Newest line.** The newest event: a static 12 px `--scan` disc, `hh:mm:ss` in mono `--text-3`, then `text` at 32 px.
- **Earlier lines.** If there's room, the 3 before it, fading to 60% and 35% opacity.
- **Keenable lines.** Events with `keenable` get a small chip after the text: `LIVE` in `--scan`, or `REPLAY`.

### 5. THE CLAW (the only big animation)
- **Trigger.** It runs when a new event arrives with `type === "win.verified"`. Keep the handled event id in `sessionStorage` per room, so a reload never replays it.
- **Sequence (3.4 s):**
  1. A `--scan` line-art claw (stroke 4, no fill) descends from the top of the ladder to the orange dot (700 ms).
  2. It closes (250 ms).
  3. It carries the dot down to the win price (1.2 s), while "Clawed back" counts up in step.
  4. The dot turns gold and its seal ring scales in (250 ms).
  5. The claw retracts (800 ms).
- **Reduced motion.** With `prefers-reduced-motion`, jump straight to the end state.

### 6. States
- **Loading:** the axis frame and the QR, no figures, feed "Connecting to room {roomId}".
- **Empty room:** "€0 a year", "€0", "0", ladder text "Scan the code. Your price lands here.", feed "Waiting for the first phone".
- **`plan: null`:** "The ladder shows the first person's plan. Scan to start."
- **3 failed polls in a row:** keep the last state, turn the feed disc grey, and say "Lost the room at 18:21:04. Retrying every second". Recover silently.
- **HTTP 404:** "This room doesn't exist. Rooms are demo and rehearsal."

Done when:
- `/wall/rehearsal` at 1920x1080 and 1280x720 fills the screen with no scrollbar.
- A phone join on `/join?room=rehearsal` shows an orange dot within 2 s.
- Clicking a web dot shows its quote with English.
- Posting a win plays the claw once.

---

## Reference screenshots

These show the current Next.js wall. Match the layout and behaviour, not the flat black colours.

| What | File | Branch |
|---|---|---|
| Whole wall at 1920 (counters, ladder, rail, QR, feed) | `docs/ui-review/projector/wall-1920.png` | main |
| Same at 1280 (check nothing wraps or shrinks below 24 px) | `docs/ui-review/projector/wall-1280.png` | main |
| Ladder with dots, gap line and captions | `docs/screenshots/01-wall-ladder.png` | screenshots-capture |
| Check live result in the rail | `docs/screenshots/03-wall-live-check.png` | screenshots-capture |
| THE CLAW mid-drop, gold seal | `docs/screenshots/06-claw.png` | screenshots-capture |
| Proof panel open on a source (1280) | `docs/ui-review/screenshots/10-wall-source-open-1280.png` | ui-review |
| Known bug to avoid: the win panel showing the room's latest checkout instead of the winner's | `docs/ui-review/screenshots/07-show-your-work-bug.png` | ui-review |
| What the team liked about the wall | `docs/ui-review/screenshots/00-your-wall.webp` | ui-review |

Get a file with `git show <branch>:<path> > file.png` and drag it into Lovable alongside the prompt.

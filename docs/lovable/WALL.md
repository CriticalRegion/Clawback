# The projector wall for the Lovable app (`/wall/:roomId`)

`lovable/wall/` is a minimal Vite + React 18 + TypeScript + react-router-dom + Tailwind app laid out like the
Lovable template, so its files copy 1:1 into the Lovable GitHub repo. No Next.js APIs. It polls the live backend
`GET /api/rooms/:roomId/state` every second.

## Run it here

```bash
cd lovable/wall
npm install
npm run dev            # http://127.0.0.1:3071
# open http://localhost:3071/wall/rehearsal   (localhost, not 127.0.0.1: backend CORS allows http://localhost:*)
npm run build          # tsc + vite build
```

`VITE_API_BASE` overrides the backend (default `https://clawback-theta.vercel.app`). Test against **rehearsal** only.
Rehearsal keys: `c` replays the latest claw, `?claw=replay` plays it once on load, `Esc` closes show-your-work.

## Drop it into the Lovable repo

1. Copy these files into the Lovable repo at the same paths:
   - `src/pages/Wall.tsx`
   - `src/components/wall/*` (Ladder, ladderLayout, Claw, Counters, Feed, LiveCheck, QrRail, ShowYourWork, useRoomState)
   - `src/lib/api.ts`, `src/lib/types.ts` (types.ts is `contracts/types.ts`, unchanged)
2. Add the route in `src/App.tsx`, inside `<Routes>`: `<Route path="/wall/:roomId" element={<Wall />} />`
   (`import Wall from "./pages/Wall";`). Keep it above the `*` catch-all.
3. `npm i qrcode && npm i -D @types/qrcode`
4. Append everything from `lovable/wall/src/index.css` **after** the `@tailwind` lines into the Lovable `src/index.css`
   (the wall tokens `--ink`, `--you`, `--win`, `--scan`, `--wall-*`, `.glass`, `.pill-cta` and the claw keyframes).
   The wall uses its own CSS variables, so it does not fight the shadcn `--background`/`--primary` HSL tokens.
   If Lovable's page body is light, the wall still reads: the gradient is on `html`; wrap the route in `class="dark"` if needed.
5. The `@/` alias already points at `src/` in the Lovable template, so imports work unchanged.
6. Deploy: the backend already allows CORS from `*.lovable.app`. Open `https://<app>.lovable.app/wall/rehearsal`.

## What it shows

- Counters: Loyalty tax in this room €X a year · Clawed back €X · Proof paid forward N.
- Ladder: white rings = dated web prices (host + date), red = participants, gold = wins; the gap caption
  (€6 a month / €72 over 12 months). Crowded rooms fold (≤3 gold columns + "+N more wins", red piles "+N more").
- THE CLAW on each new `win.verified`: the red dot is carried down and turns gold, with a big gold banner.
- Rail: plan, €40.99 vs €34.99, Check live (orange pill → `POST /api/evidence/live`, latency in ms), QR to
  `<origin>/join?room=<roomId>` with the URL printed under it. Click a dot → show-your-work (Finnish quote + English gloss).
- Feed: last 3 events with CREEM ids / Keenable host · LIVE|REPLAY · ms, plus pinned "Prices read by Keenable"
  and "Payments by CREEM" cards.
- Offline: keeps the last state, "Lost the room at hh:mm:ss. Retrying every second". Unknown room (404):
  "This room doesn't exist. Rooms are demo and rehearsal."

## Fallback: paste-into-Lovable prompt

> Add a page at route `/wall/:roomId` (a projector wall, dark frosted glass, 16:9, nothing may scroll or clip at
> 1920×1080 or 1280×720). Poll `GET ${VITE_API_BASE ?? "https://clawback-theta.vercel.app"}/api/rooms/:roomId/state`
> every 1 s (RoomState: `counters {loyaltyTaxYearCents, clawedBackCents, paidForwardCount}`, `dots [{id, kind: web|you|win,
> priceCents, label}]`, `events [{id, at, type, text, keenable?{host, mode LIVE|REPLAY, latencyMs}, creem?{id, signatureVerified}}]`,
> `plan {planName, listPriceCents, planKey}`). Money is integer cents. Top: three glass counters, huge mono numbers:
> "Loyalty tax in this room €X a year" (red-orange), "Clawed back €X" (gold), "Proof paid forward N". Middle left: an SVG
> price ladder, y = €/month with whole-euro gridlines; white hollow rings for web prices labelled host + date, red discs
> for participants (same price → side by side, one label "Name + N more"), gold discs with a ring for wins (max 3, then
> "+N more wins"); a dashed line at the new-customer price and a red line from the newest red dot down to it, captioned
> "€6 a month / €72 over 12 months". When a new `win.verified` event arrives, animate a claw that grabs the red dot, carries
> it down to the win price and turns it gold, with a big gold banner "€6 a month clawed back". Middle right: plan name,
> "€40.99 vs €34.99 for new customers", an orange pill "Check live" that POSTs `/api/evidence/live {planKey, roomId}` and
> shows "LIVE · 432 ms · host", and a QR (npm `qrcode`) to `${location.origin}/join?room=${roomId}` with the URL under it.
> Bottom: the last 3 events (time, text, a chip with the CREEM id + "signature verified", or Keenable host · LIVE · ms),
> and two cards "Prices read by Keenable" and "Payments by CREEM" with the latest of each. Clicking a dot shows the
> source's Finnish quote with its English gloss underneath (`GET /api/evidence?planKey=` → `sources[].verbatim/english`).
> If a poll fails keep the last state and show "Lost the room at hh:mm:ss. Retrying every second"; on 404 show
> "This room doesn't exist. Rooms are demo and rehearsal." Colours: bg #101113 with soft gradients, glass cards
> (white 7% + blur 22px, radius 28px), orange #e4531a for actions only, gold #ffc457 only for wins, red #ff5a3c only
> for overpaying, cyan #8fdcec for live. English only.

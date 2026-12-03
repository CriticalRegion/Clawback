# Stage card, 18:15 (live: https://clawback-theta.vercel.app, room `demo`)

**Roles:** Presenter = talks, holds the wall. Judge 1 = pays and wins (own phone). Judge 2 = redeems the gift (own phone). Teammate (@csanjiv or @abhi) = holds `ADMIN_TOKEN`, resets, is the backup poster; never on screen.
`H=https://clawback-theta.vercel.app; T=<ADMIN_TOKEN>` (teammate's shell).

**2-min pre-flight (18:11):** (1) `curl -s $H/api/health` says `"ok":true` (creem, keenable, anthropic). (2) `$H/wall/demo` fullscreen on the projector. (3) Scan the wall QR with a phone: it opens `/join?room=demo`. (4) `/more/perks` opens on the presenter's phone and stays open for Q&A. (5) Open one pack on live: if it says "CREEM signature verified" (webhook) the presenter says "verified by CREEM"; if "confirmed by CREEM" (poll) say "confirmed by CREEM". (6) Reset `rehearsal` too (the landing links judges there): same curl with `/api/rooms/rehearsal/reset`. (7) Backup video `.hackathon/demo/demo.mp4` open; teammate has `T` in the shell. Everything new is live after the 17:25 redeploy.

| When | Who, exact taps | Check |
|---|---|---|
| 18:13 | Teammate resets: `curl -sS -X POST -H "x-admin-token: $T" $H/api/rooms/demo/reset` | `{"ok":true,"roomId":"demo"}` (401 = wrong token). Never post test wins to `demo` after this |
| 0:00 | Judge 1 scans the QR, picks DNA Huoleton Plus 5G 400M, price 40,99 | gap card EUR 6/mo, EUR 72 |
| 0:20 | Judge 1 taps the must-keeps, then Buy EUR 14.40 (CREEM test card 4111 1111 1111 1111, 12/30, 123) | pack opens ~10-13 s after paying |
| 0:44 | Presenter says "a demo offer we wrote, DNA did not send this". Judge 1 scrolls to "Got an offer from DNA?" and taps "Use the demo offer" (box fills, "Reading your offer...") | claw lands on Judge 1's own dot at 34,99, EUR 72 back; phone turns gold |
| 0:54 | Judge 2 scans, gift screen, Redeem (EUR 0) | wall "Proof paid forward 0 -> 1" |
| 1:05 | Presenter, one spoken line, no tap: "Phone plans first. The same engine works on any price someone else pays less for: subscriptions, big purchases, perks you already have." | `/more/perks` stays open on the presenter's phone; for "isn't this just phone plans?" show it (then `/more/subscriptions`). Big purchases is a "next" card, not a page |

**Backup win (offer box fails or Judge 1 is stuck):** teammate runs `ADMIN_TOKEN=$T node scripts/post-win.mjs --room demo` (picks Judge 1, prints `verified=true`, EUR, code; `--dry-run` shows the request). Run it once only: a repeat returns the first win. Say the same line, "a demo offer we wrote".

**If it fails, do this**
- Offer box says "Not verified" or errors, or no box: teammate runs the backup win above. Do not tap the demo button twice (429 within 5 s, one win each).
- Win read slow: Haiku has 10 s; on timeout it falls back to the scripted read (wall: "Scripted read: Claude was unavailable") and the claw still runs.
- /more/perks or /more/subscriptions slow or Keenable down: the cached read shows REPLAY hh:mm; keep talking. If a page 404s (not redeployed): stay on `/more` and read its cards aloud.
- CREEM checkout slow: keep talking, the pack flips by the poll fallback. "CREEM checkout didn't open": tap Buy once more, else video.
- Redeem refused: say so, show the gift step in the video.
- Wifi dead or Vercel down: play `.hackathon/demo/demo.mp4` (116 s, offline).

Verified with GET on live 14:15 UTC: `/`, `/wall/demo`, `/join?room=demo`, `/api/health`, `/api/rooms/demo/state`, `/more` all 200. `/more/perks`, `/more/subscriptions` and the offer route are on main and go live with the 17:25 redeploy: re-curl them (200) after it. Offer route and reset/wins shapes read from code, POSTs not called on Vercel.

# Demo runbook (local server, in-memory store, CREEM test mode)

1. **Keys:** `.env.local` on the demo machine needs `KEENABLE_API_KEY`, `CREEM_API_KEY`, `CREEM_PRODUCT_ID`, `CREEM_WEBHOOK_SECRET` (test store, see docs/CREEM-TESTS.md) and `ANTHROPIC_API_KEY` (without it the win is read by the scripted parser, `fake: true`). No `UPSTASH_*` vars: the store stays in memory.
2. **Start:** `npm i && npm run build && npx next start -H 127.0.0.1 -p 3001` (3000 is taken on the Spark). Wall: `http://127.0.0.1:3001/wall/demo`, phone: `/join?room=demo`.
3. **Reset both rooms** before every run (in-memory state also clears on restart):
   `curl -X POST http://127.0.0.1:3001/api/rooms/demo/reset && curl -X POST http://127.0.0.1:3001/api/rooms/rehearsal/reset`
   Rehearse on `rehearsal`; only the real pitch uses `demo`.
4. **Payment:** CREEM test card `4111 1111 1111 1111`, any future date, any CVC.
5. **Preflight:** `curl -s http://127.0.0.1:3001/api/health` must say `"ok": true` (CREEM, Keenable and Anthropic keys
   each answer). It names the missing or refused key; never paste key values in chat.
6. **No public webhook locally:** CREEM can't reach 127.0.0.1, so the pack flips to paid by the **poll fallback**. `GET /api/packs/:id` asks CREEM after 10 s pending, then at most every 3 s. Expect up to ~13 s from paying to the pack opening, and fill that gap with talk.

## On stage
- **Judge 1:** scans the QR → picks DNA Huoleton Plus 5G 400M and types €40.99, or taps "typical DNA customer" → gap card shows €6/month, €72 → taps must-keeps (60 GB EU data, no contract) → buys the €14.40 pack (test card) → the pack opens with sources and the message → "Send it to DNA now".
- **The win (post it AS Judge 1):** `POST /api/wins` (on Vercel with header `x-admin-token: $ADMIN_TOKEN`, see docs/DEPLOY-GUARD.md) with roomId `demo`, the plan, the text, and **`"label": "Judge 1 (demo offer)"`** (or `"participantId"` of Judge 1). Then THE CLAW grabs Judge 1's own red dot at €40.99 and sets it down gold at €34.99 ("Judge 1 · €72 back, demo offer"); "Loyalty tax" drops by €72 as "Clawed back" climbs; the pay-forward code is minted. A label that matches nobody (e.g. "Teammate …") still works but lands as a separate gold dot and leaves Judge 1 red.
- **Judge 2:** scans → same plan → gift screen → Redeem (€0 checkout) → pack opens → wall "Proof paid forward: 0 → 1".

## Known risks (fix or rehearse around)
- **Phones can't reach 127.0.0.1.** For judges' phones, run on the demo laptop bound to its LAN address (`-H 0.0.0.0`) on the venue wifi, or behind a tunnel. Check that the QR encodes that address.
- **The CREEM success_url uses `localhost`,** because CREEM rejects IP hosts. On a phone that redirect fails. Set `NEXT_PUBLIC_BASE_URL` to a hostname the phone can open (a tunnel URL), or tell the judge to switch back to the Clawback tab, where `/p/<id>` keeps polling.
- **Venue wifi down:** play the backup video.

## Fallbacks (each tested on the Spark, 3 Dec, before the pitch)

| If this fails | What the room sees | Tested how |
|---|---|---|
| **Keenable** (down, slow, key refused) | Nothing breaks: every gap and source is read from the Keenable cache (`data/cache/evidence.json`, labelled `REPLAY hh:mm`). The one live call (`POST /api/evidence/live`) falls back to the cached source, feed line "Keenable fetch teleoperaattori.fi: REPLAY". | All network calls failing: answered in 27 ms, `mode: REPLAY` |
| **CREEM checkout** (down, key missing) | Phone: "CREEM checkout didn't open. Tap Buy proof pack again." (never a blank page or red error). Wall unchanged. Say it out loud, retry once, then switch to the backup video for steps 3-5. | No key: `/api/packs/checkout` 502, phone message shown |
| **CREEM webhook** (never arrives: localhost, tunnel down) | Pack still opens ~10-13 s after paying via the poll fallback, labelled "Fee paid ✓ confirmed by CREEM" instead of "signature verified". Fill the gap with talk. | Mock CREEM with webhooks off: pack opened via poll |
| **CREEM pay-forward mint** (discount API fails) | The win still verifies and THE CLAW still runs; feed line adds "(pay-forward could not be minted: CREEM unavailable)". Judge 2 then sees no gift: skip step 5 or show it in the video. | No key: win verified, claw ran, no `payforward.minted` |
| **CREEM €0 redeem refused** | Phone: "CREEM didn't answer. Tap Redeem again." Restart with `CREEM_GIFT_FALLBACK=eur1` (gift becomes a €1.00 checkout). | Code path (DECISIONS 10:36); not hit with mock |
| **Claude** (win reader: down, no `ANTHROPIC_API_KEY`) | The offer is read by the scripted parser and still checked in code against the cache; win marked `fake: true`, wall panel says "Scripted read: Claude was unavailable". | Claude unreachable: 34,99 €/kk read, verified, `fake: true` |
| **Forged or repeated webhook** | Forged signature → 401, nothing changes. Repeated event id → ignored (`duplicate: true`). | curl with a bad and a repeated signature |
| **Venue wifi / the laptop** | Play `.hackathon/demo/demo.mp4` (backup video, real CREEM). | n/a |

Rehearse all of this without keys: `scripts/rehearsal/README.md` (mock CREEM, never on stage: its page says MOCK CREEM).

## Phones and the QR (judges' phones cannot open 127.0.0.1)

The wall's QR encodes `NEXT_PUBLIC_BASE_URL` if set, else the address the wall tab was opened with. So:

1. **Pick one public address before building**, in this order:
   - **Tunnel (preferred):** a tunnel to the demo port, e.g. Tailscale Funnel on the Spark (`tailscale funnel 3001`, gives `https://<machine>.<tailnet>.ts.net`) or `cloudflared tunnel --url http://127.0.0.1:3001` on a laptop. Works on any phone network and lets CREEM's webhook reach us (signature verified, no 10 s wait).
   - **Venue wifi:** start with `-H 0.0.0.0` on a laptop on the same wifi as the phones and use its LAN IP. CREEM rejects IP hosts in `success_url`, so after paying the judge switches back to the Clawback tab (it keeps polling).
   - Publishing the app is the human's call: a tunnel makes the app reachable from the internet for the pitch.
2. **Set it at build time:** `NEXT_PUBLIC_BASE_URL=https://<that host> npm run build` (Next inlines `NEXT_PUBLIC_*` into the build; setting it only at `next start` is too late).
3. **Open the wall from that same address** (`https://<that host>/wall/demo`), check the QR text under it shows that host, and scan it with a phone on mobile data before the judges arrive.
4. With a tunnel, set the CREEM test-mode webhook URL to `https://<that host>/api/creem/webhook` in the CREEM dashboard.

### Tunnel test (3 Dec, 13:08 UTC, on the Spark, cloudflared 2026.11.2 quick tunnel, no account)

- **Start:** download the arm64 binary (`curl -sSL -o cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64 && chmod +x cloudflared`, no sudo), then `./cloudflared tunnel --no-autoupdate --url http://127.0.0.1:3001`. The `https://<words>.trycloudflare.com` URL is in its log within ~5 s.
- **Works:** `/join`, `/wall/<room>` and the APIs answer through it (pages 0.4-0.8 s, the wall's 1 s state poll ~0.11 s). Opening the wall from the tunnel URL puts the tunnel host in the QR without setting anything. A phone browser on that host joined and saw its gap in 4.5 s; no console errors.
- **Gotcha 1, DNS:** a brand-new quick-tunnel name can take a minute to resolve on the venue network (the Spark's resolver said "could not resolve" while Cloudflare's 1.1.1.1 already had it). Start the tunnel 10 minutes before the slot, open the URL on a phone on mobile data, and only then show the QR.
- **Gotcha 2, the URL changes every restart.** Restarting cloudflared means a new host: rebuild with the new `NEXT_PUBLIC_BASE_URL`, reload the wall, update the CREEM webhook URL. Don't restart it during the pitch.
- **Gotcha 3, dev server:** Next dev only warns about the cross-origin `/_next` requests today (`allowedDevOrigins`); present from `npm run build && next start` anyway.
- **Not tested here (no CREEM key on the Spark):** whether CREEM accepts the trycloudflare host as `success_url` and delivers the webhook to `https://<host>/api/creem/webhook`. Whoever holds the keys: set the test-mode webhook URL to that, buy one pack on room `rehearsal`, and expect "Fee paid ✓ signature verified" (not "confirmed by CREEM") within ~2 s.
- Anyone with the URL can open the app while the tunnel runs: close it after the pitch.

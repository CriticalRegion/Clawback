# Deploy guard: Vercel on stage, with fallbacks

Set `H` once in the shell, then paste the blocks in order. Every step has a fallback. Never echo keys.

```bash
H=https://clawback-theta.vercel.app  # the Vercel production URL, no trailing slash
T=<ADMIN_TOKEN>                     # same value as ADMIN_TOKEN in Vercel env; reset and POST /api/wins need it
```

## 1. Before the pitch (T-30 min)

**Smoke the deploy** (health with all keys, plans, join, state seen 3 of 3 times):
```bash
scripts/smoke-deploy.sh "$H"
```
- `health` FAIL naming a key: add it in Vercel, Settings, Environment Variables, then redeploy (`npx vercel --prod`).
- `state` seen fewer than 3 of 3 times: Upstash isn't wired (`UPSTASH_REDIS_REST_URL`/`_TOKEN` missing or misnamed `KV_REST_API_*`). See DEPLOY.md step 2.
- If it still fails: **fallback A** below.

**CREEM webhook to the Vercel host.** Dry run first (prints the current URL, changes nothing):
```bash
( set -a; . ./.env.local; set +a
  curl -sS "https://test-api.creem.io/v1/webhooks/$CREEM_WEBHOOK_ID" -H "x-api-key: $CREEM_API_KEY" \
  | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d.get("url"), d.get("events"))' )
```
Then point it at the deploy:
```bash
( set -a; . ./.env.local; set +a
  curl -sS -X PATCH "https://test-api.creem.io/v1/webhooks/$CREEM_WEBHOOK_ID" -H "x-api-key: $CREEM_API_KEY" \
    -H "content-type: application/json" -d "{\"url\":\"$H/api/creem/webhook\"}" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin).get("url"))' )
```
- PATCH refused: create a new webhook (DEPLOY.md step 3) and put its secret in Vercel's `CREEM_WEBHOOK_SECRET`, then redeploy.
- Webhook never arrives: nothing breaks. The pack opens through the poll after about 10-13 s and shows "confirmed by CREEM" instead of "signature verified".

**Rehearse once on the deploy** (headless, real CREEM test card, room `rehearsal`):
```bash
ADMIN_TOKEN="$T" REAL_CREEM=1 BASE="$H" npx -y -p playwright@1.48.2 node scripts/rehearsal/demo-path.mjs
```
Expect `SUMMARY 1:G 2:G 3:G 4:G 5:G`.

**Check the QR:** open `$H/wall/demo`. The text under the QR must show the Vercel host. Scan it with a phone on mobile data.

## 2. Right before going on

**Reset the stage room** (clears participants, wins, events and their packs in `demo`):
```bash
curl -sS -X POST -H "x-admin-token: $T" "$H/api/rooms/demo/reset"
```
Expected: `{"ok":true,"roomId":"demo"}` (401 = token missing or wrong). Do not post test wins to `demo` after this: `/api/wins` accepts any price at or below the quoted one.

**The win on stage (step 4)**, posted by the presenter:
```bash
curl -sS -X POST "$H/api/wins" -H "x-admin-token: $T" -H "content-type: application/json" \
  -d '{"roomId":"demo","planKey":"FI:dna:huoleton-plus-5g-400m","label":"Teammate (written offer received 09:41)","text":"DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan. [name blurred]","receivedAt":"2026-12-03T09:41:00+02:00"}'
```

## 3. Fallbacks during the pitch

| What breaks | Do this |
|---|---|
| **A. Vercel down or slow** | Switch the projector to the Spark server: `http://localhost:3001/wall/demo` (`npm run dev -- -p 3001`; reset with `curl -X POST http://127.0.0.1:3001/api/rooms/demo/reset`). Judges' phones can't reach it, so a teammate drives the phone flow in a second tab (`/join?room=demo`). |
| **B. CREEM checkout won't open** | Say it, tap Buy once more, then play the backup video for steps 3-5. |
| **C. Wifi gone** | Play the backup video (`hk demo` lists the recorded file). |
| **D. Claude key missing on Vercel** | The win still verifies; the wall says "Scripted read: Claude was unavailable". Don't claim Claude read it. |

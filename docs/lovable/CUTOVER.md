# Cutover to the Lovable UI (prep only: nothing here has been run)

Backend stays `https://clawback-theta.vercel.app` (all logic, CREEM webhook, Redis). Lovable is UI only and calls it cross-origin. Facts from the code:

- CORS is `middleware.ts` (branch `lovable-cors`, matcher `/api/:path*`). The allowlist is a **hard-coded regex, no env var**: `*.lovable.app`, `*.lovableproject.com`, `*.lovable.dev`, `http://localhost[:port]`. A custom domain on the Lovable app is NOT allowed until that regex is edited.
- CREEM return: `success_url = ${NEXT_PUBLIC_BASE_URL}/p/<participantId>/pack?pack=<packId>` (`app/api/packs/checkout/route.ts:93`, base from `lib/creem/pack.ts:14`). `NEXT_PUBLIC_*` is inlined at build, so changing it needs a **redeploy**.
- Wall QR: the Lovable wall builds it from `window.location.origin` (brief, Screen 2), so open the wall on the Lovable URL. The old Next wall (`components/wall/Wall.tsx:127`) uses `NEXT_PUBLIC_BASE_URL` too, so after cutover its QR also points at Lovable.
- The CREEM webhook URL does not change (`https://clawback-theta.vercel.app/api/creem/webhook`).
- Presenter writes need `ADMIN_TOKEN` (`x-admin-token`); typed into the Lovable `/presenter` page at runtime only.

`L` = the Lovable published URL (`https://<name>.lovable.app`, no trailing slash). `B` = `https://clawback-theta.vercel.app`.

## Steps

1. **@abhi: ship CORS.** Review and merge `lovable-cors` (1db8a68) to `main`; Vercel deploys it (or `vercel --prod`). Keep `NEXT_PUBLIC_BASE_URL` as is for now. Old pages must still work.
2. **Pre-flight, CORS only (anyone, shell).** Writes to room `rehearsal` only, then resets it; never touches `demo`:
   `ADMIN_TOKEN=<token> node scripts/lovable/cors-smoke.mjs $B --origin $L`
   Must end `PASS: N passed, 0 failed`. With real keys expect `#8 checkout` to return 200 (not the no-keys creem_error note). Any FAIL means stop: step 3 is not safe.
3. **Human (Lovable login): publish the UI.** Paste `docs/LOVABLE-BRIEF.md`, set the API base constant to `$B`, publish, copy `L`. In a browser on `L`: `/wall/rehearsal` loads with no CORS errors in the console.
4. **Human (Vercel login): point CREEM back at Lovable.** Project, Settings, Environment Variables: set `NEXT_PUBLIC_BASE_URL` = `L` (Production, no trailing slash). Note the old value first (rollback). Redeploy production (Deployments, latest, Redeploy, untick "use existing build cache").
5. **Go/no-go on the deployed pair (rehearsal room, human, phone).** Open `L/wall/rehearsal` on the projector: QR shows `L/join?room=rehearsal`. Scan, join DNA Huoleton Plus 5G 400M at 40,99, buy the pack, pay with `4111 1111 1111 1111`. GO only if CREEM returns to `L/p/<id>/pack?pack=<id>` and the pack flips to paid with "CREEM signature verified". Then `node scripts/lovable/cors-smoke.mjs $B --origin $L` once more, and reset: `curl -X POST -H "x-admin-token: <token>" $B/api/rooms/rehearsal/reset`.
6. **Stage (human).** Reset `demo` as in `docs/DEMO-RUNBOOK.md`, open `L/wall/demo` as the wall (the QR comes from that origin), `L/presenter` for the win.

NO-GO = step 5 fails (CREEM lands on a 404 or the old host, or console shows CORS errors): do the rollback below.

## Rollback (3 steps, about 2 minutes)

1. Vercel, Settings, Environment Variables: set `NEXT_PUBLIC_BASE_URL` back to `$B` (the value noted in step 4).
2. Vercel, Deployments: Redeploy production (or "Instant Rollback" to the deployment before step 4, which already has the old value baked in and is faster).
3. Open `$B/wall/demo` and `$B/join?room=demo` (the old Next pages, which never stopped working). CORS stays on; it is harmless.

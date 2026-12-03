# Lovable QA (lv-qa)

Go / no-go input for @abhi, 15:15 UTC. Script: `scripts/lovable/walk.mjs`.

## Run it

Playwright is not in `package.json`; point `PLAYWRIGHT` at any local install. `CHANNEL=chrome` uses the installed Chrome.

```
PLAYWRIGHT=<node_modules>/playwright CHANNEL=chrome BASE=https://<app>.lovable.app node scripts/lovable/walk.mjs
```

Screenshots and `walk-result.md` land in `walk-out/`. Backend defaults to `https://clawback-theta.vercel.app`, room to `rehearsal`.
Exit code 1 means at least one RED. The script never resets a room and never pays on creem.io.

## Baseline: the current Next.js app (what Lovable has to match)

| Check | Live (clawback-theta, 14:11 UTC) | Local main 189ddfd + mock CREEM |
|---|---|---|
| health | GREEN | not meaningful (mock keys) |
| 1a wall loads, 1b join | GREEN, gap in 5.2 s | GREEN, gap in 3.1 s |
| 2a gap evidence, 2b wall source | GREEN | GREEN |
| 3 must-keeps | GREEN | GREEN |
| 4 pay | MANUAL: CREEM checkout opens | GREEN, signature verified (mock) |
| 5 win, 6 pass on | MANUAL | GREEN |
| unknown room, plans fail, wall offline, layout, console | GREEN | GREEN |

CORS on the live backend: preflight from a `*.lovable.app` origin gets `access-control-allow-origin` (checked 14:11 UTC).

## Manual steps (a person, on the Lovable URL)

- [ ] 4: pay with the CREEM test card; CREEM returns to `/p/{id}/pack?pack={packId}` **on the Lovable origin** (needs `NEXT_PUBLIC_BASE_URL` set and redeployed); "signature verified" shows; Send button opens mail.
- [ ] 5: on the paid pack paste the offer under "Did the operator answer?" (demo box ticked), or post it at `/presenter` with the admin token; the claw plays once; reloading the wall does not replay it.
- [ ] 6: second phone, same plan: gold gift, Redeem €0, Send; wall shows "Proof paid forward 1".
- [ ] Real phone scans the wall QR and lands on the Lovable join page.
- [ ] Watch button opens a CREEM subscription checkout and says the monthly re-check is simulated.
- [ ] Nothing says "live" for cached data; simulated features carry a FAKE or demo label.

## Deals search ("any product")

Checks 7a (API shape from `docs/lovable/PROMPT.md`) and 7b (`/deals` page). Not run yet: the endpoint had not shipped when this was written. On the current Next.js app 7b is always RED (it has no `/deals`).

## Suggested go / no-go rule

GO only if, on the Lovable URL: no RED in the script, manual steps 4 to 6 pass once end to end, and the return from CREEM lands on the Lovable app. Otherwise keep the current app (fallback, restyle available on `ui-glass`).

## Not covered

Claw animation timing, reduced motion, Germany plans, gift code reuse error, refunded pack.

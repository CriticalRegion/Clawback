# Demo runbook (local server, in-memory store, CREEM test mode)

1. **Keys:** `.env.local` on the demo machine needs `KEENABLE_API_KEY`, `CREEM_API_KEY`, `CREEM_PRODUCT_ID`, `CREEM_WEBHOOK_SECRET` (test store, see docs/CREEM-TESTS.md) and `ANTHROPIC_API_KEY` (without it the win is read by the scripted parser, `fake: true`). No `UPSTASH_*` vars: the store stays in memory.
2. **Start:** `npm i && npm run build && npx next start -H 127.0.0.1 -p 3001` (3000 is taken on the Spark). Wall: `http://127.0.0.1:3001/wall/demo`, phone: `/join?room=demo`.
3. **Reset both rooms** before every run (in-memory state also clears on restart):
   `curl -X POST http://127.0.0.1:3001/api/rooms/demo/reset && curl -X POST http://127.0.0.1:3001/api/rooms/rehearsal/reset`
   Rehearse on `rehearsal`; only the real pitch uses `demo`.
4. **Payment:** CREEM test card `4111 1111 1111 1111`, any future date, any CVC.
5. **No public webhook locally:** CREEM can't reach 127.0.0.1, so the pack flips to paid by the **poll fallback**. `GET /api/packs/:id` asks CREEM after 10 s pending, then at most every 3 s. Expect up to ~13 s from paying to the pack opening, and fill that gap with talk.

## On stage
- **Judge 1:** scans the QR → picks DNA Huoleton Plus 5G 400M and types €40.99, or taps "typical DNA customer" → gap card shows €6/month, €72 → taps must-keeps (60 GB EU data, no contract) → buys the €14.40 pack (test card) → the pack opens with sources and the message → "Send it to DNA now".
- **Teammate win:** `POST /api/wins` with the written offer (roomId `demo`, the plan, label, text) → THE CLAW: red dot → gold, "Clawed back" climbs, pay-forward code minted.
- **Judge 2:** scans → same plan → gift screen → Redeem (€0 checkout) → pack opens → wall "Proof paid forward: 0 → 1".

## Known risks (fix or rehearse around)
- **Phones can't reach 127.0.0.1.** For judges' phones, run on the demo laptop bound to its LAN address (`-H 0.0.0.0`) on the venue wifi, or behind a tunnel. Check that the QR encodes that address.
- **The CREEM success_url uses `localhost`,** because CREEM rejects IP hosts. On a phone that redirect fails. Set `NEXT_PUBLIC_BASE_URL` to a hostname the phone can open (a tunnel URL), or tell the judge to switch back to the Clawback tab, where `/p/<id>` keeps polling.
- **Venue wifi down:** play the backup video.

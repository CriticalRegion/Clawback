# Rehearse the demo path without CREEM keys

`mock-creem.mjs` stands in for the CREEM test API (checkouts, discounts, a hosted "Pay" page, a signed
`checkout.completed` webhook). Everything else is real: Keenable cache, room store, win reader, wall, phone.
Never use it for the recorded video or on stage: its checkout page says MOCK CREEM.

```bash
node scripts/rehearsal/mock-creem.mjs &                       # :3099, webhook -> 127.0.0.1:3011
CREEM_API_BASE=http://127.0.0.1:3099 CREEM_API_KEY=mock CREEM_PRODUCT_ID=prod_mock \
CREEM_WEBHOOK_SECRET=whsec_mock NEXT_PUBLIC_BASE_URL=http://127.0.0.1:3011 \
  npm run dev -- -H 127.0.0.1 -p 3011 &
npx -y -p playwright@1.48.2 node scripts/rehearsal/demo-path.mjs   # steps 1-5 on room "rehearsal", screenshots in cwd
```

`MOCK_NO_WEBHOOK=1 node scripts/rehearsal/mock-creem.mjs` skips the webhook: the pack must open through the
10 s poll fallback ("confirmed by CREEM", signatureVerified false). Playwright 1.48 is the last that runs on Node 18.

**Real CREEM (test mode), no human:** `REAL_CREEM=1 BASE=http://localhost:<port> npx -y -p playwright@1.48.2 node scripts/rehearsal/demo-path.mjs` against a server with `.env.local` keys and `NEXT_PUBLIC_BASE_URL=http://localhost:<port>`. It pays CREEM's hosted checkout with test card 4111 (desktop-sized popup: CREEM's phone layout ignores a scripted Pay); step 3 passes on "confirmed by CREEM" (poll fallback, no public webhook locally).

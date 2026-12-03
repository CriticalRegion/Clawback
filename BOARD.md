| id | owner | status | deps | ref |
|---|---|---|---|---|
| t0-contracts | @csanjiv | done | - | contracts/README.md:1 |
| t0-scaffold | @abhi | done | t0-contracts | - |
| t1-design | @naman | done | t0-contracts | .hackathon/DESIGN.md:1 |
| t1-creem-sandbox | @abhi | done | t0-contracts | - |
| t1-keenable-cache | @criticalregion | done | t0-contracts | lib/evidence/index.ts:1 |
| t2-mustkeep-live | @criticalregion | review | t1-keenable-cache | files: app/api/mustkeep/**, app/api/evidence/live/**, lib/evidence/mustkeep.ts, lib/evidence/script.ts; do: applyMustKeeps with quoted clause (DNA 20M EU data 45 GB, Telia Määräaika 12 kk), liveCheck with latency + REPLAY fallback, buildScript + mailto (operator contact, DE too); done: fixture shapes served from real data |
| t2-room-backend | @csanjiv | done | t0-scaffold | lib/store/index.ts:1 |
| t3-pack-checkout | @abhi | doing | t2-room-backend,t1-creem-sandbox | files: app/api/packs/**, app/api/creem/**, lib/creem/**; do: POST /v1/checkouts custom_price=packPriceCents request_id=pack id, webhook creem-signature verified + idempotent, poll fallback after 10 s, pack contents (sources, script, mailto) only when paid; done: a test-card payment opens the pack on room rehearsal |
| t3-win-reader | @naman | done | t1-keenable-cache | lib/wins/read.ts:1 |
| t4-win-payforward | @abhi | doing | t3-pack-checkout,t3-win-reader | files: app/api/wins/**, app/api/payforward/**, lib/creem/discounts.ts; do: POST /api/wins → WinReader → CREEM POST /v1/discounts 100% single-use for the plan → gift on the next join → €0 checkout via discountCode → redeemCount read back (fallback webhook log); events win.verified, payforward.minted, payforward.redeemed; done: Judge 2's redeem ticks paidForwardCount 0 → 1 |
| t2-phone-join | @csanjiv | done | t1-design,t0-scaffold | components/phone/GapCard.tsx:1 |
| t3-phone-pack | @csanjiv | done | t2-phone-join | components/phone/PackView.tsx:1 |
| t2-wall-ladder | @naman | done | t1-design,t0-scaffold | components/wall/Ladder.tsx:1 |
| t3-wall-claw | @naman | done | t2-wall-ladder | components/wall/Claw.tsx:1 |
| t5-slice-green | @naman | doing | t2-mustkeep-live,t3-phone-pack,t3-wall-claw,t4-win-payforward | do: full demo path on room rehearsal with real Keenable cache + CREEM test checkout, then /hackathon:demo-check and record the backup video with sound; done: DEMO GREEN logged by 14:30 |
| t6-deploy | @abhi | doing | - | files: lib/store/**, package.json; do: Upstash Redis store adapter behind UPSTASH_REDIS_REST_URL (no behaviour change without it); Vercel project + keys wait on the human; done: same Store API passes rehearsal flow on Redis |

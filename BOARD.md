| id | owner | status | deps | ref |
|---|---|---|---|---|
| t0-contracts | @csanjiv | done | - | contracts/README.md:1 |
| t0-scaffold | @abhi | done | t0-contracts | - |
| t1-design | @naman | done | t0-contracts | .hackathon/DESIGN.md:1 |
| t1-creem-sandbox | @abhi | done | t0-contracts | - |
| t1-keenable-cache | @criticalregion | review | t0-contracts | files: lib/evidence/**, data/cache/**, scripts/refresh-cache.ts, app/api/plans/**, app/api/evidence/route.ts; do: allowlist (operator page/PDF first, teleoperaattori.fi, puhelinliittymat.fi; DE telekom.de, teltarif.de), search published_after 60d + fetch max_age_hours 0 with content.schema → PriceSource, verbatim check, null → not stated, ≥2 hosts, cache 20 FI + 3 DE plans (real URLs/quotes replace fixture placeholders), computeGap + listPlans + getSources; done: /api/plans and /api/evidence serve the real cache in fixture shape |
| t2-mustkeep-live | - | todo | t1-keenable-cache | files: app/api/mustkeep/**, app/api/evidence/live/**, lib/evidence/mustkeep.ts, lib/evidence/script.ts; do: applyMustKeeps with quoted clause (DNA 20M EU data 45 GB, Telia Määräaika 12 kk), liveCheck with latency + REPLAY fallback, buildScript + mailto (operator contact, DE too); done: fixture shapes served from real data |
| t2-room-backend | @csanjiv | doing | t0-scaffold | files: app/api/rooms/**, app/api/participants/**, app/api/events/**, lib/store/**; do: join (incl. typical FI/DE) calls computeGap, room state with dots + counters + events, participant poll, send.clicked, reset; done: room-joined.json shape from real join on room rehearsal |
| t3-pack-checkout | - | todo | t2-room-backend,t1-creem-sandbox | files: app/api/packs/**, app/api/creem/**, lib/creem/**; do: POST /v1/checkouts custom_price=packPriceCents request_id=pack id, webhook creem-signature verified + idempotent, poll fallback after 10 s, pack contents (sources, script, mailto) only when paid; done: a test-card payment opens the pack on room rehearsal |
| t3-win-reader | - | todo | t1-keenable-cache | files: lib/wins/**; do: WinReader.readOffer with Claude (claude-sonnet-5-5, ANTHROPIC_API_KEY) else scripted parse fake:true, matchEvidence in code; done: win-verified fixture's text verifies against the real cache |
| t4-win-payforward | - | todo | t3-pack-checkout,t3-win-reader | files: app/api/wins/**, app/api/payforward/**, lib/creem/discounts.ts; do: POST /api/wins → WinReader → CREEM POST /v1/discounts 100% single-use for the plan → gift on the next join → €0 checkout via discountCode → redeemCount read back (fallback webhook log); events win.verified, payforward.minted, payforward.redeemed; done: Judge 2's redeem ticks paidForwardCount 0 → 1 |
| t2-phone-join | @csanjiv | done | t1-design,t0-scaffold | components/phone/GapCard.tsx:1 |
| t3-phone-pack | @csanjiv | done | t2-phone-join | components/phone/PackView.tsx:1 |
| t2-wall-ladder | @naman | done | t1-design,t0-scaffold | components/wall/Ladder.tsx:1 |
| t3-wall-claw | @naman | done | t2-wall-ladder | components/wall/Claw.tsx:1 |
| t5-slice-green | - | todo | t2-mustkeep-live,t3-phone-pack,t3-wall-claw,t4-win-payforward | do: full demo path on room rehearsal with real Keenable cache + CREEM test checkout, then /hackathon:demo-check and record the backup video with sound; done: DEMO GREEN logged by 14:30 |

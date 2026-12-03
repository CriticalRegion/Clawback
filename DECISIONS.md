# Decisions (one line each, never re-argue)
# 2026-12-03
10:31 @csanjiv Contracts in contracts/ (types.ts, api.ts, fixtures/) are the source of truth; money in EUR cents; realtime = polling (wall 1 s, phone 2 s), no websockets; every route starts on its fixture; tests use room 'rehearsal', never 'demo'; stay inside your files (contracts/README.md owner table)
10:34 @csanjiv Phone screens (t2-phone-join, t3-phone-pack; app/join, app/p, components/phone) are @csanjiv's; @naman keeps design + wall
10:36 @abhi pay-forward checkout: EUR 0 via 100%-off single-use CREEM discount (API accepts it); fallback EUR 1 custom_price 100 + single-use enforced in our store if the hosted page won't complete 0.00 (human test H2 pending). See docs/CREEM-TESTS.md
10:36 @abhi redeem count on the wall: from our webhook log (checkout.completed with gift: request_id, deduped on event id); CREEM GET /v1/discounts?discount_id= redeem_count read as a cross-check only until H3 shows it moves
10:40 @naman DESIGN LOCKED: pure black, four colours with one meaning each (cyan system/claw, red you, gold verified win, white web prices+text), huge Martian Mono euros, Atkinson text, THE CLAW the only motion. UI owner @naman. Build every screen against .hackathon/DESIGN.md
10:47 @csanjiv contract: GET /api/wins/:id → WinResponse (fixture win-verified.json) added for the wall's gold seal; @abhi serves it (stub on fixture first)
11:06 @csanjiv Must-keep eu_data_60gb means euDataGb >= 60 (dna.fi says 66: kept). Conflicting hosts on a field → t2 treats it as 'not stated' and shows both quotes.
11:23 @csanjiv contract: Store impl may add getWin/latestPayForwardWin/countParticipants + getRoom(roomId,{plan,since}); wall dots show only focusPlanKey participants while counters count all
11:52 @csanjiv mustkeep: conflicting hosts → offer dropped with both verbatim quotes ('Pages disagree. A vs B'); supersedes 'not stated' for clauses
11:55 @csanjiv contract: WinRequest.participantId? + PayForwardResponse.creemRedeemCount? (additive, t4)
11:56 @csanjiv lib/evidence dates/proof: @criticalregion's fix-live-hero + fix-page-dates go first (owner of lib/evidence). @naman: don't push countsAsProof; rebase after and keep only non-overlapping changes (quotedFigure UI).
12:00 @csanjiv demo: one local Node server (in-memory store, 127.0.0.1), no Vercel for now; t6-deploy stays merged-but-off (no UPSTASH env)
12:24 @csanjiv bhavin unpaused (human 12:2x)
12:52 @csanjiv t5-slice-green work goes to @bhavin (backup video + DEMO GREEN on :3001 after abhi's real-CREEM run); @naman (quiet since 12:16) keeps the board row until he releases it. @bhavin also has fix-wall-honesty.
13:19 @csanjiv HOLD backup video + screenshots until the UI is finalised (human). Focus: usability + UI polish within DESIGN.md; @naman (UI owner) decides any design change via /hackathon:design revise.
13:32 @csanjiv RESET 13:32 UTC (human): UI is unacceptable. (1) Redesign now from Hack Design (.design registry: find/use/audit) via /hackathon:design revise by @naman, inspired by docs/ui-review on origin/ui-review; LOCK by 13:50 UTC, rebuild screens by 15:00 UTC. (2) English only in all UI; Finnish only inside quoted evidence, always with an English translation beside it. (3) Every demo-path function must work end to end on the deployed main. (4) Make BIG, visible use of CREEM and Keenable (each sponsor has its own tasks below). Feature freeze 15:00 UTC, then video/screenshots.
13:50 @naman Pack price = max(€1, min(€29, round(20% of the proven gap))); hero pack stays €14.40 (e432519)
14:00 @csanjiv UI path (humans, 14:00 UTC): Lovable prep may go ahead on branches only (lovable-*, nothing on main). The current UI keeps improving: the Opus ui-review-fix agent (criticalregion's review prompt) + naman's agents. When ui-review-fix lands, the humans compare it with Lovable and pick one; until then no cutover.
14:05 @csanjiv UI 14:08: MIGRATE TO LOVABLE (human call). @abhi owns the Lovable migration end to end: scope, task allocation for @naman @bhavin @criticalregion, and go/no-go. Current main on clawback-theta stays live as the fallback until abhi's Lovable build passes the 5-step walk.
14:11 @abhi Lovable migration deadline moved up: Lovable app walkable by 16:30 EET (14:30 UTC), go/no-go 14:45 UTC (was 15:15). more-buys reuses /api/deals (bhavin) instead of its own reader
14:12 @bhavin contract: Deal types (additive, lib/deals + app/api/deals)
14:35 @abhi NO-GO Lovable for the demo (abhi, 14:35 UTC): Lovable build is still a blank template; the live app walks GREEN. Merge ui-glass (criticalregion: current main + dark glass theme, 6/6 GREEN) as the new look now; Lovable stays a side branch
15:07 @csanjiv 15:06 HUMAN (csanjiv's): GO on naman's final-candidate + Name-anything for ROUND 1, live by 17:30 EET (15:30 UTC). Freeze lifted for these branches only.

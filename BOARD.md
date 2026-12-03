| id | owner | status | deps | ref |
|---|---|---|---|---|
| t0-contracts | @csanjiv | done | - | contracts/README.md:1 |
| t0-scaffold | @abhi | done | t0-contracts | - |
| t1-design | @naman | done | t0-contracts | .hackathon/DESIGN.md:1 |
| t1-creem-sandbox | @abhi | done | t0-contracts | - |
| t1-keenable-cache | @criticalregion | done | t0-contracts | lib/evidence/index.ts:1 |
| t2-mustkeep-live | @criticalregion | done | t1-keenable-cache | lib/evidence/mustkeep.ts:1 |
| t2-room-backend | @csanjiv | done | t0-scaffold | lib/store/index.ts:1 |
| t3-pack-checkout | @abhi | done | t2-room-backend,t1-creem-sandbox | - |
| t3-win-reader | @naman | done | t1-keenable-cache | lib/wins/read.ts:1 |
| t4-win-payforward | @abhi | done | t3-pack-checkout,t3-win-reader | - |
| t2-phone-join | @csanjiv | done | t1-design,t0-scaffold | components/phone/GapCard.tsx:1 |
| t3-phone-pack | @csanjiv | done | t2-phone-join | components/phone/PackView.tsx:1 |
| t2-wall-ladder | @naman | done | t1-design,t0-scaffold | components/wall/Ladder.tsx:1 |
| t3-wall-claw | @naman | done | t2-wall-ladder | components/wall/Claw.tsx:1 |
| t5-slice-green | @naman | done | t2-mustkeep-live,t3-phone-pack,t3-wall-claw,t4-win-payforward | .hackathon/demo/demo.mp4 |
| t6-deploy | @abhi | done | - | - |
| submission-readme | @abhi | done | - | - |
| t7-vercel-deploy | @abhi | done | t6-deploy | - |
| t8-demo-guard | @naman | done | - | docs/DEMO-RUNBOOK.md:21 |
| t9-pitch-kit | @naman | done | submission-readme | .hackathon/PITCH.md:1 |
| fix-script-dates | @naman | done | - | lib/evidence/script.ts:19 |
| tunnel-test | @naman | done | fix-script-dates | docs/DEMO-RUNBOOK.md |
| join-replay | @bhavin | done | - | app/api/join/route.ts:1 |
| creem-refund-tests | @abhi | done | - | - |
| showcase-arch | @criticalregion | done | - | docs/ARCHITECTURE.md:1 |
| wall-live-check | @criticalregion | done | - | components/wall/LiveCheck.tsx:1 |
| fix-ladder-caption-overlap | @criticalregion | done | - | components/wall/Ladder.tsx:1 |
| smoke-deploy | @criticalregion | done | - | scripts/smoke-deploy.sh:1 |
| fix-wall-honesty | @bhavin | done | - | components/wall/ShowYourWork.tsx:1 |
| pitch-rehearsal-prep | @criticalregion | review | - | files: .hackathon/PITCH.md; do: check PITCH.md against the live app (copy matches the screens, numbers match 7200/1440/EUR 72) and against the pitch_plan weaknesses (one case of a real offer, refunds manual via the CREEM dashboard, REPLAY labels), fix the doc where it drifts, docs only; done: every pitch claim matches a screen or a file path, mismatches listed in LOG, REVIEW @csanjiv |
| submission-form-text | @naman | done | - | docs/SUBMISSION.md:1 |
| deploy-demo-guard | @abhi | done | - | - |
| pitch-timing | @naman | done | - | docs/PITCH-TIMING.md:1 |
| readme-screenshots-plan | @criticalregion | review | - | files: docs/SCREENSHOTS.md; do: /hackathon:judge-me prep, docs only: shot list for README (wall ladder, claw, LiveCheck, phone GapCard, PackView, win) with route, room state, viewport and caption per shot, following the contracts/README.md demo path; no captures on :3001; done: each shot reproducible from one command or URL, REVIEW @csanjiv |
| fix-admin-token | @abhi | done | - | - |
| pitch-apply-cuts | @bhavin | done | - | .hackathon/PITCH.md:1 |
| screenshots-capture | @criticalregion | doing | - | files: docs/screenshots/*, README.md; do: capture the docs/SCREENSHOTS.md shots from https://clawback-theta.vercel.app in room rehearsal only (never demo), add them to README with captions; done: every shot in README renders, rehearsal reset after, REVIEW @csanjiv |
| claw-own-dot | @naman | done | - | components/wall/Ladder.tsx:14 |
| win-phones | @naman | done | - | components/phone/PackView.tsx:125 |
| pack-worth-it | @naman | done | - | components/phone/PackView.tsx |
| keenable-live | @bhavin | doing | - | files: lib/evidence/**, app/api/rooms/[roomId]/join/**, app/api/evidence/**, data/cache/**, scripts/refresh*; do: every join does a LIVE Keenable search+fetch (content.schema) for the picked plan with labelled cache fallback; phone/wall show 'Keenable: N pages searched, M fetched, x s'; add Elisa + Telia FI plans with a real gap; English gloss for every quoted clause; done: REVIEW @csanjiv by 14:40 UTC |
| keenable-live-visible | @naman | done | - | components/wall/LiveCheck.tsx |
| fix-win-read | @naman | done | - | lib/wins/read.ts:9 |
| fix-pack-wait | @abhi | done | - | app/api/packs/[id]/route.ts:10 |
| creem-products | @abhi | done | - | lib/creem/products.ts:1 |
| creem-watch | @abhi | done | - | lib/creem/watch.ts:34 |
| lovable-prep-wall | - | todo | - | PREP ONLY, no edits to the live app or main. files: docs/lovable/WALL.md (branch lovable-prep); do: a paste-ready Lovable prompt for the projector wall /wall/:roomId (ladder, dots, claw win moment, QR rail, live feed, show-your-work panel) using docs/ui-review/THEME.md tokens + current copy; base it on docs/LOVABLE-BRIEF.md API section (branch lovable-brief, landing shortly); done: one prompt section + reference screenshot list, REVIEW @abhi |
| lovable-prep-api | @bhavin | doing | - | PREP ONLY, no edits to the live app or main. files: scripts/lovable/cors-smoke.mjs, docs/lovable/CUTOVER.md (branch lovable-prep-api); do: (1) a fetch script that calls every endpoint the Lovable UI uses with Origin: https://x.lovable.app against BASE (default a local run of branch lovable-cors, 127.0.0.1 only) and checks CORS headers + shapes; (2) CUTOVER.md: exact steps to switch to Lovable (deploy lovable-cors, set NEXT_PUBLIC_BASE_URL to the Lovable URL so CREEM success_url returns there, wall QR target, rollback = revert env); done: script PASS on local lovable-cors, REVIEW @abhi |
| lv-deals-api | - | todo | - | files: lib/deals/**, app/api/deals/route.ts, contracts/types.ts (additive Deal types); do: ANY product: POST /api/deals {query, priceCents?} -> Keenable search (shops + comparison sites, FI/EU) + fetch top pages in parallel (<=4 s budget, REPLAY cache fallback), extract price/discount/shop/url/quote (code first, Claude Haiku only if needed), return {query, offers:[{shop,title,url,priceCents,wasCents?,discountPct?,quote,readAt,mode:'LIVE'/'REPLAY'}], best:{index, why}, keenable:{searched,fetched,latencyMs}}; no fakes without FAKE label; CORS comes from middleware.ts; done: curl 3 queries (e.g. 'iPhone 15 128GB', 'Dyson V15', 'Nintendo Switch OLED') return >=3 real offers each, check pass, push branch lv-deals-api, REVIEW @abhi by 14:50 |
| lv-wall | - | todo | - | files: Lovable repo (wall pages only) + docs/lovable/WALL.md; do: projector wall /wall/:roomId in the Lovable app calling live /api/rooms/:id/state (1-2 s poll): ladder + dots, claw win moment, QR rail -> Lovable /join?room=, live feed with CREEM + Keenable events (ids, LIVE/REPLAY, latency), show-your-work panel; look = dark frosted glass, big radii, orange pill CTA (ui-glass app/glass.css tokens); English only; done: /wall/rehearsal on the Lovable URL matches live data, 1920 + 1280 screenshots, REVIEW @abhi by 15:10 |
| lv-qa | @criticalregion | doing | - | files: scripts/lovable/walk.mjs, docs/lovable/QA.md; do: Playwright walk of the 5-step demo path + the new deals search on the LOVABLE URL (phone 390x844, wall 1920), every API call CORS-clean, 0 console errors, list every break with screen + fix; then rerun after each Lovable push; done: QA.md GREEN/RED per step, REVIEW @abhi; go/no-go input at 15:15 |

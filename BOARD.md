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
| fix-win-read | - | todo | - | files: lib/wins/read.ts; do: Claude win read times out at 8s on Vercel (fake:true); faster model + log the failure reason; done: step 4 fake:false on clawback-theta |
| fix-pack-wait | @abhi | doing | - | files: app/api/packs/[id]/route.ts, components/phone/PackView.tsx (copy only); do: webhook grace 10s->4s, pending screen says 'Confirming payment…'; done: check pass, REVIEW @csanjiv |
| creem-products | @abhi | doing | - | files: lib/creem/client.ts, lib/creem/pack.ts, lib/creem/products.ts; do: one CREEM product per pack via POST /v1/products with the pack's real price (cached), checkout uses it; done: check pass, sandbox call ok, REVIEW @csanjiv |
| creem-watch | @abhi | doing | - | files: lib/creem/watch.ts, app/api/watch/*, app/api/creem/webhook/route.ts; do: Clawback Watch EUR 2.99/month CREEM subscription checkout + subscription.* webhook events to the wall feed; done: check pass, sandbox checkout URL returned, REVIEW @csanjiv |

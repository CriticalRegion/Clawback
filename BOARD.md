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
| keenable-live | @bhavin | done | - | lib/evidence/live.ts:1 |
| keenable-live-visible | @naman | done | - | components/wall/LiveCheck.tsx |
| fix-win-read | @naman | done | - | lib/wins/read.ts:9 |
| fix-pack-wait | @abhi | done | - | app/api/packs/[id]/route.ts:10 |
| creem-products | @abhi | done | - | lib/creem/products.ts:1 |
| creem-watch | @abhi | done | - | lib/creem/watch.ts:34 |
| lovable-prep-wall | @bhavin | doing | - | PREP ONLY, no edits to the live app or main. files: docs/lovable/WALL.md (branch lovable-prep); do: a paste-ready Lovable prompt for the projector wall /wall/:roomId (ladder, dots, claw win moment, QR rail, live feed, show-your-work panel) using docs/ui-review/THEME.md tokens + current copy; base it on docs/LOVABLE-BRIEF.md API section (branch lovable-brief, landing shortly); done: one prompt section + reference screenshot list, REVIEW @abhi |
| lovable-prep-api | @bhavin | done | - | scripts/lovable/cors-smoke.mjs:1 |
| lv-deals-api | @bhavin | done | - | app/api/deals/route.ts:1 |
| lv-wall | @csanjiv | doing | - | files: Lovable repo (wall pages only) + docs/lovable/WALL.md; do: projector wall /wall/:roomId in the Lovable app calling live /api/rooms/:id/state (1-2 s poll): ladder + dots, claw win moment, QR rail -> Lovable /join?room=, live feed with CREEM + Keenable events (ids, LIVE/REPLAY, latency), show-your-work panel; look = dark frosted glass, big radii, orange pill CTA (ui-glass app/glass.css tokens); English only; done: /wall/rehearsal on the Lovable URL matches live data, 1920 + 1280 screenshots, REVIEW @abhi by 15:10 |
| lv-qa | @criticalregion | doing | - | files: scripts/lovable/walk.mjs, docs/lovable/QA.md; do: Playwright walk of the 5-step demo path + the new deals search on the LOVABLE URL (phone 390x844, wall 1920), every API call CORS-clean, 0 console errors, list every break with screen + fix; then rerun after each Lovable push; done: QA.md GREEN/RED per step, REVIEW @abhi; go/no-go input at 15:15 |
| video-final | - | todo | - | files: .hackathon/demo/demo.mp4 + docs/SUBMISSION.md (Links: Video line only); do: (1) get ADMIN_TOKEN from @csanjiv (never paste it on the board); on the Spark run: ADMIN_TOKEN=<token> bash /home/claudinho/.claude-naman/jobs/11323713/tmp/vid/RUN.sh (~3 min, room rehearsal on the live site, real CREEM test, the offer box win + /more beat, narration + captions; prints the length, warns if >120 s); (2) watch it start to end once; (3) upload .hackathon/demo/demo-720p.mp4 to YouTube as Unlisted, title 'Clawback: claw back what loyal customers overpay (NS27)'; (4) paste the link into docs/SUBMISSION.md Links 'Video' line and push; done: YouTube link in SUBMISSION.md by 17:25 EET; fallback if RUN.sh fails: screen-record docs/PITCH-DRAFT.md §A on the live site (rehearsal room) with your phone, ≤2 min |
| pitch-rehearse | - | todo | video-final | files: none (log only); do: after video-final, rehearse round 1 from docs/PITCH-DRAFT.md §A (the only script; PITCH.md is superseded) out loud with the timed track /home/claudinho/.claude-naman/jobs/11323713/tmp/rehearsal/round1-90s.mp3 (+cue sheet) and 'hk pitch time'; drill the top 5 in docs/QA-DRILL.md and the numbers in docs/MARKET-FACTS.md; done: 2 timed runs logged ≤1:30, at 17:45 EET |

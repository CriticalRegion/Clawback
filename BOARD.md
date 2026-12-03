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
| t5-slice-green | @naman | doing | t2-mustkeep-live,t3-phone-pack,t3-wall-claw,t4-win-payforward | do: full demo path on room rehearsal with real Keenable cache + CREEM test checkout, then /hackathon:demo-check and record the backup video with sound; done: DEMO GREEN logged by 14:30 |
| t6-deploy | @abhi | done | - | - |
| submission-readme | @abhi | doing | - | files: README.md; do: README submission section + 3-min pitch outline from the contracts/README.md demo path, docs only, draft for approval; after t5-slice-green |
| t7-vercel-deploy | @abhi | doing | t6-deploy | files: vercel.json, docs/DEPLOY.md; do: after the demo, deploy main to Vercel with Upstash (Vercel Marketplace) env, set NEXT_PUBLIC_BASE_URL + CREEM webhook URL to the Vercel host; human runs the vercel login; done: rehearsal flow passes on the Vercel URL |
| t8-demo-guard | @naman | done | - | docs/DEMO-RUNBOOK.md:21 |
| t9-pitch-kit | @naman | done | submission-readme | .hackathon/PITCH.md:1 |
| fix-script-dates | @naman | done | - | lib/evidence/script.ts:19 |
| tunnel-test | @naman | doing | fix-script-dates | files: docs/DEMO-RUNBOOK.md; do: cloudflared quick tunnel (no account) to 127.0.0.1 dev, test whether CREEM accepts the tunnel host as success_url and webhook; ask the human before any install; done: result written in DEMO-RUNBOOK |
| join-replay | @bhavin | done | - | app/api/join/route.ts:1 |
| creem-refund-tests | @abhi | done | - | - |
| showcase-arch | @criticalregion | done | - | docs/ARCHITECTURE.md:1 |
| wall-live-check | @criticalregion | done | - | components/wall/LiveCheck.tsx:1 |
| fix-ladder-caption-overlap | @criticalregion | done | - | components/wall/Ladder.tsx:1 |
| smoke-deploy | @criticalregion | done | - | scripts/smoke-deploy.sh:1 |
| fix-wall-honesty | @bhavin | doing | - | files: components/wall/ShowYourWork.tsx; do: :155 show 'signature verified' only when the webhook signature was actually verified, :75 null latency renders 'not stated'; stay off the LiveCheck mount line in Wall.tsx and Ladder.tsx; done: both cases shown honestly on /wall/rehearsal, check + build pass, design-marked, REVIEW @csanjiv |
| pitch-rehearsal-prep | @criticalregion | review | - | files: .hackathon/PITCH.md; do: check PITCH.md against the live app (copy matches the screens, numbers match 7200/1440/EUR 72) and against the pitch_plan weaknesses (one case of a real offer, refunds manual via the CREEM dashboard, REPLAY labels), fix the doc where it drifts, docs only; done: every pitch claim matches a screen or a file path, mismatches listed in LOG, REVIEW @csanjiv |
| submission-form-text | - | todo | - | files: docs/SUBMISSION.md; do: /hackathon:showcase text only: tagline, description, sponsor use (CREEM, Keenable), from README.md + .hackathon/PITCH.md + docs/ARCHITECTURE.md, docs only; done: form fields ready to paste, every claim matches a file path, REVIEW @csanjiv |
| deploy-demo-guard | @abhi | doing | - | files: docs/DEPLOY-GUARD.md; do: /hackathon:demo-guard on the Vercel deploy plan, docs only, new file: CREEM webhook PATCH dry-run commands ready to paste, reset-demo-room command, fallback to :3001 + backup video; done: each step has a copy-paste command and a fallback, REVIEW @csanjiv |
| pitch-timing | - | todo | - | files: docs/PITCH-TIMING.md; do: run 'hk pitch time' dry against .hackathon/PITCH.md (main c961491), list each beat's seconds and every overrun vs the slot with a suggested cut, docs only, new file, do not edit PITCH.md; done: per-beat table + overruns listed, REVIEW @csanjiv |
| readme-screenshots-plan | - | todo | - | files: docs/SCREENSHOTS.md; do: /hackathon:judge-me prep, docs only: shot list for README (wall ladder, claw, LiveCheck, phone GapCard, PackView, win) with route, room state, viewport and caption per shot, following the contracts/README.md demo path; no captures on :3001; done: each shot reproducible from one command or URL, REVIEW @csanjiv |

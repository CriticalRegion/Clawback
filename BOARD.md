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
| join-replay | @bhavin | doing | - | files: components/phone/**, app/api/join/**; do: 'Use saved prices' on the join screen runs the join in REPLAY mode (cached evidence, no live fetch); do not touch lib/creem/** or lib/store/** (@abhi); done: join with saved prices returns the rehearsal gap, check + build pass |
| creem-refund-tests | @abhi | done | - | - |
| showcase-arch | @criticalregion | review | - | files: docs/ARCHITECTURE.md; do: Mermaid architecture diagram + 'How it works / sponsor tech on the live path' section (CREEM checkout/webhook/discount, Keenable search/fetch/live, Claude offer reader), from the code on main, docs only; README.md stays with @namanpro who links it; done: diagram renders on GitHub, every claim cites a file path, REVIEW @csanjiv |
| wall-live-check | @criticalregion | review | - | files: components/wall/LiveCheck.tsx (new), one mount line in components/wall/Wall.tsx; do: a small 'Check live' button on the wall that calls POST /api/evidence/live {planKey: focusPlanKey, roomId} and shows host + latency, or REPLAY if it falls back; use DESIGN.md tokens + .design registry; done: one click shows a live Keenable read on the wall, check passes, REVIEW @csanjiv |
| fix-ladder-caption-overlap | @criticalregion | review | - | files: components/wall/Ladder.tsx (caption/tick label only); do: at 1920px the ladder caption 'dated 16 Jun 2025, read 3 Dec' overlaps the EUR 34 tick label, fix the placement with DESIGN.md tokens, no other wall changes; done: no overlap at 1920 and 1280 on /wall/rehearsal, check + build pass, design-marked, REVIEW @csanjiv |
| smoke-deploy | @criticalregion | review | - | files: scripts/smoke-deploy.sh (new); do: scripts/smoke-deploy.sh <base> curls /api/health, /api/plans, then the join -> state flow on room rehearsal, prints PASS/FAIL per step and exits non-zero on any FAIL; no app code changes; done: passes against http://127.0.0.1:3001 (read-only use of abhi's server, or your own port), ready for the Vercel URL, REVIEW @csanjiv |
| fix-wall-honesty | @bhavin | doing | - | files: components/wall/ShowYourWork.tsx; do: :155 show 'signature verified' only when the webhook signature was actually verified, :75 null latency renders 'not stated'; stay off the LiveCheck mount line in Wall.tsx and Ladder.tsx; done: both cases shown honestly on /wall/rehearsal, check + build pass, design-marked, REVIEW @csanjiv |
| pitch-rehearsal-prep | - | todo | - | files: .hackathon/PITCH.md; do: check PITCH.md against the live app (copy matches the screens, numbers match 7200/1440/EUR 72) and against the pitch_plan weaknesses (one case of a real offer, refunds manual via the CREEM dashboard, REPLAY labels), fix the doc where it drifts, docs only; done: every pitch claim matches a screen or a file path, mismatches listed in LOG, REVIEW @csanjiv |

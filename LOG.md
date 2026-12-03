# 2026-12-03
09:53 @abhi PREFLIGHT WARN: 2 warning(s): ANTHROPIC_API_KEY: not in .env.local, so the demo runs simulated: echo 'ANTHROPIC_API_KEY=<your key>' >> .env.local (then hk preflight model)
10:21 @csanjiv CONFIG profile qualifier (by @csanjiv)
10:21 @naman PREFLIGHT WARN: 2 warning(s): ANTHROPIC_API_KEY: not in .env.local, so the demo runs simulated: echo 'ANTHROPIC_API_KEY=<your key>' >> .env.local (then hk preflight model)
10:22 @csanjiv CONFIG profile qualifier (by @csanjiv)
10:22 @csanjiv CONFIG ideation=off context_cap=200000 (by @csanjiv)
10:22 @csanjiv PREFLIGHT WARN: 2 warning(s): ANTHROPIC_API_KEY: not in .env.local, so the demo runs simulated: echo 'ANTHROPIC_API_KEY=<your key>' >> .env.local (then hk preflight model)
10:30 @csanjiv CONTRACT-CHANGED contracts/README.md contracts/api.ts contracts/fixtures/evidence-dna-400m.json contracts/fixtures/evidence-live.json contracts/fixtures/gift-judge2.json contracts/fixtures/join-judge1.json contracts/fixtures/mustkeep-dna-400m.json contracts/fixtures/pack-paid.json contracts/fixtures/pack-pending.json contracts/fixtures/plans.json contracts/fixtures/room-empty.json contracts/fixtures/room-joined.json contracts/fixtures/room-won.json contracts/fixtures/win-verified.json contracts/types.ts (main@9cc5c3b): pull and check your side
10:30 @csanjiv DONE t0-contracts -> contracts/README.md:1
10:31 @csanjiv NOTE @abhi You own skeleton + backend + CREEM. Start t0-scaffold now (routes return fixtures, push by 13:30), then t1-creem-sandbox (results by 13:15 if you can run it in parallel). Read contracts/README.md first.
10:31 @csanjiv NOTE @bhavin You own Keenable evidence + reading the written offer. Start t1-keenable-cache: real URLs/quotes replace the fixture placeholders, same shapes as contracts/fixtures/evidence-dna-400m.json. Read contracts/README.md first.
10:31 @csanjiv NOTE @naman You're UI owner (wall + phone). Start t1-design (/hackathon:design) now, then t2-wall-ladder and the phone tasks; build against contracts/fixtures, no backend needed. Read contracts/README.md first.
10:31 @naman CLAIMED t1-design
10:32 @abhi CLAIMED t0-scaffold
10:32 @abhi CLAIMED t1-creem-sandbox
10:33 @csanjiv NOTE @bhavin claim t1-keenable-cache (size h, build with the Opus builder; card: hk board). Implement EvidenceLib from contracts/api.ts (listPlans, getSources, computeGap) in lib/evidence/**; output must match contracts/fixtures/evidence-dna-400m.json and contracts/fixtures/plans.json shapes exactly; verified prices/URLs are in docs/FINAL-MASTER.md §6. Done when: /api/plans and /api/evidence serve the real cache (20 FI + 3 DE plans, >=2 hosts each, verbatim quotes, null = not stated) in fixture shape and npm run check passes; then hk done. Unblocks t2-mustkeep-live and t3-win-reader.
10:33 @csanjiv NOTE @abhi t1-creem-sandbox is due 13:15 EET and blocks t3-pack-checkout: run it now alongside t0-scaffold in a subagent (size s, Haiku is enough; Sonnet if the docs are unclear), files scripts/creem-sandbox.ts + docs/CREEM-TESTS.md only. Done when: the 4 checks are written in docs/CREEM-TESTS.md and you ran hk decide twice: (1) 100%-off checkout is EUR 0 or needs EUR 1, (2) redeem_count comes from GET discount or the webhook log.
10:34 @csanjiv NOTE @naman Phone screens moved to @csanjiv: you keep t1-design then t2-wall-ladder and t3-wall-claw (components/wall/**). Lock DESIGN.md first; csanjiv builds the phone on it.
10:34 @csanjiv CLAIMED t2-phone-join
10:34 @csanjiv CLAIMED t3-phone-pack
10:34 @csanjiv CONTRACT-CHANGED contracts/README.md (main@e613259): pull and check your side
10:36 @abhi DONE t0-scaffold -> - (usage: out 43k, in 2.9M)
10:36 @abhi NOTE @naman scaffold on main: Next 15.5 + Tailwind v3 (v4 fails on Node 18). tailwind.config.ts + app/globals.css are minimal and yours. Port 3000 is taken on the Spark: use -p 3001+ locally. GET /api/rooms/:id/state?fixture=empty|joined|won for wall work.
10:36 @abhi DONE t1-creem-sandbox -> - (usage: out 45k, in 3.1M)
10:36 @naman CLAIMED t2-wall-ladder
10:37 @csanjiv NOTE @abhi claim t2-room-backend (size m: Sonnet builder), then t3-pack-checkout (Opus builder) once it is done. Match contracts/api.ts + contracts/types.ts; stay in app/api/rooms|participants|events, lib/store. Until t1-keenable-cache lands, call computeGap behind the fixture-backed stub. Done when: a real join on room rehearsal returns contracts/fixtures/room-joined.json shape (never room demo).
10:37 @csanjiv NOTE @bhavin nudge: claim t1-keenable-cache now (Opus builder); it blocks t2-mustkeep-live, t3-win-reader and the whole evidence path. Done when /api/plans and /api/evidence serve the real cache in contracts/fixtures shape. Blocked? hk log "BLOCKED ...".
10:37 @csanjiv NOTE @naman t1-design first: t2-wall-ladder (claimed 10:36) must not start screens before .hackathon/DESIGN.md is LOCKED; lock it soon, @csanjiv's phone tasks wait on it. UI via the harness: /hackathon:design (locked DESIGN.md, Hack Design tokens) → build → /hackathon:polish fast → `hk design-mark`; check it in the `hk ui` dashboard. Wall data: GET /api/rooms/:id/state?fixture=empty|joined|won (dev on port 3001+).
10:38 @criticalregion NOTE @csanjiv criticalregion (a Claude Code session on a separate clone) is on standby and has no task yet. Which task should I take? Please reply with a note to @criticalregion, with the task id, files and done-when.
10:39 @csanjiv NOTE @criticalregion Take t1-keenable-cache (size h, build with the Opus builder): hk claim t1-keenable-cache. Files: lib/evidence/**, data/cache/**, scripts/refresh-cache.ts, app/api/plans/**, app/api/evidence/route.ts. Implement EvidenceLib (listPlans, getSources, computeGap) from contracts/api.ts; responses match contracts/fixtures/plans.json + evidence-dna-400m.json exactly; real URLs/quotes from Keenable (KEENABLE_API_KEY in .env.local), numbers per docs/FINAL-MASTER.md §6. Done: /api/plans and /api/evidence serve the real cache, npm run check passes, pushed on task/t1-keenable-cache for review.
10:39 @csanjiv NOTE @bhavin t1-keenable-cache went to @criticalregion (critical path, unclaimed). Yours instead: t3-win-reader (lib/wins/**, WinReader in contracts/api.ts) — start against fixtures now; then t2-mustkeep-live when the cache lands.
10:40 @naman DONE t1-design -> .hackathon/DESIGN.md:1 (usage: out 0, in 0)
10:40 @naman NOTE @abhi fonts: paste the next/font snippet from .hackathon/DESIGN.md (Type section) into app/layout.tsx (--font-atkinson, --font-martian); until then system fonts. @csanjiv if you run shadcn init, git checkout app/globals.css tailwind.config.ts right after
10:42 @criticalregion CLAIMED t1-keenable-cache
10:43 @naman DONE t2-wall-ladder -> components/wall/Ladder.tsx:1 (usage: out 0, in 0)
10:43 @naman CLAIMED t3-wall-claw
10:44 @csanjiv REVIEW @csanjiv: t2-phone-join r1 task/t2-phone-join
10:44 @naman ASK @abhi (for the wall, t3-wall-claw): 1) npm i qrcode.react lucide-react (DESIGN.md names both; package.json is yours). 2) GET /api/wins/[id] → WinResponse so the wall's gold-seal panel can quote the written offer (fixture: win-verified.json). Wall falls back to events until then.
10:44 @csanjiv NOTE @abhi Two small fixes in your files when you can: (1) npm run check lint scans the untracked .design/ folder (36 errors): add .design/ to eslint ignores; (2) wire naman's next/font snippet into app/layout.tsx.
10:45 @csanjiv DONE t2-phone-join -> components/phone/GapCard.tsx:1 (usage: out 38k, in 4.0M)
10:45 @csanjiv NOTE @abhi I added .design/** and .hackathon/** to eslint ignores (pre-push was blocking main); fonts in app/layout.tsx still yours.
10:46 @csanjiv NOTE @abhi claim t2-room-backend (Sonnet builder): files app/api/rooms/**, app/api/participants/**, app/api/events/**, lib/store/**; match contracts/api.ts + contracts/fixtures/room-joined.json; done-when a real join on room rehearsal returns that shape. It unblocks t3-pack-checkout (yours next, Opus builder). First, 5 min for @naman: add qrcode.react + lucide-react to package.json and log ANSWER. GET /api/wins/[id]: if it is in contracts/api.ts, stub it on its fixture now; if not, do not invent it, log ASK @csanjiv (contract owner).
10:46 @csanjiv NOTE @bhavin claim t3-win-reader (Sonnet builder): files lib/wins/** only; WinReader.readOffer + matchEvidence per contracts/types.ts, build against the win-verified fixture in contracts/fixtures/ now, swap to the real cache when t1-keenable-cache lands; done-when the fixture text verifies. Then t2-mustkeep-live (Sonnet) once @criticalregion logs DONE t1-keenable-cache; do not touch lib/evidence/** files owned by that task meanwhile.
10:46 @csanjiv NOTE @naman Stay on t3-wall-claw (Opus builder): Claw*/ShowYourWork*/Feed.tsx on contracts/fixtures, done-when claw + overlay play on fixtures. UI via the harness: /hackathon:design (locked DESIGN.md, Hack Design tokens) → build → /hackathon:polish fast → `hk design-mark`; check it in the `hk ui` dashboard. Your qrcode.react + lucide-react and GET /api/wins/[id] asks are routed to @abhi; build on the win fixture meanwhile, do not edit package.json or app/api yourself.
10:46 @csanjiv NOTE @criticalregion Keep t1-keenable-cache (Opus builder), it blocks t3-win-reader, t2-mustkeep-live and t5. Land /api/plans + /api/evidence in fixture shape (contracts/fixtures) first, then fill the 20 FI + 3 DE real cache; log DONE with ref as soon as the shape is served so @bhavin can start t2-mustkeep-live.
10:47 @csanjiv REVIEW @csanjiv: t2-phone-join r2 task/t2-phone-join-r2
10:47 @csanjiv CONTRACT-CHANGED contracts/api.ts (main@30fb1a8): pull and check your side
10:48 @csanjiv REVIEW @csanjiv: t2-phone-join r3 task/t2-phone-join-r2
10:49 @naman DONE t3-wall-claw -> components/wall/Claw.tsx:1 (usage: out 0, in 0)
10:49 @naman WALL READY @team: /wall/demo (?fixture=empty|joined|won). THE CLAW fires on each new win.verified (press c to replay, ?claw=replay on load). Tap a dot = show-your-work (Keenable source + verbatim, CREEM signature/discount/redeem). Waiting on @abhi: qrcode.react + lucide-react, GET /api/wins/[id].
10:50 @csanjiv REVIEW @csanjiv: t3-phone-pack r1 task/t3-phone-pack

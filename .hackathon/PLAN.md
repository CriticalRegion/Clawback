# Plan (event section by /hackathon:setup, plan by /hackathon:kickoff)
## Event
- Name / dates: NS27 Arctic Express (CREEM x Keenable), 3 Dec 2026, single day
- Deadline (local): 18:00 EET (submit); feature stop 15:30, freeze 17:15, video 17:30 (docs/FINAL-MASTER.md §8)
- Brief / theme: Main track Keenable x CREEM: open idea, must build with both (only the main track counts for the top 40). See docs/CONTEXT.md
- Sponsor or required tech: CREEM (payments, merchant of record), Keenable (search + fetch API)
- Judging criteria (weights): Technical execution 20, CREEM + Keenable integration 20, Business logic 20, Creativity 20, Demo 20
- Submission requirements (video, repo, live URL, pitch length): 2-min YouTube video (mandatory), short description, public GitHub repo, by 18:00; no prior commits; credit all libs/APIs
- Demo slot (minutes of demo + minutes of Q&A): 1.5 + 1.5 (Round 1 at 18:15: 1:30 pitch+demo, 1:30 Q&A, room of 8, top 2 advance; final at 20:00: 2:30 on stage)
- Team (handle: skills, usage-window start): @abhi (Abhiram); Bhavin; others unknown; usage windows unknown
- Links (Devpost, Discord, docs): iterate.inc/arctic-express-hackathon, luma.com/ppxp9k0p, docs.creem.io, docs.keenable.ai; repo docs/CONTEXT.md, BUILD.md, FINAL-MASTER.md, WOW-PLAN.md
## Plan
- One-line pitch (one sentence, at most 30 words; For <user> who <pain>, <product> lets them <action>): For long-time mobile customers who pay more than new customers for the same plan, Clawback lets them buy dated proof of the gap.
- User (exactly one): long-time mobile customers
- Pain (exactly one): their own operator sells the same plan to new customers for less
- Action (the one thing they do in the demo): buy dated proof of the gap (then send it to their operator)
- Demo path (3-5 steps a judge will see): 1 Judge 1 scans, picks DNA Huoleton Plus 5G 400M at €40.99 → "€72 over the campaign", red dot on the wall · 2 taps must-keeps, two cheaper offers drop with the clause quoted · 3 buys the proof pack €14.40 (CREEM test card), signed webhook opens the pack · 4 teammate's written offer is verified → THE CLAW drops the red dot into gold, pay-forward minted · 5 Judge 2's phone: gift → Redeem €0 → "Send it to DNA now"; wall: "Proof paid forward 0 → 1" (contracts/README.md table)
- Stack: one Next.js app (App Router, TypeScript, Tailwind), polling not websockets, in-memory store (Upstash Redis on Vercel); Keenable search+fetch; CREEM test API; Claude reads the written offer
- Model API (provider, model id, whose key; `hk preflight model` OK at): Anthropic, claude-sonnet-5-5, event credits (ANTHROPIC_API_KEY), only for reading the written offer; not OK yet (no key in .env.local) → scripted parse marked FAKE until then
- Scaffold command (official starter/generator): npx create-next-app@latest . --ts --tailwind --app --eslint --no-src-dir --import-alias "@/*" --use-npm
- Mocked, not integrated (FAKE:): every route starts on contracts/fixtures; the written-offer read without a key; redeem_count from our webhook log if CREEM lacks it; €1 pay-forward if CREEM refuses €0
- Owners (directory -> @name): @abhi: skeleton, app/api (rooms, participants, packs, creem, wins, payforward, events), lib/store, lib/creem · @bhavin: lib/evidence, lib/wins, app/api (plans, evidence, mustkeep), data/cache · @naman: app/wall, components/wall, theme · @csanjiv: app/join, app/p, components/phone · @csanjiv: orchestrator, contracts/, PLAN.md (contracts/README.md)
- UI owner (only they change the theme; runs /hackathon:design): @naman
- Contracts (shared ids, schemas, API shapes -> contracts/): contracts/types.ts, contracts/api.ts, contracts/fixtures/*.json (one per demo step)
- Design: .hackathon/DESIGN.md (locked before any screen is built)
- Dev command / local URL: npm run dev -- -H 127.0.0.1 -p 3000 → http://127.0.0.1:3000/wall/demo and /join?room=demo
- Live URL: (Vercel, set up later)
- Test DB (rehearsals and tests never touch the demo DB): room "rehearsal"; POST /api/rooms/:id/reset before the demo
- Commercial line (who pays, what it saves them): the customer pays 20% of the proven gap (€14.40 to get €72 back on DNA 400M), money-back if no lower offer in 30 days; CREEM is merchant of record
- Deploys (who, host; `hk preflight deploy` OK on their machine at): @abhi, Vercel (later; CREEM webhook needs the public URL, polling fallback until then)
- Milestones (clock time, EET): [ ] M1 skeleton on main with fixtures 13:30  [ ] M2 vertical slice green 14:30  [ ] M3 feature stop + polish 15:30  [ ] M4 demo video recorded 17:30
## Cut list (not building)
- Other categories, perks, bank links, spending charts, a subscription, the refund flow on stage (Q&A only), SELECT, beam/shatter animations, a third screen, websockets

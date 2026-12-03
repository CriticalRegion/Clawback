# Plan (event section by /hackathon:setup, plan by /hackathon:kickoff)
## Event
- Name / dates: NS27 Arctic Express (CREEM x Keenable), 3 Dec 2026, single day
- Deadline (local): 18:00 EET (submit); feature stop 15:30, freeze 17:15, video 17:30 (docs/FINAL-MASTER.md §8)
- Brief / theme: Main track Keenable x CREEM: open idea, must build with both (only the main track counts for the top 40). See docs/CONTEXT.md
- Sponsor or required tech: CREEM (payments, merchant of record), Keenable (search + fetch API)
- Judging criteria (weights): Technical execution 20, CREEM + Keenable integration 20, Business logic 20, Creativity 20, Demo 20
- Submission requirements (video, repo, live URL, pitch length): 2-min YouTube video (mandatory), short description, public GitHub repo, by 18:00; no prior commits; credit all libs/APIs
- Demo slot (minutes of demo + minutes of Q&A): Round 1 18:15: 1:30 pitch+demo + 1:30 Q&A, room of 8, top 2 advance; final 20:00: 2:30 on stage
- Team (handle: skills, usage-window start): @abhi (Abhiram); Bhavin; others unknown; usage windows unknown
- Links (Devpost, Discord, docs): iterate.inc/arctic-express-hackathon, luma.com/ppxp9k0p, docs.creem.io, docs.keenable.ai; repo docs/CONTEXT.md, BUILD.md, FINAL-MASTER.md, WOW-PLAN.md
## Plan
- One-line pitch (one sentence, at most 30 words; For <user> who <pain>, <product> lets them <action>): For mobile customers paying more than new customers for the same plan, Clawback proves the gap with dated sources and turns each win into the next person's proof.
- User (exactly one):
- Pain (exactly one):
- Action (the one thing they do in the demo):
- Demo path (3-5 steps a judge will see):
- Stack:
- Model API (provider, model id, whose key; `hk preflight model` OK at):
- Scaffold command (official starter/generator):
- Mocked, not integrated (FAKE:):
- Owners (directory -> @name):
- UI owner (only they change the theme; runs /hackathon:design):
- Contracts (shared ids, schemas, API shapes -> contracts/):
- Design: .hackathon/DESIGN.md (locked before any screen is built)
- Dev command / local URL:
- Live URL:
- Test DB (rehearsals and tests never touch the demo DB):
- Commercial line (who pays, what it saves them):
- Deploys (who, host; `hk preflight deploy` OK on their machine at):
- Milestones (clock time): [ ] M1 deployed skeleton  [ ] M2 vertical slice  [ ] M3 polish  [ ] M4 demo recorded
## Cut list (not building)

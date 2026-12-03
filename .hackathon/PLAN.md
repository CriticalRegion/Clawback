# Plan (event section by /hackathon:setup, plan by /hackathon:kickoff)
## Event
- Name / dates: NS27 Arctic Express (CREEM x Keenable), 3 Dec 2026, single day
- Deadline (local): 18:00 EET (submit); feature stop 15:30, freeze 17:15, video 17:30 (docs/FINAL-MASTER.md §8)
- Brief / theme: unknown
- Sponsor or required tech: CREEM (payments, merchant of record), Keenable (search + fetch API)
- Judging criteria (weights): unknown; panel notes suggest business, technical, integration, demo, creativity
- Submission requirements (video, repo, live URL, pitch length): 90 s demo; recorded backup video; rest unknown
- Demo slot (minutes of demo + minutes of Q&A): 90 s demo + Q&A (length unknown)
- Team (handle: skills, usage-window start): @abhi (Abhiram); Bhavin; others unknown; usage windows unknown
- Links (Devpost, Discord, docs): repo github.com/CriticalRegion/Clawback; docs/FINAL-MASTER.md, docs/WOW-PLAN.md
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

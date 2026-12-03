# Clawback: full context file (event, sponsors, rules, judging, our plan, our lessons)

Compiled 3 Dec 2026, ~12:20 EET, for every teammate and every agent working in this repo.
Read this first, then `docs/BUILD.md` (the locked build list, source of truth for what we implement), then `docs/FINAL-MASTER.md` and `docs/WOW-PLAN.md` (plan and reasons).

Sources: the event page on the Iterate platform (iterate.inc/arctic-express-hackathon), the Luma page (luma.com/ppxp9k0p), the Keenable & CREEM sponsor deck (keenable-arctic-deck.trusynth.workers.dev), creem.io/arctic-express-26, artifacts.keenable.ai/arctic/, and our own postmortems from the last four hackathons.
Tags: **CONFIRMED** = stated on an official event or sponsor page. **UNVERIFIED** = our assumption or a teammate's note; test before it goes in the pitch.
Promo and team codes are deliberately left out of this file because the repo goes public: get them from the Resources tab on the Iterate platform.

---

## 0. The ten things that matter most today

1. **Submission deadline: 18:00 EET, Thursday 3 Dec.** Submit a **2-minute demo video on YouTube (mandatory)**, a short description and the link to the **public GitHub repo**. CONFIRMED.
2. **We are judged on the live presentation, not the video.** Round 1 at 18:15: rooms of 8 teams, **3 minutes per team = 1:30 pitch and demo (live or from the recording) + 1:30 Q&A**. The **top 2 of each room** go to the final. CONFIRMED.
3. **Final at 20:00:** 12 finalists on stage, **2:30, not a second more**. Be ready to plug in a laptop when called. Top 40 announced at 21:00. CONFIRMED.
4. **Criteria, 100 points, 20 each:** Technical execution, **CREEM + Keenable integration** (both central), Business logic (would someone pay, does the pricing make sense), Creativity, Demo (does it run). CONFIRMED.
5. **Hard requirement:** every project must build with **both CREEM and Keenable**. Qualification for the top 40 is based **only on the main track**. CONFIRMED.
6. **No prior commits to the repo; everything is built during the event.** The repo was created today (first commit "Add temporary README"). Credit every open-source lib, API and model in the README. CONFIRMED.
7. **Our timeline (docs/BUILD.md):** slice 14:30 · feature stop 15:30 · projector test 15:30 · freeze 17:15 · video 17:30 · submit 18:00.
8. **Make the repo public before 18:00** and check that no `.env*` file or key was ever committed (`git log -p | grep -i key`).
9. **Our pitch slot is 1:30 for pitch and demo.** The 90-second demo in FINAL-MASTER §6 fits Round 1 exactly. Prepare a **2:30 version for the final** and a **2:00 YouTube video**: three different lengths.
10. **Lessons from our last four events:** hard feature stop, backup video with sound right after the first full green, a Q&A sheet with "how we'd add it" answers, the look locked once, a story a judge can repeat in one sentence (section 9).

---

## 1. The event

**NS27 Arctic Express Hackathon**, presented by NS27 × Iterate × Aaltoes. 3-6 December 2026, Helsinki → Lapland.
- 200 hackers build for one day (the Ground Hack, Otaniemi). By the end of that day **40 are selected** to board a train to Lapland and keep building over the weekend with the investors and companies behind the challenges. Hotel, train, lodge and meals are covered for the top 40.
- 1,500+ applicants. Teams of 3-4 (minimum 3). 18+ only.
- Venue (Day 1): **Startup Sauna, Puumiehenkuja 5, 02150 Espoo**.
- Event pages: https://iterate.inc/arctic-express-hackathon (the Hackiterate platform: Resources, Teams, Projects, Judging schedule, Sponsor credits) and https://luma.com/ppxp9k0p
- Discord: linked from the platform. Opening slides and the Keenable & CREEM slides: linked in the platform's Information section (deck: https://keenable-arctic-deck.trusynth.workers.dev/full#1).

### Schedule, Day 1 (Thursday 3 Dec, all times EET, UTC+2)

| Time | What |
|---|---|
| 07:30 | Doors open, check-in |
| 08:30 | Ground Hack starts (The Stage) |
| 09:00 | Challenge reveal, sponsor briefs |
| 09:30 | Dev starts |
| 10:30 | CREEM workshop |
| 11:00-13:00 | Lunch at Food & Co (A Bloc, Otaniementie 12, 2nd floor) |
| 11:00-16:00 | Cold plunge competition and sauna (Startup Sauna, 3rd floor) |
| 11:30 | Keenable workshop |
| 13:00 | AWS workshop (Design Factory main stage; Kiro CLI) |
| 14:00 | Boat (YC F26) workshop |
| 15:00 | Verda workshop |
| 16:30-17:30 | Dinner |
| **18:00** | **Submission deadline** |
| 18:15 | First-round pitches in the judging rooms |
| 20:00 | Finalists pitch on stage |
| 21:00 | Top 40 announced |
| 22:00 | Coach to the hotel (top 40); the top 40 stay at Omena Hotel, Lönnrotinkatu 13, Helsinki |

### Days 2-4
- **Fri 4 Dec (top 40):** 07:30 breakfast takeaway (Bär bar cafe, Fredrikinkatu 30), **08:20 train leaves Helsinki Central Station** (Kaivokatu 1). The selected 40 build on the train and pitch that evening at Kaamos Lodge. The full schedule is shared with the top 40 only. **Everyone starts from zero when the train challenge is announced**: sales and traction earn no extra points at the Ground Hack.
- **Fri 4 Dec (everyone else, optional):** sauna and pool (Hitsaajankatu 14; group 1 09-11, group 2 11-13), afterhack at Antler (Merimiehenkatu 36 D) 15-21.
- **Sat 5 Dec:** Lapland: office hours, 1:1s, sauna, final dinner. Photo challenge all day (best photo and story wins, revealed at the gala dinner).
- **Sun 6 Dec:** back to Helsinki Central at 17:39. Flights after 20:00 recommended.
- Mentors all weekend. Filmed interviews at the Ground Hack and Kaamos Lodge.

---

## 2. Main track: Keenable × CREEM (the only track that counts for the top 40)

**The challenge is open, with one requirement: every builder has to build with both CREEM and Keenable at the same time.** Beyond that the idea is open. All projects must be built during the hackathon.

### CREEM's three example ideas (inspiration, not expectations)
1. **Pricing Lab.** Takes a product idea or URL; Keenable Search finds the closest competitors; Keenable SELECT turns their pricing pages into one sourced table; Time Machine shows how prices changed; picks a pricing model, creates every tier in a CREEM sandbox with no keys or dashboard, runs test checkouts. "A store priced from real data that you can actually pay in."
2. **"Add payments to my repo" agent.** Reads CREEM's docs and the project's framework docs with Keenable, spins up its own CREEM sandbox, writes the checkout and webhook integration, fires test webhooks until everything passes, returns a PR. Developers pay per integration through CREEM.
3. **An agent that sells to agents.** A paid endpoint other AI agents call for something they can't easily get (enriched company data, verified facts, fresh prices), powered by Keenable; calling agents pay per request with CREEM credits. "Probably the most forward looking idea of the three."

Expect several teams in each room to build one of these three. **Clawback is deliberately not one of them** (FINAL-MASTER §11: "four teams built CREEM's own examples").

### What earns extra points (sponsor deck, slide "What earns extra points")
- **A creative setup:** an agent opens the store, a revenue split pays the whole team, a storefront instead of a website.
- **Features used in a fun way:** credits as game coins, license keys as tickets, affiliates who sell for you.
- Deck challenge pitches: "Research on a meter", "A watcher people subscribe to" (Keenable Monitors + a CREEM subscription billed monthly), "Tables for sale" (SELECT turns pages into a sourced table sold on a storefront), "Two MCPs, one agent".

**For Clawback this means:** our pay-forward (a verified win mints a single-use 100%-off proof pack for the next person) is the "feature used in a fun way". Say it in those words. The evidence-priced checkout (`custom_price` set from Keenable data) is the "creative setup". Consider a CREEM **storefront** as the pack's product page.

### Judging (main track)

| Criterion (20 each) | The question | Where Clawback scores |
|---|---|---|
| Technical execution | Does it work, is the code solid? | Signed webhooks, idempotency, verbatim-number check, allowlist, cache with REPLAY labels, "show your work" overlay |
| CREEM + Keenable integration | Are both tools central? | Keenable proves the price (search + fetch with schema + knock-out on clauses); CREEM prices the proof from evidence, takes the payment as MoR, mints the pay-forward and counts redemptions |
| Business logic | Would someone pay; does the pricing make sense? | 20% of the proven gap, money-back guarantee, today's real results from our own operators |
| Creativity | How original? | The loyalty penalty, proof that is paid forward, the claw |
| Demo | Does it run? | Judges use their own phones; one live call with latency shown; cached data labelled REPLAY; backup video |

Round 1 is 1:30 pitch and demo + 1:30 Q&A in a room of 8; the top 2 go through. Final: 2:30 on stage.

---

## 3. Sponsor tech: what we know

### 3.1 CREEM (payments, merchant of record)

From the sponsor deck and creem.io/arctic-express-26 (CONFIRMED unless marked):
- **Sandbox base URL:** `https://test-api.creem.io/v1`
- **`POST https://test-api.creem.io/v1/sandboxes`** creates a test store with **no signup and no API key**; the reply contains a test API key (`creem_test_…`) and a store id (`sto_…`, status 201). A test store can be claimed later at creem.io/claim.
- `POST /v1/products` (deck example: a $9.00 USD one-time product, test mode, status 200).
- `POST /v1/checkouts` returns a checkout link like `creem.io/test/checkout/prod_…/ch_…`.
- Test-mode keys start with `creem_test_`.
- Features (names only, from the deck): MCP server ("Claude, Cursor, ChatGPT run your store"), CLI, subscriptions (seats, trials, upgrades), **credits** (sell usage, top up, spend), **license keys**, **revenue splits**, **affiliates**, **storefronts**, and the new **Marketplace** (creem.io/marketplace: an agent searches, a human taps pay through a normal CREEM checkout, the agent gets the goods: a key, a file or credits).
- Docs: https://docs.creem.io (API reference; TypeScript SDK at docs.creem.io/code/sdks/typescript).

**Event credits (team pass):** **$10,000 in fee-free payment volume.** Redeem the team code in the CREEM dashboard under **Settings → Billing → Promo code** (code on the Iterate Resources tab / creem.io/arctic-express-26). Steps: create the team store (a product page, no website needed) → redeem → live payments turn on. **Before verification a team can accept up to $2,000 in total live payments; payouts need verification.** CREEM has no usage credits to top up: test mode is free and fees apply only to real sales.

What our plan uses (FINAL-MASTER §4; field names from CREEM's docs per our teammates, **UNVERIFIED in our sandbox**, see docs/BUILD.md "Test first"):
- `POST /v1/checkouts` with `custom_price` (evidence-priced; CREEM minimum €1) and `request_id`.
- Webhook `checkout.completed`, header `creem-signature` (verify the signature; be idempotent; polling fallback).
- `POST /v1/discounts` (100%, `max_redemptions: 1`, `expiry_date` +30 d, `applies_to_products: [proof-pack]`, `external_id: forward:<win-id>`).
- `GET /v1/discounts/{id}` → `redeem_count` (fallback: count from our own webhook log, and say so).
- `POST /v1/refunds` (money-back guarantee; Q&A only).
- **Test card 4111 1111 1111 1111** (UNVERIFIED for CREEM: none of the sponsor pages names a test card; confirm in docs.creem.io).
- Fee: our plan assumes 3.9% + €0.40 per sale (UNVERIFIED; the sponsor pages give no fee table, and the team pass makes the first $10k fee-free).
- Auth header: not on the sponsor pages; check docs.creem.io (commonly an `x-api-key` header; UNVERIFIED).

### 3.2 Keenable (web search and page reading for agents)

From artifacts.keenable.ai/arctic/ and the deck (CONFIRMED unless marked):
- **Credits:** **$300 per builder** (≈75,000 searches or page reads). The winning team gets an extra $10,000. Redeem at app.keenable.ai → Billing (app.keenable.ai/console/billing) → Promo code → Redeem (code on the Iterate Resources tab; valid until 6 Dec 23:59 Helsinki time; no card needed). Shows under Balance at once.
- **Free tier:** 100,000 free requests a month per organization; every search and every fetch is one request; free requests are used first.
- **Pricing:** $4 per 1,000 requests; $1 per 1,000 on dedicated capacity (100+ RPS). Purchased credits never expire.
- **MCP server:** `https://api.keenable.ai/mcp`. Tools: `search_web_pages` ("Look": ranked pages with URL, title, published date and snippet; filter by site and date; `snippet_max_length` 180-10,000) and `fetch_page_content` ("Read": a public page, paper or PDF as clean markdown with title and author; an optional prompt returns only the part you need).
- **Monitors:** `keenable monitors create "<query>" --every 1d` (needs an API key); read results with `get_monitor_results`.
- **CLI:** `brew install keenableai/tap/keenable-cli` · `keenable login` · `keenable configure-mcp --all` · `keenable search "<query>"` (works without an account). No Homebrew: docs.keenable.ai/cli.
- **Snippets** (deck): on a 22-page paper, fetch returned 7 spans, 913 of 21,480 tokens (4.3%), which keeps cost and context down.
- Docs: https://docs.keenable.ai (API reference: /api-reference/search, /api-reference/fetch; /products/monitors; /mcp-server; /default-web-tool).
- Sponsor contact for search, fetch, setup or credits: listed on artifacts.keenable.ai/arctic/.

What our plan uses (FINAL-MASTER §4, BUILD §2):
- `POST /v1/search/public` with `published_after` (last 60 days), `site` / `exclude_domains` (allowlist; exclude SEO clones).
- `POST /v1/fetch/public` with `retrieval.max_age_hours: 0` and `content.schema` (plan, campaign price, months, price after, binding, EU data).
- VERIFIED by a teammate today: one live Fetch of teleoperaattori.fi gave 28 plans with campaign price, months, after-price, binding and EU data, numbers verbatim, in 5.2 s. vertaaheti.fi returned 502 twice (not on the allowlist).
- Our key lives in `.env.local` as `KEENABLE_API_KEY` (never commit it).

### 3.3 Other credits on the platform (not required, not counted for the top 40)
- **Anthropic:** $100 in Claude API credits per participant (form on the platform, credited to your Claude Console account; active 3 Dec 08:00 to 6 Dec 23:59 Helsinki time). Main-track prizes: **$2,000 / $1,500 / $1,000 in Anthropic API credits** for 1st / 2nd / 3rd. We use Claude to read the uploaded written offer (`ANTHROPIC_API_KEY` in `.env.local`).
- **Lovable** (claim key on the platform), **Framer** (Pro free for a year via framer.com/startups, partner "NS27"), **Verda** (€500 compute, code in the platform), **boat** (first month of the $100 plan free; cancel afterwards or you'll be charged).

---

## 4. Sponsor challenges (do NOT count toward the top 40)

Judged during Round 1 in separate rooms (3 minutes on how the project pushed that sponsor's tech). You can win a challenge without being a finalist.

- **boat: Anti-SaaS, build something absurdly technical.** Use boat sandboxes (full Ubuntu VMs up to 16 vCPU / 32 GB, no GPU, fork one into many, public URLs) as the compute. Show numbers with a baseline and a rerunnable script. Judging: technical depth 50%, explanation and demonstration 50%. Judged by boat's CTO before 18:15. Prizes $10K / $5K / $2.5K boat credits.
- **Verda: build on the full-stack AI cloud.** At least one Verda service runs the solution; document the process and why each Verda product; post a summary link in their Discord channel. €10,000 credit pool (10k / 5k / 2.5k).

**Our call:** stay on the main track. Neither challenge fits Clawback without a detour, and the top 40 depends only on the main track.

---

## 5. Rules and code of conduct (CONFIRMED)

- Build entirely during the event. **No prior commits to the repo.**
- Open-source libs, APIs and pre-trained models are allowed **if properly credited** (add a Credits section to the README).
- Submit all code and demos before the deadline.
- Follow the law and ethical AI practice. **Never use data without consent.** For Clawback, blur names and numbers in operator chat screenshots, and only use a teammate's written offer with their OK.
- Use partner and sponsor APIs per their terms of service.
- Organizers may disqualify for rule violations or unfair play.
- Courtesy to everyone, zero tolerance for harassment, compete fairly, respect the venue, wellbeing over winning, report problems to an organizer.

---

## 6. Our product: Clawback (one-page summary)

Full detail: docs/FINAL-MASTER.md (plan v2 after a blind 5-judge panel, mean 62/100), docs/WOW-PLAN.md (upgrades to make it a wow), docs/BUILD.md (locked build list).

- **One line:** New customers get your exact phone plan cheaper than you pay. Clawback proves it with dated sources, finds the deal that keeps what you need, and every saving pays for the next person's proof.
- **Tagline:** "One person gets a better price. The next person walks in with proof."
- **Villain:** the loyalty penalty.
- **User:** someone on a Finnish (or German) mobile plan they've had for a while. **Pain:** their operator charges strangers less for the same plan. **Action:** scan a QR, see the gap, buy the proof pack, send it.
- **Flow:** prove (Keenable) → protect (Keenable: must-keeps knock offers out with the clause quoted) → pay (CREEM evidence-priced checkout) → pass it on (CREEM: a verified win mints a single-use pack for the next person; redemptions counted).
- **Hero numbers (VERIFIED today):** DNA Huoleton Plus 5G 400M: new customers €34.99 for 12 months, then €40.99; 60 GB EU data, no contract. Gap €6/month = €72 over the campaign → pack price €14.40 (20%). Elisa 5G+ 400M: €192 gap → €38.40. Germany (WOW-PLAN): Telekom MagentaMobil M €49.95 list vs an effective €39.95 for new customers during Magenta Black Days (18 Nov-7 Dec).
- **Screens:** the phone (join, gap card, must-keeps, buy, pack, "send it now", gift screen) and the wall (price ladder: white dots for dated web prices, red for you, gold for wins; **the claw**; counters "Loyalty tax in this room" and "Clawed back"; the "show your work" overlay).
- **Theme:** near-black; cyan, red, gold, white; huge monospace €; readable from the back row; static under reduced motion.
- **Owners (BUILD.md):** 1 phone app · 2 Keenable evidence · 3 CREEM + backend + websocket · 4 wall UI (UI owner).
- **Not building:** other categories, perks, bank links, spending charts, a subscription, the refund flow on stage, SELECT, beam/shatter animations, a third screen.

### Three pitch lengths

| Where | Length | Content |
|---|---|---|
| Round 1 room | 1:30 pitch + demo, then 1:30 Q&A | WOW-PLAN "New 90 seconds" (open on today's real results from our operators) |
| Final stage | 2:30 hard stop | The 90 s + 30 s business (price, guarantee, CREEM MoR, why people pay) + 30 s "show your work" and what's next |
| YouTube video | 2:00, mandatory for submission | Screen recording of the full flow with voice-over and captions; record it right after the first full green, re-record at 17:30 if better |

---

## 7. The judges' likely questions (prepare one line each)

From FINAL-MASTER §10, plus the "room to grow" lesson:
- Why would anyone pay after seeing the gap? → The evidence and the script unlock only after payment; money-back if no lower offer in 30 days.
- Isn't this a comparison site? → They sell new plans to new customers and are paid by operators; we start from your current plan and show the gap with your own operator.
- Is the loyalty tax permanent? → It's the gap for the campaign term; we remind you before it ends.
- Why CREEM, not Stripe? → CREEM is merchant of record for consumer sales across the EU (VAT OSS, consumer law, chargebacks); the price is set from evidence; every win mints a pay-forward that CREEM counts.
- What if Fetch fails on stage? → Allowlisted hosts, a cache refreshed at 15:00 labelled REPLAY, one live call shown with its latency.
- How do you know the written offer is real? → Claude reads the upload, code compares it to the dated evidence; nothing becomes gold without a match and a signed payment.
- Can operators block you? → We only quote public prices from their own pages; the customer sends the message from their own account.
- **Room to grow (have a "how we'd add it" line for each):** other countries (DE already cached), other categories (broadband, energy, insurance), Keenable Monitors to watch a plan and alert before a campaign ends (a CREEM subscription), operator affiliate fees on switches, a browser extension on operator pages.

---

## 8. Checklists

### Before 14:30 (slice)
- [ ] Keenable credits redeemed for each builder; `KEENABLE_API_KEY` in each person's `.env.local`.
- [ ] CREEM sandbox store created (`POST /v1/sandboxes` or the dashboard in test mode); test key in `.env.local` as `CREEM_API_KEY`; webhook secret noted.
- [ ] The four "Test first" checks in BUILD.md done and written down (custom_price checkout, €0 checkout, redeem_count, Fetch per host).
- [ ] Anthropic credits claimed; `ANTHROPIC_API_KEY` in `.env.local`.
- [ ] Each of us sent the proof to our own operator; replies screenshotted.

### 15:30 feature stop
- [ ] Only DEMO RED fixes after this. Projector test.
- [ ] Record the backup video **with sound** as soon as the full flow is green.

### 17:15 freeze → 18:00 submit
- [ ] Cache refreshed (15:00), REPLAY labels show the time.
- [ ] README: what it is, how to run, architecture (Keenable and CREEM on the live path), credits for every lib, API and model, honest "simulated" list.
- [ ] Repo **public**; no secrets in history.
- [ ] 2:00 video on YouTube (unlisted is fine unless told otherwise; check), link in the submission.
- [ ] Short description written (one line + 3 sentences).
- [ ] Submitted on the Iterate platform before 18:00.
- [ ] Laptop charged, dongle for the projector, phones on the venue wifi, demo opened in tabs, QR printed or on screen.

---

## 9. Our lessons from the last four hackathons (from our postmortems)

### Results so far
| Event | Date | Result | What we built |
|---|---|---|---|
| Mistral Vibe (London) | 21 Nov | Won Best Use of Voxtral (voice track); main track lost as "not original" | GAMBIT, a grand-strategy game through a "Red Phone" with five AI leaders |
| RetailHack (London) | 24 Nov | Not a finalist | Iris: bookings + stock photo → supplier basket for salons |
| Build Circuit (Shoreditch) | 28 Nov | **1st place, Voice + video agents track (ElevenLabs + VEED)** | Aftershock: emergency relief console, voice roll call in 25 languages, personal VEED videos |
| Oxford FinHack | 29 Nov | Not a finalist | Frontline: AI caseworker for councils |

### What won
- **A real, emotionally strong problem**, and impact over technical flash.
- **Originality:** useful features the judges hadn't seen together, not a demo of one API.
- **The deepest sponsor use in the room**, native to the idea, not bolted on (ElevenLabs everywhere; VEED personal videos).
- **An emotional opening** and a moment where a judge takes part (the live call). → For Clawback: judges scan the QR and see their own gap.
- **Both sides built** (the person and the responder) so the product felt complete. → For Clawback: the phone and the wall.
- **Honest labels:** `FAKE:` markers in code and "simulated"/REPLAY labels in the demo.
- **Contracts first:** shared types and fixtures early let three people build in parallel; first end-to-end green 50 min after the idea.

### What lost
- **Not original** (Mistral main track). → Don't build CREEM's example ideas.
- **A bundle instead of one idea** (RetailHack, Oxford). Winners had an idea judges could explain back in one sentence and that was obviously feasible. → One user, one pain, one action.
- **Weak or churning UI.** RetailHack's UI looked poor; at Oxford the design was revised twice and a second app appeared at 15:45. → Lock the look once; after the slice only the UI owner polishes.
- **Answering a "who does this help?" comment with features** instead of fixing the story (Oxford). → Treat that as a pitch problem.

### What wasted time (and the rule we now follow)
- **Ideas took over an hour** at three events. → Done: Clawback was decided before building.
- **Feature stop slipped two events running** (Build Circuit: overridden at 15:44, pushes after the freeze; Oxford: planned 14:30, commits until 15:55). → **15:30 is a board rule: after it only DEMO RED fixes get claimed.**
- **The backup ended as a silent GIF.** → Record a backup video **with sound right after the first full green.**
- **Demo and pitch prep took far longer than planned.** → Start the pitch script at 15:30, rehearse 5 times with two people playing judges.
- **Human-only setup blocked agents** (Supabase login, keys, deploy access: 12:40-12:58 at Build Circuit, Vercel 11:45-12:31 at Oxford). → Keys and deploy logins done by a human before building.
- **Free-tier model keys fail on demo day** (Gemini 15 req/min, then 402). → Use paid/credited keys with billing checked; load-test the live calls.
- **One shared live database** stalled rehearsals and the backup recording. → Testers and rehearsals never touch the demo data; reset script for the demo state.
- **Q&A:** judges raised features we didn't have. → The "room to grow" lines in section 7.
- **Usage:** one teammate ran out of usage by 13:06. → Sonnet for main sessions; Opus only for planning, judging and hard problems.
- **Strongest model on the hard work** (Mistral Vibe): Fable 5.2 carried that build and delegated well.

---

## 10. Repo map

| Path | What |
|---|---|
| `docs/CONTEXT.md` | This file |
| `docs/BUILD.md` | Locked build list (source of truth) |
| `docs/FINAL-MASTER.md` | Plan v2 after the blind judge panel |
| `docs/WOW-PLAN.md` | Upgrades to qualify for the final |
| `.hackathon/PLAN.md` | Harness plan (event section, demo path, owners) |
| `.hackathon/deadline` | `2026-12-03T18:00+02:00` |
| `.env.local` | Keys (gitignored, never commit): `KEENABLE_API_KEY`, `CREEM_API_KEY`, `CREEM_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY` |

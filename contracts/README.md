# Clawback contracts: read this before you write a line

Owner: @csanjiv (orchestrator). Changing anything here: `hk decide "contract: …"` first, then edit, so every agent sees it.
Files: `types.ts` (domain), `api.ts` (routes + module interfaces), `fixtures/` (one JSON per demo step).

## Stack (decided once)
- **One Next.js app** (App Router, TypeScript, Tailwind), Node 18.19, npm. Phone at `/join`, `/p/[id]`; wall at `/wall/[roomId]`.
- **Realtime = polling**, not websockets (decision: works on Vercel serverless, nothing to break on stage): wall polls `GET /api/rooms/demo/state` every 1 s, phone polls its participant/pack every 2 s.
- **Store:** in-memory locally; Upstash Redis when `UPSTASH_REDIS_REST_URL` is set (Vercel, later). Room `demo` is the stage; tests and rehearsals use room `rehearsal`; `POST /api/rooms/:id/reset` restores a clean room.
- **Money in integer EUR cents.** Pack price = `max(100, min(2900, round(totalGap × 0.20)))` (at least €1, at most €29).
- **Fixtures first:** every route starts by returning its fixture, so the phone and wall are built against real shapes before the backend is done. Replace fixture → real per route, never change the shape.
- Keys in `.env.local` only (never committed): `KEENABLE_API_KEY`, `CREEM_API_KEY`, `CREEM_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_BASE_URL`.
- Honest labels: cached evidence shows `REPLAY hh:mm`; a scripted stand-in is `fake: true` and marked `FAKE:` in code.

## Who owns which files (stay inside yours; `hk` refuses colliding claims)

| Owner | Area | Files |
|---|---|---|
| @abhi | Skeleton, room/store, CREEM, all `/api` routes except evidence | `app/api/rooms/**`, `app/api/participants/**`, `app/api/packs/**`, `app/api/creem/**`, `app/api/wins/**`, `app/api/payforward/**`, `app/api/events/**`, `lib/store/**`, `lib/creem/**`, `lib/fixtures.ts`, `package.json`, config files |
| @bhavin | Keenable evidence + reading the written offer | `lib/evidence/**`, `lib/wins/**`, `app/api/plans/**`, `app/api/evidence/**`, `app/api/mustkeep/**`, `data/cache/**`, `scripts/refresh-cache.ts` |
| @naman | UI owner: design, wall | `.hackathon/DESIGN.md`, `app/wall/**`, `components/wall/**`, `app/globals.css`, `tailwind.config.*` |
| @csanjiv | Phone screens (on naman's locked design) | `app/join/**`, `app/p/**`, `components/phone/**` |
| @csanjiv (also) | Contracts, plan, reviews/merges | `contracts/**`, `.hackathon/PLAN.md` |

Shared imports: `import type { … } from "@/contracts/types"`; `@/` = repo root.

## The demo path these contracts serve (90 s)
| Step | Phone (judge) | Route | Fixture | Wall |
|---|---|---|---|---|
| 1 Join | scan QR → pick plan + type price, or "be a typical DNA customer" | `GET /api/plans`, `POST /api/rooms/demo/join` | `plans.json`, `join-judge1.json` | red dot appears high; "Loyalty tax in this room" climbs |
| 2 Prove | gap card: "DNA sells your exact plan … €72" + 3 dated sources | (in join) `GET /api/evidence` | `evidence-dna-400m.json` | white dots with host + date; one live call: `POST /api/evidence/live` → `evidence-live.json` |
| 3 Protect | must-keep chips | `POST /api/mustkeep` | `mustkeep-dna-400m.json` | dropped offers fade, clause shown |
| 4 Pay | buy pack €14.40 → CREEM → pack screen + **Send it to DNA now** | `POST /api/packs/checkout`, `GET /api/packs/:id`, webhook | `pack-pending.json`, `pack-paid.json` | "Fee paid ✓ signature verified" |
| 5 Win | (teammate) written offer posted | `POST /api/wins` | `win-verified.json` | **THE CLAW**: red dot → gold; "Clawed back" climbs |
| 6 Pass on | Judge 2: gift screen → Redeem (€0) → pack → Send | `POST /api/rooms/demo/join`, `POST /api/packs/checkout {discountCode}`, `POST /api/events` | `gift-judge2.json` | "Proof paid forward: 0 → 1"; "Judge 2 just asked DNA for €72 back" |

Wall states across the path: `room-empty.json` → `room-joined.json` → `room-won.json`.

## Fixture honesty
Numbers in fixtures are the VERIFIED ones from docs/FINAL-MASTER.md §6 (DNA €34.99 × 12 vs €40.99; DNA 20M €26.99 / "EU data 45 GB"; Telia "Määräaika 12 kk"). **URLs, the dna.fi quotes and the operator email are placeholders**: @bhavin's real cache replaces them; never put a fixture in front of a judge as live data.

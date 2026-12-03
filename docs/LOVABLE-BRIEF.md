# Clawback: Lovable brief

One prompt to paste into Lovable (lovable.dev). Lovable builds the UI only. Every bit of logic (CREEM checkout and webhook, Keenable search and fetch, Claude reading the offer, Redis state) stays on the live backend `https://clawback-theta.vercel.app`. Source of truth: `contracts/types.ts`, `contracts/api.ts`, `.hackathon/DESIGN.md`, `app/api/**/route.ts`.

## Before you paste (human checklist, 2 minutes)

1. **CORS is not enabled on the backend today** (verified: no `access-control-allow-origin` on `/api/plans`, and the `OPTIONS` preflight on `POST /api/rooms/demo/join` returns 204 with no CORS headers). A Lovable page on another origin cannot read any response until the backend sends CORS headers. Add to `next.config.ts` and redeploy, or nothing below works:
   `async headers() { return [{ source: "/api/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }, { key: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" }, { key: "Access-Control-Allow-Headers", value: "content-type,x-admin-token" }] }]; }`
2. **CREEM return URL.** The backend builds CREEM's `success_url` as `${NEXT_PUBLIC_BASE_URL}/p/<participantId>/pack?pack=<packId>` (`app/api/packs/checkout/route.ts:93`). Set `NEXT_PUBLIC_BASE_URL` on Vercel to the Lovable app origin (no trailing slash) and redeploy, since it is inlined at build time. Until then CREEM returns to the old Next.js pages on `clawback-theta.vercel.app`, which still work.
3. The `/presenter` page needs the server's `ADMIN_TOKEN` (ask @abhi); type it into the page at runtime, never paste it into Lovable.

---

## Paste into Lovable

> Build a React + Vite + Tailwind single-page app called **Clawback**. Use `react-router`. Frontend only: no Supabase, no auth, no backend functions, no mock data. Every number and string on screen comes from the JSON API at `https://clawback-theta.vercel.app` (section "API contract" below), called with plain `fetch` to absolute URLs. English only. Finnish appears only inside quoted evidence from the operator's pages, always with the English gloss beside it.
>
> ### The product, in 3 lines
> Long-time mobile customers often pay more than their operator charges new customers for the same plan. Clawback reads the operator's own dated prices (Keenable), shows the gap in euros, and sells a proof pack for 20% of the gap (paid through CREEM, merchant of record) that they send to the operator. When someone wins a lower price, their win pays the next person's proof forward.
>
> ### Visual direction
> Premium, quiet, data-first. Two surfaces: a **dark projector wall** (huge numbers readable from the back of a room, no clicks needed) and a **clean mobile phone flow** (390 px wide, one column, one job per screen). True black page `#000000`, one raised surface step `#15181C` (selected `#202429`), hairlines `rgba(242,242,238,0.14)`. Four colours, each with ONE meaning, nothing else: cyan `#2ED3EE` = the system at work (live read, loading bar, focus ring, underline of a quoted number, the claw); red `#FF4F3F` = you, overpaying (your dot, your price, the gap); gold `#FFC233` = a verified win (appears only after a win exists); white `#F2F2EE` = dated web prices and all text. Secondary text `#B4B6B8`, tertiary `#8B8E92`. Fonts: Atkinson Hyperlegible Next for words (weights 400, 500 only), Martian Mono for euro amounts and machine ids only (tabular, slashed zero). Radius 6 (chips), 10 (buttons, inputs, rows), 16 (quote blocks, wall panel); dots are circles. No shadows, no gradients, no glows, no glassmorphism, no emoji, no uppercase tracked labels, no pulsing dots, no hover scale. Errors are plain white text that says what to do (never red). Primary button: white fill, black text, 56 px tall, full width. Cyan never fills a button. Icons: lucide-react, 16 px, stroke 1.5. Respect `prefers-reduced-motion` (static final states). Money is integer EUR cents everywhere: format `3499` as `€34.99`; whole euros on big totals (`€72`, `€144`); monthly gap as `€6.00 a month`. Dates as `3 Dec 2026`.
>
> ### Honesty chip (shared)
> Every source and every Keenable read carries a chip: `REPLAY 12:05` (white text, 1 px hairline, from the cache time) or `LIVE 1.8 s` (cyan). Never show a cached price without it. Anything with `fake: true` shows a hairline chip `FAKE`.
>
> ### Routes
> `/` Landing, `/wall/:roomId`, `/join` (reads `?room=`, default `rehearsal`), `/p/:participantId` (gap, must-keeps, buy, gift), `/p/:participantId/pack` (pack; reads `?pack=`), `/presenter`. Room ids that exist: `demo` (stage) and `rehearsal` (public try-it). Any other room id returns 404 from the API: show "This room doesn't exist. Rooms are demo and rehearsal."
>
> ### Screen 1: Landing `/`
> Single column, max 720 px, vertically centred. Small `Clawback` wordmark. H1: "Your operator sells your exact plan cheaper. Claw it back." (second sentence in secondary text). Paragraph: "Pick your plan and we read the operator's own dated prices with Keenable. If new customers pay less, you get a proof pack to ask for the difference, paid through CREEM at 20% of the gap. When a claw wins, it pays the next person's proof forward." Buttons: white **Open the wall** to `/wall/rehearsal`; hairline **Join on your phone** to `/join?room=rehearsal`. Small print: "CREEM test mode: use card 4111 1111 1111 1111". Link "Source on GitHub" to `https://github.com/CriticalRegion/Clawback`. No API call, no loading state.
>
> ### Screen 2: Wall `/wall/:roomId` (projector, 16:9, 1280 to 1920 wide, never scrolls)
> Black page. Poll `GET /state` every 1 s with `setTimeout` after each response (no overlapping requests). Never blank the wall: keep the last good state on screen.
> - **Counters band (top 22%)**: three bare figures in a row, no boxes, uneven sizes. "Loyalty tax in this room" = `counters.loyaltyTaxYearCents` as `€144` + small " a year" (red, 128 px at 1920). "Clawed back" = `counters.clawedBackCents` (gold, 128 px, `€0` until a win). "Proof paid forward" = `counters.paidForwardCount` (white, 80 px). Labels 32 px secondary.
> - **Price ladder (left 64% width, 66% height)**: SVG, y axis = EUR per month. Domain: at least 6 euros of range plus 35% headroom above the highest dot, whole euros; ticks on whole euros at 1/2/5 steps, at most 6, hairline rungs, tick labels in Martian Mono tertiary. One dot per `dots[]` entry, y = `priceCents`, columns left to right in array order. `kind: "web"`: hollow white ring r=14 stroke 4; label below in two lines (host, then date), split `label` at " · " and never render the middle dot. `kind: "you"`: solid red disc r=18, label below (participant label), price callout to the right in red mono (`€40.99`). `kind: "win"`: solid gold disc r=18 with a gold seal ring r=28 stroke 3, label below. For the newest red dot draw a 4 px red vertical line down to a dashed white rung at the cheapest web price, with red caption "€6.00 a month" and "€72 over 12 months" (compute from the matching participant's `gap.monthlyGapCents` and `gap.totalGapCents`).
> - **Right rail (36%)**: wordmark `Clawback`; the plan name (`plan.planName`, 44 px) with "€/month, sold today" tertiary under it; a QR code (use `qrcode.react` `QRCodeSVG`) to `${window.location.origin}/join?room=${roomId}`, dark modules on a light tile so it scans from a projector, at least 240 px, at the top of the rail; "Scan to join" under it, then the short URL. Show-your-work: clicking a dot swaps the rail for its proof (150 ms fade, closes on outside click or Esc; the tapped dot gets a 3 px cyan ring). Web dot: host as heading; chip LIVE or REPLAY; "Published 28 Nov 2026" / "Read 3 Dec 2026, 12:05"; each `verbatim` quote in a surface block with the price underlined in cyan, and `english` gloss under it (fetch the source from `GET /api/evidence?planKey=` using `dot.sourceId`). Red dot: "Judge 1 pays €40.99. DNA sells it for €34.99." and "€72 over 12 months" and either "Proof pack paid, signature verified" (`participant.state` is `paid` or `won`) or "No proof pack yet". Gold dot: heading "Verified win: €6.00 a month back" (gold), the written offer text quoted, "Matches dna.fi" from `matchedSourceId`, a `FAKE` chip when `win.fake`, and "Webhook signature verified" with a cyan `BadgeCheck` when the winner's pack has `creem.signatureVerified` (fetch `GET /api/wins/{winId}`; `GET /api/payforward/{winId}` for the pay-forward code count).
> - **Feed line (bottom 8%)**: the newest `events[events.length-1].text`, one line with ellipsis; to its left a static 12 px cyan disc (never pulsing) and the time `hh:mm:ss` of that event. Show the last 4 event texts stacked if height allows.
> - **THE CLAW (the one expressive animation, 3.4 s)**: when `events` contains a `win.verified` event with an `id` greater than the last one handled (store the handled id in `sessionStorage` per room, never replay on reload), draw a cyan line-art claw (stroke 4, no fill, no glow: a cable from above the top edge to a 40 px hub, two 48 px prongs) that descends over 700 ms to the red dot at the winner's old price, closes (250 ms), holds 200 ms, carries the dot down to the win's price over 1.2 s with "Clawed back" streaming from its old value to the new one in sync, opens, turns the dot gold and scales the seal ring in (250 ms), then retracts up (800 ms). Reduced motion: jump to the final state.
> - **States**: Loading (before first response): axis frame, QR visible, counters show no figures, feed "Connecting to room demo". Empty (`dots` has web dots only, `participants` empty): counters "€0 a year", "€0", "0"; in the participant area text "Scan the code. Your price lands here."; feed "Waiting for the first phone". No plan (`plan: null`): "The ladder shows the first person's plan. Scan to start." Error (3 failed polls in a row): keep last state, the cyan disc turns tertiary grey, feed "Lost the room at 18:21:04. Retrying every second". Unknown room (HTTP 404): the 404 copy above.
>
> ### Screen 3: Phone `/join?room=demo` (390 px, one column, 16 px side margins, content max 358 px)
> `Clawback` wordmark. H1 "Do new customers pay less for your plan?" Sub: "Pick your plan and what you pay. We check the operator's own page." Load plans with `GET /api/plans?country=FI` (Germany: `?country=DE`), grouped under plain headings "Finland" and "Germany". Radio list of rows, 56 px tall: operator name in secondary text (map `operatorId` dna, elisa, telia, telekom, vodafone, o2 to DNA, Elisa, Telia, Telekom, Vodafone, O2), then `planName` exactly as given; radio on the right. Picking a row with a non-null `listPriceCents` pre-fills the price. Field "You pay a month": 32 px mono, accepts `40,99` and `40.99`, `inputmode="decimal"`, converted to integer cents before sending. White button **Check my plan**. Text button "I'm not on a Finnish plan: be a typical DNA customer" sends `{ "typical": true, "country": "FI" }`.
> - Submit = `POST /api/rooms/{room}/join`. While it runs (can take about 2 to 4 s): button reads "Checking dna.fi" with a 2 px cyan bar moving left to right under it. On success go to `/p/{participant.id}` and pass nothing else (the gap page re-reads the participant).
> - States: plans loading: "Loading plans" tertiary (the typical-customer button already works). Plans error or empty: "The plan list didn't load. Retry, or check as a typical DNA customer." with a text button **Retry**. Join error (non-2xx or network): "We couldn't read DNA's prices just now. Try again, or use the saved prices from 12:05." with buttons **Try again** and **Use saved prices** (`POST /api/join`, same body plus `roomId`, which is the REPLAY join; use `refreshedAt` for the time). Invalid price (empty, 0, over 1000): inline "Enter what you pay a month, for example 40,99."
>
> ### Screen 4: Gap page `/p/:participantId`
> Poll `GET /api/participants/{id}` every 2 s (and once immediately). Layout, top to bottom:
> 1. Plan name (24 px). If `gift.available` and `participant.packId === null`: the **Gift hero** replaces the next block (see Screen 7), the gap card follows below it.
> 2. **Gap hero**: `gap.headline` as the sentence, with amounts set in mono: new-customer price `gap.newCustomerPriceCents` (white, 64 px) "today. You pay" `gap.youPayCents` (red). Then `gap.totalGapCents` (red, 64 px) "over the campaign" and "€6.00 a month for 12 months" (`monthlyGapCents`, `months`).
> 3. **Where this comes from**: one surface block of rows from `GET /api/evidence?planKey={participant.planKey}`, filtered to `gap.sourceIds`, operator's own first (`isOperatorOwn` shows "DNA's own price page"). Each row: host, date from `publishedAt` formatted `3 Dec 2026` (or "date not stated" when null), the `verbatim` quote of `campaignPriceCents` in quotes with the number underlined cyan, the English gloss from `english` beneath in secondary text, and the chip: `mode` LIVE shows `LIVE {latencyMs/1000} s` in cyan, REPLAY shows `REPLAY hh:mm` from `fetchedAt`. Row tap opens `url` in a new tab. Under the block, `participant.keenable.text` in tertiary (for example "Keenable: 6 pages searched, 3 fetched, 2.1 s"), plus `keenable.note` if present.
> 4. **Must keep** (chips are toggles: off = hairline + secondary text, on = white fill + black text): `eu_data_60gb` "Keep 60 GB EU data", `no_contract` "No contract". Each toggle calls `POST /api/mustkeep`. Dropped offers list under the chips at 40% opacity with price struck through and `failed.clause` quoted in full white with `failed.english` below; kept offers at full opacity. States: loading "Checking 2 offers" (chips disabled); error "Couldn't check the offers. Your gap still stands."; nothing dropped "Every cheaper offer keeps what you need."
> 5. **Your proof pack: {gap.packPriceCents}**: "20% of the €72 gap. Money back if DNA offers you nothing lower within 30 days." White button **Buy proof pack for €14.40** (label from `gap.packPriceCents`). Under it, tertiary: "Paid with CREEM. Test card 4111 1111 1111 1111." Click = `POST /api/packs/checkout`; label "Opening CREEM checkout" while pending; on success `window.location.href = checkoutUrl` (full redirect to CREEM, same tab; if `checkoutUrl` is the empty string the pack is already paid, so navigate to `/p/{id}/pack?pack={pack.id}` instead). Error: "CREEM checkout didn't open. Tap Buy proof pack again."
> - If `participant.packId` is set and state is `checkout`, `paid` or `won`, show a link **Open your proof pack** to `/p/{id}/pack?pack={packId}` instead of the buy button.
> - **Not proven** (`gap.proven === false`): "Only one site shows this price. We need two that agree before we sell you proof." and no buy button. **No gap** (`gap.monthlyGapCents === 0`): "DNA sells your plan to new customers for €40.99 today, the same as you pay. Nothing to claw back on this plan." and no buy button.
>
> ### Screen 5: Proof pack `/p/:participantId/pack?pack=:packId`
> This is where CREEM returns the customer. If `?pack=` is missing, read `participant.packId` from `GET /api/participants/{id}`. Poll `GET /api/packs/{packId}` every 2 s until `pack.status` is `paid` (or `refunded`), then every 10 s.
> - **Confirming** (`status: "pending"`): heading "Waiting for CREEM to confirm €14.40", cyan 2 px bar, "This page opens your pack the moment the payment lands." Secondary button **Open checkout again** (`pack.creem.checkoutUrl`). After 60 s on this state: "CREEM hasn't confirmed the payment yet. If you paid, it lands here within a minute." with **Check again** and **Open checkout again**.
> - **Paid** (`status: "paid"`, `contents` not null): "Your proof pack", plan name, "Paid €14.40. CREEM signature verified." with a cyan check when `creem.signatureVerified`, otherwise just "Paid €14.40." (a gift pack with `priceCents` 0 says "Paid €0 with a gift from a win."). Link **CREEM receipt** to `creem.portalUrl` (hide when absent). The biggest thing on the screen: a 72 px white button **Send it to DNA now** (operator name from the plan key's second segment) with `href = contents.mailto` and, on click, `POST /api/events` (`send.clicked`), then the line "Your email app has the message. Press send there." Under it "Opens your email to {address}" (parse from `mailto:`). Then "The message": `contents.script` verbatim in a 16 px radius surface block, with `contents.scriptLocal` behind a toggle "Show Finnish version"; button **Copy message** (hairline, lucide Copy). Then "The proof": `contents.sources` (own first) as host, date, quote with English gloss, ExternalLink icon to `url`. Then "Kept offer": `contents.keptOffers` with `kept: true` as plan name and price.
> - **Refunded**: "Refunded: €14.40 back to your card." contents stay readable. **Load error / 404**: "This pack didn't load. Pull to refresh, or open the link from your CREEM receipt."
>
> ### Screen 6: Pay it forward and Clawback Watch (on the pack screen, below the proof)
> Once `state` is `won` (the participant's win is verified): a gold-ruled block "Your win paid for someone else's proof" with the gold figure of the win and the count from `GET /api/payforward/{winId}` (`payForward.redeemCount`, "Proof paid forward: 1"). **Clawback Watch**: a hairline button **Watch my plan for €2.99 a month**. There is NO backend endpoint for it yet. Clicking it opens a small sheet "Clawback Watch is not live yet. We would re-check your plan every week and tell you before a campaign ends." with the single action **Close**; do not call any API, do not collect an email, and do not invent a checkout. Mark it with the hairline chip `COMING SOON`.
>
> ### Screen 7: Gift (state of `/p/:participantId`, for the next person on the same plan)
> When `gift.available` is true (from the join response or the participant poll), the top of the gap page becomes: "Someone on your plan just won" / the saved amount in gold mono (`€6 a month`, parse from `gift.headline`) / "Here's what they sent" / `gift.winSummary` verbatim in a surface block with a 4 px gold rule on its left / "Their win paid for your proof." / white button **Redeem your proof pack, €0** and tertiary "Single-use, from their win". Click = `POST /api/packs/checkout` with `{ participantId, discountCode: gift.code }`; label "Redeeming with CREEM"; then follow `checkoutUrl` exactly like a normal purchase (CREEM shows a €0 checkout). Error (400 or the code was used): "That gift was already used. Your proof pack is €14.40." and show the normal buy button.
>
> ### Screen 8: Presenter `/presenter` (admin tool, not linked anywhere)
> A plain form for the stage operator. Fields: room (`demo` or `rehearsal`), plan (from `GET /api/plans`), label (default "Teammate (written offer)"), textarea for the written offer text (up to 4000 characters), optional `participantId`, and an "Admin token" password input kept only in `sessionStorage` (never hard-coded). Button **Post the win** = `POST /api/wins` with header `x-admin-token`. Show the response: verified or not, `win.newPriceCents`, `win.fake` chip, and the `payForward.code`. Second button **Reset room** = `POST /api/rooms/{room}/reset` with the same header, behind a confirm dialog "Wipe room demo?". A 401 shows "The admin token is missing or wrong."
>
> ### Global rules
> One `api.ts` module with typed helpers for every endpoint, base URL constant `https://clawback-theta.vercel.app`. All fetches: `cache: "no-store"`, 15 s timeout (30 s for `/api/wins`), and an error parser for `{ error, code }`. Never hard-code a euro amount, host, date or plan: render from the response. Never call anything not listed in "API contract". Mobile pages must work at 360 to 430 px; the wall at 1280 to 1920 px. All interactive targets at least 48 px. Visible 3 px cyan focus outline. Page titles: "Clawback", "Clawback wall", "Check my plan".

---

## API contract

Base URL: `https://clawback-theta.vercel.app` (all paths absolute below). All bodies JSON, `content-type: application/json`. Errors: HTTP 4xx/5xx with `{ "error": string, "code": "not_found" | "bad_request" | "no_gap" | "creem_error" | "keenable_error" | "signature_invalid" }`. Money is integer EUR cents. Times are ISO-8601. Valid room ids: `demo`, `rehearsal`.

| # | Method and absolute URL | Request | Response | Poll |
|---|---|---|---|---|
| 1 | `GET https://clawback-theta.vercel.app/api/plans?country=FI` (or `DE`) | none | `PlansResponse` | once |
| 2 | `POST https://clawback-theta.vercel.app/api/rooms/{roomId}/join` | `JoinRequest` | `JoinResponse` | no |
| 3 | `POST https://clawback-theta.vercel.app/api/join` (saved prices, REPLAY) | `JoinRequest & { roomId }` | `JoinResponse & { mode: "REPLAY"; refreshedAt: string }` | no |
| 4 | `GET https://clawback-theta.vercel.app/api/rooms/{roomId}/state` | none | `RoomState` | wall: 1 s |
| 5 | `GET https://clawback-theta.vercel.app/api/participants/{id}` | none | `{ participant: Participant; gift: Gift \| null }` | phone: 2 s |
| 6 | `GET https://clawback-theta.vercel.app/api/evidence?planKey={planKey}` | none | `{ planKey; sources: PriceSource[]; refreshedAt }` | once per plan |
| 7 | `POST https://clawback-theta.vercel.app/api/mustkeep` | `{ participantId; mustKeeps: ("eu_data_60gb" \| "no_contract")[] }` | `{ kept: OfferCheck[]; dropped: OfferCheck[] }` | no |
| 8 | `POST https://clawback-theta.vercel.app/api/packs/checkout` | `{ participantId; discountCode? }` | `{ pack: ProofPack; checkoutUrl: string }` | no |
| 9 | `GET https://clawback-theta.vercel.app/api/packs/{packId}` | none | `{ pack: ProofPack }` (`contents` only when paid) | 2 s |
| 10 | `POST https://clawback-theta.vercel.app/api/events` | `{ roomId; participantId; type: "send.clicked" }` | `{ ok: true; event: RoomEvent }` (409 unless the pack is paid) | no |
| 11 | `GET https://clawback-theta.vercel.app/api/wins/{winId}` | none | `{ win: Win }` | on tap |
| 12 | `GET https://clawback-theta.vercel.app/api/payforward/{winId}` | none | `{ payForward: PayForward; creemRedeemCount?: number }` | on tap, 5 s on the wall counter panel |
| 13 | `POST https://clawback-theta.vercel.app/api/wins` (presenter, needs `x-admin-token` when the server sets `ADMIN_TOKEN`) | `{ roomId; planKey; label; text; receivedAt; participantId? }` | `{ win: Win }` | no |
| 14 | `POST https://clawback-theta.vercel.app/api/rooms/{roomId}/reset` (presenter, same header) | none | `{ ok: true; roomId }` | no |
| 15 | `POST https://clawback-theta.vercel.app/api/evidence/live` (optional "check live" button on the wall) | `{ planKey; roomId }` | `{ source: PriceSource; event: RoomEvent }` | no |
| 16 | `GET https://clawback-theta.vercel.app/api/health` (optional status line) | none | `{ ok; mode; checks: { name; ok; ms; detail }[] }` | no |

Not called by the UI: `POST /api/creem/webhook` (CREEM to the server only). There is no endpoint for Clawback Watch; do not invent one.

Notes the UI must follow:
- Join (#2) takes 2 to 4 s because it runs a live Keenable search and fetch; it may fall back to REPLAY and says so in `participant.keenable.mode` and `.text`. Request: either `{ "planKey": "FI:dna:huoleton-plus-5g-400m", "youPayCents": 4099, "label"?: "Anna" }` or `{ "typical": true, "country": "FI" }`. `youPayCents` must be a positive integer up to 100000. `label` is trimmed to 24 characters; blank becomes "Judge N".
- Room state (#4) `events` is newest last, at most 50. `dots[].label` for web dots contains " · " (split it, never render the dot). `?plan={planKey}` pins the ladder plan; `?since={eventId}` trims events (the wall does not need it).
- `POST /api/packs/checkout` returns `checkoutUrl: ""` when the pack is already paid. With `discountCode` it must equal `gift.code` (case-insensitive) or the call fails with 400.
- `PackContents.mailto` is a `mailto:` URL, or the operator's contact page URL when no email is known: use it as the `href` as is.
- **Redirect to CREEM**: after #8, `window.location.href = checkoutUrl` (a `https://www.creem.io/test/checkout/...` page in test mode, test card `4111 1111 1111 1111`, any future expiry, any CVC). **Return from CREEM**: CREEM redirects the browser to `success_url` = `${NEXT_PUBLIC_BASE_URL}/p/{participantId}/pack?pack={packId}`. The server builds this string (`app/api/packs/checkout/route.ts:93`, `lib/creem/pack.ts:13`), so `NEXT_PUBLIC_BASE_URL` on Vercel must be set to the Lovable origin and redeployed, and the Lovable app must serve exactly `/p/:participantId/pack`. The pack turns `paid` through CREEM's signed webhook (`creem.via: "webhook"`) or, if no webhook within about 4 s, the server asks CREEM itself while the phone polls (`creem.via: "poll"`); the UI only polls #9.

### Types (from `contracts/types.ts`, comments stripped, `Operator` omitted)

```ts
type Country = "FI" | "DE";
type OperatorId = "dna" | "elisa" | "telia" | "telekom" | "vodafone" | "o2";
type PlanKey = string; // "FI:dna:huoleton-plus-5g-400m"
type EvidenceMode = "LIVE" | "REPLAY";
type MustKeepId = "eu_data_60gb" | "no_contract";

interface PlanOption { planKey: PlanKey; operatorId: OperatorId; planName: string; country: Country;
  listPriceCents: number | null; typical: boolean }
interface PlansResponse { plans: PlanOption[]; refreshedAt: string; mode: EvidenceMode }

interface PlanTerms { planName: string | null; campaignPriceCents: number | null; campaignMonths: number | null;
  priceAfterCents: number | null; bindingMonths: number | null; euDataGb: number | null; speedMbps: number | null }
interface PriceSource { id: string; planKey: PlanKey; operatorId: OperatorId; host: string; url: string;
  title: string | null; publishedAt: string | null; fetchedAt: string; isOperatorOwn: boolean; terms: PlanTerms;
  verbatim: Partial<Record<keyof PlanTerms, string>>; english?: Partial<Record<keyof PlanTerms, string>>;
  mode: EvidenceMode; latencyMs: number | null; keenableCall: "search" | "fetch" }

interface OfferCheck { sourceId: string; planName: string; operatorId: OperatorId; priceCents: number | null;
  kept: boolean;
  failed: { mustKeep: MustKeepId; clause: string; english?: string; reason?: string;
            quotes?: { host: string; text: string; english?: string }[] } | null }

interface Gap { planKey: PlanKey; youPayCents: number; newCustomerPriceCents: number; monthlyGapCents: number;
  months: number; totalGapCents: number; packPriceCents: number; sourceIds: string[]; proven: boolean; headline: string }
interface KeenableStats { mode: EvidenceMode; searched: number; fetched: number; parsed: number; latencyMs: number;
  cachedAt: string | null; text: string; note?: string; liveSourceIds: string[] }

interface Participant { id: string; roomId: string; label: string; planKey: PlanKey; youPayCents: number;
  typical: boolean; joinedAt: string; gap: Gap; mustKeeps: MustKeepId[]; packId: string | null;
  state: "joined" | "checkout" | "paid" | "won"; keenable?: KeenableStats }

interface JoinRequest { planKey?: PlanKey; youPayCents?: number; typical?: boolean; country?: Country; label?: string }
interface JoinResponse { participant: Participant; gift: Gift | null; keenable?: KeenableStats }
interface Gift { available: boolean; planKey: PlanKey; headline: string; winSummary: string; code: string | null }

type PackStatus = "pending" | "paid" | "refunded";
interface PackContents { sources: PriceSource[]; script: string; scriptLocal?: string; mailto: string; keptOffers: OfferCheck[] }
interface ProofPack { id: string; participantId: string; planKey: PlanKey; priceCents: number; status: PackStatus;
  creem: { checkoutId: string | null; checkoutUrl: string | null; orderId: string | null; discountCode: string | null;
           signatureVerified: boolean; via: "webhook" | "poll" | null; customerId?: string; portalUrl?: string };
  contents: PackContents | null; paidAt: string | null }
interface CheckoutRequest { participantId: string; discountCode?: string }
interface CheckoutResponse { pack: ProofPack; checkoutUrl: string }

interface Win { id: string; roomId: string; planKey: PlanKey; label: string;
  evidence: { kind: "written_offer" | "bill"; text: string; receivedAt: string };
  newPriceCents: number; matchedSourceId: string | null; verified: boolean; fake: boolean;
  payForward: PayForward | null; savedCentsPerMonth: number }
interface PayForward { winId: string; planKey: PlanKey; creemDiscountId: string; code: string; redeemCount: number;
  redeemCountSource: "creem" | "webhook_log"; expiresAt: string }

interface Dot { id: string; kind: "web" | "you" | "win"; priceCents: number; label: string;
  sourceId: string | null; participantId: string | null; winId: string | null }
type EventType = "participant.joined" | "gap.proved" | "mustkeep.applied" | "evidence.live" | "pack.checkout_created"
  | "pack.paid" | "win.verified" | "payforward.minted" | "payforward.redeemed" | "send.clicked";
interface RoomEvent { id: string; at: string; roomId: string; type: EventType; participantId: string | null; text: string;
  keenable?: { call: "search" | "fetch"; host: string; latencyMs: number; mode: EvidenceMode; url: string;
               searched?: number; fetched?: number };
  creem?: { kind: "checkout" | "webhook" | "discount" | "redeem"; id: string; signatureVerified?: boolean; redeemCount?: number };
  amountCents?: number }
interface RoomState { roomId: string; focusPlanKey: PlanKey; plan: PlanOption | null; dots: Dot[];
  participants: Participant[];
  counters: { loyaltyTaxYearCents: number; clawedBackCents: number; paidForwardCount: number };
  events: RoomEvent[]; lastEventId: string | null; serverTime: string }
```

---

## Demo path checklist (the Lovable app must pass all 6)

1. **Join.** Open `/wall/rehearsal` on a big screen (QR visible, counters `€0 a year`, `€0`, `0`, three white web dots, feed "Waiting for the first phone"). On a phone scan the QR to `/join?room=rehearsal`, pick DNA Huoleton Plus 5G 400M, price pre-fills `40,99`, tap **Check my plan**: button shows "Checking dna.fi", then the gap page. Within 1 to 2 s the wall shows a red dot above the white dots, the red gap caption and "Loyalty tax in this room" above `€0`.
2. **Prove.** Gap page headline reads "DNA sells your exact plan to new customers for €34.99" with `€72 over the campaign` in red, at least two source rows with host, date, quote with English gloss and a LIVE or REPLAY chip. Tap a white dot on the wall: the rail swaps to that source's proof, Esc closes it.
3. **Protect.** Toggle **Keep 60 GB EU data** and **No contract**: dropped offers appear at 40% opacity with the clause quoted (for example "EU data 45 GB" with English beside it), and the wall feed line changes.
4. **Pay.** Tap **Buy proof pack for €14.40**: "Opening CREEM checkout", redirect to the CREEM test checkout, pay with `4111 1111 1111 1111`, return to `/p/{id}/pack?pack={packId}`: "Waiting for CREEM to confirm" flips to the paid pack with "CREEM signature verified", the receipt link, the **Send it to DNA now** button (opens the mail app), and the wall feed shows the payment.
5. **Win.** At `/presenter` post the teammate's written offer (room, plan, text, admin token): the wall plays THE CLAW once (red dot to gold with seal, "Clawed back" streams to `€72`), `Proof paid forward` stays `0` and reloading the wall does not replay the claw.
6. **Pass on.** A second phone joins the same plan: the gap page opens with the gold gift hero ("Someone on your plan just won") and **Redeem your proof pack, €0**; redeem through CREEM, land on the pack, tap **Send it to DNA now**: the wall counter reads "Proof paid forward 1" and the feed shows "Judge 2 just asked DNA for €72 back, with proof".

Also verify: wall never blanks when offline (feed says "Lost the room at hh:mm:ss. Retrying every second"); plans fetch failure on `/join` shows the Retry copy; `/wall/nope` shows the unknown-room message; no console CORS errors (see "Before you paste", item 1).

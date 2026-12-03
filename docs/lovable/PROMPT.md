# Clawback: Lovable prompt

Paste everything under the line into Lovable. Before pasting (not part of the prompt): (1) the backend must send CORS headers or Lovable's origin cannot read responses (branch `lovable-cors` has `middleware.ts` for `*.lovable.app`; live `/api/plans` has none today); (2) set `NEXT_PUBLIC_BASE_URL` on Vercel to the Lovable origin and redeploy, so CREEM returns to the Lovable app at `/p/:participantId/pack?pack=:packId`; (3) `POST /api/deals` and `POST /api/participants/:id/offer` are still being built: the UI works once they ship.

---

Build a React + Vite + Tailwind single-page app called **Clawback** with `react-router`. Frontend only: no Supabase, no auth, no keys, no backend functions, no mock data. Every number and string comes from the live JSON API, called with plain `fetch` to absolute URLs built from ONE constant at the top of `src/api.ts`: `const API = "https://clawback-theta.vercel.app"`. Call nothing that is not listed under "API". English only. Finnish appears only inside quoted evidence, always with the English gloss beside it.

## Product
People overpay for things they already own. Clawback reads the shops' and operators' own dated prices with Keenable (live web search and fetch), quotes the exact line it found, shows the gap in euros, and sells a proof pack for 20% of the gap (paid through CREEM, merchant of record). When someone wins a lower price, their win pays the next person's proof forward. Two entries: any product (find the best deal today) and a mobile plan (the proven-gap flow).

## Pages and routes (build all of them now)
- `/` Home: "What are you paying for?" with two big glass cards (Any product, Mobile plan). Reads `?watch=1`.
- `/deals` Any product: search, skeleton, ranked offers, Best deal hero, Keenable line.
- `/join` Mobile plan: pick plan and price (reads `?room=`, default `rehearsal`).
- `/p/:participantId` Gap page: gap, evidence, must-keeps, buy, gift hero. Reads `?watch=1`.
- `/p/:participantId/pack` Proof pack (reads `?pack=`). CREEM returns here after payment: this exact route MUST exist.
- `/gift/:winId` Pay-forward page. The backend has no page for it; build it from `GET /api/wins/{winId}` and `GET /api/payforward/{winId}`: gold heading "A win paid for someone else's proof", the saved amount (`win.savedCentsPerMonth`), `win.evidence.text` quoted, "Proof paid forward: {payForward.redeemCount}", button **Check my own plan** to `/join`.
- `/wall/:roomId` Projector wall (16:9, never scrolls).
- `/presenter` Admin form (unlinked).
Room ids that exist: `demo` (stage), `rehearsal` (public). Any other id gives 404 from the API: show "This room doesn't exist. Rooms are demo and rehearsal."

## Look: premium dark frosted glass
Charcoal dusk backdrop, frosted cards, big radii, one orange accent, orange pill primary buttons. Put these in `:root` and use only them:
```css
:root{
 --ink:#101113; --surface:rgb(255 255 255/.07); --surface-2:rgb(255 255 255/.13); --line:rgb(255 255 255/.13);
 --text:#f7f6f4; --text-2:#c9cbce; --text-3:#9da0a5;
 --you:#ff6b2c;   /* orange: you overpaying, the accent */
 --win:#ffc457;   /* gold: a verified win */
 --scan:#8fdcec;  /* ice cyan: the system at work: live read, loading, focus ring, underline of a quoted number */
 --radius-chip:999px; --radius-control:20px; --radius-sheet:28px; /* wall panels 1.6vw */
 --cta:linear-gradient(180deg,#e4531a,#cf420c);
 --glass:linear-gradient(160deg,rgb(255 255 255/.12),rgb(255 255 255/.045) 55%,rgb(255 255 255/.065));
 --glass-edge:rgb(255 255 255/.15);
 --glass-shadow:inset 0 1px 0 rgb(255 255 255/.14),0 18px 40px rgb(0 0 0/.35);
}
html{background:radial-gradient(70vmax 50vmax at 12% -8%,rgb(150 158 170/.34),transparent 62%),
 radial-gradient(55vmax 40vmax at 104% 78%,rgb(190 84 52/.34),transparent 64%),
 radial-gradient(60vmax 45vmax at 38% 112%,rgb(214 150 96/.16),transparent 62%),
 linear-gradient(180deg,#23262a,#0e0f11 70%);background-attachment:fixed;min-height:100%}
.card{background:var(--glass) rgb(24 26 29/.42);border:1px solid var(--glass-edge);border-radius:var(--radius-sheet);
 box-shadow:var(--glass-shadow);backdrop-filter:blur(22px) saturate(1.2)}   /* wall panels: blur(26px) */
.btn-primary{background:var(--cta);color:#fff;border:1px solid rgb(255 255 255/.16);border-radius:999px;min-height:56px;
 box-shadow:inset 0 1px 0 rgb(255 255 255/.25),0 12px 28px rgb(207 66 12/.35)}
.btn-ghost{background:var(--glass);border:1px solid var(--glass-edge);border-radius:999px;color:var(--text)}
```
Full-width primary buttons (64 px tall) get a round 48 px chip on the left (rgb(255 255 255/.18) with a lucide `ArrowUpRight`) and a faint `>>` on the right. Inputs: glass fill, radius 20, 3 px `--scan` focus ring. Fonts: Atkinson Hyperlegible Next for words (400, 500), Martian Mono for euro amounts and machine ids (tabular). Icons: lucide-react 16 px stroke 1.5. No emoji, no uppercase tracked labels, no hover scale, no pulsing dots. Errors are plain `--text` sentences that say what to do. Respect `prefers-reduced-motion`. Money is integer EUR cents: `3499` shows `€34.99`; whole euros on big totals (`€72`). Dates `3 Dec 2026`. Mobile pages 390 px, one column, 16 px margins, targets at least 48 px. Page titles: "Clawback", "Clawback wall", "Check my plan".

### Honesty chip (everywhere a price is shown)
Each source and offer carries a chip: `REPLAY 12:05` (neutral glass, from the cache time) or `LIVE 1.8 s` (`--scan`). Never show a cached price without it. A win with `fake: true` shows a chip `FAKE` and the line "Demo offer, not from a real operator".

## Screen: Home `/`
Wordmark `Clawback`. H1 "What are you paying for?" Sub: "We read the shops' own prices and quote the exact line. If you overpay, you get proof." Two glass cards, stacked on mobile: **Any product** ("Search a product and see who sells it cheapest today") to `/deals`; **Mobile plan** ("Check if new customers pay less for your plan") to `/join?room=rehearsal`. Small links: **Open the wall** to `/wall/rehearsal`, "Source on GitHub" `https://github.com/CriticalRegion/Clawback`. Small print "CREEM test mode: card 4111 1111 1111 1111". If `?watch=1`: banner "Clawback Watch is on. CREEM confirmed your subscription (test mode)."

## Screen: Any product `/deals`
Input "Product" (placeholder "Sony WH-1000XM5, iPhone 16 128 GB, Dyson V15") and optional "What you paid" (euro field, accepts `249,00` and `249.00`, converted to cents, `inputmode="decimal"`). Primary button **Find the best price**. `POST /api/deals` body `{ query, priceCents? }` (omit `priceCents` when empty). Response:
`{ query, offers: [{ shop, title, url, priceCents, wasCents?, discountPct?, quote, readAt, mode: "LIVE"|"REPLAY" }], best: { index, why }, keenable: { searched, fetched, latencyMs } }`.
- Loading (can take 5 to 15 s): 3 glass skeleton cards with a shimmer (static under reduced motion); the button reads "Reading shop pages" with a 2 px `--scan` bar moving under it.
- **Best deal hero** first: `offers[best.index]` in a big card with a gold left rule, label "Best deal", shop, price large in mono, `best.why` as the sentence beneath, and if `priceCents` was entered the difference ("€30.00 less than you paid" in orange, or "You paid the best price we found"). Under it the **Clawback Watch** button (see Watch).
- Then ALL offers ranked by `priceCents` ascending as glass cards: shop, `title` (2 lines max), price in mono, `wasCents` struck through with a pill badge `-{discountPct}%` when present, the `quote` as a quoted line with the price underlined in `--scan` (show it verbatim; never invent a translation), "Read 3 Dec 2026, 12:05" from `readAt`, the LIVE/REPLAY chip, and an `ExternalLink` to `url` (new tab).
- Footer line: "Keenable: {searched} pages searched, {fetched} fetched, {latencyMs/1000, 1 decimal} s".
- Empty (`offers` empty): "We found no shop that shows a price for this. Try the exact model name." Error: "The search didn't finish. Try again." with **Try again**. Query under 2 characters: inline "Type a product name."

## Screen: Mobile plan `/join`
H1 "Do new customers pay less for your plan?" Sub "Pick your plan and what you pay. We check the operator's own page." Load `GET /api/plans?country=FI` and `?country=DE`, grouped under "Finland" and "Germany". Radio rows 56 px: operator in secondary text (`operatorId` dna, elisa, telia, telekom, vodafone, o2 shown as DNA, Elisa, Telia, Telekom, Vodafone, O2) then `planName`; a non-null `listPriceCents` pre-fills the price. Field "You pay a month": 32 px mono, `40,99` or `40.99`, to integer cents. Primary **Check my plan**. Text button "I'm not on a Finnish plan: be a typical DNA customer" sends `{ typical: true, country: "FI" }`.
- Submit `POST /api/rooms/{room}/join` (2 to 4 s): button "Checking dna.fi" with the `--scan` bar. Success: go to `/p/{participant.id}`.
- States: plans loading "Loading plans"; plans error: "The plan list didn't load. Retry, or check as a typical DNA customer." + **Retry**. Join error: "We couldn't read DNA's prices just now. Try again, or use the saved prices." + **Try again** and **Use saved prices** (`POST /api/join`, same body plus `roomId`). Invalid price: "Enter what you pay a month, for example 40,99."

## Screen: Gap page `/p/:participantId`
Poll `GET /api/participants/{id}` every 2 s (and at once). Top to bottom:
1. Plan name. If `gift.available` and `participant.packId === null`, the **Gift hero** goes first (below).
2. **Gap hero**: `gap.headline` as the sentence; `gap.newCustomerPriceCents` (white, 64 px mono) "today. You pay" `gap.youPayCents` (`--you`); `gap.totalGapCents` (`--you`, 64 px) "over the campaign"; "€6.00 a month for 12 months" from `monthlyGapCents`, `months`.
3. **Where this comes from**: glass block of rows from `GET /api/evidence?planKey={participant.planKey}` filtered to `gap.sourceIds`, operator's own first (`isOperatorOwn`: "DNA's own price page"). Row: host, `publishedAt` as `3 Dec 2026` (or "date not stated"), the `verbatim.campaignPriceCents` quote with the number underlined `--scan`, `english.campaignPriceCents` beneath, honesty chip (`mode`, `latencyMs`, `fetchedAt`). Tap opens `url`. Under it `participant.keenable.text` (e.g. "Keenable: 6 pages searched, 3 fetched, 2.1 s") and `keenable.note`.
4. **Must keep** toggle pills (off glass, on orange fill): `eu_data_60gb` "Keep 60 GB EU data", `no_contract` "No contract". Each change `POST /api/mustkeep`. Dropped offers at 40% opacity, price struck, `failed.clause` quoted with `failed.english` beneath; kept at full opacity. States: "Checking 2 offers"; error "Couldn't check the offers. Your gap still stands."; none dropped "Every cheaper offer keeps what you need."
5. **Your proof pack**: "20% of the €72 gap. Money back if DNA offers you nothing lower within 30 days." Primary **Buy proof pack for €14.40** (from `gap.packPriceCents`); tertiary "Paid with CREEM. Test card 4111 1111 1111 1111." Click `POST /api/packs/checkout` `{ participantId }`; label "Opening CREEM checkout"; then `window.location.href = checkoutUrl` (same tab). `checkoutUrl === ""` means already paid: go to `/p/{id}/pack?pack={pack.id}`. Error: "CREEM checkout didn't open. Tap Buy proof pack again."
- If `packId` is set and `state` is `checkout`, `paid` or `won`: link **Open your proof pack** to `/p/{id}/pack?pack={packId}` instead of the buy button.
- `gap.proven === false`: "Only one site shows this price. We need two that agree before we sell you proof." no buy button. `monthlyGapCents === 0`: "DNA sells your plan to new customers for the same price you pay. Nothing to claw back on this plan." no buy button.
- If `?watch=1`: banner "Clawback Watch is on (CREEM test mode)."

### Gift hero (when `gift.available`)
"Someone on your plan just won" / saved amount in gold mono (parse from `gift.headline`) / "Here's what they sent" / `gift.winSummary` verbatim in a glass block with a 4 px gold left rule / "Their win paid for your proof." / primary **Redeem your proof pack, €0**, tertiary "Single-use, from their win". Click `POST /api/packs/checkout` `{ participantId, discountCode: gift.code }`, label "Redeeming with CREEM", follow `checkoutUrl` like a purchase. Error (400): "That gift was already used. Your proof pack is €14.40." and show the normal buy button.

## Screen: Proof pack `/p/:participantId/pack?pack=:packId`
If `?pack=` is missing use `participant.packId` from `GET /api/participants/{id}`. Poll `GET /api/packs/{packId}` every 2 s until `pack.status` is `paid` or `refunded`, then every 10 s.
- **Confirming** (`pending`): "Waiting for CREEM to confirm €14.40", `--scan` bar, "This page opens your pack the moment the payment lands." Ghost button **Open checkout again** (`pack.creem.checkoutUrl`). After 60 s: "CREEM hasn't confirmed the payment yet. If you paid, it lands here within a minute." with **Check again** and **Open checkout again**.
- **Paid** (`contents` not null): "Your proof pack", plan name, "Paid €14.40. CREEM signature verified." with a `--scan` check when `creem.signatureVerified`, else "Paid €14.40." (`priceCents` 0: "Paid €0 with a gift from a win."). Link **CREEM receipt** to `creem.portalUrl` (hidden when absent). Biggest element, a 72 px primary button **Send it to DNA now** (operator from the planKey's second segment) with `href = contents.mailto` and on click `POST /api/events` `{ roomId: participant.roomId, participantId, type: "send.clicked" }`, then "Your email app has the message. Press send there." Under it "Opens your email to {address}". Then "The message": `contents.script` in a glass block, `contents.scriptLocal` behind a toggle "Show Finnish version", ghost **Copy message**. Then "The proof": `contents.sources` (own first) as host, date, quote with English gloss, `ExternalLink` to `url`. Then "Kept offer": `contents.keptOffers` with `kept: true` as plan name and price.
- **Refunded**: "Refunded: €14.40 back to your card." **Load error or 404**: "This pack didn't load. Open the link from your CREEM receipt."

### On the paid pack: "I got an offer"
Below the proof (paid or won only). Heading "Did the operator answer?" Textarea "Paste their written offer" (up to 4000 characters), checkbox "This is a demo offer" (sends `demo: true`), primary **Send my offer to Claude**. Call `POST /api/participants/{participantId}/offer` with `{ text, demo? }`: no admin token, no special header. Claude reads the text and it can take up to 30 s: button "Claude is reading the offer" with the `--scan` bar. The response is the same as `POST /api/wins`: `{ win: Win }`. Show the result in a glass block:
- `win.verified` true: gold heading "Verified win: {savedCentsPerMonth} a month back" (e.g. `€6.00 a month back`), "New price {newPriceCents}", the offer text quoted, "Matches {host}" from `win.matchedSourceId`, and "Your win pays the next person's proof forward" with a link to `/gift/{win.id}` when `win.payForward` is present.
- `win.verified` false: "Claude couldn't confirm a lower price in this offer. Nothing was claimed." plus the quoted text.
- `win.fake` true: always the chip `FAKE` and the line "Demo offer, not from a real operator".
- Errors: 400 "Paste the offer text first." Anything else: "The offer didn't go through. Try again."

### Pay it forward and Clawback Watch (bottom of the pack screen)
When `participant.state` is `won`: gold-ruled block "Your win paid for someone else's proof" with the saved figure and "Proof paid forward: {payForward.redeemCount}" from `GET /api/payforward/{winId}` (`winId` from the offer result, or from `GET /api/rooms/{room}/state` `dots` where `kind` is `win` and `participantId` matches).
**Clawback Watch** (on the paid pack and under the Best deal hero): primary pill **Watch this price, €2.99/month with CREEM**. Click `POST /api/watch/checkout` body `{ roomId, participantId?, planKey? }` (on a pack: `participant.roomId`, `participant.id`, `participant.planKey`; on `/deals`: `{ roomId: "rehearsal" }`), response `{ checkoutUrl }`; label "Opening CREEM checkout", then `window.location.href = checkoutUrl`. CREEM returns to `/p/{participantId}?watch=1` (or `/?watch=1`). Under the button, small tertiary line: "Demo: the monthly re-check is simulated; the CREEM subscription is real (test mode)". Error: "CREEM checkout didn't open. Try again."

## Screen: Wall `/wall/:roomId`
Poll `GET /api/rooms/{roomId}/state` every 1 s with `setTimeout` after each response (no overlap); keep the last good state on screen.
- **Counters (top 22%)**: three bare figures: "Loyalty tax in this room" `counters.loyaltyTaxYearCents` as `€144` + small " a year" (`--you`, 128 px at 1920); "Clawed back" `counters.clawedBackCents` (`--win`, `€0` until a win); "Proof paid forward" `counters.paidForwardCount` (white, 80 px). Labels 32 px `--text-2`.
- **Price ladder (left 64%, 66% height)**: SVG, y = EUR per month, at least €6 range plus 35% headroom, ticks on whole euros (1/2/5 steps, at most 6) in mono. One dot per `dots[]`, columns in array order. `web`: hollow white ring r 14 stroke 4, label below in two lines (split `label` at " · ", never render the middle dot). `you`: solid `--you` disc r 18, label below, price callout right in orange mono. `win`: solid `--win` disc r 18 with a seal ring r 28 stroke 3. For the newest `you` dot draw a 4 px orange line down to a dashed rung at the cheapest web price, captions "€6.00 a month" and "€72 over 12 months" (from `participants[].gap`).
- **Right rail (36%)**: wordmark, `plan.planName` (44 px) with "€/month, sold today", a QR (`qrcode.react` `QRCodeSVG`, dark modules on a light tile, at least 240 px) to `${window.location.origin}/join?room=${roomId}`, "Scan to join". Clicking a dot swaps the rail for its proof (150 ms fade; outside click or Esc closes; 3 px `--scan` ring on the dot). Web dot: host, chip, date, `verbatim` quotes with the price underlined and `english` beneath (from `GET /api/evidence?planKey=` via `dot.sourceId`). You dot: "Judge 1 pays €40.99. DNA sells it for €34.99.", "€72 over 12 months", "Proof pack paid, signature verified" (`state` paid or won) or "No proof pack yet". Win dot: gold heading "Verified win: €6.00 a month back", the offer text, "Matches dna.fi", `FAKE` chip when `win.fake`, "Webhook signature verified" when the pack has `creem.signatureVerified` (`GET /api/wins/{winId}`, `GET /api/payforward/{winId}`).
- **Feed (bottom 8%)**: newest `events[events.length-1].text` with a static 12 px `--scan` disc and `hh:mm:ss`; last 4 stacked if room.
- **THE CLAW (3.4 s, once)**: on a new `win.verified` event (store the handled id in `sessionStorage` per room; never replay on reload) draw a `--scan` line-art claw (stroke 4, no fill) that descends 700 ms to the orange dot, closes 250 ms, carries it down to the win price over 1.2 s with "Clawed back" counting in sync, turns the dot gold and scales the seal ring in 250 ms, retracts 800 ms. Reduced motion: jump to the end.
- **States**: loading: axis frame, QR, no figures, feed "Connecting to room {roomId}". Empty: "€0 a year", "€0", "0", "Scan the code. Your price lands here.", feed "Waiting for the first phone". `plan: null`: "The ladder shows the first person's plan. Scan to start." After 3 failed polls: keep state, the disc turns grey, feed "Lost the room at 18:21:04. Retrying every second". HTTP 404: the unknown-room copy.

## Screen: Presenter `/presenter`
Plain glass form: room (`demo` or `rehearsal`), plan (from `GET /api/plans`), label (default "Teammate (written offer)"), textarea for the written offer (4000 characters), optional `participantId`, "Admin token" password input kept only in `sessionStorage`. **Post the win** = `POST /api/wins` with header `x-admin-token`; show verified or not, `win.newPriceCents`, `FAKE` chip, `payForward.code`. **Reset room** = `POST /api/rooms/{room}/reset` with the same header behind a confirm "Wipe room demo?". 401: "The admin token is missing or wrong."

## API
Every URL is `${API}` plus the path. JSON bodies with `content-type: application/json`. Errors are 4xx/5xx `{ error, code }`, `code` one of `not_found`, `bad_request`, `no_gap`, `creem_error`, `keenable_error`, `signature_invalid`. All fetches `cache: "no-store"`, 15 s timeout (30 s for `/api/wins`, `/api/deals`, `/api/participants/:id/offer`), plus an error parser. Never hard-code a euro amount, host, date or plan.

| Method and path | Request | Response |
|---|---|---|
| POST `/api/deals` | `{ query: string; priceCents?: number }` | `{ query; offers: Offer[]; best: { index; why }; keenable: { searched; fetched; latencyMs } }` |
| GET `/api/plans?country=FI` or `DE` | none | `PlansResponse` |
| POST `/api/rooms/{roomId}/join` | `JoinRequest` | `JoinResponse` |
| POST `/api/join` (saved prices) | `JoinRequest & { roomId }` | `JoinResponse & { mode: "REPLAY"; refreshedAt }` |
| GET `/api/rooms/{roomId}/state` | none | `RoomState` |
| GET `/api/participants/{id}` | none | `{ participant: Participant; gift: Gift \| null }` |
| GET `/api/evidence?planKey={planKey}` | none | `{ planKey; sources: PriceSource[]; refreshedAt }` |
| POST `/api/mustkeep` | `{ participantId; mustKeeps: ("eu_data_60gb"\|"no_contract")[] }` | `{ kept: OfferCheck[]; dropped: OfferCheck[] }` |
| POST `/api/packs/checkout` | `{ participantId; discountCode? }` | `{ pack: ProofPack; checkoutUrl: string }` |
| GET `/api/packs/{packId}` | none | `{ pack: ProofPack }` (`contents` only when paid) |
| POST `/api/events` | `{ roomId; participantId; type: "send.clicked" }` | `{ ok: true; event: RoomEvent }` (409 unless paid) |
| POST `/api/participants/{id}/offer` | `{ text: string; demo?: boolean }` | `{ win: Win }` (same as `POST /api/wins`; 200 also when not verified) |
| POST `/api/watch/checkout` | `{ roomId; participantId?; planKey? }` | `{ checkoutUrl: string }` |
| GET `/api/wins/{winId}` | none | `{ win: Win }` |
| GET `/api/payforward/{winId}` | none | `{ payForward: PayForward; creemRedeemCount?: number }` |
| POST `/api/wins` (header `x-admin-token`) | `{ roomId; planKey; label; text; receivedAt; participantId? }` | `{ win: Win }` |
| POST `/api/rooms/{roomId}/reset` (header `x-admin-token`) | none | `{ ok: true; roomId }` |

Notes: join `youPayCents` is a positive integer up to 100000, `label` is trimmed to 24 chars. `checkoutUrl: ""` means the pack is already paid; `discountCode` must equal `gift.code`. `contents.mailto` is a `mailto:` URL (or a contact page URL): use it as the `href` as is. CREEM checkout pages are `https://www.creem.io/test/checkout/...`; after paying, CREEM redirects to `/p/{participantId}/pack?pack={packId}` on this app's origin. Room `events` are newest last; `dots[].label` for web dots contains " · ". The CREEM webhook is server-only; never call it.

## Types
```ts
type Country="FI"|"DE"; type OperatorId="dna"|"elisa"|"telia"|"telekom"|"vodafone"|"o2";
type EvidenceMode="LIVE"|"REPLAY"; type MustKeepId="eu_data_60gb"|"no_contract";
interface Offer{shop:string;title:string;url:string;priceCents:number;wasCents?:number;discountPct?:number;quote:string;readAt:string;mode:EvidenceMode}
interface PlanOption{planKey:string;operatorId:OperatorId;planName:string;country:Country;listPriceCents:number|null;typical:boolean}
interface PlansResponse{plans:PlanOption[];refreshedAt:string;mode:EvidenceMode}
interface PlanTerms{planName:string|null;campaignPriceCents:number|null;campaignMonths:number|null;priceAfterCents:number|null;bindingMonths:number|null;euDataGb:number|null;speedMbps:number|null}
interface PriceSource{id:string;planKey:string;operatorId:OperatorId;host:string;url:string;title:string|null;publishedAt:string|null;fetchedAt:string;isOperatorOwn:boolean;terms:PlanTerms;verbatim:Partial<Record<keyof PlanTerms,string>>;english?:Partial<Record<keyof PlanTerms,string>>;mode:EvidenceMode;latencyMs:number|null;keenableCall:"search"|"fetch"}
interface OfferCheck{sourceId:string;planName:string;operatorId:OperatorId;priceCents:number|null;kept:boolean;failed:{mustKeep:MustKeepId;clause:string;english?:string;reason?:string;quotes?:{host:string;text:string;english?:string}[]}|null}
interface Gap{planKey:string;youPayCents:number;newCustomerPriceCents:number;monthlyGapCents:number;months:number;totalGapCents:number;packPriceCents:number;sourceIds:string[];proven:boolean;headline:string}
interface KeenableStats{mode:EvidenceMode;searched:number;fetched:number;parsed:number;latencyMs:number;cachedAt:string|null;text:string;note?:string;liveSourceIds:string[]}
interface Participant{id:string;roomId:string;label:string;planKey:string;youPayCents:number;typical:boolean;joinedAt:string;gap:Gap;mustKeeps:MustKeepId[];packId:string|null;state:"joined"|"checkout"|"paid"|"won";keenable?:KeenableStats}
interface JoinRequest{planKey?:string;youPayCents?:number;typical?:boolean;country?:Country;label?:string}
interface JoinResponse{participant:Participant;gift:Gift|null;keenable?:KeenableStats}
interface Gift{available:boolean;planKey:string;headline:string;winSummary:string;code:string|null}
interface PackContents{sources:PriceSource[];script:string;scriptLocal?:string;mailto:string;keptOffers:OfferCheck[]}
interface ProofPack{id:string;participantId:string;planKey:string;priceCents:number;status:"pending"|"paid"|"refunded";creem:{checkoutId:string|null;checkoutUrl:string|null;orderId:string|null;discountCode:string|null;signatureVerified:boolean;via:"webhook"|"poll"|null;customerId?:string;portalUrl?:string};contents:PackContents|null;paidAt:string|null}
interface Win{id:string;roomId:string;planKey:string;label:string;evidence:{kind:"written_offer"|"bill";text:string;receivedAt:string};newPriceCents:number;matchedSourceId:string|null;verified:boolean;fake:boolean;payForward:PayForward|null;savedCentsPerMonth:number}
interface PayForward{winId:string;planKey:string;creemDiscountId:string;code:string;redeemCount:number;redeemCountSource:"creem"|"webhook_log";expiresAt:string}
interface Dot{id:string;kind:"web"|"you"|"win";priceCents:number;label:string;sourceId:string|null;participantId:string|null;winId:string|null}
interface RoomEvent{id:string;at:string;roomId:string;type:string;participantId:string|null;text:string;amountCents?:number} // type "win.verified" triggers THE CLAW
interface RoomState{roomId:string;focusPlanKey:string;plan:PlanOption|null;dots:Dot[];participants:Participant[];counters:{loyaltyTaxYearCents:number;clawedBackCents:number;paidForwardCount:number};events:RoomEvent[];lastEventId:string|null;serverTime:string}
```

## Acceptance (the app must pass these)
1. `/deals`: type a product, see the skeleton, then ranked cards, a Best deal hero with its reason and "Keenable: N pages searched, M fetched, x s".
2. `/join?room=rehearsal`: pick DNA Huoleton Plus 5G 400M (price pre-fills `40,99`), **Check my plan**, land on the gap page with at least two evidence rows and LIVE or REPLAY chips; `/wall/rehearsal` shows the orange dot within 2 s.
3. Toggle both must-keeps: dropped offers appear dimmed with the quoted clause.
4. **Buy proof pack** redirects to CREEM; pay with `4111 1111 1111 1111`; return to `/p/{id}/pack?pack={packId}`; "Waiting for CREEM" flips to the paid pack; **Send it to DNA now** opens the mail app.
5. Paste an offer under "Did the operator answer?": the Claude read shows verified, the new price and the FAKE label for a demo offer; the wall plays THE CLAW once.
6. **Watch this price, €2.99/month with CREEM** opens CREEM and returns with `?watch=1`.
7. A second phone on the same plan sees the gold gift hero and redeems it for €0.

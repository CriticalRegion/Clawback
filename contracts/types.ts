// Clawback shared contract: domain types. Owner: @csanjiv (orchestrator). Change only via `hk decide`.
// Everyone codes against these. Fixtures for every demo step live in contracts/fixtures/.
//
// Rules that hold everywhere:
// - Money is integer EUR cents (`3499` = €34.99). Never floats for money.
// - Times are ISO-8601 strings with offset (`2026-12-03T12:05:00+02:00`).
// - A number shown to a judge must come from a PriceSource whose `verbatim` contains it. Null → render "not stated".
// - Anything simulated is labelled: `mode: "REPLAY"` (cached evidence) or `fake: true` (scripted stand-in), and the UI shows it.

export type Country = "FI" | "DE";
export type OperatorId = "dna" | "elisa" | "telia" | "telekom" | "vodafone" | "o2";

/** `${country}:${operator}:${plan-slug}`, e.g. "FI:dna:huoleton-plus-5g-400m". Stable id used across every API. */
export type PlanKey = string;

export interface Operator {
  id: OperatorId;
  name: string;            // "DNA"
  country: Country;
  contactEmail: string | null; // used for the "Send it to DNA now" mailto; null → use contactUrl
  contactUrl: string;      // operator's own contact/chat page
}

/** One plan option in the phone's picker (from the Keenable cache). */
export interface PlanOption {
  planKey: PlanKey;
  operatorId: OperatorId;
  planName: string;        // exactly as the operator writes it: "Huoleton Plus 5G 400M"
  country: Country;
  listPriceCents: number | null; // what an existing customer typically pays (the "typical customer" value)
  typical: boolean;        // true for the plan loaded by "be a typical DNA customer" (one per country)
}

/** Fields read by Keenable Fetch with `content.schema`. Every field may be null ("not stated"). */
export interface PlanTerms {
  planName: string | null;
  campaignPriceCents: number | null;  // new-customer price
  campaignMonths: number | null;      // how long the campaign price lasts
  priceAfterCents: number | null;     // price after the campaign (= list price)
  bindingMonths: number | null;       // 0 = no contract ("ei määräaikaa"); 12 = "Määräaika 12 kk"
  euDataGb: number | null;            // EU/EEA roaming data allowance
  speedMbps: number | null;
}

export type EvidenceMode = "LIVE" | "REPLAY";

/** One dated web price for a plan: a white dot on the wall. Produced only by lib/evidence (Keenable). */
export interface PriceSource {
  id: string;              // "src_…"
  planKey: PlanKey;        // the plan this page prices (same operator + same plan name)
  operatorId: OperatorId;
  host: string;            // "teleoperaattori.fi" (must be on the allowlist)
  url: string;
  title: string | null;
  publishedAt: string | null;   // from Keenable search; null → "date not stated"
  fetchedAt: string;            // when we read it
  isOperatorOwn: boolean;       // the operator's own page/PDF: always listed first
  terms: PlanTerms;
  /** Exact substrings from the page that contain each number we show. Field → quote. */
  verbatim: Partial<Record<keyof PlanTerms, string>>;
  /** English gloss of each `verbatim` quote (same keys). Show it under the quote; the quote stays the proof. */
  english?: Partial<Record<keyof PlanTerms, string>>;
  mode: EvidenceMode;
  latencyMs: number | null;     // Keenable call latency when mode = LIVE (or the latency recorded when cached)
  keenableCall: "search" | "fetch";
}

export type MustKeepId = "eu_data_60gb" | "no_contract";

export interface MustKeep {
  id: MustKeepId;
  label: string;           // "Keep 60 GB EU data", "No contract"
}

/** Result of applying must-keeps to the candidate offers for a plan. */
export interface OfferCheck {
  sourceId: string;        // PriceSource.id
  planName: string;        // the offer's own plan name (may differ from yours: e.g. "Huoleton Plus 20M")
  operatorId: OperatorId;
  priceCents: number | null;
  kept: boolean;
  /** When kept = false: which must-keep it broke and the clause quoted verbatim from the page. */
  failed: {
    mustKeep: MustKeepId;
    clause: string;
    /** English gloss of `clause` (quotes glossed, hosts kept). */
    english?: string;
    /** Plain-English why, e.g. "Only 50 GB EU data" (optional: UI falls back to clause). */
    reason?: string;
    /** Verbatim page quotes behind the reason (several when pages disagree; none when not stated); english = gloss of text. */
    quotes?: { host: string; text: string; english?: string }[];
  } | null;
}

/** The proven gap for one participant. Computed only by lib/evidence `computeGap`. */
export interface Gap {
  planKey: PlanKey;
  youPayCents: number;
  newCustomerPriceCents: number;
  monthlyGapCents: number;      // youPay - newCustomerPrice (≥ 0; 0 → "no gap found")
  months: number;               // campaign term
  totalGapCents: number;        // monthlyGap * months
  packPriceCents: number;       // max(100, min(2900, round(totalGap * 0.20))): CREEM minimum €1, never more than €29
  sourceIds: string[];          // ≥ 2 allowlisted hosts, operator's own first
  proven: boolean;              // false if < 2 hosts agree or numbers not verbatim
  headline: string;             // "DNA sells your exact plan to new customers for €6.00 less a month today"
}

/** What Keenable did for one join: a live search + fetch for the picked plan, or the cache when that failed. */
export interface KeenableStats {
  mode: EvidenceMode;        // LIVE only when the gap's price was read by this join's own fetch; else REPLAY (cache)
  searched: number;          // pages Keenable search returned for the plan
  fetched: number;           // pages Keenable fetch read live (max_age_hours 0)
  parsed: number;            // fetched pages where the plan's terms were read and every quote checked
  latencyMs: number;         // the live part (search and fetch run in parallel)
  cachedAt: string | null;   // REPLAY: when the cache was built (show "REPLAY hh:mm"); null when LIVE
  text: string;              // "Keenable: 6 pages searched, 3 fetched, 2.1 s" | "Keenable too slow: cached proof (REPLAY 10:51)"
  note?: string;             // e.g. "Live page says €35.99, cache said €34.99: showing the live price"
  liveSourceIds: string[];   // PriceSource ids re-read live in this join
}

export interface Participant {
  id: string;              // "p_…"
  roomId: string;          // "demo" on stage; "rehearsal" for tests (never the demo room)
  label: string;           // "Judge 1" (auto) or a typed first name
  planKey: PlanKey;
  youPayCents: number;
  typical: boolean;        // joined via "be a typical customer"
  joinedAt: string;
  gap: Gap;
  mustKeeps: MustKeepId[];
  packId: string | null;
  state: "joined" | "checkout" | "paid" | "won";
  keenable?: KeenableStats; // set by the join (absent on participants stored before keenable-live)
}

export type PackStatus = "pending" | "paid" | "refunded";

/** The proof pack the participant buys. Contents are only returned when status = "paid". */
export interface ProofPack {
  id: string;              // "pack_…"
  participantId: string;
  planKey: PlanKey;
  priceCents: number;      // gap.packPriceCents, or 0 when a pay-forward code was redeemed
  status: PackStatus;
  creem: {
    checkoutId: string | null;
    checkoutUrl: string | null;
    orderId: string | null;
    productId?: string;            // CREEM "prod_…" created for this pack's price (absent: shared product + price override)
    discountCode: string | null;   // pay-forward code used, if any
    signatureVerified: boolean;    // webhook signature checked (show-your-work overlay)
    via: "webhook" | "poll" | null;
    customerId?: string;           // CREEM "cust_…" from the paid checkout
    portalUrl?: string;            // CREEM customer portal link (receipt/invoice); omitted when CREEM did not give one
  };
  contents: PackContents | null;
  paidAt: string | null;
}

export interface PackContents {
  sources: PriceSource[];  // operator's own first
  script: string;          // the message to send, filled with plan, prices, dates, links
  scriptLocal?: string;    // the same message in the operator's language (Finnish for FI plans); absent → only English
  mailto: string;          // "mailto:…?subject=…&body=…" (or contactUrl when no email)
  keptOffers: OfferCheck[];
}

/** A verified saving: a gold dot. Minting the pay-forward happens when verified. */
export interface Win {
  id: string;              // "win_…"
  roomId: string;
  planKey: PlanKey;
  label: string;           // "Teammate (written offer, 09:41)"
  evidence: {
    kind: "written_offer" | "bill";
    text: string;          // what Claude read (blur names before upload)
    receivedAt: string;
  };
  newPriceCents: number;   // read by Claude, then compared in code
  matchedSourceId: string | null; // the PriceSource it matches; null → not verified
  verified: boolean;
  fake: boolean;           // true when Claude was unavailable and a scripted parse was used
  payForward: PayForward | null;
  savedCentsPerMonth: number;
}

/** A 100%-off single-use proof pack minted from a win, for the next person on the same plan. */
export interface PayForward {
  winId: string;
  planKey: PlanKey;
  creemDiscountId: string; // "dis_…"
  code: string;            // the redeemable code
  redeemCount: number;     // read back from CREEM GET /v1/discounts/{id}; fallback: our webhook log
  redeemCountSource: "creem" | "webhook_log";
  expiresAt: string;
}

/** What the next person's phone shows (the gift screen). */
export interface Gift {
  available: boolean;
  planKey: PlanKey;
  headline: string;        // "Someone on your plan just won €6/month. Their win paid for your proof."
  winSummary: string;      // the message they sent + the operator's reply, names blurred
  code: string | null;     // pass to POST /api/packs/checkout as discountCode
}

/** A dot on the wall's price ladder. */
export interface Dot {
  id: string;
  kind: "web" | "you" | "win";   // white | red | gold
  priceCents: number;
  label: string;           // host + date for web; participant label for you/win
  sourceId: string | null; // for tap → show your work
  participantId: string | null;
  winId: string | null;
}

export type EventType =
  | "participant.joined"
  | "gap.proved"
  | "mustkeep.applied"
  | "evidence.live"         // one live Keenable call on stage (latency shown)
  | "pack.checkout_created"
  | "pack.paid"
  | "win.verified"          // triggers THE CLAW on the wall
  | "payforward.minted"
  | "payforward.redeemed"
  | "send.clicked"          // "Judge 2 just asked DNA for €72 back, with proof"
  | "watch.subscribed"      // Clawback Watch (CREEM subscription) started / paid
  | "watch.canceled";       // Clawback Watch canceled

/** Everything the wall's "show your work" overlay needs comes from events. */
export interface RoomEvent {
  id: string;              // "ev_…", monotonic per room (sortable)
  at: string;
  roomId: string;
  type: EventType;
  participantId: string | null;
  text: string;            // one human line for the feed
  keenable?: {
    call: "search" | "fetch"; host: string; latencyMs: number; mode: EvidenceMode; url: string;
    searched?: number; fetched?: number; // a join's live check: pages searched / fetched
  };
  creem?: { kind: "checkout" | "webhook" | "discount" | "redeem"; id: string; signatureVerified?: boolean; redeemCount?: number };
  amountCents?: number;
}

/** The wall polls this every 1 s. */
export interface RoomState {
  roomId: string;
  focusPlanKey: PlanKey;   // the plan the ladder shows (the first joiner's, or set by ?plan=)
  plan: PlanOption | null;
  dots: Dot[];
  participants: Participant[];
  counters: {
    loyaltyTaxYearCents: number; // Σ participants' monthlyGap × 12 ("Loyalty tax in this room: €X/year")
    clawedBackCents: number;     // Σ verified wins' savedCentsPerMonth × campaign months
    paidForwardCount: number;    // Σ redeemCount over pay-forwards ("Proof paid forward: 0 → 1")
  };
  events: RoomEvent[];     // newest last, at most 50
  lastEventId: string | null;
  serverTime: string;
}

// ───────────────────────── Deals (POST /api/deals): any product, best price across FI/EU shops ─────────────────────────

export interface DealsRequest {
  query: string;          // "Dyson V15", "iPhone 15 128GB"
  priceCents?: number;    // what the user paid / was quoted, to say how much the best offer beats it
}

export interface DealOffer {
  shop: string;           // host, e.g. "verkkokauppa.com"
  title: string;
  url: string;
  priceCents: number;
  wasCents?: number;      // the page's own "regular price" / struck-through price
  discountPct?: number;   // round((was - price) / was × 100)
  quote: string;          // the price text exactly as it appears on the page read (verbatim substring)
  readAt: string;         // ISO: when that page text was read (this request for LIVE; earlier for REPLAY)
  mode: EvidenceMode;     // LIVE only when read by this request's own Keenable fetch
}

export interface DealsResponse {
  query: string;
  offers: DealOffer[];    // cheapest first
  best: { index: number; why: string } | null; // index into offers; null when no offer was read
  keenable: { searched: number; fetched: number; latencyMs: number };
}

// Clawback shared contract: HTTP routes and module boundaries. Owner: @csanjiv. Change only via `hk decide`.
// Every route returns JSON. Errors: HTTP 4xx/5xx with `{ error: string, code: ErrorCode }`.
// Until a route is real, its handler returns the matching file from contracts/fixtures/ (t0-scaffold sets this up),
// so phone and wall can be built before the backend exists.

import type {
  Gap, Gift, KeenableStats, MustKeepId, OfferCheck, Participant, PlanKey, PlanOption, PriceSource,
  ProofPack, RoomEvent, RoomState, Win, PayForward,
} from "./types";

export type ErrorCode = "not_found" | "bad_request" | "no_gap" | "creem_error" | "keenable_error" | "signature_invalid";
export interface ApiError { error: string; code: ErrorCode }

// ───────────────────────── Evidence (Keenable): owner @bhavin ─────────────────────────

/** GET /api/plans?country=FI → fixture plans.json */
export interface PlansResponse { plans: PlanOption[]; refreshedAt: string; mode: "LIVE" | "REPLAY" }

/** GET /api/evidence?planKey=… → fixture evidence-dna-400m.json. Cached sources, operator's own first. */
export interface EvidenceResponse { planKey: PlanKey; sources: PriceSource[]; refreshedAt: string }

/** POST /api/evidence/live → the ONE live Keenable call shown on stage, with latency. Falls back to cache (mode REPLAY). */
export interface EvidenceLiveRequest { planKey: PlanKey; roomId: string }
export interface EvidenceLiveResponse { source: PriceSource; event: RoomEvent }

/** POST /api/mustkeep → fixture mustkeep-dna-400m.json. Also records `mustkeep.applied` on the room. */
export interface MustKeepRequest { participantId: string; mustKeeps: MustKeepId[] }
export interface MustKeepResponse { kept: OfferCheck[]; dropped: OfferCheck[] }

/** Library functions (lib/evidence/index.ts) the backend calls directly; no HTTP between them. */
export interface EvidenceLib {
  listPlans(country?: "FI" | "DE"): Promise<PlanOption[]>;
  getSources(planKey: PlanKey): Promise<PriceSource[]>;
  /** Pure given the sources: picks the operator's same-plan new-customer price, enforces ≥2 allowlisted hosts + verbatim. */
  computeGap(planKey: PlanKey, youPayCents: number): Promise<Gap>;
  applyMustKeeps(planKey: PlanKey, mustKeeps: MustKeepId[]): Promise<{ kept: OfferCheck[]; dropped: OfferCheck[] }>;
  liveCheck(planKey: PlanKey): Promise<PriceSource>;
  /** Builds the message to the operator from the sources (used in the pack). */
  buildScript(planKey: PlanKey, gap: Gap): Promise<{ script: string; mailto: string }>;
}

// ───────────────────────── Room, packs, CREEM: owner @abhi ─────────────────────────

/** POST /api/rooms/:roomId/join → fixture join-judge1.json. Calls EvidenceLib.computeGap. Emits participant.joined + gap.proved. */
export interface JoinRequest {
  planKey?: PlanKey;       // omit with typical = true
  youPayCents?: number;    // omit with typical = true (uses the plan's listPriceCents)
  typical?: boolean;       // "I'm not on a Finnish plan: be a typical DNA customer"
  country?: "FI" | "DE";   // for typical: which typical plan
  label?: string;
}
export interface JoinResponse {
  participant: Participant;
  gift: Gift | null;          // a pay-forward waiting on this plan
  keenable?: KeenableStats;   // = participant.keenable: the join's live Keenable check, or REPLAY from the cache
  secret?: string;            // returned once, only here: the phone sends it back as x-participant-secret (offer, pack contents)
}

/** GET /api/rooms/:roomId/state → fixture room-*.json. The wall polls every 1 s; ?since=<eventId> may trim events. */
export type RoomStateResponse = RoomState;

/** GET /api/participants/:id → { participant } (the phone polls its own state every 2 s). */
export interface ParticipantResponse { participant: Participant; gift: Gift | null }

/** POST /api/packs/checkout → creates the CREEM checkout (custom_price = gap.packPriceCents, request_id = pack id).
 *  With discountCode (pay-forward) the price is €0 (fallback €1 if CREEM refuses €0: recorded via hk decide). */
export interface CheckoutRequest { participantId: string; discountCode?: string }
export interface CheckoutResponse { pack: ProofPack; checkoutUrl: string }

/** GET /api/packs/:id → fixture pack-paid.json. Phone polls every 2 s after returning from CREEM.
 *  If the webhook hasn't arrived after 10 s, the server polls CREEM itself (creem.via = "poll"). */
export interface PackResponse { pack: ProofPack }

/** POST /api/creem/webhook → verifies `creem-signature` (HMAC with CREEM_WEBHOOK_SECRET), idempotent on event id.
 *  checkout.completed → pack paid → emits pack.paid (or payforward.redeemed when a code was used). 200 `{ ok: true }`. */

/** POST /api/wins → a teammate's written offer. Claude reads newPrice (lib/wins/read.ts, @bhavin),
 *  code compares with the evidence; verified → CREEM discount minted (lib/creem, @abhi) → emits win.verified + payforward.minted. */
export interface WinRequest { roomId: string; planKey: PlanKey; label: string; text: string; receivedAt: string;
  participantId?: string } // the winner; their own gift is skipped (else label-prefix match)
export interface WinResponse { win: Win }

/** POST /api/participants/:id/offer → OfferResponse. No admin token: the judge's own written offer, from their PAID pack
 *  screen. Room and plan come from the participant. 409 "Buy your proof pack first" (pack not paid); 409 with `win` when
 *  their win already landed; 429 within 5 s of their last try. demo: the "Use the demo offer" button, the win is labelled
 *  "(demo offer)". */
export interface OfferRequest { text: string; demo?: boolean; /** Must equal the participant's own packId (400 otherwise). */ packId?: string }
/** 200 also when not verified: reason = why, in plain words for the phone (null when verified). */
export interface OfferResponse { win: Win; reason: string | null }

/** GET /api/wins/:id → WinResponse (fixture win-verified.json). Used by the wall's gold-seal / show-your-work panel. */

/** GET /api/payforward/:winId → redeemCount = max(webhook log, stored); CREEM's own count is a cross-check. */
export interface PayForwardResponse { payForward: PayForward; creemRedeemCount?: number | null }

/** POST /api/events → client-side events (only `send.clicked` for now). */
export interface ClientEventRequest { roomId: string; participantId: string; type: "send.clicked" }

/** Library the wins reader implements (lib/wins/read.ts, @bhavin). abhi's /api/wins calls it. */
export interface WinReader {
  /** Claude (ANTHROPIC_API_KEY) extracts the offered monthly price + plan name. No key → scripted parse, fake: true. */
  readOffer(text: string, planKey: PlanKey): Promise<{ planName: string | null; newPriceCents: number | null; fake: boolean }>;
  /** Code, not the model: matches the offer to a PriceSource (same plan, price ≤ source price + 1 cent). */
  matchEvidence(planKey: PlanKey, newPriceCents: number): Promise<{ matchedSourceId: string | null; verified: boolean }>;
}

/** Store (lib/store, @abhi): in-memory by default; Upstash Redis when UPSTASH_REDIS_REST_URL is set (needed on Vercel). */
export interface Store {
  getRoom(roomId: string): Promise<RoomState>;
  saveParticipant(p: Participant): Promise<void>;
  getParticipant(id: string): Promise<Participant | null>;
  savePack(p: ProofPack): Promise<void>;
  getPack(id: string): Promise<ProofPack | null>;
  saveWin(w: Win): Promise<void>;
  latestPayForward(planKey: PlanKey): Promise<PayForward | null>;
  emit(e: Omit<RoomEvent, "id" | "at">): Promise<RoomEvent>;
  resetRoom(roomId: string): Promise<void>; // POST /api/rooms/:roomId/reset (demo reset script)
}

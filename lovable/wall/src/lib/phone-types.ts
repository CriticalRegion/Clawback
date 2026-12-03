// Types for the phone pages (join, gap, pack, deals, more, gift). Wall types live in ./types.
import type { Country, EvidenceMode, Gift, KeenableStats, Participant } from "./types";

export interface JoinRequest { planKey?: string; youPayCents?: number; typical?: boolean; country?: Country; label?: string }
export interface JoinResponse { participant: Participant; gift: Gift | null; keenable?: KeenableStats; secret?: string }
export interface DealOffer { shop: string; title: string; url: string; priceCents: number; wasCents?: number; discountPct?: number; quote: string; readAt: string; mode: EvidenceMode }
export interface DealsResponse { query: string; offers: DealOffer[]; best: { index: number; why: string } | null; keenable: { searched: number; fetched: number; latencyMs: number } }
export interface SubSource { id: string; kind: "official" | "report"; url: string; host: string; title: string; publishedAt: string | null; readAt: string; latencyMs: number; quotes: string[] }
export interface SubOption { id: string; label: string; source: string; price: string; currency: string; perPeople: number; when: string; cents: number; eachCents: number; savingPerYearCents: number }
export interface Sub {
  id: string; name: string; who: string;
  youPay: { source: string; price: string; currency: string; label: string; cents: number };
  savingCentsPerYear: number; savingCurrency: string; savingOptionId: string;
  options: SubOption[];
  reports: { source: string; got: string; short: string; offer: boolean }[];
  offers: number; nothing: number; provenReports: boolean;
  flow: { path: string; steps: unknown; say: unknown };
  pack: { savingCents: number; priceCents: number };
  sources: Record<string, SubSource>;
}
export interface SubsData { mode: "REPLAY"; category: string; readAt: string; since: string; subs: Sub[]; dropped: string[] }
export type SubLive = { mode: "LIVE"; latencyMs: number; still: boolean; priceSeen: boolean; price: string; url: string } | { mode: "REPLAY"; reason: string; readAt: string };
export interface PerkSource { url: string; host: string; role: string; quote: string; gloss: string; number: string | null; publishedAt: string | null; fetchedAt: string; latencyMs: number; mode: EvidenceMode; verified: boolean }
export interface Perk {
  id: string; name: string; short: string; kind: string; pitch: string; needs: string;
  claim: { label: string; url: string }; status: string; sourceCount: number;
  annualEur: number | null; annualApprox: boolean; annualNote: string;
  sources: PerkSource[]; live: { url: string; quote: string; number: string | null } | null;
}
export interface PerksData {
  generatedAt: string; options: Perk[];
  also: { id: string; name: string; why: string; claimUrl: string; source: { url: string; host: string; quote: string; publishedAt: string | null; fetchedAt: string; mode: EvidenceMode; verified: boolean } }[];
}
export type PerkLive = { ok: true; latencyMs: number; sameQuote: boolean; sameNumber: boolean; readAt: string; url: string } | { ok: false; error: string };

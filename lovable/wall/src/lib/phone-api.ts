// Typed helpers for the phone pages. Every call goes to API (https://clawback-theta.vercel.app unless VITE_API_BASE).
import { API_BASE } from "./api";
import type { Country, Gift, MustKeepId, OfferCheck, Participant, PlanOption, ProofPack, Win, PayForward } from "./types";
import type { DealsResponse, JoinRequest, JoinResponse, PerkLive, PerksData, SubLive, SubsData } from "./phone-types";

export const API = API_BASE;
export interface ApiError { status: number; error: string; code: string; body?: any }

async function request<T>(path: string, opts: { method?: string; body?: unknown; headers?: Record<string, string>; timeout?: number } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
      cache: "no-store",
      headers: opts.body !== undefined ? { "content-type": "application/json", ...opts.headers } : opts.headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(opts.timeout ?? 15_000),
    });
  } catch {
    throw { status: 0, error: "Network error", code: "network" } as ApiError;
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not json */ }
  if (!res.ok) throw { status: res.status, error: data?.error ?? `HTTP ${res.status}`, code: data?.code ?? "error", body: data } as ApiError;
  return data as T;
}
export const errStatus = (e: unknown) => (e as ApiError | undefined)?.status ?? 0;

export const postDeals = (query: string, priceCents?: number) => request<DealsResponse>("/api/deals", { body: { query, ...(priceCents ? { priceCents } : {}) }, timeout: 30_000 });
export const getPlans = (country: Country) => request<{ plans: PlanOption[]; refreshedAt: string; mode: string }>(`/api/plans?country=${country}`);
export const postJoin = (roomId: string, body: JoinRequest) => request<JoinResponse>(`/api/rooms/${encodeURIComponent(roomId)}/join`, { body, timeout: 25_000 });
export const postJoinSaved = (roomId: string, body: JoinRequest) => request<JoinResponse>("/api/join", { body: { ...body, roomId }, timeout: 25_000 });
export const getParticipant = (id: string) => request<{ participant: Participant; gift: Gift | null }>(`/api/participants/${encodeURIComponent(id)}`);
export const postMustKeep = (participantId: string, mustKeeps: MustKeepId[]) => request<{ kept: OfferCheck[]; dropped: OfferCheck[] }>("/api/mustkeep", { body: { participantId, mustKeeps } });
export const postCheckout = (participantId: string, discountCode?: string) => request<{ pack: ProofPack; checkoutUrl: string }>("/api/packs/checkout", { body: { participantId, ...(discountCode ? { discountCode } : {}) }, timeout: 25_000 });
export const getPack = (packId: string) => request<{ pack: ProofPack }>(`/api/packs/${encodeURIComponent(packId)}`);
export const postSendClicked = (roomId: string, participantId: string) => request<{ ok: true }>("/api/events", { body: { roomId, participantId, type: "send.clicked" } });
export const secretKey = (participantId: string) => `clawback.secret.${participantId}`;
export const postOffer = (participantId: string, body: { text: string; demo?: boolean; packId?: string }) => {
  let secret: string | null = null;
  try { secret = localStorage.getItem(secretKey(participantId)); } catch { /* private mode */ }
  return request<{ win: Win; reason: string | null }>(`/api/participants/${encodeURIComponent(participantId)}/offer`, { body, headers: secret ? { "x-participant-secret": secret } : undefined, timeout: 30_000 });
};
export const postWatch = (body: { roomId: string; participantId?: string; planKey?: string }) => request<{ checkoutUrl: string }>("/api/watch/checkout", { body, timeout: 25_000 });
export const fetchWin = (winId: string) => request<{ win: Win }>(`/api/wins/${encodeURIComponent(winId)}`);
export const fetchPayForward = (winId: string) => request<{ payForward: PayForward; creemRedeemCount?: number | null }>(`/api/payforward/${encodeURIComponent(winId)}`);
export const fetchSubs = () => request<SubsData>("/api/more/subscriptions");
export const checkSubLive = (optionId: string) => request<SubLive>("/api/more/subscriptions", { body: { optionId }, timeout: 20_000 });
export const fetchPerks = () => request<PerksData>("/api/more/perks");
export const checkPerkLive = (optionId: string) => request<PerkLive>("/api/more/perks", { body: { optionId }, timeout: 20_000 });

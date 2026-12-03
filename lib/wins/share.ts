// What the share card (OG image + /wins/[winId] page) says about one win. Real fields only: the win from the store,
// its matched source from the evidence cache, the winner's pack from the store. Server-only (reads the store).
import { computeGap, getSources, listPlans } from "@/lib/evidence";
import { priceDate } from "@/lib/evidence/dates";
import { getPack, getStore, getWin } from "@/lib/store";

const OPERATORS: Record<string, string> = { dna: "DNA", elisa: "Elisa", telia: "Telia", telekom: "Telekom", vodafone: "Vodafone", o2: "O2" };

export interface ShareCard {
  winId: string;
  verified: boolean;
  /** true when the win is the team's demo offer (label says "demo"): the card says so */
  demo: boolean;
  /** true when Claude was unavailable and a scripted parse read the offer */
  scripted: boolean;
  clawedCents: number;
  months: number;
  savedCentsPerMonth: number;
  newPriceCents: number;
  planName: string;
  operatorName: string;
  /** the matched page: host, the date wording ("read 3 Dec" / "29 Nov"), its new-customer price */
  source: { host: string; date: string; priceCents: number } | null;
  /** the winner's own proof pack was paid through CREEM (webhook/poll marked it paid) */
  paidWithCreem: boolean;
  /** a CREEM discount was minted from this win (the next person's €0 proof) */
  paidForward: boolean;
  /** how many people redeemed it so far */
  redeemCount: number;
}

/** "3 Dec" (UTC, same wording as the wall). */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "date not stated";
}

/** "€72", "€34.99". */
export function eur(cents: number): string {
  return cents % 100 === 0 ? `€${cents / 100}` : `€${(cents / 100).toFixed(2)}`;
}

export async function shareCard(winId: string): Promise<ShareCard | null> {
  const w = await getWin(winId);
  if (!w) return null;
  const opId = w.planKey.split(":")[1] ?? "";
  const plan = (await listPlans()).find((p) => p.planKey === w.planKey);
  const src = w.matchedSourceId ? (await getSources(w.planKey)).find((s) => s.id === w.matchedSourceId) ?? null : null;
  // Same months as the wall's "Clawed back" counter (lib/store getRoom).
  const months = (await computeGap(w.planKey, w.newPriceCents)).months || 12;

  // The winner's pack: their dot on the room state names them; their pack says whether CREEM marked it paid.
  let paidWithCreem = false;
  try {
    const st = await getStore().getRoom(w.roomId);
    const owner = st.dots.find((d) => d.winId === w.id)?.participantId ?? null;
    const p = owner ? await getStore().getParticipant(owner) : null;
    const pack = p?.packId ? await getPack(p.packId) : null;
    paidWithCreem = pack?.status === "paid";
  } catch {
    /* the card still renders; it just doesn't claim the CREEM payment */
  }

  let date = "";
  if (src) {
    const pd = priceDate(src);
    date = pd.iso ? `${pd.read ? "read " : ""}${shortDate(pd.iso)}` : "date not stated";
  }
  return {
    winId: w.id,
    verified: w.verified,
    demo: /\bdemo\b/i.test(w.label),
    scripted: w.fake,
    clawedCents: w.savedCentsPerMonth * months,
    months,
    savedCentsPerMonth: w.savedCentsPerMonth,
    newPriceCents: w.newPriceCents,
    planName: plan?.planName ?? src?.terms.planName ?? "your plan",
    operatorName: OPERATORS[opId] ?? "The operator",
    source: src ? { host: src.host, date, priceCents: src.terms.campaignPriceCents ?? w.newPriceCents } : null,
    paidWithCreem,
    paidForward: w.payForward !== null,
    redeemCount: w.payForward?.redeemCount ?? 0,
  };
}

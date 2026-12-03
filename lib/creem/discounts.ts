// Pay-forward discounts: a 100%-off, single-use, 30-day CREEM discount minted from a verified win.
// Request shape verified against the test API (docs/CREEM-TESTS.md §2-3, scripts/creem-sandbox.ts).
import type { PayForward, Win } from "@/contracts/types";
import { call, productId } from "./client";

const DAY_MS = 86_400_000;
export const FORWARD_DAYS = 30;

export interface CreemDiscount {
  id: string;             // "dis_…"
  code?: string;          // stored upper-case by CREEM
  status?: string;
  percentage?: number;
  max_redemptions?: number;
  redeem_count?: number;
  expiry_date?: string;
  external_id?: string;
}

/** FWD + 7 chars without look-alikes (0/O, 1/I): readable on a phone, e.g. FWD7K2QXMA. */
function newCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(7));
  return `FWD${[...bytes].map((b) => alphabet[b % alphabet.length]).join("")}`;
}

/**
 * Mints the pay-forward for a verified win: POST /v1/discounts. `external_id` = `forward:<winId>` makes CREEM treat
 * a retry for the same win as an upsert (no second discount). Throws CreemError on any CREEM failure.
 */
export async function mintPayForward(win: Pick<Win, "id" | "planKey">): Promise<PayForward> {
  const expiresAt = new Date(Date.now() + FORWARD_DAYS * DAY_MS).toISOString();
  const d = await call<CreemDiscount>("POST", "/discounts", {
    external_id: `forward:${win.id}`,
    name: `Clawback pay-forward ${win.id}`,
    code: newCode(),
    type: "percentage",
    percentage: 100,
    duration: "once",
    max_redemptions: 1,
    expiry_date: expiresAt,
    applies_to_products: [productId()],
  });
  if (!d?.id || !d.code) throw new Error("CREEM returned a discount without id/code");
  return {
    winId: win.id,
    planKey: win.planKey,
    creemDiscountId: d.id,
    code: d.code.toUpperCase(),
    redeemCount: d.redeem_count ?? 0,
    redeemCountSource: "creem",
    expiresAt: d.expiry_date ? new Date(d.expiry_date).toISOString() : expiresAt,
  };
}

/** CREEM's own counter for a discount (cross-check only: our webhook log is the number shown on the wall).
 *  2 s timeout: on timeout this throws and the caller leaves creemRedeemCount out. */
export async function getRedeemCount(discountId: string): Promise<number> {
  const d = await call<CreemDiscount>("GET", `/discounts?discount_id=${encodeURIComponent(discountId)}`, undefined, 2000);
  return typeof d?.redeem_count === "number" ? d.redeem_count : 0;
}

// Clawback Watch: a EUR 2.99/month CREEM subscription that re-checks the user's price every month.
// Demo scope: the checkout and the webhook are REAL (CREEM test API); the monthly re-check is a stub (see recheckWatch).
// Field names verified against docs.creem.io/api-reference/endpoint/create-product.md and /code/webhooks.md (2026-12-03):
//   POST /v1/products {name, description, price (cents), currency, billing_type:"recurring", billing_period:"every-month", external_id}
//   subscription.* webhook: object = subscription {id, status, product:{id,name,...}, customer:{id,email}, metadata}
//   checkout.completed for a subscription: object = checkout {request_id, product:{id,name}, subscription:{id,metadata}, order}
import { call, CreemError, createCheckout, type CreemCheckout } from "@/lib/creem/client";
import { baseUrl } from "@/lib/creem/pack";
import { emit, eur } from "@/lib/store";
import type { RoomEvent } from "@/contracts/types";

export const WATCH_PRICE_CENTS = 299;
export const WATCH_NAME = "Clawback Watch";
/** Upsert key: POST /v1/products with an external_id creates once and answers with the same product afterwards,
 *  so every server instance converges on one product without a shared cache (lib/store has no generic key/value). */
const WATCH_EXTERNAL_ID = "clawback-watch-monthly";

interface CreemProductLite { id: string; name?: string; billing_type?: string; price?: number }

/** Subscription object as it arrives in subscription.* events (only the fields we read). */
export interface CreemSubscriptionLite {
  id?: string;
  status?: string;
  product?: string | { id?: string; name?: string };
  customer?: string | { id?: string; email?: string } | null;
  metadata?: Record<string, unknown> | null;
  current_period_end_date?: string | null;
}

// per-process cache of the product id (the external_id upsert is the durable guard across instances)
const g = globalThis as unknown as { __clawbackWatchProduct?: Promise<string> };

/** CREEM_WATCH_PRODUCT_ID when set, else upsert the product once and remember its id. */
export function watchProductId(): Promise<string> {
  const fromEnv = process.env.CREEM_WATCH_PRODUCT_ID;
  if (fromEnv) return Promise.resolve(fromEnv);
  if (!g.__clawbackWatchProduct) {
    const p = call<CreemProductLite>("POST", "/products", {
      name: WATCH_NAME,
      description: "Clawback re-checks your plan's new-customer price every month and tells you the day it drops below yours.",
      price: WATCH_PRICE_CENTS,
      currency: "EUR",
      billing_type: "recurring",
      billing_period: "every-month",
      external_id: WATCH_EXTERNAL_ID,
    }).then((r) => {
      if (!r?.id) throw new CreemError("CREEM returned no product id", 502, null);
      return r.id;
    });
    g.__clawbackWatchProduct = p;
    p.catch(() => { if (g.__clawbackWatchProduct === p) delete g.__clawbackWatchProduct; }); // retry on the next call
  }
  return g.__clawbackWatchProduct;
}

/** request_id echoed back on checkout.completed: "watch:<roomId>:<participantId|->:<nonce>". */
const requestIdFor = (roomId: string, participantId: string | null) =>
  `watch:${roomId}:${participantId ?? "-"}:${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;

export async function createWatchCheckout(opts: {
  roomId: string; participantId?: string | null; planKey?: string | null;
}): Promise<CreemCheckout> {
  const participantId = opts.participantId ?? null;
  const productId = await watchProductId();
  const back = participantId ? `${baseUrl()}/p/${encodeURIComponent(participantId)}?watch=1` : `${baseUrl()}/?watch=1`;
  const checkout = await createCheckout({
    product_id: productId,
    request_id: requestIdFor(opts.roomId, participantId),
    success_url: back,
    // metadata is copied onto the subscription, so subscription.* events carry it too
    metadata: {
      kind: "watch", roomId: opts.roomId,
      ...(participantId ? { participantId } : {}),
      ...(opts.planKey ? { planKey: opts.planKey } : {}),
    },
  });
  if (!checkout.checkout_url) throw new CreemError("CREEM returned no checkout_url", 502, null);
  return checkout;
}

// ───────── webhook side ─────────

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const idOf = (v: unknown): string | null =>
  typeof v === "string" ? v || null : str((v as { id?: unknown } | null | undefined)?.id);

/** Is this event about the Watch product? Events embed the product object (id + name). */
async function isWatchProduct(productRef: unknown): Promise<boolean> {
  const id = idOf(productRef);
  if (!id) return false;
  const env = process.env.CREEM_WATCH_PRODUCT_ID;
  if (env) return id === env;
  const cached = g.__clawbackWatchProduct ? await g.__clawbackWatchProduct.catch(() => null) : null;
  if (cached) return id === cached;
  // cold instance (webhook landed on a server that never made a checkout): the embedded product name is the tell
  return (productRef as { name?: unknown } | null)?.name === WATCH_NAME;
}

/** Room + participant of a Watch event: metadata first, then the checkout request_id "watch:<room>:<pid|->:<n>". */
function target(meta: Record<string, unknown> | null | undefined, requestId: string | null) {
  let roomId = str(meta?.roomId);
  let participantId = str(meta?.participantId);
  const m = requestId?.match(/^watch:([^:]+):([^:]*):/);
  if (m) { roomId ??= m[1]; participantId ??= m[2] && m[2] !== "-" ? m[2] : null; }
  return { roomId: roomId ?? "demo", participantId };
}

/**
 * Wall-feed event for a Watch webhook; null when the event is not about Watch or not one we record.
 * Called by the webhook route after signature + dedupe. The subscription id goes in creem.id.
 */
export async function recordWatchEvent(event: { id: string; eventType: string; object?: unknown }): Promise<RoomEvent | null> {
  const t = event.eventType;
  if (t !== "subscription.active" && t !== "subscription.paid" && t !== "subscription.canceled" && t !== "checkout.completed") return null;
  const obj = (event.object ?? {}) as Record<string, unknown>;

  if (t === "checkout.completed") {
    // Only a checkout that opened a Watch subscription (the pack's checkout is one-time and handled by the pack path).
    if (!obj.subscription || !(await isWatchProduct(obj.product))) return null;
    const sub = obj.subscription as CreemSubscriptionLite;
    const { roomId, participantId } = target(sub.metadata, str(obj.request_id));
    return emit({
      roomId, type: "watch.subscribed", participantId,
      text: `Clawback Watch started, ${eur(WATCH_PRICE_CENTS)}/month (demo: monthly re-check is simulated)`,
      amountCents: WATCH_PRICE_CENTS,
      creem: { kind: "webhook", id: str(sub.id) ?? str(obj.id) ?? event.id, signatureVerified: true },
    });
  }

  const sub = obj as CreemSubscriptionLite;
  if (!(await isWatchProduct(sub.product))) return null;
  const { roomId, participantId } = target(sub.metadata, null);
  const creem = { kind: "webhook" as const, id: str(sub.id) ?? event.id, signatureVerified: true };
  if (t === "subscription.canceled") {
    return emit({ roomId, type: "watch.canceled", participantId, text: "Clawback Watch canceled (demo: monthly re-check was simulated)", creem });
  }
  return emit({
    roomId, type: "watch.subscribed", participantId, amountCents: WATCH_PRICE_CENTS, creem,
    text: t === "subscription.paid"
      ? `Clawback Watch paid ${eur(WATCH_PRICE_CENTS)} (demo: monthly re-check is simulated)`
      : "Clawback Watch started (demo: monthly re-check is simulated)",
  });
}

/** FAKE: the monthly re-check. A real one is a cron that re-runs computeGap per active subscription and mails the user. */
export async function recheckWatch(subscriptionId: string): Promise<{ checked: false; note: string }> {
  // FAKE: no cron, no mail; the demo only proves the money path (checkout, webhook, wall event).
  return { checked: false, note: `${subscriptionId}: monthly re-check is a stub in this demo` };
}

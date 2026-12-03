// CREEM test API: a typed fetch wrapper (no SDK). Facts verified in docs/CREEM-TESTS.md:
// base https://test-api.creem.io/v1, header x-api-key, snake_case bodies, integer cents, custom_price >= 100,
// request_id echoed back (checkout + webhook object.request_id), GET /checkouts?checkout_id= (query, not path),
// webhook header `creem-signature` = hex HMAC-SHA256 of the raw body with CREEM_WEBHOOK_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";

const BASE = process.env.CREEM_API_BASE ?? "https://test-api.creem.io/v1";
const UA = "clawback/0.1 (+hackathon demo)";

/** CREEM's error body is `{trace_id, status, error, message: string[], timestamp}`; we keep trace_id for the logs. */
export class CreemError extends Error {
  constructor(message: string, readonly status: number, readonly traceId: string | null) {
    super(message);
  }
}

export interface CreateCheckoutInput {
  product_id: string;
  request_id: string;
  /** Per-unit price in cents, 100..99999999 (one-time products only). Omit to use the product's base price. */
  custom_price?: number;
  /** The redeemable code (not the discount id). CREEM stores codes upper-cased. */
  discount_code?: string;
  success_url: string;
  metadata?: Record<string, string>;
}

export interface CreemOrder {
  id: string;
  amount?: number;
  amount_paid?: number;
  currency?: string;
  status?: string; // "paid"
  transaction?: string; // "tran_…" (refunds use this)
}

export interface CreemCheckout {
  id: string; // "ch_…"
  status: string; // "pending" | "completed" | …
  mode?: string;
  request_id?: string;
  custom_price?: number;
  checkout_url?: string;
  order?: CreemOrder | null;
  /** CREEM returns the customer expanded (object) or as an id string, depending on the checkout. */
  customer?: string | { id?: string; email?: string } | null;
  metadata?: Record<string, unknown> | null;
}

/** `checkout.completed` webhook body (docs/CREEM-TESTS.md §5). */
export interface CreemWebhookEvent {
  id: string; // "evt_…": dedupe key
  eventType: string;
  created_at: number;
  object: CreemCheckout & { discount?: { id?: string; code?: string } | null };
}

function apiKey(): string {
  const k = process.env.CREEM_API_KEY;
  if (!k) throw new CreemError("CREEM_API_KEY is not set", 500, null);
  return k;
}

export function productId(): string {
  const p = process.env.CREEM_PRODUCT_ID;
  if (!p) throw new CreemError("CREEM_PRODUCT_ID is not set", 500, null);
  return p;
}

export async function call<T>(method: "GET" | "POST", path: string, body?: unknown, timeoutMs = 10_000): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { "x-api-key": apiKey(), "User-Agent": UA, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    if (e instanceof CreemError) throw e;
    throw new CreemError(`CREEM unreachable: ${(e as Error).message}`, 502, null);
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const j = (json ?? {}) as { message?: unknown; error?: unknown; trace_id?: unknown };
    const msg = Array.isArray(j.message) ? j.message.join("; ") : String(j.message ?? j.error ?? text.slice(0, 200));
    const traceId = typeof j.trace_id === "string" ? j.trace_id : null;
    console.error(`[creem] ${method} ${path} -> ${res.status} ${msg} trace_id=${traceId ?? "-"}`);
    throw new CreemError(`CREEM ${res.status}: ${msg}`, res.status, traceId);
  }
  return json as T;
}

export interface CreateProductInput {
  /** Upsert key (letters, digits, _ - . :): the same key updates the same product, so a retry never duplicates. */
  external_id?: string;
  name: string;
  description: string;
  /** Cents, 0 or >= 100. */
  price: number;
  currency: "EUR" | "USD";
  billing_type: "onetime" | "recurring";
  tax_category?: string;
  tax_mode?: "inclusive" | "exclusive";
}

export interface CreemProduct {
  id: string; // "prod_…"
  name?: string;
  price?: number;
  currency?: string;
  status?: string;
  external_id?: string;
  /** "created" | "updated" | "unchanged" */
  write_result?: string;
}

/** POST /v1/products (upsert by external_id; docs/CREEM-TESTS.md §0b). Short timeout: callers fall back to the shared product. */
export function createProduct(input: CreateProductInput, timeoutMs = 5_000): Promise<CreemProduct> {
  return call<CreemProduct>("POST", "/products", input, timeoutMs);
}

export function createCheckout(input: CreateCheckoutInput): Promise<CreemCheckout> {
  return call<CreemCheckout>("POST", "/checkouts", input);
}

export function getCheckout(checkoutId: string): Promise<CreemCheckout> {
  return call<CreemCheckout>("GET", `/checkouts?checkout_id=${encodeURIComponent(checkoutId)}`);
}

/** The "cust_…" id on a checkout object, whether CREEM sent it expanded or as a bare id. */
export function customerIdOf(c: Pick<CreemCheckout, "customer"> | null | undefined): string | null {
  const cu = c?.customer;
  if (typeof cu === "string") return cu || null;
  return typeof cu?.id === "string" && cu.id ? cu.id : null;
}

/** POST /customers/billing {customer_id} → hosted customer portal link (receipts, invoices). Short timeout: it is garnish. */
export async function getCustomerPortalLink(customerId: string): Promise<string> {
  const r = await call<{ customer_portal_link?: string }>("POST", "/customers/billing", { customer_id: customerId }, 4_000);
  if (!r?.customer_portal_link) throw new CreemError("CREEM returned no customer_portal_link", 502, null);
  return r.customer_portal_link;
}

/** A checkout CREEM considers paid: completed, or carrying a paid order. */
export function isCheckoutPaid(c: CreemCheckout): boolean {
  return c.status === "completed" || c.order?.status === "paid";
}

/** Timing-safe check of `creem-signature` against HMAC-SHA256(raw body, CREEM_WEBHOOK_SECRET), hex. */
export function verifySignature(rawBody: string, header: string | null, secret = process.env.CREEM_WEBHOOK_SECRET): boolean {
  if (!header || !secret) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody).digest("hex"));
  const got = Buffer.from(header.trim());
  return expected.length === got.length && timingSafeEqual(expected, got);
}

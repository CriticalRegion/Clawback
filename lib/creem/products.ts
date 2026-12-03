// One CREEM product per pack price, created through POST /v1/products (so the CREEM dashboard shows
// "Clawback proof pack · €14.40" as a real product). Any failure returns null and the caller falls back to
// the shared CREEM_PRODUCT_ID with a custom_price override, so checkout never breaks.
import { CreemError, createProduct } from "@/lib/creem/client";

const g = globalThis as unknown as { __clawbackProducts?: Map<number, Promise<string | null>> };
/** price in cents → product id. Per instance; the external_id upsert makes a cold instance resolve to the same product. */
const cache = (g.__clawbackProducts ??= new Map());

const eur = (c: number) => `€${(c / 100).toFixed(2)}`;

/**
 * The CREEM product id for a pack of `priceCents` (EUR, one-time), or null when CREEM could not give one.
 * external_id `clawback-pack-<cents>` makes the call an upsert: concurrent or repeated calls land on one product.
 */
export function getOrCreateProduct(priceCents: number, name = "Clawback proof pack"): Promise<string | null> {
  if (!Number.isInteger(priceCents) || priceCents < 100) return Promise.resolve(null); // CREEM floor: EUR 1.00
  const hit = cache.get(priceCents);
  if (hit) return hit;
  const p = createProduct({
    external_id: `clawback-pack-${priceCents}`,
    name: `${name} · ${eur(priceCents)}`,
    description: "Dated evidence, must-keep protection and a send-ready request for the cheaper plan your operator sells to new customers.",
    price: priceCents,
    currency: "EUR",
    billing_type: "onetime",
    tax_category: "digital-goods-service",
    tax_mode: "inclusive",
  }).then(
    (r) => r?.id ?? null,
    (e) => {
      console.error(`[creem] product for ${eur(priceCents)} failed, using the shared product: ${e instanceof CreemError ? e.message : e}`);
      return null;
    },
  ).then((id) => {
    if (!id) cache.delete(priceCents); // do not cache a failure: the next checkout may succeed
    return id;
  });
  cache.set(priceCents, p);
  return p;
}

/** Drop a cached product id whose checkout CREEM refused, so the next checkout re-resolves it. */
export function forgetProduct(priceCents: number): void {
  cache.delete(priceCents);
}

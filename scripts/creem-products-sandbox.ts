/**
 * Proves the per-pack CREEM product path against the test API.
 * Run: CREEM_API_KEY=creem_test_... npx tsx scripts/creem-products-sandbox.ts
 * Checks: getOrCreateProduct(price) -> prod_ id; same price twice -> same id (cache + external_id upsert);
 * below the EUR 1 floor -> null; a hosted checkout on that product with no custom_price; a bad key falls back (null).
 */
process.env.CREEM_API_BASE ??= "https://test-api.creem.io/v1";

async function main() {
  if (!process.env.CREEM_API_KEY) {
    console.error("CREEM_API_KEY is not set: nothing was called. Export a creem_test_ key and rerun.");
    process.exit(2);
  }
  const { getOrCreateProduct } = await import("../lib/creem/products");
  const { createCheckout } = await import("../lib/creem/client");
  const fails: string[] = [];
  const check = (name: string, ok: boolean, note = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name} ${note}`); if (!ok) fails.push(name); };

  const price = 1000 + (Date.now() % 900); // a price earlier runs probably did not use
  const id = await getOrCreateProduct(price);
  check("getOrCreateProduct returns a prod_ id", !!id?.startsWith("prod_"), String(id));
  check("same price again -> same product", (await getOrCreateProduct(price)) === id);
  check("below the EUR 1 floor -> null (shared-product fallback)", (await getOrCreateProduct(50)) === null);

  if (id) {
    const ch = await createCheckout({ product_id: id, request_id: `pack_probe_${Date.now()}`, success_url: "http://localhost:3000/p/test" });
    check("checkout on the own product, no custom_price", !!ch.checkout_url, `${ch.id} ${ch.checkout_url}`);
  }

  const key = process.env.CREEM_API_KEY;
  process.env.CREEM_API_KEY = "creem_test_invalid";
  check("CREEM failure -> null, never throws", (await getOrCreateProduct(price + 1)) === null);
  process.env.CREEM_API_KEY = key;
  if (fails.length) { console.log(`\n${fails.length} FAILED`); process.exit(1); }
  console.log("\nall passed");
}
main().catch((e) => { console.error(e); process.exit(1); });

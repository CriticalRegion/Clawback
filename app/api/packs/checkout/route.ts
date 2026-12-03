import { errorResponse, readJson } from "@/lib/fixtures";
import { emit, eur, eurShort, getStore, giftFor } from "@/lib/store";
import { CreemError, createCheckout, productId } from "@/lib/creem/client";
import { forgetProduct } from "@/lib/creem/products";
import { baseUrl, creemState, requestIdFor, resolveCheckoutProduct } from "@/lib/creem/pack";
import type { CheckoutRequest, CheckoutResponse } from "@/contracts/api";
import type { Participant, ProofPack } from "@/contracts/types";

export const dynamic = "force-dynamic";

/** DECISIONS 10:36 fallback: CREEM_GIFT_FALLBACK=eur1 → a gift is a plain €1.00 checkout (no discount code). */
const giftAsOneEuro = () => process.env.CREEM_GIFT_FALLBACK === "eur1";

// REAL: creates a CREEM test checkout for the participant's proof pack.
// custom_price = gap.packPriceCents (floor 100), request_id = pack id ("gift:<pack id>" with a pay-forward code).
export async function POST(req: Request) {
  const body = await readJson<CheckoutRequest>(req);
  if (!body || typeof body.participantId !== "string" || !body.participantId) {
    return errorResponse(400, "participantId is required", "bad_request");
  }
  const store = getStore();
  const participant = await store.getParticipant(body.participantId);
  if (!participant) return errorResponse(400, `unknown participant '${body.participantId}'`, "bad_request");
  const { gap } = participant;
  if (!gap.proven || gap.monthlyGapCents <= 0) return errorResponse(400, gap.headline, "no_gap");

  // Already paid: hand the pack back (empty checkoutUrl → the phone closes its blank tab and opens the pack).
  const existing = participant.packId ? await store.getPack(participant.packId) : null;
  if (existing?.status === "paid") {
    const res: CheckoutResponse = { pack: { ...existing, contents: null }, checkoutUrl: "" };
    return Response.json(res);
  }

  let discountCode: string | null = null;
  if (typeof body.discountCode === "string" && body.discountCode.trim()) {
    const gift = await giftFor(participant.roomId, participant.planKey, participant);
    if (!gift?.code || gift.code.toUpperCase() !== body.discountCode.trim().toUpperCase()) {
      return errorResponse(400, "that pay-forward code is not available for your plan (already redeemed or expired)", "bad_request");
    }
    discountCode = gift.code;
  }

  // Double tap / two parallel posts: one CREEM checkout per participant at a time. The second waits for the first,
  // then gets the same fresh pending pack back instead of creating an orphan checkout the buyer might pay.
  let release = await store.tryLock(`checkout:${participant.id}`, 20_000);
  for (let i = 0; !release && i < 60; i++) {
    await new Promise((r) => setTimeout(r, 100));
    release = await store.tryLock(`checkout:${participant.id}`, 20_000);
  }
  if (!release) return errorResponse(409, "a checkout is already being created, try again in a moment", "bad_request");
  try {
    const fresh = await store.getParticipant(participant.id);
    const again = fresh?.packId ? await store.getPack(fresh.packId) : null;
    if (again?.status === "paid") {
      const res: CheckoutResponse = { pack: { ...again, contents: null }, checkoutUrl: "" };
      return Response.json(res);
    }
    if (
      again?.status === "pending" && again.creem.checkoutUrl && again.creem.discountCode === discountCode &&
      Date.now() - (creemState.createdAt.get(again.id) ?? 0) < 60_000
    ) {
      const res: CheckoutResponse = { pack: again, checkoutUrl: again.creem.checkoutUrl };
      return Response.json(res);
    }
    return await createPack(participant, gap, discountCode);
  } finally {
    await release();
  }
}

async function createPack(participant: Participant, gap: Participant["gap"], discountCode: string | null): Promise<Response> {
  const store = getStore();
  const oneEuro = discountCode !== null && giftAsOneEuro();
  const priceCents = discountCode === null ? Math.max(100, gap.packPriceCents) : oneEuro ? 100 : 0;
  const pack: ProofPack = {
    id: `pack_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
    participantId: participant.id,
    planKey: participant.planKey,
    priceCents,
    status: "pending",
    creem: {
      checkoutId: null, checkoutUrl: null, orderId: null, discountCode,
      signatureVerified: false, via: null,
    },
    contents: null,
    paidAt: null,
  };

  try {
    // Own CREEM product at the pack's real price when we can make one; else the shared product + custom_price.
    const prod = await resolveCheckoutProduct(priceCents, { discounted: discountCode !== null && !oneEuro });
    const base = {
      request_id: requestIdFor(pack),
      ...(discountCode !== null && !oneEuro ? { discount_code: discountCode } : {}),
      success_url: `${baseUrl()}/p/${encodeURIComponent(participant.id)}/pack?pack=${encodeURIComponent(pack.id)}`,
      metadata: { packId: pack.id, participantId: participant.id, roomId: participant.roomId },
    };
    let checkout;
    let usedOwn = false;
    try {
      checkout = await createCheckout({
        product_id: prod.productId,
        ...(prod.customPrice !== undefined ? { custom_price: prod.customPrice } : {}),
        ...base,
      });
      usedOwn = !!prod.ownProductId;
    } catch (e) {
      if (!prod.ownProductId) throw e;
      // The pack's own product existed but CREEM refused a checkout on it: retry once on the shared product + custom_price.
      console.error(`[creem] checkout on own product ${prod.ownProductId} failed, retrying on the shared product: ${e instanceof Error ? e.message : e}`);
      forgetProduct(priceCents);
      checkout = await createCheckout({ product_id: productId(), custom_price: priceCents, ...base });
    }
    if (!checkout.checkout_url) throw new CreemError("CREEM returned no checkout_url", 502, null);
    if (usedOwn && prod.ownProductId) pack.creem.productId = prod.ownProductId;
    pack.creem.checkoutId = checkout.id;
    pack.creem.checkoutUrl = checkout.checkout_url;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return errorResponse(502, `could not create the CREEM checkout: ${msg}`, "creem_error");
  }

  await store.savePack(pack);
  creemState.createdAt.set(pack.id, Date.now());
  participant.packId = pack.id;
  if (participant.state === "joined") participant.state = "checkout";
  await store.saveParticipant(participant);
  await emit({
    roomId: participant.roomId, type: "pack.checkout_created", participantId: participant.id,
    text: discountCode
      ? `Paid-forward proof pack ${eur(priceCents)} (code ${discountCode})`
      : `Proof pack ${eur(priceCents)} (${priceCents === Math.round(gap.totalGapCents * 0.2)
        ? `20% of ${eurShort(gap.totalGapCents)}` : `capped, gap ${eurShort(gap.totalGapCents)}`})`,
    amountCents: priceCents,
    creem: { kind: "checkout", id: pack.creem.checkoutId! },
  });

  const res: CheckoutResponse = { pack, checkoutUrl: pack.creem.checkoutUrl! };
  return Response.json(res);
}

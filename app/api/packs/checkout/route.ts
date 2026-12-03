import { fixtures, readJson, errorResponse } from "@/lib/fixtures";
import type { CheckoutRequest } from "@/contracts/api";

// FIXTURE: pack-pending.json as { pack, checkoutUrl }. With discountCode the price is €0 (pay-forward).
export async function POST(req: Request) {
  const body = await readJson<CheckoutRequest>(req);
  if (!body?.participantId) return errorResponse(400, "participantId is required", "bad_request");
  const res = fixtures.checkoutPending();
  if (body.discountCode) {
    res.pack.priceCents = 0;
    res.pack.creem.discountCode = body.discountCode;
  }
  return Response.json(res);
}

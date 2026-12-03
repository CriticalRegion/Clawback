import { errorResponse } from "@/lib/fixtures";
import { fixtures } from "@/lib/fixtures";
import { getWin } from "@/lib/store";
import { getRedeemCount } from "@/lib/creem/discounts";
import type { PayForwardResponse } from "@/contracts/api";

export const dynamic = "force-dynamic";

/** PayForwardResponse plus `creemRedeemCount` (CREEM's own counter) when CREEM answered: a cross-check, not the wall number. */
type Res = PayForwardResponse & { creemRedeemCount?: number };

// REAL: redeemCount comes from our webhook log (DECISIONS: the wall number); CREEM's redeem_count rides along as a cross-check.
export async function GET(_req: Request, { params }: { params: Promise<{ winId: string }> }) {
  const { winId } = await params;
  const win = await getWin(winId);
  const pf = win?.payForward ?? null;
  if (!win) {
    // FIXTURE (dev only): the fixture's own id still answers for wall dev
    if (process.env.NODE_ENV !== "production") {
      const fx = fixtures.payForwardVerified();
      if (fx.payForward.winId === winId) return Response.json(fx);
    }
    return errorResponse(404, `win ${winId} not found`, "not_found");
  }
  if (!pf) return errorResponse(404, `win ${winId} has no pay-forward (not verified, or CREEM was unavailable)`, "not_found");

  // the webhook writes the redeem log's count into the saved win (lib/creem/pack.ts), so pf already carries it

  const res: Res = { payForward: pf };
  try {
    res.creemRedeemCount = await getRedeemCount(pf.creemDiscountId);
  } catch {
    /* CREEM unreachable or slower than 2 s: creemRedeemCount is omitted, the webhook-log number stands */
  }
  return Response.json(res);
}

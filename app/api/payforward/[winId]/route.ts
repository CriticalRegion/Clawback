import { errorResponse } from "@/lib/fixtures";
import { fixtures } from "@/lib/fixtures";
import { getWin } from "@/lib/store";
import { getRedeemCount } from "@/lib/creem/discounts";
import { creemState } from "@/lib/creem/pack";
import type { PayForwardResponse } from "@/contracts/api";

export const dynamic = "force-dynamic";

/** PayForwardResponse plus `creemRedeemCount` (CREEM's own counter) when CREEM answered: a cross-check, not the wall number. */
type Res = PayForwardResponse & { creemRedeemCount?: number };

// REAL: redeemCount comes from our webhook log (DECISIONS: the wall number); CREEM's redeem_count rides along as a cross-check.
export async function GET(_req: Request, { params }: { params: Promise<{ winId: string }> }) {
  const { winId } = await params;
  const win = await getWin(winId);
  let pf = win?.payForward ?? null;
  if (!win) {
    // FIXTURE: contracts/fixtures room-won.json still carries winId "win_teammate"; the wall in fixture mode taps it.
    const fx = fixtures.payForwardVerified();
    if (fx.payForward.winId === winId) return Response.json(fx);
    return errorResponse(404, `win ${winId} not found`, "not_found");
  }
  if (!pf) return errorResponse(404, `win ${winId} has no pay-forward (not verified, or CREEM was unavailable)`, "not_found");

  const logged = creemState.redeemLog.get(pf.code.toUpperCase())?.size ?? 0;
  const redeemCount = Math.max(logged, pf.redeemCount);
  pf = { ...pf, redeemCount, redeemCountSource: redeemCount > 0 ? "webhook_log" : pf.redeemCountSource };

  const res: Res = { payForward: pf };
  try {
    res.creemRedeemCount = await getRedeemCount(pf.creemDiscountId);
  } catch {
    /* CREEM unreachable or slower than 2 s: creemRedeemCount is omitted, the webhook-log number stands */
  }
  return Response.json(res);
}

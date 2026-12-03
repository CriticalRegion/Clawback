import { fixtures } from "@/lib/fixtures";

// FIXTURE: pay-forward from win-verified.json. Real: refresh redeemCount from CREEM GET /v1/discounts/{id}.
export async function GET(_req: Request, { params }: { params: Promise<{ winId: string }> }) {
  const { winId } = await params;
  const res = fixtures.payForwardVerified();
  res.payForward.winId = winId;
  return Response.json(res);
}

import type { EvidenceResponse } from "@/contracts/api";
import { getSources, refreshedAt } from "@/lib/evidence";
import { errorResponse } from "@/lib/fixtures";

// GET /api/evidence?planKey=…: cached Keenable sources, the operator's own first.
export async function GET(req: Request) {
  const planKey = new URL(req.url).searchParams.get("planKey");
  if (!planKey) return errorResponse(400, "planKey is required", "bad_request");
  const sources = await getSources(planKey);
  if (sources.length === 0) return errorResponse(404, "no evidence cached for this plan", "not_found");
  const res: EvidenceResponse = { planKey, sources, refreshedAt };
  return Response.json(res);
}

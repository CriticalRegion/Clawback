import type { DealsRequest } from "@/contracts/types";
import { findDeals } from "@/lib/deals";
import { errorResponse, readJson } from "@/lib/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/deals {query, priceCents?, budgetMs?}: any product's best price across FI/EU shops, read through Keenable.
// Answers within ~4 s: pages read in time are LIVE, the rest come from earlier reads labelled REPLAY.
export async function POST(req: Request) {
  const body = await readJson<DealsRequest & { budgetMs?: number }>(req);
  const query = typeof body?.query === "string" ? body.query.trim().replace(/\s+/g, " ") : "";
  if (query.length < 2 || query.length > 120) return errorResponse(400, "send {query: \"Dyson V15\"} (2-120 characters)", "bad_request");
  const priceCents = typeof body?.priceCents === "number" && body.priceCents > 0 ? Math.round(body.priceCents) : undefined;
  const budgetMs = typeof body?.budgetMs === "number" ? Math.min(Math.max(body.budgetMs, 1_000), 20_000) : undefined;
  return Response.json(await findDeals(query, priceCents, { budgetMs }));
}

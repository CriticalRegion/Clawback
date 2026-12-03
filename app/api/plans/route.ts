import { plansResponse } from "@/lib/evidence";

// GET /api/plans?country=FI|DE: plans from the Keenable cache (REPLAY).
export async function GET(req: Request) {
  const country = new URL(req.url).searchParams.get("country");
  return Response.json(await plansResponse(country === "FI" || country === "DE" ? country : undefined));
}

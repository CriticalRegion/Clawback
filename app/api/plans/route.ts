import { fixtures } from "@/lib/fixtures";

// FIXTURE: plans.json (owner @bhavin replaces with lib/evidence listPlans). ?country=FI|DE filters.
export async function GET(req: Request) {
  const res = fixtures.plans();
  const country = new URL(req.url).searchParams.get("country");
  if (country === "FI" || country === "DE") res.plans = res.plans.filter((p) => p.country === country);
  return Response.json(res);
}

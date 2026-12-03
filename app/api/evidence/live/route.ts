import { fixtures } from "@/lib/fixtures";

// FIXTURE: evidence-live.json (owner @bhavin: the one live Keenable call, falls back to REPLAY).
export async function POST() {
  return Response.json(fixtures.evidenceLive());
}

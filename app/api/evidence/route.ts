import { fixtures } from "@/lib/fixtures";

// FIXTURE: evidence-dna-400m.json (owner @bhavin). Returns the DNA 400M sources whatever ?planKey= is.
export async function GET() {
  return Response.json(fixtures.evidenceDna400m());
}

import { fixtures } from "@/lib/fixtures";

// FIXTURE: mustkeep-dna-400m.json (owner @bhavin). Real version also emits `mustkeep.applied` on the room.
export async function POST() {
  return Response.json(fixtures.mustkeepDna400m());
}

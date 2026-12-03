import { fixtures } from "@/lib/fixtures";

// FIXTURE: join-judge1.json; id "p_judge2" returns gift-judge2.json (participant + gift). Real: store.getParticipant.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return Response.json(id === "p_judge2" ? fixtures.giftJudge2() : fixtures.joinJudge1());
}

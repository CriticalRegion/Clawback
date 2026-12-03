import { fixtures } from "@/lib/fixtures";

// FIXTURE: pack-paid.json; ?fixture=pending returns pack-pending.json. The id is echoed back.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pending = new URL(req.url).searchParams.get("fixture") === "pending";
  const res = pending ? fixtures.packPending() : fixtures.packPaid();
  res.pack.id = id;
  return Response.json(res);
}

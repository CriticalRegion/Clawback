// FIXTURE: acknowledges everything. Real: verify `creem-signature` (HMAC, CREEM_WEBHOOK_SECRET), idempotent on event id.
export async function POST() {
  return Response.json({ ok: true });
}

import { timingSafeEqual } from "node:crypto";
import { errorResponse } from "@/lib/fixtures";

/**
 * Guard for stage-changing routes (room reset, posting a win) on a public deploy.
 * ADMIN_TOKEN unset (local dev, rehearsal): open, as before. Set: the request needs header `x-admin-token`.
 * Returns a 401 Response to send back, or null when the request may go on.
 */
export function adminGuard(req: Request): Response | null {
  const want = process.env.ADMIN_TOKEN;
  if (!want) return null;
  const got = Buffer.from(req.headers.get("x-admin-token") ?? "");
  const exp = Buffer.from(want);
  if (got.length === exp.length && timingSafeEqual(got, exp)) return null;
  return errorResponse(401, "x-admin-token header missing or wrong", "bad_request"); // contracts ErrorCode has no 'unauthorized'
}

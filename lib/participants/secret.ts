import { timingSafeEqual } from "node:crypto";
import type { Participant } from "@/contracts/types";

// Server only. The join hands the phone a one-time secret (kept in its localStorage); the offer box and the pack
// contents ask for it back in the x-participant-secret header, so knowing a participant id (public in room state) is
// not enough to post an offer as someone else. Participants stored before this existed have no secret: unchanged.
export const SECRET_HEADER = "x-participant-secret";

type Stored = Participant & { secret?: string };

export const newSecret = () => crypto.randomUUID();

/** The participant as any response may show it: never the secret. */
export function publicParticipant(p: Participant): Participant {
  const { secret, ...rest } = p as Stored;
  void secret;
  return rest;
}

/** True when the request carries this participant's secret, or the participant has none (joined before secrets). */
export function holdsSecret(p: Participant, req: Request): boolean {
  const want = (p as Stored).secret;
  if (!want) return true;
  const got = req.headers.get(SECRET_HEADER) ?? "";
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

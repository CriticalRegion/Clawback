// The one-time secret the join returns, kept on this phone: the offer box and the pack contents send it back.
const key = (participantId: string) => `clawback:secret:${participantId}`;

export function saveSecret(participantId: string, secret: string | undefined) {
  if (!secret) return;
  try { localStorage.setItem(key(participantId), secret); } catch { /* private mode: the offer box answers 403 */ }
}

/** { "x-participant-secret": … } when this phone joined as that participant, else {}. */
export function secretHeader(participantId: string): Record<string, string> {
  try {
    const s = localStorage.getItem(key(participantId));
    return s ? { "x-participant-secret": s } : {};
  } catch {
    return {};
  }
}

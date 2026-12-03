import { useEffect, useRef, useState } from "react";
import { getRoomState, NotFoundError } from "@/lib/api";
import type { RoomState } from "@/lib/types";

export type RoomStatus = "loading" | "ok" | "stale" | "error" | "missing";

/** Polls GET /api/rooms/:roomId/state every second. Keeps the last good state when a poll fails (stage wifi). */
export function useRoomState(roomId: string, everyMs = 1000) {
  const [state, setState] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<RoomStatus>("loading");
  const [lostAt, setLostAt] = useState<string | null>(null);
  const fails = useRef(0);

  useEffect(() => {
    let alive = true;
    let busy = false;
    setState(null);
    setStatus("loading");
    const tick = async () => {
      if (busy) return; // never stack polls on a slow network
      busy = true;
      try {
        const next = await getRoomState(roomId, AbortSignal.timeout(Math.max(everyMs * 4, 4000)));
        if (!alive) return;
        fails.current = 0;
        setLostAt(null);
        setState(next);
        setStatus("ok");
      } catch (e) {
        if (!alive) return;
        if (e instanceof NotFoundError) {
          // The room doesn't exist: say so and stop polling. Network errors and 5xx keep retrying.
          setStatus("missing");
          clearInterval(id);
          return;
        }
        fails.current += 1;
        if (fails.current === 1) setLostAt(new Date().toISOString());
        setStatus((s) => (s === "loading" && fails.current >= 3 ? "error" : s === "ok" || s === "stale" ? "stale" : s));
      } finally {
        busy = false;
      }
    };
    const id = setInterval(tick, everyMs);
    void tick();
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [roomId, everyMs]);

  return { state, status, lostAt };
}

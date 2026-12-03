"use client";
import { useEffect, useRef, useState } from "react";
import type { RoomState } from "@/contracts/types";

export type RoomStatus = "loading" | "ok" | "stale" | "error" | "missing";

/** Polls GET /api/rooms/:roomId/state every second. Keeps the last good state when a poll fails (stage wifi). */
export function useRoomState(roomId: string, fixture: string | null, everyMs = 1000) {
  const [state, setState] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<RoomStatus>("loading");
  const [lostAt, setLostAt] = useState<string | null>(null);
  const fails = useRef(0);

  useEffect(() => {
    let alive = true;
    const url = `/api/rooms/${encodeURIComponent(roomId)}/state${fixture ? `?fixture=${encodeURIComponent(fixture)}` : ""}`;
    const tick = async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 404 && alive) {
          // The room doesn't exist: say so once and stop polling. Network errors and 5xx keep retrying.
          setStatus("missing");
          clearInterval(id);
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const next = (await res.json()) as RoomState;
        if (!alive) return;
        fails.current = 0;
        setLostAt(null);
        setState(next);
        setStatus("ok");
      } catch {
        if (!alive) return;
        fails.current += 1;
        if (fails.current === 1) setLostAt(new Date().toISOString());
        // One slow or failed poll is not a lost room (a cold route compiling, a wifi blip): say so after three in a row.
        if (fails.current >= 3) setStatus((s) => (s === "loading" || s === "error" ? "error" : "stale"));
      }
    };
    const id = setInterval(tick, everyMs);
    tick();
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [roomId, fixture, everyMs]);

  return { state, status, lostAt };
}

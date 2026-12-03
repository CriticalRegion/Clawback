"use client";
import { useEffect, useRef, useState } from "react";
import type { RoomState } from "@/contracts/types";

export type RoomStatus = "loading" | "ok" | "stale" | "error";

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
        setStatus((s) => (s === "loading" && fails.current >= 3 ? "error" : s === "ok" || s === "stale" ? "stale" : s));
      }
    };
    tick();
    const id = setInterval(tick, everyMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [roomId, fixture, everyMs]);

  return { state, status, lostAt };
}

import { useEffect, useRef, useState } from "react";
import { parseSpokenPrice } from "@/lib/verdict";

type Rec = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; abort(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };

/** Listen once for a spoken price. Always stops within 8 seconds so the page never hangs. */
export function useVoicePrice(onPrice: (n: number) => void) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);
  const rec = useRef<Rec | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w["SpeechRecognition"] || w["webkitSpeechRecognition"]));
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stop() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    try { rec.current?.abort(); } catch { /* already stopped */ }
    rec.current = null;
    setListening(false);
  }

  function start() {
    const w = window as unknown as Record<string, new () => Rec>;
    const Ctor = w["SpeechRecognition"] || w["webkitSpeechRecognition"];
    if (!Ctor) { setMessage("Voice isn't available in this browser. Type the price instead."); return; }
    stop();
    setMessage(null);
    const r = new Ctor();
    r.lang = navigator.language || "en-GB";
    r.interimResults = false;
    r.maxAlternatives = 3;
    r.onresult = (e) => {
      const alts = Array.from(e.results[0] ?? []).map((a) => a.transcript);
      const price = alts.map(parseSpokenPrice).find((p) => p != null);
      if (price != null) onPrice(price);
      else setMessage(`Heard "${alts[0] ?? ""}" but no price. Try "two euros fifty".`);
      stop();
    };
    r.onerror = (e) => {
      setMessage(e.error === "not-allowed" ? "Microphone access was blocked. Allow it or type the price." : "Didn't catch that. Try again or type the price.");
      stop();
    };
    r.onend = () => { if (timer.current) clearTimeout(timer.current); setListening(false); };
    rec.current = r;
    try {
      r.start();
      setListening(true);
      timer.current = setTimeout(() => { setMessage("Didn't hear anything. Tap the mic and say the price."); stop(); }, 8000);
    } catch {
      setMessage("Couldn't start the microphone. Type the price instead.");
      stop();
    }
  }
  return { listening, message, supported, start, stop };
}

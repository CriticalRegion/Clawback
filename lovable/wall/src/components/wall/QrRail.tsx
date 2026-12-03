import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR to <origin>/join?room=<roomId>, with the URL printed under it. Takes whatever height the rail has left. */
export default function QrRail({ roomId, compact }: { roomId: string; compact: boolean }) {
  const url = `${window.location.origin}/join?room=${encodeURIComponent(roomId)}`;
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 2, color: { dark: "#000000", light: "#f7f6f4" } })
      .then((s) => !off && setSvg(s))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [url]);
  const shown = url.replace(/^https?:\/\//, "");
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[0.6vw]">
      <div className="relative min-h-0 flex-1" style={{ minHeight: 72 }}>
        {svg && (
          <div
            role="img"
            aria-label={`QR code: ${url}`}
            className="absolute inset-0 [&>svg]:h-full [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:rounded-[18px]"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>
      <div className="flex-none">
        <div style={{ fontSize: "var(--wall-meta)", color: "var(--text)" }}>{compact ? "Scan to check your plan" : "Scan to join"}</div>
        <div className="font-figure" style={{ fontSize: "var(--wall-meta)", lineHeight: 1.25, color: "var(--text-2)", overflowWrap: "anywhere" }}>
          {shown}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Link } from "@tanstack/react-router";

/** QR code that opens the in-store scanner on a phone. Desktop only. */
export function QrToScan() {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toString(`${window.location.origin}/scan`, { type: "svg", margin: 0, color: { dark: "#f4f2f6", light: "#00000000" } })
      .then(setSvg)
      .catch(() => setSvg(null));
  }, []);
  return (
    <div className="hidden items-center gap-6 border border-border p-5 md:flex">
      <div className="size-28 shrink-0" aria-label="QR code to open the scanner" role="img" dangerouslySetInnerHTML={svg ? { __html: svg } : undefined} />
      <div>
        <h2 className="text-3xl">In a shop right now?</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">Scan this with your phone camera. Snap the product, say the shelf price, and see in seconds if it's cheaper elsewhere.</p>
        <Link to="/scan" className="mt-3 inline-block text-sm text-primary hover:underline">Or open the scanner here</Link>
      </div>
    </div>
  );
}

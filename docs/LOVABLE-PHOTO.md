# Photo check for the Lovable app

"Take a picture of something you pay for" → the same Clawback check. The Lovable app only shrinks the photo and sends it.
Our server does the rest: Claude reads the name printed in the photo, Keenable finds who sells it for less today, and
code checks every price word for word. The photo is never stored or logged.

## The snippet (paste as `src/components/PhotoCheck.tsx`)

```tsx
import { useState } from "react";
const API = "https://clawback-theta.vercel.app/api/photo";
type Res = { seen: { productName: string }; offers: { host: string }[]; best: { index: number; priceCentsInYourPeriod: number } | null; period: string; gapPerYearCents?: number };
const eur = (cents: number) => `€${(cents / 100).toFixed(2)}`;
async function shrink(file: File): Promise<string> { // phone photo → JPEG, max 1280 px, quality 0.8 (a few hundred kB)
  const src: ImageBitmap | HTMLImageElement = await createImageBitmap(file).catch(() => new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image(); img.onload = () => ok(img); img.onerror = fail; img.src = URL.createObjectURL(file); }));
  const k = Math.min(1, 1280 / Math.max(src.width, src.height));
  const c = document.createElement("canvas"); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
  c.getContext("2d")!.drawImage(src, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.8);
}
export default function PhotoCheck() {
  const [msg, setMsg] = useState(""), [d, setD] = useState<Res | null>(null);
  async function onPick(file?: File) {
    if (!file) return; setD(null); setMsg("Reading your photo…");
    try {
      const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: await shrink(file) }) });
      const j = await r.json();
      if (!r.ok) return setMsg(j.error ?? "That photo didn't go through. Try again.");
      setD(j); setMsg("");
    } catch { setMsg("We couldn't read that photo. Try again, or type the name."); }
  }
  const best = d?.best ? d.offers[d.best.index] : null;
  return (<div>
    <input type="file" accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; onPick(f); }} />
    {msg && <p>{msg}</p>}{d && <p>We read: {d.seen.productName}</p>}
    {d && (best ? <p>Lowest today: {eur(d.best!.priceCentsInYourPeriod)}{d.period === "once" ? "" : ` a ${d.period}`} at {best.host}</p> : <p>No lower price we could check today.</p>)}
    {d?.gapPerYearCents ? <p>{eur(d.gapPerYearCents)} a year less than you pay</p> : null}
  </div>);
}
```

Use it anywhere: `<PhotoCheck />`. No API key, no env var, no package to install.

## The 3 crashes this avoids

1. **Full-size photo.** A phone photo is 3-8 MB and about 12 megapixels. Turning it into base64 in the browser can run a
   phone tab out of memory, and Vercel refuses any request body over 4.5 MB. `shrink()` makes it a few hundred kB first.
   Our server also refuses anything over 1.5 MB with a 413 and a message that says so.
2. **Claude called from the browser.** That needs the Claude key inside the page (anyone can copy it), and Anthropic's
   API blocks browser calls with CORS. Here the browser calls only our `/api/photo`, which allows `*.lovable.app`;
   the key stays on our server.
3. **No try/catch around the fetch.** With no signal, or an error answer, an unhandled rejection blanks the React
   page. Here every failure becomes one line of text: the server's own `error` message, or "Try again".

## What the API takes and answers

`POST https://clawback-theta.vercel.app/api/photo`, JSON body:

- `image` (required): `"data:image/jpeg;base64,..."`. JPEG, PNG or WebP, at most 1.5 MB.
- `youPayCents` (optional): what you pay, in cents. Left out, the price printed in the photo is used, if there is one.
- `period` (optional): `"month"`, `"year"` or `"once"`. `student` (optional): `true` to also look for student prices.

A 200 answer is the same as `/api/anything` (`offers`, `best`, `period`, `youPayCents`, `gapCents`, `gapPerYearCents`)
plus `seen: { productName, priceSeenCents?, kind }`, where `kind` is `product`, `subscription`, `bill` or `unknown`.
`best` is `null` when no page had a price we could check; `gapPerYearCents` is only there when you pay more.

Errors are `{ error, code }`:

| Status | Meaning |
| --- | --- |
| 400 | Not a JPEG, PNG or WebP data URL |
| 413 | Photo over 1.5 MB: shrink it first |
| 422 | We couldn't read a product name in that photo |
| 429 | More than 5 photos a minute from one network, or the hourly search budget is used up |
| 502 | Claude didn't answer in 8 s: try again |
| 503 | Photo reading is switched off on the server (no Claude key) |

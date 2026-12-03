import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Mic, MicOff, RotateCcw } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/AppShell";
import { CurrencyPicker } from "@/components/app/CurrencyPicker";
import { ErrorBox, Loading } from "@/components/app/Loading";
import { OfferList, VerdictCard } from "@/components/app/PriceResults";
import { usePriceCheck } from "@/hooks/use-price-check";
import { UsedToggle } from "@/components/app/UsedToggle";
import { useVoicePrice } from "@/hooks/use-voice-price";
import { identifyProduct } from "@/lib/prices.functions";
import { useLocal, type Currency } from "@/lib/store";

export const Route = createFileRoute("/scan")({
  head: () => ({ meta: [
    { title: "Scan in store · Clawback" },
    { name: "description", content: "Snap a product, say or type the shelf price, and see if it's cheaper elsewhere." },
    { property: "og:title", content: "Scan in store · Clawback" },
    { property: "og:description", content: "Snap a product and check the shelf price in seconds." },
  ] }),
  component: Scan,
});

/** Shrink photos before upload: full-size phone photos are 5–15 MB and stall the request. */
async function shrink(file: File, max = 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.8);
  } finally { URL.revokeObjectURL(url); }
}

function Scan() {
  const identify = useServerFn(identifyProduct);
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [idState, setIdState] = useState<"idle" | "loading" | "error">("idle");
  const [idError, setIdError] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useLocal<Currency>("clawback.currency", "EUR");
  const { result, loading, run, reset, last, toggleUsed } = usePriceCheck();
  const voice = useVoicePrice((n) => setPrice(n.toFixed(2)));

  async function onFile(f: File | undefined) {
    if (!f) return;
    reset(); setName(""); setIdState("loading");
    try {
      const data = await shrink(f);
      setPhoto(data);
      const r = await identify({ data: { image: data } });
      if (r.ok) { setName(r.name); setIdState("idle"); }
      else { setIdError(r.error); setIdState("error"); }
    } catch {
      setIdError("Couldn't read that photo. Try again or type the product name."); setIdState("error");
    }
  }

  const priceNum = parseFloat(price.replace(",", "."));
  const canCheck = name.trim().length >= 2 && priceNum > 0 && !loading;

  return (
    <>
      <PageHeader title="Scan in store" subtitle="Snap the product, say or type the shelf price, and see in seconds if it's cheaper elsewhere." />
      <div className="grid gap-4 md:grid-cols-2">
        <Panel>
          <p className="mb-3 text-sm font-medium text-muted-foreground">1 · Photo</p>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          <button onClick={() => fileRef.current?.click()} className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-md border border-dashed border-input bg-background hover:border-primary">
            {photo ? <img src={photo} alt="Your product" className="absolute inset-0 size-full object-cover" /> : (
              <span className="flex flex-col items-center gap-2 text-muted-foreground"><Camera className="size-8 text-primary" />Take or choose a photo</span>
            )}
          </button>
          {idState === "loading" && <div className="mt-3"><Loading text="Recognising the product…" /></div>}
          {idState === "error" && <div className="mt-3"><ErrorBox text={idError} /></div>}
        </Panel>
        <Panel>
          <p className="mb-3 text-sm font-medium text-muted-foreground">2 · Product & shelf price</p>
          <label className="text-sm">Product</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Recognised name, or type it"
            className="mb-4 mt-1 h-12 w-full rounded-md border border-input bg-background px-4 outline-none focus:border-primary" />
          <label className="text-sm">Shelf price</label>
          <div className="mt-1 flex gap-2">
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0.00"
              className="h-12 min-w-0 flex-1 rounded-md border border-input bg-background px-4 text-lg tabular-nums outline-none focus:border-primary" />
            {voice.supported && (
              <button type="button" onClick={voice.listening ? voice.stop : voice.start} aria-label={voice.listening ? "Stop listening" : "Say the price"}
                className={`grid size-12 place-items-center rounded-md border ${voice.listening ? "animate-pulse border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary"}`}>
                {voice.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
              </button>
            )}
          </div>
          {voice.listening && <p className="mt-2 text-sm text-primary">Listening… say the price, e.g. "two euros forty-nine".</p>}
          {voice.message && <p className="mt-2 text-sm text-muted-foreground">{voice.message}</p>}
          <div className="mt-4 flex items-center justify-between gap-3">
            <CurrencyPicker value={currency} onChange={setCurrency} />
            <button disabled={!canCheck} onClick={() => run(name.trim(), priceNum, currency)}
              className="h-12 flex-1 rounded-md bg-primary px-5 font-medium text-primary-foreground disabled:opacity-50">Is this a good deal?</button>
          </div>
        </Panel>
      </div>
      <div className="mt-6 space-y-4">
        {loading && <Loading text="Checking other shops… a few seconds." />}
        {result && !result.ok && <ErrorBox text={result.error} onRetry={() => run(name.trim(), priceNum, currency)} />}
        {result?.ok && (<>
          <VerdictCard r={result} /><UsedToggle check={last} onToggle={toggleUsed} />
          <OfferList r={result} />
          <button onClick={() => { reset(); setPhoto(null); setName(""); setPrice(""); }} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><RotateCcw className="size-4" />Scan another</button>
        </>)}
      </div>
    </>
  );
}

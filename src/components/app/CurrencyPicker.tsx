import type { Currency } from "@/lib/store";
import { SYMBOL } from "@/lib/store";

export function CurrencyPicker({ value, onChange }: { value: Currency; onChange: (c: Currency) => void }) {
  return (
    <div role="radiogroup" aria-label="Currency" className="inline-flex rounded-md border border-input bg-background p-1">
      {(["EUR", "GBP", "USD"] as Currency[]).map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} onClick={() => onChange(c)}
          className={`h-9 w-10 rounded-lg text-sm transition-colors ${value === c ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          {SYMBOL[c]}
        </button>
      ))}
    </div>
  );
}

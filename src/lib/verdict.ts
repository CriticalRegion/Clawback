export type Offer = {
  shop: string;
  url: string;
  title: string;
  price: number;
  currency: string;
  quote: string;
  sameProduct: boolean;
  reason: string;
};

export type Verdict = "great" | "fair" | "overpaid" | "unknown";

/** Matching offers sorted cheapest first; unrelated or invalid ones set aside. */
export function splitOffers(offers: Offer[], currency: string) {
  const valid = offers.filter((o) => Number.isFinite(o.price) && o.price > 0);
  const matches = valid.filter((o) => o.sameProduct && o.currency === currency).sort((a, b) => a.price - b.price);
  const setAside = valid.filter((o) => !(o.sameProduct && o.currency === currency));
  return { matches, setAside };
}

/** Compare what the user paid with the cheapest matching offer. Within 5% counts as fair. */
export function judge(paid: number | null, cheapest: number | null): { verdict: Verdict; overpaidBy: number } {
  if (paid == null || !(paid > 0) || cheapest == null) return { verdict: "unknown", overpaidBy: 0 };
  const diff = Math.round((paid - cheapest) * 100) / 100;
  if (paid <= cheapest) return { verdict: "great", overpaidBy: 0 };
  if (diff <= cheapest * 0.05) return { verdict: "fair", overpaidBy: diff };
  return { verdict: "overpaid", overpaidBy: diff };
}

/** Pull a price out of spoken words like "two euros fifty" or "3,49". */
export function parseSpokenPrice(text: string): number | null {
  const t = text.toLowerCase().replace(/,/g, ".");
  const m = t.match(/(\d+(?:\.\d{1,2})?)(?:\s*(?:euros?|pounds?|dollars?|€|£|\$)\s*(?:and\s*)?(\d{1,2}))?/);
  if (m) {
    const whole = parseFloat(m[1]!);
    const cents = m[2] ? parseInt(m[2], 10) / 100 : 0;
    return Math.round((whole + (m[1]!.includes(".") ? 0 : cents)) * 100) / 100;
  }
  const words: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
  const nums = t.split(/[^a-z]+/).filter((w) => w in words).map((w) => words[w]!);
  if (!nums.length) return null;
  const whole = nums[0]!;
  const rest = nums.slice(1).reduce((a, b) => a + b, 0);
  return rest > 0 && rest < 100 ? whole + rest / 100 : whole;
}

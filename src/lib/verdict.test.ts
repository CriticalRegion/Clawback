import { describe, it, expect } from "vitest";
import { judge, splitOffers, parseSpokenPrice, type Offer } from "./verdict";

const o = (price: number, sameProduct = true, currency = "EUR"): Offer => ({ shop: "S", url: "u", title: "t", price, currency, quote: "q", sameProduct, reason: "" });

describe("verdict", () => {
  it("multipacks and other products never count as the cheapest match", () => {
    const { matches, setAside } = splitOffers([o(45, false), o(1.5), o(1.2)], "EUR");
    expect(matches.map((m) => m.price)).toEqual([1.2, 1.5]);
    expect(setAside).toHaveLength(1);
  });
  it("paying more than 5% above the cheapest is overpaid", () => {
    expect(judge(10, 1.2)).toEqual({ verdict: "overpaid", overpaidBy: 8.8 });
  });
  it("within 5% is fair, at or below is great", () => {
    expect(judge(1.25, 1.2).verdict).toBe("fair");
    expect(judge(1.2, 1.2).verdict).toBe("great");
  });
  it("no matches gives unknown instead of crashing", () => {
    expect(judge(10, null).verdict).toBe("unknown");
  });
  it("reads spoken prices", () => {
    expect(parseSpokenPrice("2,49 euros")).toBe(2.49);
    expect(parseSpokenPrice("two euros fifty")).toBe(2.5);
    expect(parseSpokenPrice("hello")).toBeNull();
  });
});

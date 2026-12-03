import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { askJson, askJsonFast } from "./ai.server";
import { webSearch } from "./firecrawl.server";
import { judge, splitOffers, type Offer } from "./verdict";

const COUNTRY: Record<string, string> = { EUR: "DE", GBP: "GB", USD: "US" };

export type PriceResult =
  | { ok: true; product: string; matches: Offer[]; setAside: Offer[]; verdict: ReturnType<typeof judge>["verdict"]; overpaidBy: number; paid: number | null; currency: string; checkedAt: string }
  | { ok: false; error: string };

const offerSchema = {
  type: "object",
  additionalProperties: false,
  required: ["offers"],
  properties: {
    offers: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["shop", "url", "title", "price", "currency", "quote", "sameProduct", "reason"],
        properties: {
          shop: { type: "string" }, url: { type: "string" }, title: { type: "string" },
          price: { type: "number" }, currency: { type: "string", enum: ["EUR", "GBP", "USD"] },
          quote: { type: "string" }, sameProduct: { type: "boolean" }, reason: { type: "string" },
        },
      },
    },
  },
};

export const checkPrice = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ product: z.string().trim().min(2).max(120), paid: z.number().positive().max(100000).nullable(), currency: z.enum(["EUR", "GBP", "USD"]) }).parse(d))
  .handler(async ({ data }): Promise<PriceResult> => {
    try {
      const pages = await webSearch(`${data.product} price buy online`, { limit: 6, country: COUNTRY[data.currency] ?? "DE" });
      if (!pages.length) return { ok: false, error: `No shops found for "${data.product}". Try a more specific name.` };
      const corpus = pages.map((p, i) => `### Page ${i + 1}\nURL: ${p.url}\nTITLE: ${p.title}\n${p.text.slice(0, 1800)}`).join("\n\n");
      const { offers } = await askJsonFast<{ offers: Offer[] }>({
        name: "offers",
        instructions:
          "You extract shop offers for one product from scraped web pages. Only use prices literally present in the text. " +
          "For each offer give the shop name, the page URL, the listing title, the price for ONE listing as a number, its currency, and a short verbatim quote (max 160 chars) that contains the price. " +
          "Set sameProduct=true ONLY if it is the same product in the same size/quantity the user asked about (e.g. a single 250ml can is NOT the same as a 24-pack; 1 litre is not 6 litres; accessories, cases and refurbished/used items are not the same). If the user gave no size, a single standard unit is the match. Explain briefly in reason. Skip pages without a price. Max 12 offers.",
        text: `Product the user asked about: "${data.product}"\nPreferred currency: ${data.currency}\n\n${corpus}`,
        schema: offerSchema,
      });
      const { matches, setAside } = splitOffers(offers, data.currency);
      const { verdict, overpaidBy } = judge(data.paid, matches[0]?.price ?? null);
      return { ok: true, product: data.product, matches, setAside, verdict, overpaidBy, paid: data.paid, currency: data.currency, checkedAt: new Date().toISOString() };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Something went wrong. Please try again." };
    }
  });

export const identifyProduct = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ image: z.string().startsWith("data:image/").max(8_000_000) }).parse(d))
  .handler(async ({ data }): Promise<{ ok: true; name: string; confident: boolean } | { ok: false; error: string }> => {
    try {
      const r = await askJson<{ name: string; confident: boolean }>({
        name: "product",
        instructions: "Identify the retail product in the photo. Return a short shopping search name with brand, product and size if visible, e.g. 'Red Bull Energy Drink 250ml'. confident=false if unclear.",
        parts: [{ type: "input_text", text: "What product is this?" }, { type: "input_image", image_url: data.image, detail: "auto" }],
        schema: { type: "object", additionalProperties: false, required: ["name", "confident"], properties: { name: { type: "string" }, confident: { type: "boolean" } } },
      });
      return { ok: true, ...r };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Couldn't read the photo." };
    }
  });

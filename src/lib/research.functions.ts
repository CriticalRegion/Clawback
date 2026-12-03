import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { askJsonFast } from "./ai.server";
import { webSearch } from "./firecrawl.server";

export type Finding = { title: string; detail: string; url: string; quote: string };
export type ResearchResult = { ok: true; summary: string; findings: Finding[] } | { ok: false; error: string };

const schema = {
  type: "object", additionalProperties: false, required: ["summary", "findings"],
  properties: {
    summary: { type: "string" },
    findings: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "detail", "url", "quote"], properties: { title: { type: "string" }, detail: { type: "string" }, url: { type: "string" }, quote: { type: "string" } } } },
  },
};

async function research(query: string, task: string): Promise<ResearchResult> {
  try {
    const pages = await webSearch(query, { limit: 5 });
    if (!pages.length) return { ok: false, error: "Nothing found. Try different words." };
    const corpus = pages.map((p) => `URL: ${p.url}\nTITLE: ${p.title}\n${p.text.slice(0, 2000)}`).join("\n\n---\n\n");
    const r = await askJsonFast<{ summary: string; findings: Finding[] }>({
      name: "research", schema,
      instructions: `${task} Only use facts literally present in the pages. Each finding needs the page URL and a short verbatim quote (max 160 chars). Max 6 findings. Summary: 1-2 plain sentences.`,
      text: corpus,
    });
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export const findPerks = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ brand: z.string().trim().min(2).max(80), status: z.enum(["student", "nhs", "teacher", "forces"]) }).parse(d))
  .handler(({ data }) => {
    const who = { student: "student (UNiDAYS, Student Beans, TOTUM)", nhs: "NHS / key worker (Blue Light Card, Health Service Discounts)", teacher: "teacher", forces: "armed forces (Defence Discount Service)" }[data.status];
    return research(`${data.brand} ${who} discount`, `List current ${who} discounts for the brand "${data.brand}": the discount size, which programme offers it, and how to claim.`);
  });

export const checkPlan = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ operator: z.string().trim().min(2).max(60), monthly: z.number().positive().max(1000), data: z.string().trim().max(40) }).parse(d))
  .handler(({ data }) =>
    research(`${data.operator} SIM only deals new customer ${data.data} data price per month`,
      `The user pays ${data.monthly} a month with ${data.operator}${data.data ? ` for ${data.data} data` : ""}. List the operator's current new-customer plans with similar data and their monthly price, so the user can ask for the same deal. In the summary, say how much per month they could save, or that they already pay a good price.`),
  );

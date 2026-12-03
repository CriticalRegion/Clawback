import { streamResponse, streamChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";

type Part =
  | { type: "input_text"; text: string }
  | { type: "input_image"; image_url: string; detail: "auto" };

/** Ask the model for JSON matching `schema`. Streams to completion and parses the final text. */
export async function askJson<T>(opts: {
  name: string;
  instructions: string;
  parts: Part[];
  schema: Record<string, unknown>;
}): Promise<T> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: opts.instructions,
      input: [{ role: "user", content: opts.parts }],
      text: { format: { type: "json_schema", name: opts.name, schema: opts.schema, strict: true } },
    });
    let text = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
    }
    return JSON.parse(text) as T;
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("AI gateway error", e.code, e.httpStatus, e.message);
      if (e.httpStatus === 402) throw new Error("The AI service is out of credits right now.");
      if (e.httpStatus === 429) throw new Error("Too many requests. Wait a moment and try again.");
    } else console.error("AI error", e);
    throw new Error("We couldn't read the results this time. Please try again.");
  }
}

function toFriendly(e: unknown): never {
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus, e.message);
    if (e.httpStatus === 402) throw new Error("The AI service is out of credits right now.");
    if (e.httpStatus === 429) throw new Error("Too many requests. Wait a moment and try again.");
  } else console.error("AI error", e);
  throw new Error("We couldn't read the results this time. Please try again.");
}

/** Fast text-only JSON extraction for price lookups (small, quick model). */
export async function askJsonFast<T>(opts: { name: string; instructions: string; text: string; schema: Record<string, unknown> }): Promise<T> {
  try {
    const stream = await streamChatCompletion({
      model: "google/gemini-3.1-flash-lite",
      messages: [
        { role: "system", content: opts.instructions },
        { role: "user", content: opts.text },
      ],
      response_format: { type: "json_schema", json_schema: { name: opts.name, schema: opts.schema, strict: true } },
    });
    let out = "";
    for await (const ch of stream) out += ch.choices?.[0]?.delta?.content ?? "";
    return JSON.parse(out.replace(/^```(?:json)?\s*|\s*```$/g, "")) as T;
  } catch (e) {
    toFriendly(e);
  }
}

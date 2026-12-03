import { answer, findAnything, type Period } from "@/lib/anything";
import { limited, overHourlyCap } from "@/lib/anything/limit";
import { MAX_IMAGE_BYTES, parseImage, photoReady, readPhoto, type PhotoAnswer } from "@/lib/anything/photo";
import { errorResponse } from "@/lib/fixtures";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/photo {image: "data:image/jpeg;base64,...", youPayCents?, period?, student?}: a photo of something you pay
// for → Claude vision reads the name printed in it → the same Keenable check as /api/anything, plus seen: what was read.
// The photo lives in memory for this one request: never stored, never logged, never in a response. JPEG, PNG or WebP,
// at most 1.5 MB decoded. Callers get 5 photos a minute; the hourly search budget is shared with /api/anything.
interface Body { image?: unknown; youPayCents?: unknown; period?: unknown; student?: unknown }
const parse = (raw: string): Body => { try { const v: unknown = JSON.parse(raw); return v && typeof v === "object" ? (v as Body) : {}; } catch { return {}; } };

// Base64 is 4/3 of the bytes; the rest of the JSON is tiny. Anything longer is refused before it is parsed.
const MAX_BODY_CHARS = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4_096;
const TOO_LARGE = "that photo is too large: the limit is 1.5 MB. Resize it to 1280 px wide, JPEG quality 0.8, before sending";

/** The request body as text, or null as soon as it is longer than the limit (the rest is not read). */
async function bodyText(req: Request): Promise<string | null> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_CHARS || !req.body) return null;
  const reader = req.body.getReader(), dec = new TextDecoder();
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out + dec.decode();
    out += dec.decode(value, { stream: true });
    if (out.length > MAX_BODY_CHARS) { await reader.cancel().catch(() => {}); return null; }
  }
}

export async function POST(req: Request) {
  if (limited(req, "photo")) return errorResponse(429, "too many photos: try again in a minute", "bad_request");
  const raw = await bodyText(req);
  if (raw === null) return errorResponse(413, TOO_LARGE, "bad_request");
  const body = parse(raw);
  const img = parseImage(body.image);
  if (!img.ok) return errorResponse(img.status, img.error, "bad_request");
  if (!photoReady()) return errorResponse(503, "photo reading is switched off on this server (no Claude key): type the name instead", "bad_request");
  if (overHourlyCap()) return errorResponse(429, "the live search budget for this hour is used up: try again later", "bad_request");

  const read = await readPhoto(img);
  if (!read) return errorResponse(502, "we couldn't read that photo in time: try again, or type the name instead", "bad_request");
  if (read.productName.length < 2) return errorResponse(422, "We couldn't read a product name in that photo", "bad_request");

  // What the caller sent wins; otherwise what the photo says; otherwise a product is bought once and the rest monthly.
  const period: Period = body.period === "month" || body.period === "year" || body.period === "once" ? body.period
    : read.period ?? (read.kind === "product" ? "once" : "month");
  const sent = typeof body.youPayCents === "number" && Number.isFinite(body.youPayCents) && body.youPayCents > 0 && body.youPayCents < 10_000_000
    ? Math.round(body.youPayCents) : undefined;
  const result = await findAnything(read.productName, period, body.student === true);
  const out: PhotoAnswer = {
    ...answer(result, period, sent ?? read.priceSeenCents),
    seen: { productName: read.productName, ...(read.priceSeenCents ? { priceSeenCents: read.priceSeenCents } : {}), kind: read.kind, ...(read.mock ? { mock: true as const } : {}) },
  };
  return Response.json(out);
}

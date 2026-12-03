// The share card: a 1200x630 PNG of one win, in the glass look. Pasted /wins/<id> links preview with it.
// Real fields only (lib/wins/share.ts); a demo-offer win says so on the card.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { headers } from "next/headers";
import { ImageResponse } from "next/og";
import { eur, shareCard, type ShareCard } from "@/lib/wins/share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "A Clawback win: money clawed back from a mobile operator, checked against its own new-customer price";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Glass tokens (app/glass.css): the image can't read CSS variables, so the same values live here.
const T = {
  ink: "#101113",
  text: "#f7f6f4",
  text2: "#c9cbce",
  text3: "#9da0a5",
  win: "#ffc457",
  edge: "rgba(255,255,255,0.15)",
  chip: "rgba(255,255,255,0.10)",
};
const DUSK =
  "radial-gradient(circle at 10% -10%, rgba(150,158,170,0.38), rgba(150,158,170,0) 55%), " +
  "radial-gradient(circle at 100% 85%, rgba(190,84,52,0.36), rgba(190,84,52,0) 50%), " +
  "linear-gradient(180deg, #23262a, #0e0f11 75%)";
const GLASS = "linear-gradient(160deg, rgba(255,255,255,0.12), rgba(255,255,255,0.045) 55%, rgba(255,255,255,0.065))";

type Font = { name: string; data: Buffer; weight: 400 | 500; style: "normal" };
let fonts: Promise<Font[]> | null = null;
/** Martian Mono for the figures, Atkinson Hyperlegible Next for words (the app's two faces). Missing files → next/og's default sans. */
function loadFonts(): Promise<Font[]> {
  fonts ??= (async () => {
    const dir = join(process.cwd(), "assets", "fonts");
    const one = async (file: string, name: string, weight: 400 | 500): Promise<Font | null> =>
      readFile(join(dir, file)).then((data) => ({ name, data, weight, style: "normal" as const })).catch(() => null);
    const all = await Promise.all([
      one("MartianMono-Medium.ttf", "Martian Mono", 500),
      one("AtkinsonHyperlegibleNext-Regular.ttf", "Atkinson", 400),
      one("AtkinsonHyperlegibleNext-Medium.ttf", "Atkinson", 500),
    ]);
    return all.filter((f): f is Font => f !== null);
  })();
  return fonts;
}

async function siteHost(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host) return host.split(",")[0].trim();
  } catch {
    /* no request context */
  }
  return process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "clawback-theta.vercel.app";
}

function Win({ c, host }: { c: ShareCard; host: string }) {
  const badges = ["Verified in code", c.paidWithCreem ? "Paid with CREEM" : c.paidForward ? "Paid forward with CREEM" : null, c.source ? "Read with Keenable" : null].filter(
    (b): b is string => b !== null,
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
      <div style={{ display: "flex", alignItems: "baseline" }}>
        <span style={{ fontFamily: "Martian Mono", fontWeight: 500, fontSize: 132, color: T.win, letterSpacing: -4, lineHeight: 1 }}>{eur(c.clawedCents)}</span>
        <span style={{ fontSize: 56, color: T.text, marginLeft: 24 }}>clawed back</span>
      </div>
      <div style={{ display: "flex", marginTop: 22, fontSize: 36, fontWeight: 500, color: T.text }}>
        {`${c.operatorName} ${c.planName}`}
        <span style={{ fontWeight: 400, color: T.text2, marginLeft: 18 }}>{`${eur(c.savedCentsPerMonth)} a month × ${c.months}`}</span>
      </div>
      {c.source && (
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 14, fontSize: 30, color: T.text2, lineHeight: 1.35 }}>
          <span>{`${c.operatorName} sells this plan to new customers for\u00a0`}</span>
          <span style={{ fontFamily: "Martian Mono", fontWeight: 500, fontSize: 28, color: T.text }}>{eur(c.source.priceCents)}</span>
          <span>{`\u00a0(${c.source.host}, ${c.source.date})`}</span>
        </div>
      )}
      <div style={{ display: "flex", flexGrow: 1 }} />
      <div style={{ display: "flex", marginTop: 16, fontSize: 26, color: T.text2 }}>{badges.join("  ·  ")}</div>
      {c.scripted && <div style={{ display: "flex", marginTop: 6, fontSize: 24, color: T.text }}>Scripted read: Claude was unavailable</div>}
      <div style={{ display: "flex", marginTop: 14, fontSize: 30, color: T.text }}>
        <span>{"Your plan might be next:\u00a0"}</span>
        <span style={{ fontWeight: 500 }}>{`${host}/join`}</span>
      </div>
    </div>
  );
}

function Plain({ title, line, host }: { title: string; line: string; host: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
      <div style={{ display: "flex", fontSize: 64, fontWeight: 500, color: T.text }}>{title}</div>
      <div style={{ display: "flex", marginTop: 20, fontSize: 32, color: T.text2 }}>{line}</div>
      <div style={{ display: "flex", flexGrow: 1 }} />
      <div style={{ display: "flex", fontSize: 30, color: T.text }}>
        <span>{"Check your own plan:\u00a0"}</span>
        <span style={{ fontWeight: 500 }}>{`${host}/join`}</span>
      </div>
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ winId: string }> }) {
  const { winId } = await params;
  const [c, host, loaded] = await Promise.all([shareCard(winId).catch(() => null), siteHost(), loadFonts()]);
  const ok = c !== null && c.verified && c.clawedCents > 0;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 44, backgroundColor: T.ink, backgroundImage: DUSK, fontFamily: "Atkinson", color: T.text }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            padding: "40px 52px 44px",
            borderRadius: 28,
            border: `1px solid ${T.edge}`,
            backgroundColor: "rgba(24,26,29,0.42)",
            backgroundImage: GLASS,
            boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 34 }}>
            <span style={{ fontSize: 30, fontWeight: 500, color: T.text2 }}>Clawback</span>
            {ok && c.demo && (
              <span style={{ display: "flex", padding: "8px 20px", borderRadius: 999, border: `1px solid ${T.edge}`, backgroundColor: T.chip, fontSize: 24, color: T.text }}>
                Demo offer, written by the Clawback team
              </span>
            )}
          </div>
          {ok ? (
            <Win c={c} host={host} />
          ) : c ? (
            <Plain title="This offer isn't verified yet" line={`It doesn't match ${c.operatorName}'s dated new-customer price.`} host={host} />
          ) : (
            <Plain title="Prove what your operator charges new customers" line="Then claw the difference back." host={host} />
          )}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: loaded.length ? loaded : undefined,
      // A verified win doesn't change; anything else may become one, so don't let a preview cache it for a year.
      headers: { "cache-control": ok ? "public, max-age=3600" : "no-store" },
    },
  );
}

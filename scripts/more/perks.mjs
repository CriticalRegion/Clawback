// Reads the official pages for "Perks you already have" with Keenable (fetch, max_age 0), checks in code that every
// quote is a verbatim substring of the fetched text and that every number we use appears in its quote, and writes
// data/more/perks.json. Nothing is typed in by a model. Run: node scripts/more/perks.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";

if (existsSync(".env.local")) {
  for (const l of readFileSync(".env.local", "utf8").split("\n")) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const KEY = process.env.KEENABLE_API_KEY;
const BASE = process.env.KEENABLE_BASE_URL || "https://api.keenable.ai/v1";

// role: eligibility (what you need) | free (what is free) | price (normal price) | fx (EUR rate)
const SRC = {
  spStudent: "https://www.spotify.com/fi/student/",
  spPremium: "https://www.spotify.com/fi/premium/",
  nPricing: "https://www.notion.com/pricing",
  nEdu: "https://www.notion.com/help/notion-for-education",
  nRelease: "https://www.notion.com/releases/2024-06-26",
  ghStudents: "https://education.github.com/students",
  ghLic: "https://docs.github.com/en/billing/concepts/product-billing/github-copilot-licenses",
  ecb: "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html",
  msEdu: "https://www.microsoft.com/en-us/education/products/office",
  jbSupport: "https://support.jetbrains.com/hc/en-us/articles/40249736472850-Is-the-Ultimate-subscription-free-for-students-and-teachers",
  figma: "https://help.figma.com/hc/en-us/articles/360041061214-Figma-for-Education",
};

const OPTIONS = [
  {
    id: "spotify", name: "Spotify Premium Student", short: "Music", kind: "discount",
    pitch: "Cheaper, not free: the student price instead of the Individual price.",
    claim: { label: "Spotify student page", url: "https://www.spotify.com/fi/student/" },
    needs: "Enrolled at an accepted higher-education institution in Finland, 18 or older.",
    sources: [
      { role: "eligibility", url: SRC.spStudent, quote: "Kyllä, jos olet kirjoilla hyväksytyssä korkeakoulussa, joka täyttää tarjouksen ehdot, ja olet yli 18-vuotias.", gloss: "Yes, if you are enrolled at an approved university that meets the offer's terms, and you are over 18." },
      { role: "free", url: SRC.spStudent, quote: "Sinulta veloitetaan 7,49 € kuukausittain.", gloss: "You are charged €7.49 a month.", number: "7,49" },
      { role: "price", url: SRC.spStudent, quote: "Yksilö-Premiumiksi, jonka hinta on 12,99 €/kk.", gloss: "Individual Premium, which costs €12.99 a month.", number: "12,99" },
      { role: "price", url: SRC.spPremium, quote: "3 kuukautta hintaan 0 €, minkä jälkeen 12,99 €/kk.", gloss: "3 months for €0, then €12.99 a month (Individual Premium).", number: "12,99" },
    ],
    calc: { type: "diff-monthly", paidNumber: "12,99", freeNumber: "7,49" },
  },
  {
    id: "notion", name: "Notion Plus (Education)", short: "Notes", kind: "free",
    pitch: "The paid Plus plan, free for one member while you study.",
    claim: { label: "Notion for Education", url: "https://www.notion.com/product/notion-for-education" },
    needs: "Sign in to Notion with your school email address.",
    sources: [
      { role: "eligibility", url: SRC.nEdu, quote: "It’s available for students or teachers signed in with their education institution's email per the WHED.", gloss: "Students or teachers signed in with their school email." },
      { role: "free", url: SRC.nPricing, quote: "The Plus Plan (with a 1-member limit) is free for students and educators.", gloss: "Plus is free for students and educators." },
      { role: "price", url: SRC.nRelease, quote: "| EUR | €9.50 | €11.50 |", gloss: "Notion's release note of 26 Jun 2024: Plus costs €9.50 per member a month billed annually (€11.50 monthly).", number: "9.50" },
    ],
    calc: { type: "monthly", number: "9.50" },
  },
  {
    id: "github", name: "GitHub Student Pack + Copilot", short: "Code", kind: "free",
    pitch: "Free GitHub Pro and Copilot Student for verified students.",
    claim: { label: "GitHub Student Developer Pack", url: "https://education.github.com/pack" },
    needs: "Degree or diploma student aged 13+ with a school-issued email or dated proof of enrolment.",
    sources: [
      { role: "eligibility", url: SRC.ghStudents, quote: "All you need is a school-issued email address and/or official, dated proof of enrollment.", gloss: "A school-issued email or dated proof of enrolment." },
      { role: "free", url: SRC.ghLic, quote: "Copilot Student: access to Copilot premium features at no cost.", gloss: "Copilot Student is free." },
      { role: "price", url: SRC.ghLic, quote: "Copilot Pro: $10 USD per calendar month.", gloss: "Copilot Pro, the paid plan, costs US$10 a month.", number: "10" },
      { role: "fx", url: SRC.ecb, quote: "**2** 1.0856", gloss: "ECB euro reference rate, 2 Dec 2026: €1 = US$1.0856.", number: "1.0856" },
    ],
    calc: { type: "usd-monthly", number: "10", fxNumber: "1.0856" },
  },
];

const ALSO = [
  { id: "microsoft", name: "Microsoft 365 for Education", why: "Free, but web apps only, so it is not the same product as the paid desktop plan: not given a €.", url: SRC.msEdu, quote: "Microsoft donates Office 365 A1 for Education to eligible institutions (for educators and students) at no cost", claim: "https://www.microsoft.com/en-us/education/products/office" },
  { id: "jetbrains", name: "JetBrains Student Pack", why: "Free Ultimate IDEs. We did not prove a € price for it: no €.", url: SRC.jbSupport, quote: "The Ultimate subscription remains free for students, teachers, and educational institutions", claim: "https://www.jetbrains.com/shop/eform/students" },
  { id: "figma", name: "Figma Education (Professional)", why: "Free Professional plan. We did not prove a € price: no €.", url: SRC.figma, quote: "Students and educators enrolled in a higher education, approved bootcamp, or secondary/high school get the Professional plan.", claim: "https://www.figma.com/education/apply" },
];

async function fetchOne(url) {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/fetch${KEY ? "" : "/public"}`, {
    method: "POST", signal: AbortSignal.timeout(90000),
    headers: { "Content-Type": "application/json", "X-Keenable-Title": "clawback", ...(KEY ? { "X-API-Key": KEY } : {}) },
    body: JSON.stringify({ urls: [url], retrieval: { max_age_hours: 0 } }),
  });
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  const j = await res.json();
  const p = (j.results ?? [])[0];
  return { content: p?.content ?? "", publishedAt: p?.published_at ?? null, latencyMs: Date.now() - t0, error: p?.error?.code ?? null };
}
const norm = (s) => s.replace(/\s+/g, " ").trim();
const pages = {};
for (const u of new Set([...OPTIONS.flatMap((o) => o.sources.map((s) => s.url)), ...ALSO.map((a) => a.url)])) {
  try { pages[u] = { ...(await fetchOne(u)), fetchedAt: new Date().toISOString() }; }
  catch (e) { pages[u] = { content: "", publishedAt: null, latencyMs: 0, error: String(e.message), fetchedAt: new Date().toISOString() }; }
  console.log(u.slice(0, 80), pages[u].content.length, pages[u].error ?? "ok");
}
const num = (s) => Number(s.replace(",", "."));
const host = (u) => new URL(u).host.replace(/^www\./, "");
function check(s) {
  const pg = pages[s.url];
  const text = norm(pg.content);
  const verbatim = s.quote.length <= 200 && text.includes(norm(s.quote));
  const numberOk = !s.number || (verbatim && s.quote.includes(s.number));
  return { url: s.url, host: host(s.url), role: s.role, quote: s.quote, gloss: s.gloss ?? null, number: s.number ?? null,
    publishedAt: pg.publishedAt, fetchedAt: pg.fetchedAt, latencyMs: pg.latencyMs, mode: "REPLAY", verified: verbatim && numberOk };
}
const r2 = (x) => Math.round(x * 100) / 100;
const out = { generatedAt: new Date().toISOString(), options: [], also: [] };
for (const o of OPTIONS) {
  const sources = o.sources.map(check);
  const ok = (role) => sources.filter((s) => s.role === role && s.verified);
  const elig = ok("eligibility")[0], free = ok("free")[0], price = ok("price"), fx = ok("fx")[0];
  let annualEur = null, annualNote = null, exact = true;
  const c = o.calc;
  if (elig && free && price.length) {
    const priceSrc = price.find((s) => s.number === (c.paidNumber ?? c.number));
    if (c.type === "diff-monthly" && priceSrc && free.number === c.freeNumber) {
      annualEur = r2((num(c.paidNumber) - num(c.freeNumber)) * 12);
      annualNote = `(€${c.paidNumber.replace(",", ".")} − €${c.freeNumber.replace(",", ".")}) × 12 months`;
    } else if (c.type === "monthly" && priceSrc) {
      annualEur = r2(num(c.number) * 12);
      annualNote = `€${c.number} × 12 months`;
    } else if (c.type === "usd-monthly" && priceSrc && fx) {
      annualEur = r2((num(c.number) * 12) / num(c.fxNumber)); exact = false;
      annualNote = `US$${c.number} × 12 ÷ ${c.fxNumber} (ECB rate, 2 Dec 2026)`;
    }
  }
  const verifiedCount = new Set(sources.filter((s) => s.verified).map((s) => s.url)).size;
  const status = annualEur != null ? "proven" : elig && free ? "price-missing" : "not-proven";
  const priceSrc = price[0];
  out.options.push({
    id: o.id, name: o.name, short: o.short, kind: o.kind, pitch: o.pitch, needs: o.needs, claim: o.claim,
    status, sourceCount: verifiedCount, annualEur, annualApprox: annualEur != null && !exact, annualNote, sources,
    live: priceSrc ? { url: priceSrc.url, quote: priceSrc.quote, number: priceSrc.number } : null,
  });
}
for (const a of ALSO) {
  const pg = pages[a.url];
  const verified = a.quote.length <= 200 && norm(pg.content).includes(norm(a.quote));
  out.also.push({ id: a.id, name: a.name, why: a.why, claimUrl: a.claim, source: { url: a.url, host: host(a.url), quote: a.quote, publishedAt: pg.publishedAt, fetchedAt: pg.fetchedAt, mode: "REPLAY", verified } });
}
out.also = out.also.filter((a) => a.source.verified);
out.options = out.options.filter((o) => o.status !== "not-proven");
mkdirSync("data/more", { recursive: true });
writeFileSync("data/more/perks.json", JSON.stringify(out, null, 2) + "\n");
for (const o of out.options) console.log(o.id, o.status, o.annualEur, o.sources.map((s) => (s.verified ? "ok" : "FAIL:" + s.role)).join(","));
console.log("also", out.also.map((a) => a.id).join(","));

// Secret menu: your subscriptions. Reads every source with Keenable (fetch, live, max_age_hours 0), keeps the URL, host,
// page date and read time, checks that each verbatim quote (and each number we use) is really in the fetched text, and
// writes data/more/subscriptions.json. Sources that fail the check are dropped; options whose source is gone are dropped.
// Savings come ONLY from official prices; retention reports are counted as "what others got", never turned into €.
// Run: node scripts/more/subscriptions.mjs [--offline]   (uses KEENABLE_API_KEY from .env.local if set, else the keyless /public API)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
if (existsSync(resolve(ROOT, ".env.local"))) {
  for (const line of readFileSync(resolve(ROOT, ".env.local"), "utf8").split("\n")) {
    const m = line.match(/^\s*(KEENABLE_[A-Z_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const BASE = process.env.KEENABLE_BASE_URL || "https://api.keenable.ai/v1";
const KEY = process.env.KEENABLE_API_KEY;

/** Page text as we compare it: markdown markers dropped, whitespace collapsed. Quotes are substrings of this. */
// "0€" and "0 €" both occur on spotify.com between reads, so the euro sign always gets one space before it.
export const norm = (s) => String(s ?? "").replace(/[#*]/g, "").replace(/\s+/g, " ").replace(/ ?€/g, " €").trim();

async function fetchPage(url) {
  const headers = { "Content-Type": "application/json", "X-Keenable-Title": "clawback" };
  if (KEY) headers["X-API-Key"] = KEY;
  const started = Date.now();
  const res = await fetch(`${BASE}/fetch${KEY ? "" : "/public"}`, {
    method: "POST", headers, signal: AbortSignal.timeout(90_000),
    body: JSON.stringify({ urls: [url], retrieval: { max_age_hours: 0 } }),
  });
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  const page = ((await res.json()).results ?? [])[0];
  if (!page || page.error || !page.content) throw new Error(`no content (${page?.error?.code ?? "empty"})`);
  return { page, latencyMs: Date.now() - started };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- What we look for. Every quote below must be found verbatim (after norm) in the page Keenable returns today. ----
const SUBS = [
  {
    id: "spotify",
    name: "Spotify Premium",
    who: "Premium Individual, paid monthly in Finland",
    youPay: { source: "spotify-fi", price: "12,99", currency: "EUR", label: "Premium Individual" },
    options: [
      { id: "spotify-student", label: "Premium Student", source: "spotify-student", price: "7,49", currency: "EUR", perPeople: 1,
        when: "If you study at an accredited university or college (Spotify checks)." },
      { id: "spotify-duo", label: "Premium Duo, split with one person", source: "spotify-duo", price: "18,49", currency: "EUR", perPeople: 2,
        when: "Two Premium accounts on one bill; you each pay half." },
    ],
    reports: [
      { source: "r-spotify-winback", got: "2 months for $6.99 by email, after cancelling", short: "2 months for $6.99", offer: true },
      { source: "r-spotify-nextfree", got: "the next month free", short: "a free month", offer: true },
    ],
    flow: {
      path: "spotify.com → Account → Manage your subscription → Cancel subscription",
      steps: [
        "If a cheaper plan above fits you, switch first: that saving is on Spotify's own page.",
        "Otherwise cancel at the end of a paid month. Premium runs until the period ends.",
        "Watch your email: people report win-back offers arriving after they cancelled.",
      ],
    },
    sources: [
      { id: "spotify-fi", url: "https://www.spotify.com/fi/premium/", kind: "official",
        quotes: ["Vain Yksilö-Premium. 3 kuukautta hintaan 0€, minkä jälkeen 12,99€/kk."] },
      { id: "spotify-student", url: "https://www.spotify.com/fi/premium/", kind: "official",
        quotes: ["1 kuukausi hintaan 0€, minkä jälkeen 7,49€/kk. Tarjous on saatavilla vain ehdot täyttävien, hyväksyttyjen korkeakoulujen opiskelijoille."] },
      { id: "spotify-duo", url: "https://www.spotify.com/fi/premium/", kind: "official", reuse: "spotify-fi",
        quotes: ["Duo 18,49€ kuukaudessa"] },
      { id: "r-spotify-winback", url: "https://reddit.com/r/truespotify/comments/1uohg0a/does_spotify_send_out_multiple_offers_to_try_and", kind: "report",
        quotes: ["I canceled my subscription a couple months ago and yesterday spotify a sent me a email offering 2 months for $6.99 and then $12.99/month afterwards."] },
      { id: "r-spotify-nextfree", url: "https://reddit.com/r/truespotify/comments/1wp2490/spotify_premium_cancelling_immediatley", kind: "report",
        quotes: ["i still obvs kept the premium, then got the next month free from spotify"] },
    ],
  },
  {
    id: "adobe",
    name: "Adobe Creative Cloud Pro",
    who: "Creative Cloud Pro, annual plan billed monthly in Finland",
    youPay: { source: "adobe-fi", price: "82,25", currency: "EUR", label: "Creative Cloud Pro, regular price" },
    options: [
      { id: "adobe-photo", label: "Photography plan (Photoshop + Lightroom)", source: "adobe-photo", price: "25,09", currency: "EUR", perPeople: 1,
        when: "If Photoshop and Lightroom are the apps you actually open." },
      { id: "adobe-ps", label: "Photoshop on its own", source: "adobe-ps", price: "27,41", currency: "EUR", perPeople: 1,
        when: "If Photoshop is the only app you use." },
      { id: "adobe-promo", label: "Creative Cloud Pro at Adobe's current 'Säästä 57%' price", source: "adobe-fi", price: "35,24", currency: "EUR", perPeople: 1,
        when: "On Adobe's page today. The text we read doesn't say who qualifies or for how long, so we don't count it.", uncounted: true },
    ],
    reports: [
      { source: "r-adobe-photoshop", got: "3 free months, from the cancel button", short: "3 free months", offer: true },
      { source: "r-adobe-france", got: "three free months (EU, France)", short: "3 free months", offer: true },
      { source: "r-adobe-june", got: "+3 months free to stay", short: "3 free months", offer: true },
      { source: "r-adobe-none", got: "no offer: 'they seem to have removed that option'", offer: false },
    ],
    flow: {
      path: "account.adobe.com → Plans → Manage plan → Cancel your plan",
      steps: [
        "Start the cancel flow, pick a reason, and press Next until an offer screen appears.",
        "Take the offer, or stop there: don't confirm the final cancel on an annual plan, it can trigger an early termination fee.",
        "No offer? Open the support chat and use the sentences below.",
      ],
    },
    sources: [
      { id: "adobe-fi", url: "https://www.adobe.com/fi/creativecloud/plans.html", kind: "official",
        quotes: ["Creative Cloud Pro Säästä 57%. Säännöllisesti hintaan 82,25 €/kk Vaihtoehtoisesti hintaan 35,24 €/kksis. ALV:n. Vuosisopimus, laskutetaan kuukausittain"] },
      { id: "adobe-photo", url: "https://www.adobe.com/fi/creativecloud/plans.html", kind: "official", reuse: "adobe-fi",
        quotes: ["Valokuvaus 25,09 €/kksis. ALV:n. Vuosisopimus, laskutetaan kuukausittain"] },
      { id: "adobe-ps", url: "https://www.adobe.com/fi/creativecloud/plans.html", kind: "official", reuse: "adobe-fi",
        quotes: ["Photoshop 27,41 €/kksis. ALV:n. Vuosisopimus, laskutetaan kuukausittain"] },
      { id: "r-adobe-photoshop", url: "https://reddit.com/r/photoshop/comments/1rjvx3m/try_cancelling_your_plan_for_amazing_deals", kind: "report",
        quotes: ["initiated a plan cancellation. Lo and behold, behind that process was an offer for 3 free months of my creative cloud service.",
                 "just press the cancel button, next, next, and WOW!"] },
      { id: "r-adobe-france", url: "https://reddit.com/r/FuckAdobe/comments/1pz3cyk/stuck_in_an_adobe_subscription_loop_sharing_what", kind: "report",
        quotes: ["Adobe offered me three free months as a retention offer, while still making it clear that cancelling the subscription would trigger early termination fees."] },
      { id: "r-adobe-june", url: "https://reddit.com/r/FuckAdobe/comments/1w72ynp/story_time_some_weird_observations_as_i", kind: "report",
        quotes: ["I went to cancel my Adobe plan (LR+PS 20GB) and was automatically given +3 months free to stay."] },
      { id: "r-adobe-none", url: "https://reddit.com/r/creativecloud/comments/1w9qbkc/creative_cloud_cancel", kind: "report",
        quotes: ["Now, they seem to have removed that option completely. Once you cancel, your subscription is simply terminated."] },
    ],
  },
  {
    id: "chatgpt",
    name: "ChatGPT Plus",
    who: "ChatGPT Plus, monthly",
    youPay: { source: "openai", price: "$20", currency: "USD", label: "Plus" },
    options: [
      { id: "chatgpt-go", label: "ChatGPT Go", source: "openai-go", price: "$8", currency: "USD", perPeople: 1,
        when: "If Go's limits are enough for you (OpenAI says Go may include ads)." },
    ],
    reports: [
      { source: "r-gpt-steps", got: "a free month (and two friends too)", short: "a free month", offer: true },
      { source: "r-gpt-pause", got: "a free month, from a 'please stay' offer", short: "a free month", offer: true },
      { source: "r-gpt-pro", got: "a free month (on Pro)", short: "a free month", offer: true },
    ],
    flow: {
      path: "chatgpt.com → your name → Settings → Account → Manage → Cancel Subscription",
      steps: [
        "On the web (not the app), open Settings → Account → Manage.",
        "Press Cancel Subscription and wait for the 'please stay' screen before confirming anything.",
        "If a free month appears, accept it and set a reminder: it renews at the normal price.",
      ],
    },
    sources: [
      { id: "openai", url: "https://openai.com/chatgpt/pricing/", kind: "official",
        quotes: ["Plus Best for advanced work and productivity $20 / month"] },
      { id: "openai-go", url: "https://openai.com/chatgpt/pricing/", kind: "official", reuse: "openai",
        quotes: ["Go Best for longer conversations $8 / month"] },
      { id: "r-gpt-steps", url: "https://reddit.com/r/artificial/comments/1pgoc3j/get_1_month_of_chatgpt_free_by_cancelling_your", kind: "report",
        quotes: ["I have ChatGPT Plus, and when I tried to cancel it offered me a free month. Worked for two of my friends as well."] },
      { id: "r-gpt-pause", url: "https://reddit.com/r/ChatGPT/comments/1taelf9/just_for_fun_try_canceling_your_gpt_plus_plan", kind: "report",
        quotes: ["the second I went to cancel, OpenAI popped up with a “please stay” offer and gave me a free month."] },
      { id: "r-gpt-pro", url: "https://reddit.com/r/ChatGPT/comments/1rr3f80/went_to_cancel_and_was_offered_a_free_month", kind: "report",
        quotes: ["today I went to cancel my Pro subscription and received an offer for a month free."] },
    ],
  },
];

/** "12,99" | "$20" → cents. */
const cents = (p) => Math.round(Number(p.replace(/[^\d,.]/g, "").replace(",", ".")) * 100);
const SINCE = "2025-12-03"; // reports older than ~12 months are dropped

const OUT = resolve(ROOT, "data/more/subscriptions.json");
const PREV = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;

async function main() {
  // Some pages (spotify.com, openai.com) render differently from read to read. Each URL is read until a read holds
  // every quote we need from it (at most 6 reads); every read kept is a page Keenable actually returned.
  const reads = new Map(); // url → [{ page, latencyMs, readAt }]
  const errors = new Map();
  const need = new Map(); // url → quotes
  for (const s of SUBS.flatMap((x) => x.sources)) need.set(s.url, [...(need.get(s.url) ?? []), ...s.quotes]);
  // --offline: no reads; rebuild the options, counts and script from the verified reads already in the JSON.
  for (const [url, quotes] of process.argv.includes("--offline") ? [] : need) {
    for (let attempt = 1; attempt <= 6; attempt++) {
      try {
        const readAt = new Date().toISOString();
        const r = await fetchPage(url);
        reads.set(url, [...(reads.get(url) ?? []), { ...r, readAt }]);
        const texts = reads.get(url).map((x) => norm(x.page.content));
        const miss = quotes.filter((q) => !texts.some((t) => t.includes(norm(q)))).length;
        console.log(`read ${url} (${r.latencyMs} ms) ${miss ? `${miss} quotes missing, reading again` : "all quotes found"}`);
        if (!miss) break;
      } catch (e) {
        console.log(`miss ${url}: ${e.message} (attempt ${attempt})`);
        errors.set(url, e.message);
      }
      await sleep(1200 * attempt);
    }
    await sleep(400); // public API: 10 requests/s
  }

  const out = { category: "subscriptions", readAt: new Date().toISOString(), since: SINCE, subs: [], dropped: [] };
  for (const sub of SUBS) {
    const sources = {};
    for (const s of sub.sources) {
      const all = reads.get(s.url) ?? [];
      if (!all.length) {
        // Keenable didn't answer this time (e.g. 429 on the public API): keep the earlier verified read, with its own read time.
        const prev = PREV?.subs?.find((x) => x.id === sub.id)?.sources?.[s.id];
        if (prev) { sources[s.id] = prev; console.log(`kept the ${prev.readAt} read of ${s.id}`); continue; }
        out.dropped.push(`${s.id}: Keenable returned no page (${errors.get(s.url)})`); continue;
      }
      const got = all.find((r) => s.quotes.every((q) => norm(r.page.content).includes(norm(q))));
      if (!got) { out.dropped.push(`${s.id}: quote not found in ${all.length} reads: "${s.quotes[0].slice(0, 60)}…"`); continue; }
      const publishedAt = got.page.published_at ?? null;
      if (s.kind === "report" && (!publishedAt || publishedAt < SINCE)) { out.dropped.push(`${s.id}: undated or older than ${SINCE}`); continue; }
      sources[s.id] = {
        id: s.id, kind: s.kind, url: got.page.url?.replace(/\?rdt=\d+$/, "").replace(/\/$/, "") || s.url, host: new URL(s.url).hostname.replace(/^www\./, ""),
        title: got.page.title ?? null, publishedAt, readAt: got.readAt, latencyMs: got.latencyMs,
        quotes: s.quotes.map((q) => norm(q)).filter((q) => q.length <= 200),
      };
    }
    const priceOk = (src, price) => sources[src]?.quotes.some((q) => q.includes(price));
    if (!priceOk(sub.youPay.source, sub.youPay.price)) { out.dropped.push(`${sub.id}: no official price for what you pay`); continue; }
    const payCents = cents(sub.youPay.price);
    const options = sub.options.filter((o) => priceOk(o.source, o.price)).map((o) => {
      const each = Math.round(cents(o.price) / o.perPeople);
      return { ...o, cents: cents(o.price), eachCents: each, savingPerYearCents: o.uncounted ? null : (payCents - each) * 12 };
    });
    const reports = sub.reports.filter((r) => sources[r.source]);
    const offers = reports.filter((r) => r.offer).length;
    const best = options.filter((o) => o.savingPerYearCents != null).sort((a, b) => b.savingPerYearCents - a.savingPerYearCents)[0] ?? null;
    const money = (c, cur) => (cur === "USD" ? `$${(c / 100).toFixed(c % 100 ? 2 : 0)}` : `€${(c / 100).toFixed(2)}`);

    // The ask, assembled from the evidence above: the price you pay (official), what others got (counted), the official fallback.
    const say = [
      `Hi, I'd like to cancel ${sub.name}. I pay ${money(payCents, sub.youPay.currency)} a month and it's too much for what I use.`,
      offers > 0
        ? `${offers} ${offers === 1 ? "person" : "people"} posted in the last 12 months that they got ${reports.filter((r) => r.offer).map((r) => r.short).filter((v, i, a) => a.indexOf(v) === i).join(" or ")} when they cancelled or tried to. Is there an offer like that on my account before I go?`
        : `Before I go: is there any offer on my account to stay?`,
      best ? `If not, please move me to ${best.label} at ${money(best.cents, best.currency)} a month, the price on your own page.` : null,
    ].filter(Boolean);

    const proven = best && best.currency === "EUR" ? best.savingPerYearCents : null;
    out.subs.push({
      id: sub.id, name: sub.name, who: sub.who,
      youPay: { ...sub.youPay, cents: payCents },
      // The best saving from an official price, per year, in the page's own currency (null when none is proven).
      savingCentsPerYear: best?.savingPerYearCents ?? null, savingCurrency: best?.currency ?? null, savingOptionId: best?.id ?? null,
      options, reports, offers, nothing: reports.length - offers,
      provenReports: reports.length >= 2,
      flow: { ...sub.flow, say },
      pack: proven != null ? { savingCents: proven, priceCents: Math.min(Math.round(proven * 0.2), 2900) } : null,
      sources,
    });
  }
  mkdirSync(resolve(ROOT, "data/more"), { recursive: true });
  // The page's "read with Keenable" time is the newest read actually kept, never the time this script ran.
  out.readAt = out.subs.flatMap((x) => Object.values(x.sources).map((v) => v.readAt)).sort().pop() ?? out.readAt;
  writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote data/more/subscriptions.json: ${out.subs.map((s) => `${s.id} ${Object.keys(s.sources).length} sources`).join(", ")}`);
  if (out.dropped.length) console.log("dropped:\n  " + out.dropped.join("\n  "));
}
main().catch((e) => { console.error(e); process.exit(1); });

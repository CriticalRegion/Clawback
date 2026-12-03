// LOCAL TESTS ONLY (ANYTHING_MOCK_KEENABLE=1, never in production): a fake Keenable so the UI states can be proven when
// the keyless hourly cap is hit. Hosts are *.example (reserved, never real shops); the response carries mock: true.
const PAGES: Record<string, { title: string; text: string }> = {
  "https://shop-a.example/netflix": { title: "Netflix-tilaukset (mock)", text: "Netflix Perus mainoksilla\nHinta 6,99 €/kk, peru milloin tahansa.\nNetflix Standard 13,99 €/kk" },
  "https://shop-b.example/streaming": { title: "Netflix and streaming compared (mock)", text: "Netflix Standard with ads costs €7.99 a month in Finland.\nPremium is €20.99 a month." },
  "https://shop-c.example/dyson-v15": { title: "Dyson V15 Detect Absolute (mock)", text: "Dyson V15 Detect Absolute\nHinta nyt 549,00 €\nToimitus 0 €" },
  "https://shop-d.example/v15": { title: "Dyson V15 (mock)", text: "Dyson V15 Detect – our price €599.90, free delivery." },
  "https://shop-e.example/spotify": { title: "Spotify Premium (mock)", text: "Spotify Premium Individual 11,99 €/kk\nSpotify Premium Duo 15,99 €/kk" },
  "https://shop-i.example/spotify-student": { title: "Spotify Premium Student (mock)", text: "Spotify Premium Student 6,99 €/kk opiskelijoille, kun opiskelet hyväksytyssä oppilaitoksessa." },
  "https://shop-f.example/gym": { title: "Gym membership Helsinki (mock)", text: "Gym membership Helsinki: ask at the desk for this season's offer." },
  "https://shop-g.example/slowpoke": { title: "Slowpoke streaming (mock)", text: "Slowpoke streaming costs 4,99 €/kk." },
  "https://shop-h.example/slowpoke": { title: "Slowpoke (mock)", text: "Slowpoke Plus 6,49 €/kk" },
};
// Fetch time per page varies so the wall's dots land one by one; "slowpoke" pages take longer than the 8 s wall budget.
const DELAY: Record<string, number> = { "https://shop-b.example/streaming": 1_400, "https://shop-d.example/v15": 1_300, "https://shop-g.example/slowpoke": 3_800, "https://shop-h.example/slowpoke": 9_000 };
export async function mockSearch(q: string) {
  await new Promise((r) => setTimeout(r, /slowpoke/i.test(q) ? 3_500 : 300));
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && w !== "hinta");
  return Object.entries(PAGES)
    .filter(([, p]) => words.some((w) => p.text.toLowerCase().includes(w)))
    .map(([url, p]) => ({ url, title: p.title, acquired_at: new Date(Date.now() - 86_400_000).toISOString() }));
}
export async function mockFetch(url: string) {
  await new Promise((r) => setTimeout(r, DELAY[url] ?? 600));
  const p = PAGES[url];
  return p ? { url, title: p.title, content: p.text } : null;
}

// LOCAL TESTS ONLY (ANYTHING_MOCK_KEENABLE=1, never in production): a fake Keenable so the UI states can be proven when
// the keyless hourly cap is hit. Hosts are *.example (reserved, never real shops); the response carries mock: true.
const PAGES: Record<string, { title: string; text: string }> = {
  "https://shop-a.example/netflix": { title: "Netflix-tilaukset (mock)", text: "Netflix Perus mainoksilla\nHinta 6,99 €/kk, peru milloin tahansa.\nNetflix Standard 13,99 €/kk" },
  "https://shop-b.example/streaming": { title: "Netflix and streaming compared (mock)", text: "Netflix Standard with ads costs €7.99 a month in Finland.\nPremium is €20.99 a month." },
  "https://shop-c.example/dyson-v15": { title: "Dyson V15 Detect Absolute (mock)", text: "Dyson V15 Detect Absolute\nHinta nyt 549,00 €\nToimitus 0 €" },
  "https://shop-d.example/v15": { title: "Dyson V15 (mock)", text: "Dyson V15 Detect – our price €599.90, free delivery." },
  "https://shop-e.example/spotify": { title: "Spotify Premium (mock)", text: "Spotify Premium Individual 11,99 €/kk\nSpotify Premium Duo 15,99 €/kk" },
};
export async function mockSearch(q: string) {
  await new Promise((r) => setTimeout(r, 300));
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && w !== "hinta");
  return Object.entries(PAGES)
    .filter(([, p]) => words.some((w) => p.text.toLowerCase().includes(w)))
    .map(([url, p]) => ({ url, title: p.title, acquired_at: new Date(Date.now() - 86_400_000).toISOString() }));
}
export async function mockFetch(url: string) {
  await new Promise((r) => setTimeout(r, 600));
  const p = PAGES[url];
  return p ? { url, title: p.title, content: p.text } : null;
}

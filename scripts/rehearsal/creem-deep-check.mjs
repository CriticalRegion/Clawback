// Usage: BASE=https://clawback-theta.vercel.app node scripts/rehearsal/creem-deep-check.mjs   (BASE defaults to http://127.0.0.1:3011)
// Plain Node 18+ fetch, no deps. Room is always `rehearsal`; never calls reset or wins (admin token). Prints PASS/FAIL + ms per check, exit 1 on any FAIL.
// Checks: 1 /api/health creem ok; 2 pack.creem.productId starts "prod_" (creem-products); 3 POST /api/watch/checkout -> creem.io URL (creem-watch).
const BASE = (process.env.BASE || 'http://127.0.0.1:3011').replace(/\/$/, '');
const ROOM = 'rehearsal', PLAN = 'FI:dna:huoleton-plus-5g-400m';
let fails = 0;
const line = (ok, n, msg, t0) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${msg} (${Date.now() - t0} ms)`); };

async function call(method, path, body) {
  const r = await fetch(BASE + path, {
    method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text: text.slice(0, 160).replace(/\s+/g, ' ') };
}
const guard = async (n, fn) => { const t0 = Date.now(); try { await fn(t0); } catch (e) { line(false, n, `error: ${e.message}`, t0); } };

console.log(`creem-deep-check BASE=${BASE} room=${ROOM}`);

await guard('1 health', async (t0) => {
  const r = await call('GET', '/api/health');
  const c = r.json?.checks?.find((x) => x.name === 'creem');
  line(Boolean(c?.ok), '1 health', c ? `creem check ${c.ok ? 'ok' : 'NOT ok'}: ${c.detail} (overall ok=${r.json.ok}, http ${r.status})` : `no creem check in /api/health (http ${r.status}: ${r.text})`, t0);
});

await guard('2 pack product', async (t0) => {
  const j = await call('POST', `/api/rooms/${ROOM}/join`, { planKey: PLAN, youPayCents: 4099, label: 'deep-check' });
  const pid = j.json?.participant?.id;
  if (!pid) return line(false, '2 pack product', `join failed (http ${j.status}: ${j.text})`, t0);
  const co = await call('POST', '/api/packs/checkout', { participantId: pid });
  const packId = co.json?.pack?.id;
  if (!packId) return line(false, '2 pack product', `pack checkout failed (http ${co.status}: ${co.text})`, t0);
  const g = await call('GET', `/api/packs/${encodeURIComponent(packId)}`);
  const productId = g.json?.pack?.creem?.productId;
  if (productId === undefined) return line(false, '2 pack product', `pack ${packId} has no creem.productId: creem-products not deployed (or product creation fell back to the shared product)`, t0);
  line(typeof productId === 'string' && productId.startsWith('prod_'), '2 pack product', `pack ${packId} creem.productId=${productId}`, t0);
});

await guard('3 watch checkout', async (t0) => {
  const r = await call('POST', '/api/watch/checkout', { roomId: ROOM });
  if (r.status === 404) return line(false, '3 watch checkout', 'creem-watch not deployed (POST /api/watch/checkout returned 404)', t0);
  const url = r.json?.checkoutUrl;
  line(typeof url === 'string' && url.includes('creem.io'), '3 watch checkout', typeof url === 'string' ? `checkoutUrl=${url.split('?')[0]}` : `no checkoutUrl (http ${r.status}: ${r.text})`, t0);
});

console.log(fails ? `${fails} FAIL` : 'ALL PASS');
process.exit(fails ? 1 : 0);

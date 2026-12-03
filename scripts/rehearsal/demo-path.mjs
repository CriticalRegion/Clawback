// Full demo path on room rehearsal against the mock CREEM (steps 1-5), wall open throughout.
import { createRequire } from 'node:module';
// playwright comes from `npx -p playwright@1.48.2` (NODE_PATH), not package.json
const load = createRequire(import.meta.url);
const { chromium } = load('playwright');
const REAL = process.env.REAL_CREEM === '1';
const B = process.env.BASE || 'http://127.0.0.1:3011', R = 'rehearsal', PLAN = 'FI:dna:huoleton-plus-5g-400m';
const t0 = Date.now();
const log = (...a) => console.log(`+${((Date.now() - t0) / 1000).toFixed(1)}s`, ...a);
const results = [];
const step = (n, ok, note) => { results.push([n, ok, note]); log(ok ? 'GREEN' : 'RED', n, note); };

async function joinPhone(ctx, name, errs) {
  const ph = await ctx.newPage();
  ph.on('pageerror', (e) => errs.push(`${name} ${e.message}`));
  ph.on('console', (m) => m.type() === 'error' && errs.push(`${name} ${m.text().slice(0, 160)}`));
  await ph.goto(`${B}/join?room=${R}`, { waitUntil: 'networkidle' });
  await ph.getByText('Huoleton Plus 5G 400M', { exact: false }).first().click();
  await ph.locator('input[inputmode="decimal"]').fill('40,99');
  const s = Date.now();
  await ph.getByRole('button', { name: /Check my plan/ }).click();
  await ph.waitForURL(/\/p\//, { timeout: 15000 });
  await ph.getByText('over the campaign').waitFor({ timeout: 15000 }).catch(() => {});
  return { ph, secs: (Date.now() - s) / 1000 };
}

async function payInPopup(ctx, ph, buttonName) {
  const popupP = ctx.waitForEvent('page', { timeout: 10000 });
  await ph.getByRole('button', { name: buttonName }).click();
  const pop = await popupP;
  if (!REAL) {
    await pop.waitForURL(/\/pay\//, { timeout: 10000 });
    await pop.getByRole('button', { name: 'Pay' }).click();
    await pop.waitForURL(/\/pack/, { timeout: 10000 }).catch(() => {});
    return pop;
  }
  // REAL_CREEM=1: CREEM's hosted test checkout, test card 4111 (nothing is charged)
  await pop.waitForURL(/creem\.io/, { timeout: 20000 });
  await pop.setViewportSize({ width: 1100, height: 1000 }); // CREEM's phone layout ignores a scripted Pay click; desktop layout takes it
  await pop.waitForSelector('#email', { timeout: 30000 });
  await pop.fill('#email', 'judge@example.com'); await pop.fill('#name', 'Test Judge');
  await pop.locator('button[type=submit]').first().click();
  await pop.waitForTimeout(6000);
  log('after continue:', pop.url().split('?')[0], 'frames', pop.frames().map((f) => f.url().slice(8, 40)).join(','));
  const cf = pop.frames().find((f) => f.url().includes('card-form'));
  if (cf && /creem\.io/.test(pop.url())) {
    await cf.fill('input[name=number]', '4111 1111 1111 1111'); await cf.fill('input[name=expirationDate]', '12/30'); await cf.fill('input[name=cvv]', '123');
    await pop.fill('input[name=cardHolderName]', 'Test Judge');
    const payBtn = pop.locator('button[type=submit]').filter({ hasText: /^Pay / });
    for (let i = 0; i < 3 && /creem\.io/.test(pop.url()); i++) { // the card iframe needs a moment before Pay takes
      await pop.waitForTimeout(1500); await payBtn.first().click({ timeout: 10000 }).catch((e) => log("pay click:", e.message.split("\n")[0]));
      await pop.waitForURL((u) => !/creem\.io/.test(u.href) || /\/return/.test(u.href), { timeout: 15000 }).catch(() => {});
    }
  }
  await pop.waitForURL((u) => !/creem\.io/.test(u.href), { timeout: 45000 }).catch(() => {});
  log('creem returned to', pop.url().split('?')[0]);
  if (/creem\.io/.test(pop.url())) { await pop.screenshot({ path: 'creem-stuck.png', fullPage: true }); log('stuck page:', (await pop.innerText('body')).replace(/\n+/g, ' | ').slice(0, 400)); }
  return pop;
}

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const req = (await b.newContext({ extraHTTPHeaders: process.env.ADMIN_TOKEN ? { 'x-admin-token': process.env.ADMIN_TOKEN } : {} })).request; // ADMIN_TOKEN: deploys that guard reset + wins
  await req.post(`${B}/api/rooms/${R}/reset`);
  const wall = await b.newPage({ viewport: { width: 1600, height: 900 } });
  wall.on('pageerror', (e) => errs.push(`wall ${e.message}`));
  await wall.goto(`${B}/wall/${R}`, { waitUntil: 'networkidle' });
  const phones = await b.newContext({ viewport: { width: 390, height: 844 } });
  const state = async () => (await req.get(`${B}/api/rooms/${R}/state`)).json();

  // 1
  const j1 = await joinPhone(phones, 'judge1', errs);
  const s1 = await state();
  step(1, s1.dots.some((d) => d.kind === 'you') && s1.counters.loyaltyTaxYearCents === 7200, `gap on phone in ${j1.secs.toFixed(1)} s; wall loyalty tax €${s1.counters.loyaltyTaxYearCents / 100}`);
  await wall.waitForTimeout(1200); await wall.screenshot({ path: 'e2e2-1.png' });

  // 2
  await j1.ph.getByRole('button', { name: /60 GB EU/ }).first().click();
  await j1.ph.getByRole('button', { name: /No contract/ }).first().click();
  await j1.ph.waitForTimeout(2500);
  const s2 = await state();
  const mk = s2.events.filter((e) => e.type === 'mustkeep.applied').pop();
  step(2, Boolean(mk), mk ? mk.text : 'no mustkeep.applied event');
  await j1.ph.screenshot({ path: 'e2e2-2-phone.png', fullPage: true });

  // 3 buy the pack (mock CREEM, signed webhook)
  const pop = await payInPopup(phones, j1.ph, /Buy proof pack/);
  await j1.ph.getByText(/Send it to DNA now/).waitFor({ timeout: REAL ? 45000 : 20000 }).catch(() => {});
  const sendVisible = await j1.ph.getByText(/Send it to DNA now/).count();
  const s3 = await state();
  const paid = s3.events.find((e) => e.type === 'pack.paid');
  step(3, Boolean(REAL ? paid : paid?.creem?.signatureVerified) && sendVisible > 0, `${paid ? paid.text : 'no pack.paid'} | signatureVerified=${paid?.creem?.signatureVerified} | 'Send it to DNA now' visible=${sendVisible > 0}`);
  await j1.ph.screenshot({ path: 'e2e2-3-pack.png', fullPage: true });
  await pop.close();
  // send
  await j1.ph.evaluate(() => { const a = [...document.querySelectorAll('a')].find((x) => /Send it to/.test(x.textContent || '')); if (a) { a.removeAttribute('href'); a.click(); } });
  await j1.ph.waitForTimeout(1500);
  const sent = (await state()).events.find((e) => e.type === 'send.clicked');
  log('send.clicked:', sent ? sent.text : 'MISSING');

  // 4 teammate's written offer → claw, pay-forward minted
  const w = await req.post(`${B}/api/wins`, { data: { roomId: R, planKey: PLAN, label: 'Teammate (written offer received 09:41)', text: 'DNA: Voimme tarjota liittymäsi Huoleton Plus 5G 400M hintaan 34,99 €/kk 12 kk ajan. [name blurred]', receivedAt: '2026-12-03T09:41:00+02:00' } });
  const wj = await w.json();
  await wall.waitForTimeout(2200); await wall.screenshot({ path: 'e2e2-4-claw.png' });
  await wall.waitForTimeout(2500); await wall.screenshot({ path: 'e2e2-4-after.png' });
  const s4 = await state();
  const minted = s4.events.find((e) => e.type === 'payforward.minted');
  step(4, wj.win?.verified && Boolean(minted) && s4.counters.clawedBackCents === 7200, `verified=${wj.win?.verified} fake=${wj.win?.fake} | ${minted ? minted.text : 'no payforward.minted'} | clawed back €${s4.counters.clawedBackCents / 100}`);

  // 5 Judge 2: gift → Redeem €0 → pack → Send; wall paid forward 0 → 1
  const j2 = await joinPhone(phones, 'judge2', errs);
  const redeemBtn = j2.ph.getByRole('button', { name: /Redeem/ });
  await redeemBtn.waitFor({ timeout: 8000 }).catch(() => {});
  const giftShown = await redeemBtn.count();
  await j2.ph.screenshot({ path: 'e2e2-5-gift.png', fullPage: true });
  let note5 = `gift shown=${giftShown > 0}`;
  if (giftShown) {
    const pop2 = await payInPopup(phones, j2.ph, /Redeem/);
    await j2.ph.getByText(/Send it to DNA now/).waitFor({ timeout: REAL ? 45000 : 20000 }).catch(() => {});
    note5 += ` | Judge 2 pack open=${(await j2.ph.getByText(/Send it to DNA now/).count()) > 0}`;
    await j2.ph.screenshot({ path: 'e2e2-5-pack.png', fullPage: true });
    await pop2.close();
  }
  await wall.waitForTimeout(2000); await wall.screenshot({ path: 'e2e2-5-wall.png' });
  const s5 = await state();
  step(5, s5.counters.paidForwardCount === 1, `${note5} | paidForwardCount=${s5.counters.paidForwardCount}`);

  log('EVENTS'); s5.events.forEach((e) => log('  ', e.type, '|', e.text, e.creem ? JSON.stringify(e.creem) : ''));
  log('COUNTERS', JSON.stringify(s5.counters));
  log('ERRORS', [...new Set(errs)].slice(0, 10));
  log('SUMMARY', results.map(([n, ok]) => `${n}:${ok ? 'G' : 'R'}`).join(' '));
  await b.close();
})().catch((e) => { console.error('FATAL', e.message.slice(0, 600)); process.exit(1); });

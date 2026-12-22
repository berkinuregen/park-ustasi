// Oyun hissi testi: geri vites yörüngesi + sensör, park kutlaması, çarpma
const { chromium } = require('/opt/homebrew/lib/node_modules/@playwright/cli/node_modules/playwright');
const [out, url] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true }); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(400);
  const st = () => p.evaluate(() => { const s = window.__park.state; return { y: s.car.y, v: s.car.v, sensor: s.sensor, guide: s.guide && { n: s.guide.left.length, hit: s.guide.hit }, done: s.done, hits: s.hits }; });
  await p.evaluate(() => window.__park.start(3)); await p.waitForTimeout(1900);
  await p.keyboard.down('ArrowDown'); await p.waitForTimeout(900);
  console.log('geri giderken', JSON.stringify(await st())); await p.screenshot({ path: out + '/h1.png' });
  for (const t0 = Date.now(); Date.now() - t0 < 6000;) { const s = await st(); if (s.y > 1138) break; await p.waitForTimeout(5); }
  console.log('yaklaşınca', JSON.stringify(await st())); await p.screenshot({ path: out + '/h2.png' });
  await p.keyboard.up('ArrowDown'); await p.waitForTimeout(1250); console.log('park', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/h3.png' }); await p.waitForTimeout(1400); await p.screenshot({ path: out + '/h4.png' });
  // çarpma: 6. bölümde düz git → duvar
  await p.evaluate(() => window.__park.start(4)); await p.waitForTimeout(1900); await p.keyboard.down('ArrowUp');
  for (const t0 = Date.now(); Date.now() - t0 < 5000;) { const s = await st(); if (s.hits > 0) break; await p.waitForTimeout(5); }
  await p.keyboard.up('ArrowUp'); await p.waitForTimeout(30); await p.screenshot({ path: out + '/h5.png' });
  console.log('çarpma', JSON.stringify(await st()), 'hatalar', errs);
  await b.close();
})();

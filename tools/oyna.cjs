// Tarayıcıda duman testi: menü + her bölümün ekran görüntüsü + 1. bölümü klavyeyle park etme
const { chromium } = require('/opt/homebrew/lib/node_modules/@playwright/cli/node_modules/playwright');
const out = process.argv[2], url = process.argv[3];
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const errs = [];
  const mob = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  mob.on('pageerror', e => errs.push('mob ' + e.message)); mob.on('console', m => m.type() === 'error' && errs.push('mob ' + m.text()));
  await mob.goto(url); await mob.waitForTimeout(500);
  await mob.screenshot({ path: `${out}/mob_menu.png` });
  for (let i = 1; i <= 10; i++) { await mob.evaluate(i => window.__park.start(i), i); await mob.waitForTimeout(250); await mob.screenshot({ path: `${out}/mob_lv${i}.png` }); }
  await mob.evaluate(() => window.__park.start(4)); await mob.waitForTimeout(2500); await mob.screenshot({ path: `${out}/mob_follow.png` });
  const d = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  d.on('pageerror', e => errs.push('desk ' + e.message));
  await d.goto(url); await d.waitForTimeout(400); await d.screenshot({ path: `${out}/desk_menu.png` });
  await d.click('.lvl[data-id="1"]'); await d.waitForTimeout(300);
  await d.keyboard.down('ArrowUp');
  for (const t0 = Date.now(); Date.now() - t0 < 8000;) { const y = await d.evaluate(() => window.__park.state.car.y); if (y < 385) break; await d.waitForTimeout(5); }
  await d.keyboard.up('ArrowUp'); await d.screenshot({ path: `${out}/desk_drive.png` });
  await d.waitForTimeout(3500);
  const st = await d.evaluate(() => ({ s: window.__park.screen, c: window.__park.state.car, done: window.__park.state.done, hits: window.__park.state.hits, res: document.querySelector('#result').hidden ? null : document.querySelector('#res-title').textContent }));
  await d.screenshot({ path: `${out}/desk_result.png` });
  console.log(JSON.stringify(st), errs);
  await b.close();
})();

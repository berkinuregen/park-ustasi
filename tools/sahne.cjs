// Her bölümün sabit sahnesini PNG olarak dışa aktar (tasarım incelemesi için)
const { chromium } = require('/opt/homebrew/lib/node_modules/@playwright/cli/node_modules/playwright');
const fs = require('fs');
const [out, url] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(800);
  const n = await p.evaluate(() => window.__park.LEVELS.length);
  for (let i = 1; i <= n; i++) { const d = await p.evaluate(id => window.__park.artPng(id), i); fs.writeFileSync(`${out}/lv${i}.png`, Buffer.from(d.split(',')[1], 'base64')); }
  console.log('tamam', n, errs); await b.close(); })();

// Üretilen bölümlerin sahnelerini PNG olarak dışa aktar: node tools/sahne-gen.cjs <klasör> <url> n1 n2 ...
const { chromium } = require('/opt/homebrew/lib/node_modules/@playwright/cli/node_modules/playwright');
const fs = require('fs');
const [out, url, ...ns] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForTimeout(800);
  for (const n of ns) { const d = await p.evaluate(n => window.__park.genPng(n), +n); fs.writeFileSync(`${out}/g${n}.png`, Buffer.from(d.split(',')[1], 'base64')); }
  console.log('tamam', errs); await b.close(); })();

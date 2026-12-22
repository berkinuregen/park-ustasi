// Bölüm üretici doğrulaması: node tools/uret.mjs [son=200] [işçi=8]
// Her n için salt 0,1,2... dener; geçerli + çözücüyle çözülebilen ilk haritayı seçer, par'ı çözümden hesaplar,
// src/gen-table.js'e yazar. Oyun yalnızca bu tablodaki bölümleri yükler.
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generate, FIRST } from '../src/gen.js';
import { solve } from '../src/solver.js';
import { collides, inSpot } from '../src/car.js';
import { obbOverlap } from '../src/geom.js';

export function check(L) {
  if (collides(L, L.start)) return 'başlangıç çarpışıyor';
  const a = L.spot.dir === 'reverse' ? L.spot.a + Math.PI : L.spot.a, p = { x: L.spot.x, y: L.spot.y, a };
  if (collides(L, p) || !inSpot(L, p)) return 'hedef dolu';
  if (inSpot(L, L.start) || Math.hypot(L.start.x - L.spot.x, L.start.y - L.spot.y) < 200) return 'hedef çok yakın';
  for (const c of L.obstacles) if (c.type === 'car') {
    if (obbOverlap(c, L.spot)) return 'araba hedefte';
    for (const o of L.obstacles) if (o !== c && o.r == null && obbOverlap(c, o)) return 'araba ' + o.type + ' ile üst üste';
  }
  return null;
}
function par(path, d) {
  let sw = 0; for (let i = 2; i < path.length; i++) if (path[i].dir !== path[i - 1].dir) sw++;
  return Math.ceil(((path.length - 1) * 14) / 95 + sw * 1.5 + 3 - d * 1.5);
}
function work(n) {
  for (let salt = 0; salt < 12; salt++) {
    const L = generate(n, salt), bad = check(L);
    if (bad) continue;
    const r = solve(L, { weight: 2, maxNodes: 500000 });
    if (r) return { n, salt, par: par(r.path, L.d), arch: L.arch };
  }
  return { n, salt: -1 };
}

const self = fileURLToPath(import.meta.url);
if (process.argv[2] === '--worker') {
  process.on('message', n => process.send(work(n)));
} else if (process.argv[1] === self) {
  const last = +(process.argv[2] || 200), W = +(process.argv[3] || 8), todo = [];
  for (let n = FIRST; n <= last; n++) todo.push(n);
  const res = {}, t0 = Date.now(); let busy = 0;
  await new Promise(done => {
    for (let i = 0; i < W; i++) {
      const c = fork(self, ['--worker']); busy++;
      const next = () => { const n = todo.shift(); if (n == null) { c.kill(); if (--busy === 0) done(); } else c.send(n); };
      c.on('message', m => { res[m.n] = m; if (m.salt < 0) console.log('BAŞARISIZ', m.n); if (Object.keys(res).length % 20 === 0) console.log(Object.keys(res).length, 'bölüm', ((Date.now() - t0) / 1000) | 0, 'sn'); next(); });
      next();
    }
  });
  const ok = Object.values(res).filter(m => m.salt >= 0).sort((a, b) => a.n - b.n);
  writeFileSync(new URL('../src/gen-table.js', import.meta.url), '// tools/uret.mjs üretir: bölüm → [salt, par]. Elle düzenleme.\nexport default {\n' + ok.map(m => `  ${m.n}: [${m.salt}, ${m.par}], // ${m.arch}`).join('\n') + '\n};\n');
  const salts = ok.map(m => m.salt), cnt = {}; ok.forEach(m => (cnt[m.arch] = (cnt[m.arch] || 0) + 1));
  console.log('tamam', ok.length, '/', last - FIRST + 1, 'salt>0:', salts.filter(s => s > 0).length, cnt, ((Date.now() - t0) / 1000) | 0, 'sn');
}

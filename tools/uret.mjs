// Bölüm üretici doğrulaması: node tools/uret.mjs [son=200] [işçi=8]
// Her n için salt 0,1,2... dener; geçerli + çözücüyle çözülebilen ilk adil haritayı seçer, par'ı çözümden hesaplar,
// src/gen-table.js'e yazar. Oyun yalnızca bu tablodaki bölümleri yükler.
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generate, FIRST } from '../src/gen.js';
import OLD from '../src/gen-table.js';
import { fair, marginOf, MAX_SWITCH } from './adil.mjs';
import { collides, inSpot, CAR } from '../src/car.js';
import { obbOverlap, circleObbOverlap, corners } from '../src/geom.js';

export function check(L) {
  if (collides(L, L.start)) return 'başlangıç çarpışıyor';
  for (const g of L.goals) {
    const a = g.dir === 'reverse' ? g.a + Math.PI : g.a, S = { ...L, spot: g }, p = { x: g.x, y: g.y, a };
    if ((!g.r && collides(L, p)) || !inSpot(S, p)) return 'hedef dolu';
    if (inSpot(S, L.start) || Math.hypot(L.start.x - g.x, L.start.y - g.y) < 180) return 'hedef çok yakın';
    for (const c of L.obstacles) if (c.type === 'car' && obbOverlap(c, g)) return 'araba hedefte';
  }
  for (const c of L.obstacles) if (c.type === 'car' || c.type === 'prop')
    for (const o of L.obstacles) if (o !== c && !(c.type === 'prop' && ['land', 'prop', 'solid'].includes(o.type)) && (o.r == null ? obbOverlap(c, o) : circleObbOverlap(o.x, o.y, o.r, c))) return c.type + ' ile ' + o.type + ' üst üste';
  return null;
}
// Kusursuz bir sürücünün çözüm yolundaki en kısa süresi: yön parçaları başına hızlanma/fren profili,
// tam kilitte hız sınırı (ileri 150, geri 110), her vites değişimine 0,35 sn, sonda 0,6 sn park bekleme.
const FULL = (14 / CAR.wheelbase) * Math.tan(CAR.maxSteer);
export function estimate(path) {
  const segs = []; let cur = null;
  for (let i = 1; i < path.length; i++) { const d = path[i].dir; if (!cur || cur.dir !== d) segs.push((cur = { dir: d, steps: [] })); cur.steps.push(Math.abs(path[i].a - path[i - 1].a)); }
  let t = 0;
  for (const s of segs) {
    const fwd = s.dir > 0, vmax = fwd ? CAR.maxFwd : CAR.maxRev, acc = fwd ? CAR.accel : CAR.reverseAccel, cap = fwd ? 150 : 110;
    const caps = s.steps.map(da => vmax - (vmax - Math.min(vmax, cap)) * Math.min(1, da / FULL)), n = caps.length, v = new Array(n + 1).fill(0);
    for (let i = 0; i < n; i++) v[i + 1] = Math.min(caps[i], Math.sqrt(v[i] ** 2 + 2 * acc * 14));
    v[n] = 0; for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * CAR.brake * 14));
    for (let i = 0; i < n; i++) { const s0 = v[i] + v[i + 1]; if (s0 > 1) t += 28 / s0; else { const vp = Math.min(caps[i], Math.sqrt((2 * 14 * acc * CAR.brake) / (acc + CAR.brake))); t += vp / acc + vp / CAR.brake; } }
  }
  return { t: t + 0.35 * (segs.length - 1) + 0.6, sw: segs.length - 1 };
}
// Yol boyunca arabanın engellere boşluğu (son yaklaşma hariç), alt %10'luk dilim
function clearance(L, path) {
  const one = p => {
    const hit = m => { const b = { x: p.x, y: p.y, w: CAR.w + 2 * m, h: CAR.h + 2 * m, a: p.a };
      for (const [x, y] of corners(b)) if (x < 0 || y < 0 || x > L.w || y > L.h) return true;
      for (const o of L.obstacles) { if (Math.abs(o.x - p.x) > 200 || Math.abs(o.y - p.y) > 200) continue;
        if (o.r != null || o.type === 'cone') { if (circleObbOverlap(o.x, o.y, o.r ?? 11, b)) return true; } else if (obbOverlap(b, o)) return true; }
      return false; };
    if (hit(0)) return 0; let lo = 0, hi = 60; if (!hit(hi)) return 60;
    for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (hit(m)) hi = m; else lo = m; } return lo;
  };
  const cs = path.slice(0, -6).filter((_, i) => i % 2 === 0).map(one).sort((a, b) => a - b);
  return cs[Math.floor(cs.length * 0.1)] ?? 0;
}
// 3 yıldız süresi: kolayda insan payı bırakan yolun ~2,7 katı; en zorda bile 1,6 katından az değil
export const parOf = (est, d) => Math.max(Math.ceil(est * (2.7 - 1.4 * d) + 0.5), Math.ceil(est * 1.6));
// YENI=1 verilirse bütün haritalar baştan seçilir (üretici kuralı değiştiğinde). Yoksa eldeki harita adilse aynen kalır (oyuncunun bildiği bölüm değişmez), yalnızca par gerekiyorsa uzar.
// Değilse tuzlar denenir: yalnızca adil haritalar arasından zorluğa en uygunu seçilir (vites değişimi artar, boşluk azalır).
function work(n) {
  const old = OLD[n]; let best = null;
  const tryIt = salt => {
    const L = generate(n, salt); if (check(L)) return null;
    const f = fair(L); if (!f) return null;
    const dd = L.d + 0.4 * (L.ultra ?? 0), es = f.paths.map(estimate), e = { t: es.reduce((a, b) => a + b.t + 0.4, -0.4), sw: Math.max(...es.map(q => q.sw)) }, cl = Math.min(...f.paths.map(q => clearance(L, q))), clMax = Math.max(marginOf(L) + 3, 25 + (2 - 25) * dd);
    const miss = Math.max(0, Math.min(MAX_SWITCH, Math.floor(dd * 2.5)) - e.sw) * 10 + Math.max(0, cl - clMax);
    return { n, salt, par: parOf(e.t, Math.min(1.15, dd)) + Math.ceil(1.5 * (L.movers?.length ?? 0)), arch: L.arch, sw: e.sw, miss: +miss.toFixed(1), rev: old ? (old[2] ?? 0) + (salt === old[0] && !process.env.YENI ? 0 : 1) : 0 };
  };
  if (old && !process.env.YENI) { const k = tryIt(old[0]); if (k) return { ...k, par: Math.max(k.par, old[1]) }; }
  for (let salt = 0; salt < 24; salt++) {
    const res = tryIt(salt); if (!res) continue;
    if (!best || res.miss < best.miss) best = res;
    if (res.miss === 0 || salt >= 5) break;
  }
  return best ?? { n, salt: -1 };
}

const self = fileURLToPath(import.meta.url);
if (process.argv[2] === '--worker') {
  process.on('message', n => process.send(work(n)));
} else if (process.argv[1] === self) {
  const last = +(process.argv[2] || 200), W = +(process.argv[3] || 8), first = +(process.argv[4] || FIRST), todo = [];
  const only = process.env.SADECE?.split(',').map(Number); // SADECE=124,138: yalnız bu bölümler
  for (let n = first; n <= last; n++) if (!only || only.includes(n)) todo.push(n);
  const res = {}, t0 = Date.now(); let busy = 0;
  await new Promise(done => {
    for (let i = 0; i < W; i++) {
      const c = fork(self, ['--worker']); busy++;
      const next = () => { const n = todo.shift(); if (n == null) { c.kill(); if (--busy === 0) done(); } else c.send(n); };
      c.on('message', m => { res[m.n] = m; if (m.salt < 0) console.log('BAŞARISIZ', m.n); if (Object.keys(res).length % 20 === 0) console.log(Object.keys(res).length, 'bölüm', ((Date.now() - t0) / 1000) | 0, 'sn'); next(); });
      next();
    }
  });
  // ilk'ten önceki bölümler eski tablodan aynen korunur (yorumlarıyla)
  const oldTxt = (await import('node:fs')).readFileSync(new URL('../src/gen-table.js', import.meta.url), 'utf8');
  for (const line of oldTxt.split('\n')) { const m = line.match(/^  (\d+): \[(-?\d+), (\d+)(?:, (\d+))?\], \/\/ (\w+)(?: vites:(\d+))?(?: eksik:([\d.]+))?/); if (m && (+m[1] < first || (only && !only.includes(+m[1])))) res[+m[1]] = { n: +m[1], salt: +m[2], par: +m[3], rev: +(m[4] ?? 0), arch: m[5], sw: +(m[6] ?? 0), miss: +(m[7] ?? 0) }; }
  const ok = Object.values(res).filter(m => m.salt >= 0).sort((a, b) => a.n - b.n);
  writeFileSync(new URL('../src/gen-table.js', import.meta.url), '// tools/uret.mjs üretir: bölüm → [salt, par, harita sürümü]. Elle düzenleme.\nexport default {\n' + ok.map(m => `  ${m.n}: [${m.salt}, ${m.par}${m.rev ? ', ' + m.rev : ''}], // ${m.arch} vites:${m.sw}${m.miss ? ' eksik:' + m.miss : ''}`).join('\n') + '\n};\n');
  const salts = ok.map(m => m.salt), cnt = {}; ok.forEach(m => (cnt[m.arch] = (cnt[m.arch] || 0) + 1));
  console.log('hedefi tutmayan', ok.filter(m => m.miss > 0).length); console.log('tamam', ok.length, '/', last - FIRST + 1, 'salt>0:', salts.filter(s => s > 0).length, cnt, ((Date.now() - t0) / 1000) | 0, 'sn');
}

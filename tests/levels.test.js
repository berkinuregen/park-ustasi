import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/levels.js';
import { collides, inSpot } from '../src/car.js';
import { solve } from '../src/solver.js';
import { obbOverlap } from '../src/geom.js';

describe.each(LEVELS)('bölüm $id: $name', lv => {
  it('başlangıç serbest', () => expect(collides(lv, lv.start)).toBe(false));
  it('park etmiş arabalar hiçbir şeye ve hedefe binmiyor', () => {
    for (const c of lv.obstacles.filter(o => o.type === 'car')) {
      expect(obbOverlap(c, lv.spot), `araba (${c.x | 0},${c.y | 0}) hedefte`).toBe(false);
      for (const o of lv.obstacles) if (o !== c && o.r == null) expect(obbOverlap(c, o), `araba (${c.x | 0},${c.y | 0}) ↔ ${o.type}`).toBe(false);
    }
  });
  it('hedef yer boş ve içine sığılır', () => {
    const a = lv.spot.dir === 'reverse' ? lv.spot.a + Math.PI : lv.spot.a;
    const p = { x: lv.spot.x, y: lv.spot.y, a };
    expect(collides(lv, p)).toBe(false); expect(inSpot(lv, p)).toBe(true);
  });
  it.runIf(lv.id <= 10 || lv.id % 15 === 0)('çözücü park edebiliyor', () => {
    const r = solve(lv, { weight: 2, maxNodes: 800000 });
    expect(r, 'çözüm yok').not.toBeNull();
  }, 60000);
});

import { generate, difficulty, archOf, FIRST } from '../src/gen.js';
import TABLE from '../src/gen-table.js';
describe('bölüm üretici', () => {
  it('11-200 arası her bölüm tabloda', () => { for (let n = FIRST; n <= 200; n++) expect(TABLE[n], 'bölüm ' + n).toBeTruthy(); });
  it('aynı numara her zaman aynı harita', () => expect(JSON.stringify(generate(77))).toBe(JSON.stringify(generate(77))));
  it('zorluk yavaş ve kesintisiz artar', () => {
    for (let n = FIRST + 10; n <= 200; n += 10) expect(difficulty(n + 1)).toBeGreaterThan(difficulty(n - 9) - 0.001);
    for (let n = FIRST; n < 200; n++) expect(Math.abs(difficulty(n + 1) - difficulty(n))).toBeLessThan(0.06);
  });
  it('her mekân türü ilk geldiğinde kolay', () => {
    const seen = new Set();
    for (let n = FIRST; n <= 200; n++) { const a = archOf(n); if (!seen.has(a)) { seen.add(a); expect(generate(n).dl, a).toBeLessThan(0.07); } }
    expect(seen.size).toBe(12);
  });
});

import { moverPose } from '../src/gen.js';
import { obbOverlap, circleObbOverlap } from '../src/geom.js';
import { carBox as cb } from '../src/car.js';
describe('hareketli trafik ve coinler', () => {
  const withM = LEVELS.filter(l => l.movers?.length);
  it('200 sonrası bölümlerin en az yarısına yakınında trafik var', () => expect(withM.filter(l => l.id > 200).length).toBeGreaterThanOrEqual(45));
  it.each(withM.map(l => [l.id, l]))('bölüm %i: trafik engellere, başlangıca ve hedefe hiç değmiyor', (_, l) => {
    for (const m of l.movers) for (let t = 0; t < 30; t += 0.25) {
      const p = moverPose(m, t);
      expect(obbOverlap(p, cb(l.start)), 'başlangıç').toBe(false);
      expect(obbOverlap(p, l.spot), 'hedef').toBe(false);
      for (const o of l.obstacles) expect(o.r != null ? circleObbOverlap(o.x, o.y, o.r, p) : obbOverlap(p, o), o.type).toBe(false);
    }
  });
  it('her bölümde coinler boş yerde', () => {
    for (const l of LEVELS) for (const pk of l.pickups) for (const o of l.obstacles) expect(o.r != null ? false : obbOverlap({ x: pk.x, y: pk.y, w: 30, h: 30, a: 0 }, o), `bölüm ${l.id}`).toBe(false);
  });
});

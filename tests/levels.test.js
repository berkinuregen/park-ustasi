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
  it('çözücü park edebiliyor', () => {
    const r = solve(lv, { weight: 2, maxNodes: 800000 });
    expect(r, 'çözüm yok').not.toBeNull();
  }, 60000);
});

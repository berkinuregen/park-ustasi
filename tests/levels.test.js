import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/levels.js';
import { collides, inSpot } from '../src/car.js';
import { solve } from '../src/solver.js';

describe.each(LEVELS)('bölüm $id: $name', lv => {
  it('başlangıç serbest', () => expect(collides(lv, lv.start)).toBe(false));
  it('hedef yer boş ve içine sığılır', () => {
    const a = lv.spot.dir === 'reverse' ? lv.spot.a + Math.PI : lv.spot.a;
    const p = { x: lv.spot.x, y: lv.spot.y, a };
    expect(collides(lv, p)).toBe(false); expect(inSpot(lv, p)).toBe(true);
  });
  it('çözücü park edebiliyor', () => {
    const r = solve(lv);
    expect(r, 'çözüm yok').not.toBeNull();
  }, 60000);
});

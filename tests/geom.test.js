import { describe, it, expect } from 'vitest';
import { obbOverlap, pointInObb, circleObbOverlap, angleDiff, corners } from '../src/geom.js';

describe('geom', () => {
  it('a=0 kutunun üst kenarı -y tarafında', () => {
    const c = corners({ x: 0, y: 0, w: 2, h: 4, a: 0 });
    expect(Math.min(...c.map(p => p[1]))).toBeCloseTo(-2);
  });
  it('üst üste binen ve ayrık kutular', () => {
    expect(obbOverlap({ x: 0, y: 0, w: 10, h: 10, a: 0 }, { x: 8, y: 0, w: 10, h: 10, a: 0.3 })).toBe(true);
    expect(obbOverlap({ x: 0, y: 0, w: 10, h: 10, a: 0 }, { x: 30, y: 0, w: 10, h: 10, a: 0.3 })).toBe(false);
  });
  it('döndürülmüş kutuda çapraz boşluk çarpışma sayılmaz', () => {
    expect(obbOverlap({ x: 0, y: 0, w: 10, h: 10, a: Math.PI / 4 }, { x: 13, y: 13, w: 10, h: 10, a: 0 })).toBe(false);
  });
  it('nokta ve daire', () => {
    const b = { x: 0, y: 0, w: 10, h: 20, a: Math.PI / 2 };
    expect(pointInObb(b, 9, 0)).toBe(true);
    expect(pointInObb(b, 0, 9)).toBe(false);
    expect(circleObbOverlap(0, 12, 3, { x: 0, y: 0, w: 10, h: 20, a: 0 })).toBe(true);
    expect(circleObbOverlap(0, 14, 3, { x: 0, y: 0, w: 10, h: 20, a: 0 })).toBe(false);
  });
  it('açı farkı', () => {
    expect(angleDiff(0.1, 2 * Math.PI - 0.1)).toBeCloseTo(0.2);
    expect(angleDiff(0, Math.PI)).toBeCloseTo(Math.PI);
  });
});

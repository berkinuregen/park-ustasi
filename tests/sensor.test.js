import { describe, it, expect } from 'vitest';
import { sensorDistances, sensorLevel } from '../src/sensor.js';

const lv = { w: 720, h: 1280, obstacles: [{ type: 'wall', x: 360, y: 400, w: 200, h: 20, a: 0 }, { type: 'cone', x: 360, y: 760, r: 11 }] };
describe('park sensörü', () => {
  it('öndeki duvara uzaklık', () => {
    // araba y=500, ön tampon y=460; duvar alt kenarı y=410 → 50
    expect(Math.abs(sensorDistances(lv, { x: 360, y: 500, a: 0 }).front - 50)).toBeLessThanOrEqual(3);
  });
  it('arkadaki huniye uzaklık', () => {
    // arka tampon y=540; huni üstü 749 → çok uzak; araba 680'de ise arka tampon 720 → 29
    expect(Math.abs(sensorDistances(lv, { x: 360, y: 680, a: 0 }).rear - 29)).toBeLessThanOrEqual(3);
  });
  it('yandaki duvarı saymaz (dar koridor)', () => {
    const cor = { w: 720, h: 1280, obstacles: [{ type: 'wall', x: 140, y: 640, w: 280, h: 1280, a: 0 }, { type: 'wall', x: 580, y: 640, w: 280, h: 1280, a: 0 }] };
    const d = sensorDistances(cor, { x: 360, y: 640, a: 0 }); expect(d.front).toBe(Infinity); expect(d.rear).toBe(Infinity);
  });
  it('seviyeler', () => { expect(sensorLevel(100)).toBe(0); expect(sensorLevel(50)).toBe(1); expect(sensorLevel(30)).toBe(2); expect(sensorLevel(5)).toBe(3); });
});

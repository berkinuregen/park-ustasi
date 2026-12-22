import { describe, it, expect } from 'vitest';
import { stepCar, CAR, inSpot, isParked, starsFor } from '../src/car.js';

const run = (car, input, secs) => { for (let i = 0; i < secs * 120; i++) car = stepCar(car, input, 1 / 120); return car; };
const c0 = { x: 0, y: 0, a: 0, v: 0, steer: 0 };

describe('araba', () => {
  it('gaza basınca yukarı gider, hız sınırı aşılmaz', () => {
    const c = run(c0, { throttle: 1, steer: 0 }, 3);
    expect(c.y).toBeLessThan(-200); expect(c.x).toBeCloseTo(0); expect(c.v).toBeLessThanOrEqual(CAR.maxFwd);
  });
  it('geri vites aşağı götürür', () => {
    expect(run(c0, { throttle: -1, steer: 0 }, 1).y).toBeGreaterThan(50);
  });
  it('sağa direksiyon + ileri = saat yönünde döner', () => {
    expect(run(c0, { throttle: 1, steer: 1 }, 0.6).a).toBeGreaterThan(0.3);
  });
  it('bırakınca durur', () => {
    const c = run(run(c0, { throttle: 1, steer: 0 }, 1), { throttle: 0, steer: 0 }, 3);
    expect(c.v).toBe(0);
  });
  it('park kontrolü: içeride, yön, hız', () => {
    const lv = { spot: { x: 0, y: 0, w: 64, h: 108, a: 0, dir: 'reverse' } };
    expect(inSpot(lv, { x: 0, y: 0, a: Math.PI })).toBe(true);
    expect(inSpot(lv, { x: 0, y: 0, a: 0 })).toBe(false);
    expect(inSpot(lv, { x: 30, y: 0, a: Math.PI })).toBe(false);
    expect(isParked(lv, { x: 0, y: 0, a: Math.PI, v: 50 })).toBe(false);
  });
  it('yıldızlar', () => {
    expect(starsFor(0, 10, 12)).toBe(3); expect(starsFor(0, 20, 12)).toBe(2); expect(starsFor(1, 5, 12)).toBe(2); expect(starsFor(2, 5, 12)).toBe(1);
  });
});

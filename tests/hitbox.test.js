import { describe, it, expect } from 'vitest';
import { collides, carsTouch, inSpot } from '../src/car.js';

const world = (...obstacles) => ({ w: 1000, h: 1000, obstacles });
const me = { x: 500, y: 500, a: 0 };
const car = (x, y, a = 0) => ({ type: 'car', x, y, w: 44, h: 86, a });

describe('hitbox görünen arabaya uyuyor', () => {
  it('burun köşesindeki boşluk çarpma sayılmaz', () => {
    // köşesi (-19, -39)'da biten bir duvar: eski dikdörtgenin içinde, yuvarlak burnun dışında
    expect(collides(world({ type: 'wall', x: 471, y: 451, w: 20, h: 20, a: 0 }), me)).toBe(false);
    expect(collides(world({ type: 'cone', x: 474, y: 454, r: 11 }), me)).toBe(false);
  });
  it('iki araba çapraz köşe köşeye değmeden geçer', () => {
    expect(collides(world(car(538, 422)), me)).toBe(false);
    expect(carsTouch(me, car(538, 422))).toBe(false);
  });
  it('gerçek temas hâlâ çarpma', () => {
    expect(collides(world(car(538, 500)), me)).toBe(true);
    expect(collides(world(car(500, 421)), me)).toBe(true);
    expect(collides(world({ type: 'wall', x: 470, y: 500, w: 24, h: 60, a: 0 }), me)).toBe(true);
    expect(collides(world({ type: 'cone', x: 500, y: 451, r: 11 }), me)).toBe(true);
    expect(collides(world(car(500, 500)), me)).toBe(true);
    expect(collides(world(), { x: 15, y: 500, a: 0 })).toBe(true);
  });
  it('pay (margin) kutuyu her yandan büyütür', () => {
    const w = world(car(545, 500));
    expect(collides(w, me)).toBe(false); expect(collides(w, me, 6)).toBe(true);
  });
  it('görünen araba çizgilerin içindeyse park sayılır', () => {
    expect(inSpot({ spot: { x: 500, y: 500, w: 48, h: 92, a: 0 } }, { x: 505, y: 500, a: 0 })).toBe(true);
  });
});

import { saveGhost, loadGhost } from '../src/ghost.js';
describe('hayalet', () => {
  it('haritası değişen bölümün eski hayaleti kullanılmaz', () => {
    const m = new Map(); globalThis.localStorage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
    const rec = [{ t: 0, x: 0, y: 0, a: 0 }];
    saveGhost(5, rec, 9); expect(loadGhost(5)).toBeTruthy(); expect(loadGhost(5, 1)).toBeNull();
    expect(saveGhost(5, rec, 12, 1)).toBe(true); expect(loadGhost(5, 1).time).toBe(12);
  });
});

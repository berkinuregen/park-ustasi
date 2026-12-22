import { describe, it, expect, beforeAll } from 'vitest';
let Input;
beforeAll(async () => { globalThis.addEventListener ??= () => {}; globalThis.document ??= { querySelectorAll: () => [] }; ({ Input } = await import('../src/input.js')); });
const frames = (inp, n, dt = 1 / 60) => { let r; for (let i = 0; i < n; i++) r = inp.read(dt); return r; };

describe('direksiyon', () => {
  it('bırakınca olduğu yerde kalır', () => {
    const inp = new Input(); inp.keys.add('right'); frames(inp, 6); const a = inp.steer;
    inp.keys.delete('right'); frames(inp, 60); expect(a).toBeGreaterThan(0.2); expect(inp.steer).toBe(a);
  });
  it('tam kilitte sınırlı', () => { const inp = new Input(); inp.keys.add('left'); frames(inp, 120); expect(inp.steer).toBe(-1); });
  it('ters çevirirken ortada durur, yeniden basınca geçer', () => {
    const inp = new Input(); inp.keys.add('right'); frames(inp, 120); inp.keys.delete('right');
    inp.keys.add('left'); frames(inp, 120); expect(inp.steer).toBe(0);
    inp.keys.delete('left'); frames(inp, 1); inp.keys.add('left'); frames(inp, 10); expect(inp.steer).toBeLessThan(0);
  });
});

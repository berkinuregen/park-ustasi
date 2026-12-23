import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels.js';

// render.js açılışta resim yükler; testte tarayıcı yok
globalThis.Image ??= class {};
const { fitView } = await import('../src/camera.js');

describe('kamera', () => {
  it('yakın görünüm hiçbir ekranda tüm haritadan daha uzak değil', () => {
    for (const [W, H] of [[360, 640], [375, 667], [390, 844], [1280, 800]])
      for (const dpr of [1, 2]) for (const l of LEVELS) {
        const v = {}; fitView(v, W, H, 64, 150, l, dpr);
        expect(v.near, `${W}x${H}@${dpr} bölüm ${l.id}`).toBeGreaterThanOrEqual(v.fit - 1e-9);
      }
  });
});

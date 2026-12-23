import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels.js';

// render.js açılışta resim yükler; testte tarayıcı yok
globalThis.Image ??= class {};
const { fitView } = await import('../src/camera.js');

describe('kamera', () => {
  it('yakın görünüm hiçbir ekranda tüm haritadan daha uzak değil', () => {
    for (const [W, H, side] of [[360, 640, 0], [375, 667, 0], [390, 844, 0], [844, 390, 196], [667, 375, 196], [1280, 800, 0]])
      for (const dpr of [1, 2]) for (const l of LEVELS) {
        const v = {}; fitView(v, W, H, side ? 50 : 64, side ? 6 : 150, l, dpr, side);
        expect(v.near, `${W}x${H}@${dpr} bölüm ${l.id}`).toBeGreaterThanOrEqual(v.fit - 1e-9);
      }
  });
});

// Kamera: oyun, tekrar ve video kaydı aynı mantığı kullanır.
import { PX } from './render.js';

// Görünen alanı ve iki yakınlığı hesapla: tüm bölüm (fit) ve arabayı takip eden yakın görünüm (near).
// near, bir sanat pikseli tam sayı cihaz pikseline denk gelecek şekilde yuvarlanır (keskin pixel).
export function fitView(view, W, H, top, bottom, level, dpr = 1, side = 0) {
  const lw = level?.w ?? 720, lh = level?.h ?? 1280;
  view.dpr = dpr;
  view.area = { x: side, y: top, w: W - side * 2, h: H - top - bottom };
  view.fit = Math.min(view.area.w / lw, view.area.h / lh);
  const near = Math.max(view.fit, side ? Math.min(view.area.w / 640, view.area.h / 520) : Math.min(view.area.w / 540, view.area.h / 860));
  const k = near * PX * dpr, r = Math.max(1, Math.round(k));
  view.near = (r / dpr / PX < view.fit ? Math.ceil(k) : r) / dpr / PX; // aşağı yuvarlanınca tüm haritadan bile uzak kalmasın
}

// Bölüm başında tüm harita, sonra ölü bölgeli takip: araba ortadaki geniş alanda kaldıkça kamera durur,
// kenara yaklaşınca aştığı kadar kayar. Vites/yön/hızdan etkilenmez.
export function updateCamera(view, st, level) {
  const intro = Math.max(0, Math.min(1, (st.time - 1.1) / 0.7)), e = intro * intro * (3 - 2 * intro);
  const A = view.area, near = view.near, vw = A.w / near, vh = A.h / near;
  const clampC = (c, size, world) => (size >= world ? world / 2 : Math.max(size / 2, Math.min(world - size / 2, c)));
  const c = st.car;
  if (!view.follow || st.time < 0.05) view.follow = { x: clampC(c.x, vw, level.w), y: clampC(c.y, vh, level.h) };
  const f = view.follow, zx = vw * 0.22, zy = vh * 0.2;
  if (c.x > f.x + zx) f.x = c.x - zx; else if (c.x < f.x - zx) f.x = c.x + zx;
  if (c.y > f.y + zy) f.y = c.y - zy; else if (c.y < f.y - zy) f.y = c.y + zy;
  f.x = clampC(f.x, vw, level.w); f.y = clampC(f.y, vh, level.h);
  const scale = view.fit + (near - view.fit) * e;
  const cx = level.w / 2 + (f.x - level.w / 2) * e, cy = level.h / 2 + (f.y - level.h / 2) * e;
  view.scale = scale;
  view.ox = A.x + A.w / 2 - cx * scale; view.oy = A.y + A.h / 2 - cy * scale;
}

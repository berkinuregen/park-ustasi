// Park sensörü ve geri vites yörüngesi: saf hesaplar (test edilebilir)
import { toLocal } from './geom.js';
import { CAR, collides } from './car.js';

// Noktanın engele uzaklığı (dünya birimi; içerideyse 0)
function pointDist(o, px, py) {
  if (o.type === 'cone') return Math.max(0, Math.hypot(px - o.x, py - o.y) - (o.r ?? 11));
  const [lx, ly] = toLocal(o, px, py);
  return Math.hypot(Math.max(0, Math.abs(lx) - o.w / 2), Math.max(0, Math.abs(ly) - o.h / 2));
}

// Ön ve arka tamponun gidiş yönündeki en yakın engele uzaklığı (gerçek sensör gibi: tampondan ileri/geri ışınlar).
// Yandaki duvarlar sayılmaz; tampon köşelerindeki ışınlar hafif dışa açılır.
export function sensorDistances(level, car, range = 90, step = 3) {
  const s = Math.sin(car.a), c = Math.cos(car.a), out = { front: Infinity, rear: Infinity };
  const near = level.obstacles.filter(o => Math.abs(o.x - car.x) < range + 260 && Math.abs(o.y - car.y) < range + 260);
  const blocked = (px, py) => px < 0 || py < 0 || px > level.w || py > level.h || near.some(o => pointDist(o, px, py) === 0);
  for (const side of ['front', 'rear']) {
    const sg = side === 'front' ? -1 : 1, ly = sg * CAR.h / 2;
    for (let i = 0; i <= 6; i++) {
      const lx = -CAR.w / 2 + (CAR.w * i) / 6, spread = (lx / (CAR.w / 2)) * 0.25; // köşe ışınları dışa açık
      const dxl = spread, dyl = sg, len = Math.hypot(dxl, dyl);
      const ux = (dxl * c - dyl * s) / len, uy = (dxl * s + dyl * c) / len;
      const px = car.x + lx * c - ly * s, py = car.y + lx * s + ly * c;
      for (let t = 0; t <= Math.min(range, out[side]); t += step) if (blocked(px + ux * t, py + uy * t)) { out[side] = Math.min(out[side], t); break; }
    }
  }
  return out;
}

export const SENSOR = { far: 60, mid: 36, near: 18 };
export const sensorLevel = d => (d < SENSOR.near ? 3 : d < SENSOR.mid ? 2 : d < SENSOR.far ? 1 : 0);

// Geri vites yörüngesi: mevcut direksiyonla geri giderse arka köşelerin izleyeceği yol.
// Çarpışacağı noktada durur. Dönüş: { left: [[x,y]...], right: [...], hit: bool }
export function reversePath(level, car, steer, length = 180, step = 6) {
  const out = { left: [], right: [], hit: false };
  let x = car.x, y = car.y, a = car.a;
  const st = steer * CAR.maxSteer, n = Math.floor(length / step);
  for (let i = 1; i <= n; i++) {
    a += (-step / CAR.wheelbase) * Math.tan(st);
    x -= Math.sin(a) * step; y += Math.cos(a) * step;
    if (collides(level, { x, y, a })) { out.hit = true; break; }
    const s = Math.sin(a), c = Math.cos(a);
    for (const [arr, lx] of [[out.left, -CAR.w / 2], [out.right, CAR.w / 2]]) arr.push([x + lx * c - (CAR.h / 2) * s, y + lx * s + (CAR.h / 2) * c]);
  }
  return out;
}

// Bölüm çözücü: arabanın kinematiğiyle A* araması (hibrit A*, basitleştirilmiş).
// Amaç: her bölümün gerçekten park edilebilir olduğunu testte kanıtlamak; ileride üretilen yüzlerce bölümü süzmek ve ipucu göstermek.
import { CAR, collides, inSpot } from './car.js';
import { circleObbOverlap } from './geom.js';

const STEP = 14, SUB = 4, XY = 8, ANG = Math.PI / 36; // 5°
const STEERS = [-1, -0.5, 0, 0.5, 1];

class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l].f < a[m].f) m = l; if (r < a.length && a[r].f < a[m].f) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

function key(p) {
  let a = p.a % (Math.PI * 2); if (a < 0) a += Math.PI * 2;
  return `${Math.round(p.x / XY)},${Math.round(p.y / XY)},${Math.round(a / ANG) % 72}`;
}

// Engellerin etrafından dolaşan mesafe tahmini: hedeften yayılan kaba ızgara (labirentlerde aramayı çok hızlandırır)
const CELL = 16;
function flow(level) {
  const W = Math.ceil(level.w / CELL), H = Math.ceil(level.h / CELL), D = new Float64Array(W * H).fill(Infinity), R = 13;
  const free = new Uint8Array(W * H).fill(1);
  for (const o of level.obstacles) {
    const e = (o.r ?? Math.hypot(o.w, o.h) / 2) + R, x0 = Math.max(0, Math.floor((o.x - e) / CELL)), x1 = Math.min(W - 1, Math.ceil((o.x + e) / CELL)), y0 = Math.max(0, Math.floor((o.y - e) / CELL)), y1 = Math.min(H - 1, Math.ceil((o.y + e) / CELL));
    const box = o.r != null ? { x: o.x, y: o.y, w: 0, h: 0, a: 0 } : o, r = o.r != null ? o.r + R : R;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (circleObbOverlap((x + 0.5) * CELL, (y + 0.5) * CELL, r, box)) free[y * W + x] = 0;
  }
  const at = p => Math.min(H - 1, Math.max(0, Math.floor(p.y / CELL))) * W + Math.min(W - 1, Math.max(0, Math.floor(p.x / CELL)));
  const q = new Heap(), s = at(level.spot); D[s] = 0; q.push({ f: 0, i: s });
  while (q.size) {
    const { f, i } = q.pop(); if (f > D[i]) continue;
    const cx = i % W, cy = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy, j = y * W + x; if ((!dx && !dy) || x < 0 || y < 0 || x >= W || y >= H || !free[j]) continue;
      const g = f + CELL * Math.hypot(dx, dy); if (g < D[j]) { D[j] = g; q.push({ f: g, i: j }); }
    }
  }
  return p => D[at(p)];
}

// margin: araba her yandan bu kadar büyükmüş gibi çöz (insan payı)
// weight > 1: ağırlıklı A* (daha hızlı, yol biraz daha uzun olabilir)
export function solve(level, { maxNodes = 400000, weight = 1, margin = 0 } = {}) {
  const s = level.spot, start = { x: level.start.x, y: level.start.y, a: level.start.a };
  const F = flow(level), h = p => { const e = Math.hypot(p.x - s.x, p.y - s.y), d = F(p); return d === Infinity ? e + 200 : Math.max(e, d * 0.92 - CELL); };
  const open = new Heap(), seen = new Map();
  open.push({ p: start, g: 0, f: h(start), dir: 0, parent: null });
  seen.set(key(start), 0);
  let expanded = 0;
  while (open.size && expanded < maxNodes) {
    const n = open.pop(); expanded++;
    if (inSpot(level, n.p)) {
      const path = []; for (let c = n; c; c = c.parent) path.push({ ...c.p, dir: c.dir });
      return { path: path.reverse(), expanded };
    }
    for (const dir of [1, -1]) for (const st of STEERS) {
      const steer = st * CAR.maxSteer; let p = n.p, ok = true;
      for (let i = 0; i < SUB; i++) {
        const d = (dir * STEP) / SUB, a = p.a + (d / CAR.wheelbase) * Math.tan(steer);
        p = { x: p.x + Math.sin(a) * d, y: p.y - Math.cos(a) * d, a };
        if (collides(level, p, margin)) { ok = false; break; }
      }
      if (!ok) continue;
      const g = n.g + STEP * (dir < 0 ? 1.3 : 1) + (n.dir && n.dir !== dir ? 30 : 0) + Math.abs(st) * 2;
      const k = key(p), prev = seen.get(k);
      if (prev !== undefined && prev <= g) continue;
      seen.set(k, g);
      open.push({ p, g, f: g + weight * h(p), dir, parent: n });
    }
  }
  return null;
}

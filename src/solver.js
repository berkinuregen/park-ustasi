// Bölüm çözücü: arabanın kinematiğiyle A* araması (hibrit A*, basitleştirilmiş).
// Amaç: her bölümün gerçekten park edilebilir olduğunu testte kanıtlamak; ileride üretilen yüzlerce bölümü süzmek ve ipucu göstermek.
import { CAR, collides, inSpot } from './car.js';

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

// weight > 1: ağırlıklı A* (daha hızlı, yol biraz daha uzun olabilir)
export function solve(level, { maxNodes = 400000, weight = 1 } = {}) {
  const s = level.spot, start = { x: level.start.x, y: level.start.y, a: level.start.a };
  const h = p => Math.hypot(p.x - s.x, p.y - s.y);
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
        if (collides(level, p)) { ok = false; break; }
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

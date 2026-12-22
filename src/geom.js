// Geometri: yönlü dikdörtgen (OBB) ve daire çarpışmaları.
// Açı kuralı: a = 0 iken nesne YUKARI bakar (ekranda -y). İleri vektörü (sin a, -cos a).
// OBB: { x, y, w, h, a }  — merkez, genişlik (yanlamasına), boy (ileri doğrultu), açı (radyan)

export function corners(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a), hw = b.w / 2, hh = b.h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => [b.x + lx * c - ly * s, b.y + lx * s + ly * c]);
}

function axes(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a);
  return [[c, s], [-s, c]];
}

function project(pts, [ax, ay]) {
  let lo = Infinity, hi = -Infinity;
  for (const [x, y] of pts) { const d = x * ax + y * ay; if (d < lo) lo = d; if (d > hi) hi = d; }
  return [lo, hi];
}

// Ayırıcı eksen teoremi
export function obbOverlap(a, b) {
  const pa = corners(a), pb = corners(b);
  for (const ax of [...axes(a), ...axes(b)]) {
    const [a0, a1] = project(pa, ax), [b0, b1] = project(pb, ax);
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}

// Noktayı kutunun yerel koordinatına çevir
export function toLocal(b, px, py) {
  const dx = px - b.x, dy = py - b.y, c = Math.cos(b.a), s = Math.sin(b.a);
  return [dx * c + dy * s, -dx * s + dy * c];
}

export function pointInObb(b, px, py, tol = 0) {
  const [lx, ly] = toLocal(b, px, py);
  return Math.abs(lx) <= b.w / 2 + tol && Math.abs(ly) <= b.h / 2 + tol;
}

export function circleObbOverlap(cx, cy, r, b) {
  const [lx, ly] = toLocal(b, cx, cy);
  const qx = Math.max(-b.w / 2, Math.min(b.w / 2, lx)), qy = Math.max(-b.h / 2, Math.min(b.h / 2, ly));
  return (lx - qx) ** 2 + (ly - qy) ** 2 < r * r;
}

// İki açı arasındaki en küçük fark (0..π)
export function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d > Math.PI ? Math.PI * 2 - d : d;
}

export const deg = d => d * Math.PI / 180;

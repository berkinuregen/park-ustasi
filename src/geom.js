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

// Dışbükey çokgenler (köşe listesi) için ayırıcı eksen
export function polyOverlap(pa, pb) {
  for (const P of [pa, pb]) for (let i = 0; i < P.length; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length], ax = [y1 - y0, x0 - x1];
    const [a0, a1] = project(pa, ax), [b0, b1] = project(pb, ax);
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}

export function circlePolyOverlap(cx, cy, r, P) {
  let inside = true;
  for (let i = 0; i < P.length; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length], ex = x1 - x0, ey = y1 - y0;
    if (ex * (cy - y0) - ey * (cx - x0) < 0) inside = false; // köşeler saat yönünde (y aşağı)
    const u = Math.max(0, Math.min(1, ((cx - x0) * ex + (cy - y0) * ey) / (ex * ex + ey * ey)));
    if ((x0 + ex * u - cx) ** 2 + (y0 + ey * u - cy) ** 2 < r * r) return true;
  }
  return inside;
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

// Bölüm kurucusu: el yapımı ve otomatik üretilen bölümler aynı yapı taşlarını kullanır.
const P = Math.PI;
export const SPOT_W = 62, SPOT_H = 106;

export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

export function lv(id, meta, build) {
  const L = { id, w: 720, h: 1280, ground: 'asphalt', lines: [], obstacles: [], paint: [], deco: [], spot: null, ...meta };
  const r = rng(meta.seed ?? id * 7919 + 13), O = L.obstacles, D = L.deco, PT = L.paint;
  const k = {
    r,
    car(x, y, a, jitter = true) {
      const j = jitter ? 1 : 0;
      O.push({ type: 'car', x: x + (r() - 0.5) * 3 * j, y: y + (r() - 0.5) * 3 * j, w: 44, h: 86, a: a + (r() - 0.5) * 0.05 * j });
    },
    // n park yeri: (cx, cy)'den step=[dx,dy] adımlarla; target: hedef sırası; empty: boş bırakılacaklar; flip: ters park etmiş araba olasılığı
    row(cx, cy, n, a, step, { target = -1, dir = 'any', empty = [], flip = 0.25, numbers = 0, w = SPOT_W, h = SPOT_H } = {}) {
      for (let i = 0; i < n; i++) k.spotAt(cx + i * step[0], cy + i * step[1], a, { w, h, target: i === target, dir, empty: empty.includes(i), flip, number: numbers ? numbers + i : 0 });
    },
    // Tek park yeri: çizgi + (numara) + hedef ya da park etmiş araba
    spotAt(x, y, a, { w = SPOT_W, h = SPOT_H, target = false, dir = 'any', empty = false, flip = 0.25, number = 0 } = {}) {
      const box = { x, y, w, h, a };
      L.lines.push(box);
      if (number) PT.push({ type: 'text', x: x + Math.sin(a) * (h / 2 - 15), y: y - Math.cos(a) * (h / 2 - 15), text: String(number), s: 2, color: 'paint' });
      if (target) L.spot = { ...box, dir };
      else if (!empty) k.car(x + Math.sin(a) * 3, y - Math.cos(a) * 3, a + (r() < flip ? P : 0));
    },
    building: (x, y, w, h, style = 'flat', o = {}) => O.push({ type: 'building', x, y, w, h, a: 0, style, ...o }),
    // Bina sırası: uzun şeridi farklı boy ve stilde ayrı binalara böler (aralarda dar ara geçit)
    block(x, y, w, h, styles = ['brick', 'brick2', 'flat', 'shop', 'shop2', 'office']) {
      const vertical = h >= w, total = vertical ? h : w; let pos = -total / 2;
      while (pos < total / 2 - 1) {
        let len = 150 + Math.floor(r() * 4) * 45; if (total / 2 - pos - len < 120) len = total / 2 - pos;
        const gap = pos + len < total / 2 - 1 ? 8 : 0, c = pos + (len - gap) / 2, st = styles[Math.floor(r() * styles.length)];
        if (vertical) k.building(x, y + c, w, len - gap, st); else k.building(x + c, y, len - gap, h, st);
        pos += len;
      }
    },
    walk: (x, y, w, h) => O.push({ type: 'sidewalk', x, y, w, h, a: 0 }),
    planter: (x, y, w, h) => O.push({ type: 'planter', x, y, w, h, a: 0 }),
    hedge: (x, y, w, h) => O.push({ type: 'hedge', x, y, w, h, a: 0 }),
    garden: (x, y, w, h) => O.push({ type: 'garden', x, y, w, h, a: 0 }),
    wall: (x, y, w, h, style = 'hazard', a = 0) => O.push({ type: 'wall', x, y, w, h, a, style }),
    pillar: (x, y, s = 34) => O.push({ type: 'pillar', x, y, w: s, h: s, a: 0 }),
    bin: (x, y, a = 0) => O.push({ type: 'bin', x, y, w: 34, h: 52, a }),
    booth: (x, y) => O.push({ type: 'booth', x, y, w: 50, h: 70, a: 0 }),
    shelter: (x, y, w = 50, h = 150) => O.push({ type: 'shelter', x, y, w, h, a: 0 }),
    pump: (x, y) => O.push({ type: 'pump', x, y, w: 30, h: 130, a: 0 }),
    truck: (x, y, a = P, len = 170) => O.push({ type: 'truck', x, y, w: 62, h: len, a, hue: Math.floor(r() * 4) }),
    pallet: (x, y, a = 0) => O.push({ type: 'pallet', x, y, w: 44, h: 52, a }),
    cone: (x, y) => O.push({ type: 'cone', x, y, r: 11 }),
    bollard: (x, y) => O.push({ type: 'bollard', x, y, r: 7 }),
    lamp: (x, y) => { O.push({ type: 'lamp', x, y, r: 8 }); D.push({ type: 'light', x, y, r: 70 }); },
    hydrant: (x, y) => O.push({ type: 'hydrant', x, y, r: 7 }),
    tree: (x, y, rad = 24) => D.push({ type: 'tree', x, y, r: rad }),
    cart: (x, y, a = 0) => D.push({ type: 'cart', x, y, a }),
    barrier: (x, y, a = 0, len = 80) => D.push({ type: 'barrier', x, y, a, len }),
    line: (x1, y1, x2, y2, o = {}) => PT.push({ type: 'line', x1, y1, x2, y2, w: 4, color: 'paint', ...o }),
    arrow: (x, y, a = 0, len = 70) => PT.push({ type: 'arrow', x, y, a, len }),
    zebra: (x, y, w, h, a = 0) => PT.push({ type: 'zebra', x, y, w, h, a }),
    hatch: (x, y, w, h, color = 'yellow', a = 0) => PT.push({ type: 'hatch', x, y, w, h, a, color }),
    text: (x, y, text, s = 3, color = 'paint') => PT.push({ type: 'text', x, y, text, s, color }),
    zone: (x, y, w, h, mat) => PT.push({ type: 'zone', x, y, w, h, a: 0, mat }),
  };
  build(k, L);
  if (!L.spot) throw new Error(`Bölüm ${id}: hedef park yeri yok`);
  return L;
}

const norm = a => Math.atan2(Math.sin(a), Math.cos(a));
// Bölümü yatay (fx) ve/veya dikey (fy) aynala: aynı kural, farklı görünen harita
export function transform(L, fx, fy) {
  if (!fx && !fy) return L;
  const X = x => (fx ? L.w - x : x), Y = y => (fy ? L.h - y : y), A = a => norm((fy ? P : 0) + (fy ? -1 : 1) * (fx ? -a : a));
  const t = o => { if (o.x != null) { o.x = X(o.x); o.y = Y(o.y); } if (o.a != null) o.a = A(o.a); if (o.x1 != null) { o.x1 = X(o.x1); o.x2 = X(o.x2); o.y1 = Y(o.y1); o.y2 = Y(o.y2); } };
  for (const arr of [L.obstacles, L.lines, L.paint, L.deco, L.movers ?? []]) arr.forEach(t);
  t(L.spot); t(L.start);
  if (fy) for (const o of L.obstacles) if (o.awning) o.awning = false;
  return L;
}

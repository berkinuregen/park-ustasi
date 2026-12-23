// Bölüm kurucusu: el yapımı ve otomatik üretilen bölümler aynı yapı taşlarını kullanır.
import { THEMES } from './themes.js';
const P = Math.PI;
export const SPOT_W = 62, SPOT_H = 106;

// Atlas parçalarının çarpışma kutuları (dünya birimi; görünen gövde, çıkıntılar hariç)
const PROP = { bus: [56, 160], truck_small: [48, 104], dumptruck: [56, 122], excavator: [66, 146], tractor: [60, 88], haybale: [66, 46], tent: [76, 84], logs: [90, 58], crate: [46, 46], rock: [50, 48], ambulance: [48, 104], firetruck: [48, 128], garbage: [48, 104], camper: [46, 118], jeep: [46, 60] };
// Arazi malzemesi → üstüne serpilecek süsler [ad, güvenli yarıçap, sıklık]
const LANDDECO = { sand: [['palm', 58, 1], ['umbrella', 36, 2], ['umbrella', 36, 2]], water: [['boat', 74, 1], ['sailboat', 78, 1]], field: [['haybale', 40, 1], ['round', 26, 2]], crop: [], leafy: [['tree_autumn', 52, 3], ['round_a', 26, 1]], mud: [['crate', 28, 1], ['rock', 32, 1], ['logs', 52, 1]],
  snowy: [['pine_snow', 44, 4], ['rock', 32, 1]], dune: [['cactus', 42, 2], ['rock', 32, 1]], turf: [['helicopter', 86, 1]], cont: [], grass: [['round', 28, 3]] };
const NATURE = { city: 'grass', beach: 'sand', farm: 'field', harbor: 'water', autumn: 'leafy', site: 'mud', snow: 'snowy', desert: 'dune', airport: 'turf', neon: 'grass' };

export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

export function lv(id, meta, build) {
  const TH = THEMES[meta.theme] ?? null;
  const L = { id, w: 720, h: 1280, ground: TH?.ground ?? 'asphalt', lines: [], obstacles: [], paint: [], deco: [], spot: null, bays: [], ...meta };
  const r = rng(meta.seed ?? id * 7919 + 13), rd = rng((meta.seed ?? id * 7919 + 13) ^ 0x5bd1e995), O = L.obstacles, D = L.deco, PT = L.paint;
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
      if (target) { L.spot = { ...box, dir }; return; }
      const bay = { box, car: null }; L.bays.push(bay);
      if (!empty) { k.car(x + Math.sin(a) * 3, y - Math.cos(a) * 3, a + (r() < flip ? P : 0)); bay.car = O[O.length - 1]; }
    },
    building: (x, y, w, h, style = 'flat', o = {}) => O.push({ type: 'building', x, y, w, h, a: 0, style, ...o }),
    // Bina sırası: uzun şeridi farklı boy ve stilde ayrı binalara böler (aralarda dar ara geçit)
    block(x, y, w, h, styles = ['brick', 'brick2', 'flat', 'shop', 'shop2', 'office']) {
      if (w < 2 || h < 2) return;
      const vertical = h >= w, total = vertical ? h : w; let pos = -total / 2;
      while (pos < total / 2 - 1) {
        let len = 150 + Math.floor(r() * 4) * 45; if (total / 2 - pos - len < 120) len = total / 2 - pos;
        const gap = pos + len < total / 2 - 1 ? 8 : 0, c = pos + (len - gap) / 2, st = styles[Math.floor(r() * styles.length)];
        const side = TH?.sides ? TH.sides[Math.floor(rd() * TH.sides.length)] : null, bx = vertical ? x : x + c, by = vertical ? y + c : y, bw = vertical ? w : len - gap, bh = vertical ? len - gap : h;
        if (!side) k.building(bx, by, bw, bh, st);
        else if (side.startsWith('b:')) k.building(bx, by, bw, bh, side.slice(2));
        else k.land(bx, by, vertical ? w : len, vertical ? len : h, side);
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
    tree: (x, y, rad = 24) => D.push(TH?.tree && rad >= 24 ? { type: 'prop', name: TH.tree === 'pine' ? 'pine_snow' : TH.tree, x, y, a: 0 } : { type: 'tree', x, y, r: rad }),
    // Arazi: çarpılan, malzemesiyle boyanan alan (su, kum, tarla, kar...); üstüne temaya uygun süs serpilir
    land(x, y, w, h, mat = NATURE[meta.theme] ?? 'grass') {
      if (w < 2 || h < 2) return; O.push({ type: 'land', x, y, w, h, a: 0, mat });
      const pool = LANDDECO[mat] ?? [], put = [], n = Math.min(14, Math.ceil((w * h) / 26000));
      for (let i = 0; i < n * 3 && put.length < n && pool.length; i++) {
        let q = rd() * pool.reduce((a, b) => a + b[2], 0), it = pool[0]; for (const c of pool) if ((q -= c[2]) < 0) { it = c; break; }
        const m = it[1]; if (w < 2 * m || h < 2 * m) continue;
        const px = x - w / 2 + m + rd() * (w - 2 * m), py = y - h / 2 + m + rd() * (h - 2 * m); if (put.some(o => Math.hypot(o[0] - px, o[1] - py) < o[2] + m)) continue;
        put.push([px, py, m]); D.push(it[0].startsWith('round') ? { type: 'tree', x: px, y: py, r: m - 4 } : { type: 'prop', name: it[0], x: px, y: py, a: it[0] === 'boat' || it[0] === 'sailboat' ? (rd() < 0.5 ? 0 : P) : 0 });
      }
    },
    disc: (x, y, rad) => PT.push({ type: 'disc', x, y, r: rad }), // yol zemini daire
    round(kind, x, y, rad, small = false) { if (small) D.push({ type: 'fire', x, y, r: rad }); else O.push({ type: 'round', kind, x, y, r: rad }); },
    hedgeAt: (x, y, w, h, a) => O.push({ type: 'hedge', x, y, w, h, a }),
    prop: (name, x, y, a = 0) => O.push({ type: 'prop', name, x, y, w: PROP[name][0], h: PROP[name][1], a }),
    barrel: (x, y) => O.push({ type: 'barrel', x, y, r: 17 }),
    container: (x, y, w, h, horiz = 0) => O.push({ type: 'container', x, y, w, h, a: 0, horiz, hue: Math.floor(rd() * 6) }),
    fence: (x, y, len) => O.push({ type: 'fence', x: x + len / 2, y, w: Math.abs(len), h: 14, a: 0 }),
    plane(x, y, a) { // gövde, kanat, kuyruk ayrı kutular: kanat altındaki boşluklar gerçekten boş
      const f = a ? -1 : 1; D.push({ type: 'prop', name: 'plane', x, y, a, high: true });
      for (const [dx, dy, w, h] of [[0, 0, 24, 124], [0, -9, 156, 26], [0, 49, 56, 18]]) O.push({ type: 'solid', x: x + f * dx, y: y + f * dy, w, h, a: 0 });
    },
    // n nesneyi üst üste gelmeyecek ve yasak dairelere girmeyecek şekilde serp
    scatter(n, x0, y0, x1, y1, gap, put, avoid = []) {
      const got = []; for (let i = 0; i < n * 12 && got.length < n; i++) {
        const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
        if (got.some(g => Math.hypot(g[0] - x, g[1] - y) < gap) || avoid.some(a => Math.hypot(a[0] - x, a[1] - y) < a[2])) continue;
        got.push([x, y]); put(x, y);
      }
    },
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
  for (const g of new Set([L.spot, L.start, ...(L.goals ?? [])])) t(g); // hedefler aynı nesne olabilir: bir kez çevir
  if (fy) for (const o of L.obstacles) if (o.awning) o.awning = false;
  return L;
}

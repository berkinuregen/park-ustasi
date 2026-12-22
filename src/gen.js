// Otomatik bölüm üretici.
// Kural: bölüm numarası n → zorluk d (0..1, her bölümde ~%1 artar) → mekân türü → o türün ayarları.
// Aynı n her zaman aynı haritayı verir (tohumlu rastgele). Her bölüm yayından önce tools/uret.mjs ile
// çözücüden geçer; çözülemeyen tohum atlanır ("salt"), bulunan salt ve par gen-table.js'e yazılır.
import { lv, rng, transform } from './builder.js';
import TABLE from './gen-table.js';

const P = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), R = Math.round;
export const FIRST = 11;

// Yavaşça doyan eğri: 11. bölümde 0, 100. bölümde ~0,55, 200. bölümde ~0,82, sonra çok yavaş 1'e.
// Küçük dalgalanma ve her 10. bölümde hafif "patron" çıkışı; ardından bir nefes.
export function difficulty(n) {
  let d = 1 - Math.exp(-(n - FIRST) / 110);
  d += (((n * 7) % 5) - 2) * 0.004;
  if (n % 10 === 0) d += 0.04;
  return clamp(d);
}

// Mekân türleri ve hangi zorlukta açıldıkları. Yeni tür ilk açıldığı bölümde kendi en kolay haliyle gelir.
const ARCH = { column: 0, row: 0.03, alley: 0.07, angled: 0.12, parallel: 0.18, driveway: 0.26, garage: 0.33 };
const localD = (arch, d) => clamp((d - ARCH[arch]) / (0.85 - ARCH[arch]));

const SEQ = new Map();
export function archOf(n) {
  if (SEQ.has(n)) return SEQ.get(n);
  const used = new Set(); let prev = null, prev2 = null;
  for (let i = FIRST; i <= n; i++) {
    let a = SEQ.get(i);
    if (!a) {
      const d = difficulty(i), open = Object.keys(ARCH).filter(k => d >= ARCH[k]);
      a = open.find(k => !used.has(k));
      if (!a) { const r = rng(i * 131 + 7), pool = open.filter(k => k !== prev && k !== prev2), o = pool.length ? pool : open; a = o[Math.floor(r() * o.length)]; }
      SEQ.set(i, a);
    }
    used.add(a); prev2 = prev; prev = a;
  }
  return SEQ.get(n);
}

const NAMES = {
  column: ['Fırın Önü', 'Hastane', 'Spor Salonu', 'Kütüphane', 'Belediye', 'Pazar Yeri', 'Okul Önü', 'Sinema'],
  row: ['Market', 'Mobilyacı', 'Stadyum', 'Fuar Alanı', 'Hipermarket', 'Kampüs', 'Havalimanı', 'Outlet'],
  alley: ['Arka Sokak', 'Dar Geçit', 'Çıkmaz Sokak', 'Depo Arkası', 'Han Avlusu'],
  angled: ['Sahil Yolu', 'Çarşı', 'Meydan', 'Plaj', 'Eski Şehir'],
  parallel: ['Cadde', 'Bulvar', 'İstasyon Cd.', 'Çarşı Cd.', 'Okul Sokağı', 'Liman Cd.'],
  driveway: ['Ev Garajı', 'Yazlık', 'Köşk', 'Bahçeli Ev', 'Dede Evi'],
  garage: ['Katlı Otopark', 'AVM Bodrumu', 'Plaza Otoparkı', 'Hastane -2', 'Otel Garajı'],
};
const DIRTXT = { any: 'İleri ya da geri, nasıl istersen gir.', forward: 'Burnunla gir.', reverse: 'Geri geri gir: burun dışarı baksın.' };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const spotSize = dl => ({ w: R(lerp(66, 54, dl)), h: R(lerp(112, 98, dl)) });

function dirFor(dl, r) {
  if (dl < 0.12) return 'any';
  const x = r();
  return x < lerp(0.15, 0.6, dl) ? 'reverse' : x < lerp(0.35, 0.8, dl) ? 'forward' : 'any';
}
// Hedefin yanları kolayda çoğunlukla boş, zorda dolu; birkaç da yanıltıcı boş yer
function empties(r, n, target, dl) {
  const e = new Set(), decoys = Math.max(target < 0 ? 0 : 1, R(n * lerp(0.22, 0.08, dl)));
  for (let i = 0; i < 30 && e.size < decoys; i++) { const j = Math.floor(r() * n); if (Math.abs(j - target) > 1) e.add(j); }
  const nb = lerp(0.45, 0, dl);
  if (r() < nb) e.add(target - 1);
  if (r() < nb) e.add(target + 1);
  return e;
}
function sideStreet(k, x0, x1, h, r, styles) { // kaldırım + bina sırası (x0..x1 arası, kaldırım iç tarafta)
  const left = x0 === 0, walkW = 34, wx = left ? x1 - walkW / 2 : x0 + walkW / 2;
  k.walk(wx, h / 2, walkW, h);
  const bx0 = left ? 0 : x0 + walkW, bx1 = left ? x1 - walkW : 720;
  if (bx1 - bx0 > 30) k.block((bx0 + bx1) / 2, h / 2, bx1 - bx0, h, styles);
  for (let y = 180 + r() * 120; y < h - 120; y += 260 + r() * 160) (r() < 0.6 ? k.tree(wx, y, 18) : k.lamp(wx, y));
}

// ---------- mekân türleri: (k, L, dl, d, r) → hint ekleri
const BUILD = {
  // Dikey koridor, iki yanda dik park yerleri (garage: beton zemin, sütunlar, duvarlar)
  column(k, L, dl, d, r, garage = false) {
    const { w, h } = spotSize(dl), A = R(lerp(250, 180, dl)), cx = 360, step = w + 2;
    L.h = R(lerp(1050, 1400, dl) / 10) * 10;
    const xl = cx - A / 2 - h / 2, xr = cx + A / 2 + h / 2, oL = xl - h / 2, oR = xr + h / 2;
    const ys = []; for (let y = 210 + step / 2, c = 0; y < L.h - 300; y += step) { ys.push(y); if (garage && ++c % 3 === 0) { if (y + step / 2 + 23 < L.h - 300) { k.pillar(oL + 18, y + step / 2 + 23); k.pillar(oR - 18, y + step / 2 + 23); } y += 46; } }
    const side = r() < 0.5 ? 0 : 1, ti = 1 + Math.floor(r() * (ys.length - 2)), dir = dirFor(dl, r);
    const eT = empties(r, ys.length, ti, dl), eO = empties(r, ys.length, -9, dl);
    ys.forEach((y, i) => {
      k.spotAt(xl, y, -P / 2, { w, h, target: side === 0 && i === ti, dir, empty: (side === 0 ? eT : eO).has(i), number: garage ? i + 1 : 0, flip: garage ? 0.5 : 0.2 });
      k.spotAt(xr, y, P / 2, { w, h, target: side === 1 && i === ti, dir, empty: (side === 1 ? eT : eO).has(i), number: garage ? ys.length + i + 1 : 0, flip: garage ? 0.5 : 0.2 });
    });
    if (garage) {
      L.ground = 'concrete';
      k.zone((oL - 30) / 2, L.h / 2, oL - 30, L.h, 'void'); k.zone((720 + oR + 30) / 2, L.h / 2, 720 - oR - 30, L.h, 'void');
      k.wall(oL - 15, L.h / 2, 30, L.h, 'concrete'); k.wall(oR + 15, L.h / 2, 30, L.h, 'concrete');
      k.wall(cx, 15, oR - oL, 30, 'concrete'); k.hatch(cx, 100, A - 40, 90); k.text(cx, 300, 'B' + (1 + Math.floor(r() * 4)), 4);
    } else {
      sideStreet(k, 0, oL, L.h, r, ['office', 'flat', 'shop', 'brick']); sideStreet(k, oR, 720, L.h, r, ['shop2', 'brick2', 'flat', 'office']);
      k.planter(cx, 75, oR - oL, 150); for (let x = oL + 50; x < oR - 30; x += 90 + r() * 40) k.tree(x, 60 + r() * 30, 24 + r() * 8);
    }
    const ty = ys[ti];
    for (let i = 0, n = Math.floor(Math.max(0, dl - 0.3) * 7); i < n; i++) { // aksi yerlere huni
      const y = 260 + r() * (L.h - 620); if (Math.abs(y - ty) < 120) continue;
      k.cone(cx + (r() < 0.5 ? -1 : 1) * (A / 2 - 20), y);
    }
    for (let y = L.h - 250; y > 300; y -= 330) k.arrow(cx, y, garage ? 0 : 0);
    L.start = { x: cx + R((r() - 0.5) * 40), y: L.h - 110, a: 0 };
    return [garage ? 'Sütunlara dikkat.' : 'Yeşil yeri bul.', DIRTXT[dir]];
  },
  garage(k, L, dl, d, r) { return BUILD.column(k, L, dl, d, r, true); },

  // Yatay koridorlu büyük otopark: sıra sıra park yerleri, kenar şeritleri
  row(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(240, 182, dl)), E = R(lerp(175, 150, dl)), step = w + 2;
    const G = 1 + Math.min(2, Math.floor(dl * 2.6 + r() * 0.8)), strip = r() < 0.5 ? 44 : 0;
    const cnt = Math.floor((720 - 2 * E) / step), x0 = 360 - ((cnt - 1) * step) / 2, top = 190;
    L.h = R(top + G * (2 * h + A) + (G - 1) * strip + 300);
    const th = pick(r, [['market', 'MARKET'], ['mall', 'AVM'], ['office', 'PLAZA'], ['market', 'OUTLET']]);
    k.building(360, 70, 720, 140, th[0], { sign: th[1], awning: th[0] !== 'office' }); k.walk(360, 165, 720, 50);
    for (let x = 30, c = 0; c < 3; c++, x += 28) k.cart(x, 165, P / 2);
    const rowsY = [];
    for (let g = 0; g < G; g++) {
      const yA = top + g * (2 * h + A + strip) + h / 2;
      rowsY.push([yA, 0], [yA + h + A, P]);
      k.arrow(360, yA + h / 2 + A / 2, g % 2 ? P / 2 : -P / 2);
      if (strip && g < G - 1) { const ys = yA + h + A + h / 2 + strip / 2; k.planter(360, ys, cnt * step, strip); for (let x = x0; x < x0 + cnt * step; x += 80 + r() * 50) k.tree(x, ys, 20 + r() * 6); }
    }
    const ri = Math.floor(r() * rowsY.length), ti = Math.floor(r() * cnt), dir = dirFor(dl, r);
    rowsY.forEach(([y, a], j) => {
      const e = j === ri ? empties(r, cnt, ti, dl) : empties(r, cnt, -9, dl);
      for (let i = 0; i < cnt; i++) k.spotAt(x0 + i * step, y, a, { w, h, target: j === ri && i === ti, dir, empty: e.has(i), number: j * cnt + i + 1 });
    });
    const aisles = rowsY.filter(([, a]) => a === 0).map(([y]) => y + h / 2 + A / 2), tY = rowsY[ri][0];
    for (let i = 0, n = Math.floor(Math.max(0, dl - 0.35) * 6); i < n; i++) {
      const ay = pick(r, aisles), x = x0 + r() * (cnt - 1) * step;
      if (Math.abs(ay - tY) < h / 2 + A / 2 + 10 && Math.abs(x - (x0 + ti * step)) < 110) continue;
      k.cone(x, ay + (r() < 0.5 ? -1 : 1) * (A / 2 - 22));
    }
    k.arrow(720 - E / 2, L.h - 400); k.arrow(E / 2, L.h - 400, P);
    k.hatch(360, L.h - 130, 160, 90);
    L.start = { x: 720 - R(E / 2), y: L.h - 100, a: 0 };
    k.barrier(720 - E + 4, L.h - 210, P / 2, R(E * 0.55));
    return [G > 1 ? 'Doğru koridoru bul.' : 'Yeşil yeri bul.', DIRTXT[dir]];
  },

  // Dar arka sokak: geri geri slalom, çöp konteynerleri
  alley(k, L, dl, d, r) {
    const Aw = R(lerp(150, 104, dl)), cx = 360, x0 = cx - Aw / 2, x1 = cx + Aw / 2, { h } = spotSize(dl);
    k.block(x0 / 2, L.h / 2, x0, L.h, ['brick', 'brick2', 'flat']); k.block((x1 + 720) / 2, L.h / 2, 720 - x1, L.h, ['brick2', 'brick', 'shop2']);
    k.wall(cx, L.h - 18, Aw, 36, 'brick');
    const sy = L.h - 36 - h / 2 - 4;
    k.spotAt(cx, sy, P, { w: Math.min(62, Aw - 18), h, target: true, dir: 'any' });
    const forwardIn = dl < 0.25 && r() < 0.5;
    L.start = { x: cx, y: R(lerp(560, 300, dl)), a: forwardIn ? P : 0 };
    const nb = 1 + Math.floor(dl * 4.2), y0 = L.start.y + 170, y1 = sy - 130;
    for (let i = 0; i < nb; i++) {
      const y = y0 + ((i + 0.5) / nb) * (y1 - y0) + (r() - 0.5) * 30, s = (i + (r() < 0.5 ? 0 : 1)) % 2;
      k.bin(s ? x1 - 18 - r() * 4 : x0 + 18 + r() * 4, y, (r() - 0.5) * 0.12);
    }
    k.text(cx, L.start.y - 130, 'YAVAS', 3); k.line(x0 + 4, L.start.y - 100, x1 - 4, L.start.y - 100, { w: 5 });
    return [forwardIn ? 'Sokağın sonundaki yere gir.' : 'Yer arkanda: geri geri, çöplere sürtmeden in.'];
  },

  // Açılı park: tek yönlü koridor, eğik yerlere burunla
  angled(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), ang = (lerp(45, 62, dl) * P) / 180, A = R(lerp(220, 178, dl)), cx = 360;
    const ext = (w / 2) * Math.cos(ang) + (h / 2) * Math.sin(ang), yext = (w / 2) * Math.sin(ang) + (h / 2) * Math.cos(ang);
    const xr = cx + A / 2 + ext, xl = cx - A / 2 - ext, step = (w + 2) / Math.sin(ang);
    L.h = R(lerp(1100, 1400, dl) / 10) * 10;
    const ys = []; for (let y = 170 + yext; y < L.h - 320; y += step) ys.push(y);
    const side = r() < 0.5 ? 0 : 1, ti = 1 + Math.floor(r() * (ys.length - 2));
    const eT = empties(r, ys.length, ti, dl), eO = empties(r, ys.length, -9, dl);
    ys.forEach((y, i) => {
      k.spotAt(xl, y, -ang, { w, h, target: side === 0 && i === ti, dir: 'forward', empty: (side === 0 ? eT : eO).has(i), flip: 0 });
      k.spotAt(xr, y, ang, { w, h, target: side === 1 && i === ti, dir: 'forward', empty: (side === 1 ? eT : eO).has(i), flip: 0 });
    });
    const oL = xl - ext, oR = xr + ext;
    sideStreet(k, 0, oL, L.h, r, ['shop', 'shop2', 'brick']); sideStreet(k, oR, 720, L.h, r, ['brick2', 'shop', 'flat']);
    k.planter(cx, 60, oR - oL, 120); for (let x = oL + 40; x < oR - 30; x += 100 + r() * 40) k.tree(x, 55, 26);
    for (let y = L.h - 170; y > 300; y -= 320) k.arrow(cx, y);
    k.text(cx, L.h - 330, 'TEK YON', 2);
    L.start = { x: cx, y: L.h - 100, a: 0 };
    return ['Tek yön.', 'Eğik yere burnunla gir.'];
  },

  // Paralel park: cadde kenarında boşluk, gittikçe daralır
  parallel(k, L, dl, d, r) {
    const gap = R(lerp(205, 142, dl)), Dr = R(lerp(280, 228, dl)), xp = 540, xl = xp - Dr, mid = (xp + xl) / 2;
    const ty = R(380 + r() * 420);
    L.spot = { x: xp, y: ty, w: 58, h: gap - 6, a: 0, dir: 'any' };
    for (let y = ty - gap / 2 - 43; y > 40; y -= 96 + r() * 34 + (r() < 0.12 ? 70 : 0)) k.car(xp, y, 0);
    for (let y = ty + gap / 2 + 43; y < L.h - 40; y += 96 + r() * 34 + (r() < 0.12 ? 70 : 0)) k.car(xp, y, 0);
    for (let y = 50 + r() * 60; y < L.h - 40; y += 100 + r() * 40 + (r() < 0.2 ? 90 : 0)) k.car(xl, y, P);
    const wr = xp + 30 + 35, wl = xl - 30 - 35;
    k.walk(wr, L.h / 2, 70, L.h); k.walk(wl, L.h / 2, 70, L.h);
    k.block((wr + 35 + 720) / 2, L.h / 2, 720 - wr - 35, L.h, ['shop', 'shop2', 'brick', 'flat']);
    k.block((wl - 35) / 2, L.h / 2, wl - 35, L.h, ['brick', 'brick2', 'office']);
    k.line(mid, 0, mid, L.h, { dash: [30, 26] });
    k.line(xp - 30, 0, xp - 30, L.h, { w: 2, dash: [8, 30] }); k.line(xl + 30, 0, xl + 30, L.h, { w: 2, dash: [8, 30] });
    k.zebra(mid, L.h - 35, Dr - 60, 40);
    for (let y = 200 + r() * 100; y < L.h - 100; y += 300 + r() * 150) { k.tree(wr, y, 20); k.tree(wl, y + 140, 20); }
    k.hydrant(xp + 37, ty + (r() - 0.5) * 60);
    L.start = { x: R((mid + xp - 30) / 2), y: L.h - 100, a: 0 };
    return ['Boşluğu geç, geri geri kaldırıma yanaş.', gap < 170 ? 'Boşluk dar: sabırlı ol.' : ''];
  },

  // Ev garajı: sokaktan bahçe yoluna, oradan garaja
  driveway(k, L, dl, d, r) {
    L.h = 1040;
    const gi = R(lerp(94, 68, dl)), dw = R(lerp(170, 112, dl)), gx = R(lerp(290, 430, r())), sw = Math.min(62, gi - 8);
    const dir = dl < 0.15 ? 'any' : r() < lerp(0.4, 1, dl) ? 'reverse' : 'any';
    k.wall(gx - gi / 2 - 7, 335, 14, 210, 'plain'); k.wall(gx + gi / 2 + 7, 335, 14, 210, 'plain'); k.wall(gx, 236, gi + 28, 14, 'plain');
    k.spotAt(gx, 330, 0, { w: sw, h: 106, target: true, dir });
    const lw = gx - gi / 2 - 34, rw = 700 - (gx + gi / 2 + 20);
    if (lw > 100) k.building(20 + lw / 2, 250, lw, 300, pick(r, ['house', 'house2']));
    if (rw > 100) k.building(gx + gi / 2 + 20 + rw / 2, 250, rw, 300, pick(r, ['house2', 'house']));
    const gl = gx - dw / 2, gr = gx + dw / 2;
    k.garden(gl / 2, 525, gl, 230); k.garden((gr + 720) / 2, 525, 720 - gr, 230);
    k.tree(gl * 0.35, 500, 28); k.tree(gr + (720 - gr) * 0.6, 530, 30);
    k.zone(gx, 550, dw, 280, 'concrete');
    k.walk(gl / 2, 665, gl, 50); k.walk((gr + 720) / 2, 665, 720 - gr, 50);
    k.line(0, 840, 720, 840, { dash: [30, 26] });
    k.walk(360, 1015, 720, 50);
    const clear = dw / 2 + 40 + lerp(70, 0, dl);
    for (let x = 40 + r() * 40; x < 690; x += 100 + r() * 60) if (Math.abs(x - gx) > clear && x < 560) k.car(x, 722, r() < 0.5 ? P / 2 : -P / 2);
    for (let x = 60 + r() * 60; x < 680; x += 120 + r() * 120) k.car(x, 958, r() < 0.5 ? P / 2 : -P / 2);
    k.lamp(gr + 30, 665); k.hydrant(gl - 40, 665);
    L.start = { x: 650, y: 790, a: -P / 2 };
    return ['Bahçe yolundan garaja gir.', dir === 'reverse' ? 'Geri geri: burun sokağa baksın.' : ''];
  },
};

export function generate(n, salt = 0) {
  const arch = archOf(n), d = difficulty(n), dl = clamp(localD(arch, d) - 0.05 * salt);
  const r = rng(n * 1009 + salt * 7919 + 3);
  let hint = [];
  const L = lv(n, { name: pick(r, NAMES[arch]), hint: '', par: 0, seed: n * 977 + salt * 31 }, (k, L) => { hint = BUILD[arch](k, L, dl, d, r); });
  L.hint = hint.filter(Boolean).join(' ');
  L.arch = arch; L.d = d; L.dl = dl;
  return transform(L, r() < 0.5, r() < 0.3);
}

// Doğrulanmış bölümler (salt ve par tablodan)
export function generated() {
  return Object.entries(TABLE).map(([n, [salt, par]]) => Object.assign(generate(+n, salt), { par }));
}

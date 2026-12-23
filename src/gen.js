// Otomatik bölüm üretici.
// Kural: bölüm numarası n → zorluk d (0..1, her bölümde ~%1 artar) → mekân türü → o türün ayarları.
// Aynı n her zaman aynı haritayı verir (tohumlu rastgele). Her bölüm yayından önce tools/uret.mjs ile
// çözücüden geçer; çözülemeyen tohum atlanır ("salt"), bulunan salt ve par gen-table.js'e yazılır.
import { lv, rng, transform } from './builder.js';
import TABLE from './gen-table.js';
import { collides } from './car.js';
import { obbOverlap } from './geom.js';
import { THEMES, MODES, themeOf, modeOf } from './themes.js';
import { makePlaces, PLACE_NAMES } from './places.js';

const P = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), R = Math.round;
export const FIRST = 11;

// Doyan eğri: 11. bölümde 0, 50. bölümde ~0,35, 100. bölümde ~0,63, 200. bölümde ~0,88.
// Küçük dalgalanma ve her 10. bölümde hafif "patron" çıkışı; ardından bir nefes.
export function difficulty(n) {
  let d = 1 - Math.exp(-(n - FIRST) / 90);
  d += (((n * 7) % 5) - 2) * 0.004;
  if (n % 10 === 0) d += 0.04;
  return clamp(d);
}

// Yerel zorluk türün ilk geldiği bölümden sayılır: ilk gelişte kolay, sonra 0,85'e kadar 1'e çıkar.
// Geç gelen türler de en fazla 0,3'lük avansla başlar (180. bölümde bebek bölümü çıkmasın).
const FIRSTD = {};
const localD = (arch, d) => {
  if (FIRSTD[arch] == null) for (let i = FIRST; i <= 400; i++) if (archOf(i) === arch) { FIRSTD[arch] = Math.min(0.3, difficulty(i)); break; }
  const o = FIRSTD[arch] ?? 0; return clamp((d - o) / (0.85 - o));
};

// Mekân dizisi: bölgenin havuzundan, son 6 bölümde çıkmamış ve en az kullanılmış olanlardan seçilir
const SEQ = [], USED = {};
export function archOf(n) {
  for (let i = FIRST + SEQ.length; i <= n; i++) {
    const pool = THEMES[themeOf(i)].arch, recent = SEQ.slice(-Math.min(6, pool.length - 1));
    let c = pool.filter(a => !recent.includes(a)); if (i < 20) c = c.filter(a => EASY.has(a));
    const min = Math.min(...c.map(a => USED[a] ?? 0)); c = c.filter(a => (USED[a] ?? 0) <= min + 1);
    const a = c[Math.floor(rng(i * 131 + 7)() * c.length)]; SEQ.push(a); USED[a] = (USED[a] ?? 0) + 1;
  }
  return SEQ[n - FIRST];
}
const EASY = new Set(['column', 'row', 'angled', 'zigzag', 'ferry', 'circle', 'roundabout', 'campsite']);

const NAMES = {
  column: ['Fırın Önü', 'Hastane', 'Spor Salonu', 'Kütüphane', 'Belediye', 'Pazar Yeri', 'Okul Önü', 'Sinema'],
  row: ['Market', 'Mobilyacı', 'Stadyum', 'Fuar Alanı', 'Hipermarket', 'Kampüs', 'Havalimanı', 'Outlet'],
  alley: ['Arka Sokak', 'Dar Geçit', 'Çıkmaz Sokak', 'Depo Arkası', 'Han Avlusu'],
  angled: ['Sahil Yolu', 'Çarşı', 'Meydan', 'Plaj', 'Eski Şehir'],
  parallel: ['Cadde', 'Bulvar', 'İstasyon Cd.', 'Çarşı Cd.', 'Okul Sokağı', 'Liman Cd.'],
  driveway: ['Ev Garajı', 'Yazlık', 'Köşk', 'Bahçeli Ev', 'Dede Evi'],
  garage: ['Katlı Otopark', 'AVM Bodrumu', 'Plaza Otoparkı', 'Hastane -2', 'Otel Garajı'],
  station: ['Benzinlik', 'Otoyol Tesisi', 'Akaryakıt', 'Köşe Benzinlik', 'Gece Pompası'],
  maze: ['Labirent Otopark', 'Eski Otogar', 'Sanayi Sitesi', 'Fuar Otoparkı -1', 'Kampüs Bodrumu'],
  deadend: ['Çıkmaz Sokak', 'Kör Sokak', 'Lojman Yolu', 'Site İçi', 'Dönüş Cebi'],
  loading: ['Yükleme Alanı', 'Lojistik Depo', 'Hal', 'Kargo Merkezi', 'Liman Deposu'],
  mixed: ['Karışık Otopark', 'Hastane Önü', 'Belediye Otoparkı', 'Çarşı Arkası', 'Stadyum Yanı'],
};
Object.assign(NAMES, PLACE_NAMES);
function nameOf(n, arch) {
  let k = 0; for (let i = FIRST; i < n; i++) if (archOf(i) === arch) k++;
  const base = NAMES[arch], area = THEMES[themeOf(n)].area;
  return k < base.length ? base[k] : `${area[(k * 7 + n) % area.length]} ${base[k % base.length]}`;
}
const DIRTXT = { any: 'İleri ya da geri, nasıl istersen gir.', forward: 'Burnunla gir.', reverse: 'Geri geri gir: burun dışarı baksın.' };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const spotSize = dl => ({ w: Math.max(48, R(lerp(66, 50, dl))), h: Math.max(92, R(lerp(112, 94, dl))) }); // 200 sonrası dl 1'i aşar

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
    const { w, h } = spotSize(dl), A = R(lerp(250, 168, dl)), cx = 360, step = w + 2;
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
    const { w, h } = spotSize(dl), A = R(lerp(240, 174, dl)), E = R(lerp(175, 146, dl)), step = w + 2;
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
    return [G > 1 ? 'Doğru koridoru bul.' : 'Yeşil yeri bul.', DIRTXT[dir]];
  },

  // Dar arka sokak: geri geri slalom, çöp konteynerleri
  alley(k, L, dl, d, r) {
    const Aw = R(lerp(150, 96, dl)), cx = 360, x0 = cx - Aw / 2, x1 = cx + Aw / 2, { w: sw, h } = spotSize(dl);
    const ST = [['brick', 'brick2', 'flat'], ['brick2', 'brick', 'shop2'], ['flat', 'office', 'brick'], ['shop', 'brick2', 'flat']];
    const stL = pick(r, ST), stR = pick(r, ST);
    // çeşit: hedef yan duvardaki cepte (dik park), sokakta yan yana duran minibüs
    if (dl > 0.1 && r() < 0.55) {
      const left = r() < 0.5, ny = R(lerp(L.h * 0.45, L.h * 0.3, r())), cw = sw + 24, depth = h + 14;
      const bx0 = left ? 0 : x1, bx1 = left ? x0 : 720, wx = left ? x0 - depth : x1 + depth;
      k.block((bx0 + bx1) / 2, (ny - cw / 2) / 2, bx1 - bx0, ny - cw / 2, stL);
      k.block((bx0 + bx1) / 2, (ny + cw / 2 + L.h) / 2, bx1 - bx0, L.h - ny - cw / 2, stR);
      k.building(left ? wx / 2 : (wx + 720) / 2, ny, left ? wx : 720 - wx, cw, 'flat');
      k.spotAt(left ? x0 - depth / 2 + 4 : x1 + depth / 2 - 4, ny, left ? -P / 2 : P / 2, { w: sw, h, target: true, dir: dl < 0.3 ? 'any' : pick(r, ['any', 'reverse', 'forward']) });
      (left ? k.block((x1 + 720) / 2, L.h / 2, 720 - x1, L.h, stR) : k.block(x0 / 2, L.h / 2, x0, L.h, stL));
      k.wall(cx, 18, Aw, 36, 'brick');
      L.start = { x: cx, y: L.h - 120, a: 0 };
      const nb = 1 + Math.floor(dl * 3);
      for (let i = 0; i < nb; i++) { const y = ny + cw / 2 + 140 + r() * (L.h - ny - 420); k.bin(r() < 0.5 ? x0 + 18 : x1 - 18, y, (r() - 0.5) * 0.12); }
      if (r() < 0.6) k.bin(left ? x1 - 18 : x0 + 18, ny - cw / 2 - 60 - r() * 120, 0);
      if (dl > 0.4) k.car(left ? x1 - 26 : x0 + 26, ny + (r() < 0.5 ? -1 : 1) * 150, 0);
      k.text(cx, L.h - 260, 'YAVAS', 3);
      return ['Dar sokak: yandaki cebe gir.', DIRTXT[L.spot.dir]];
    }
    k.block(x0 / 2, L.h / 2, x0, L.h, stL); k.block((x1 + 720) / 2, L.h / 2, 720 - x1, L.h, stR);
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
    const { w, h } = spotSize(dl), ang = (lerp(45, 64, dl) * P) / 180, A = R(lerp(220, 168, dl)), cx = 360;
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
    const gap = R(lerp(205, 132, dl)), Dr = R(lerp(280, 220, dl)), xp = 540, xl = xp - Dr, mid = (xp + xl) / 2;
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
    const gi = R(lerp(94, 63, dl)), dw = R(lerp(170, 104, dl)), gx = R(lerp(290, 430, r())), sw = Math.min(62, gi - 8);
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

  // Benzin istasyonu: pompa adaları (araba adanın yanına uzunlamasına girer), önde market park yerleri
  station(k, L, dl, d, r) {
    L.h = 1200;
    const { w, h } = spotSize(dl), rows = dl > 0.45 ? 2 : 1, IX = [190, 360, 530], bayW = R(lerp(60, 51, dl));
    k.building(360, 80, 460, 160, 'market', { sign: 'BENZIN', awning: true });
    k.garden(55, 120, 110, 240); k.garden(665, 120, 110, 240); k.tree(55, 90, 26); k.tree(665, 140, 24);
    k.walk(360, 185, 460, 50);
    const shop = [], n = Math.floor(440 / (w + 2)), sx0 = 360 - ((n - 1) * (w + 2)) / 2;
    for (let i = 0; i < n; i++) shop.push([sx0 + i * (w + 2), 210 + h / 2]);
    const bays = []; // [x, y, ada indeksi]
    for (let j = 0; j < rows; j++) {
      const iy = 520 + j * 230;
      IX.forEach(ix => { k.pump(ix, iy); bays.push([ix - 15 - 6 - bayW / 2, iy], [ix + 15 + 6 + bayW / 2, iy]); });
    }
    const atPump = r() < 0.6, dir = atPump ? (dl < 0.2 ? 'any' : r() < 0.5 ? 'forward' : 'any') : dirFor(dl, r);
    const list = atPump ? bays : shop, ti = Math.floor(r() * list.length);
    const eT = empties(r, list.length, ti, dl), eO = empties(r, (atPump ? shop : bays).length, -9, dl);
    shop.forEach(([x, y], i) => k.spotAt(x, y, 0, { w, h, target: !atPump && i === ti, dir, empty: (!atPump ? eT : eO).has(i), flip: 0.15 }));
    bays.forEach(([x, y], i) => k.spotAt(x, y, 0, { w: bayW, h: 120, target: atPump && i === ti, dir, empty: (atPump ? eT : eO).has(i), flip: 0.5 }));
    if (dl > 0.3) { k.building(640, 1000, 150, 190, 'flat', { sign: 'YIKAMA' }); k.hatch(640, 870, 120, 60); }
    k.booth(60, 1020); k.lamp(110, 760); k.lamp(610, 760);
    for (let i = 0, c = Math.floor(Math.max(0, dl - 0.25) * 6); i < c; i++) k.cone(250 + r() * 220, 860 + r() * 120);
    k.arrow(360, 980); k.arrow(360, 330, P / 2);
    L.start = { x: 360 + R((r() - 0.5) * 60), y: L.h - 100, a: 0 };
    return [atPump ? 'Pompanın yanına uzunlamasına gir.' : 'Marketin önündeki yeşil yere gir.', DIRTXT[dir]];
  },

  // Labirent otopark: bölmeli kat, duvar boşlukları dönüşümlü: koridordan koridora yılan gibi dolaş
  maze(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(232, 176, dl)), E = R(lerp(182, 146, dl)), step = w + 2, T = 28, entry = 220;
    const G = dl < 0.45 ? 2 : 3, bandH = 2 * h + A, cnt = Math.floor((720 - 2 * E) / step), x0 = 360 - ((cnt - 1) * step) / 2;
    if (L.ground === 'asphalt') L.ground = 'concrete'; L.h = R(30 + G * (bandH + T) + entry); L._lane = [E + 30, 720 - E - 30];
    k.wall(360, 15, 720, 30, 'concrete');
    let y = 30, gapLeft = r() < 0.5; const bands = [];
    for (let g = 0; g < G; g++) { bands.push(y); y += bandH + T; }
    // en alttaki duvarın boşluğu gapLeft tarafında; yukarı çıktıkça dönüşümlü
    for (let g = G - 1, gl = gapLeft; g >= 0; g--, gl = !gl) {
      const wy = bands[g] + bandH + T / 2;
      if (gl) k.wall((E + 720) / 2, wy, 720 - E, T, 'concrete'); else k.wall((720 - E) / 2, wy, 720 - E, T, 'concrete');
      k.arrow(gl ? E / 2 : 720 - E / 2, wy - 60);
    }
    const tb = G - 1 - Math.min(G - 1, 1 + Math.floor(r() * G)), tr = r() < 0.5 ? 0 : 1, ti = Math.floor(r() * cnt), dir = dirFor(dl, r);
    bands.forEach((by, g) => [[by + h / 2, 0], [by + h + A + h / 2, P]].forEach(([yy, a], j) => {
      const isT = g === tb && j === tr, e = isT ? empties(r, cnt, ti, dl) : empties(r, cnt, -9, dl);
      for (let i = 0; i < cnt; i++) k.spotAt(x0 + i * step, yy, a, { w, h, target: isT && i === ti, dir, empty: e.has(i), number: g * 100 + j * cnt + i + 1, flip: 0.4 });
      if (dl > 0.25) { k.pillar(x0 - step / 2 - 20, yy); k.pillar(x0 + cnt * step - step / 2 + 20, yy); }
    }));
    bands.forEach((by, g) => k.text(360, by + h + A / 2, 'K' + (G - g), 3));
    const ey = L.h - entry / 2;
    k.hatch(gapLeft ? 720 - 60 : 60, ey, 80, 120);
    L.start = { x: gapLeft ? 720 - 150 : 150, y: ey, a: gapLeft ? -P / 2 : P / 2 };
    return ['Duvar boşluklarından dolaşarak {UP} ilerle.', DIRTXT[dir]];
  },

  // Çıkmaz sokak: eğik yerler aşağı bakar; sokağın sonunda dönüp geri gelirken burunla girilir
  deadend(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), ang = (lerp(45, 58, dl) * P) / 180, A = R(lerp(216, 170, dl)), cx = 360;
    const ext = (w / 2) * Math.cos(ang) + (h / 2) * Math.sin(ang), yext = (w / 2) * Math.sin(ang) + (h / 2) * Math.cos(ang);
    const xr = cx + A / 2 + ext, xl = cx - A / 2 - ext, oL = xl - ext, oR = xr + ext, plaza = R(lerp(360, 278, dl)), stepY = (w + 2) / Math.sin(ang);
    L.h = R(lerp(1150, 1350, dl) / 10) * 10;
    k.hedge(cx, 20, oR - oL, 40);
    if (dl > 0.35) { k.planter(cx, 40 + (plaza - 40) / 2, 60, 60); k.tree(cx, 40 + (plaza - 40) / 2, 22); }
    const ys = []; for (let y = plaza + yext; y < L.h - 330; y += stepY) ys.push(y);
    const side = r() < 0.5 ? 0 : 1, ti = Math.floor(r() * Math.min(ys.length, 3));
    const eT = empties(r, ys.length, ti, dl), eO = empties(r, ys.length, -9, dl);
    ys.forEach((y, i) => {
      k.spotAt(xl, y, ang - P, { w, h, target: side === 0 && i === ti, dir: 'forward', empty: (side === 0 ? eT : eO).has(i), flip: 0 });
      k.spotAt(xr, y, P - ang, { w, h, target: side === 1 && i === ti, dir: 'forward', empty: (side === 1 ? eT : eO).has(i), flip: 0 });
    });
    sideStreet(k, 0, oL, L.h, r, ['house', 'house2', 'flat']); sideStreet(k, oR, 720, L.h, r, ['house2', 'house', 'brick']);
    k.text(cx, L.h - 300, 'CIKMAZ', 2); k.hatch(cx, plaza / 2 + 20, 90, 50);
    for (let y = L.h - 180; y > plaza + 100; y -= 330) k.arrow(cx, y);
    L.start = { x: cx, y: L.h - 100, a: 0 };
    return ['Çıkmaz sokak: sonda dön, {VDIR} bakan eğik yere burnunla gir.'];
  },

  // Yükleme alanı: rampaya yanaşmış kamyonların arasına geri geri
  loading(k, L, dl, d, r) {
    L.h = 1180; if (L.ground === 'asphalt') L.ground = 'concrete';
    const step = R(lerp(112, 84, dl)), n = Math.floor(640 / step), x0 = 360 - ((n - 1) * step) / 2, dy = 190, { w } = spotSize(dl);
    k.building(360, 90, 720, 180, 'flat', { sign: 'DEPO' });
    const ti = 1 + Math.floor(r() * (n - 2)), dir = dl < 0.12 ? 'any' : 'reverse', e = new Set();
    if (dl < 0.5) { const j = Math.floor(r() * n); if (Math.abs(j - ti) > 1) e.add(j); }
    if (dl < 0.15) e.add(r() < 0.5 ? ti - 1 : ti + 1); // ilk gelişte bir komşu boş: daha kolay
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step;
      k.line(x - step / 2, dy, x - step / 2, dy + 120, { w: 3, color: 'yellow' });
      if (i === ti) k.spotAt(x, dy + 58, 0, { w: Math.min(w, step - 30), h: 106, target: true, dir });
      else if (!e.has(i)) k.truck(x, dy + 4 + R(lerp(160, 190, dl)) / 2, P, R(lerp(160, 190, dl)));
      else k.spotAt(x, dy + 58, 0, { w: Math.min(w, step - 30), h: 106, empty: true });
    }
    k.line(0, dy + 240, 720, dy + 240, { w: 4, color: 'yellow', dash: [24, 16] });
    const nP = 2 + Math.floor(dl * 6);
    for (let i = 0; i < nP; i++) { const x = 80 + r() * 560, y = 560 + r() * 380; if (Math.abs(x - 600) < 90 && y > 860) continue; k.pallet(x, y, r() < 0.5 ? 0 : P / 2); }
    k.wall(20, L.h / 2 + 90, 40, L.h - 180, 'plain'); k.hatch(600, L.h - 220, 120, 70);
    L.start = { x: 600, y: L.h - 100, a: 0 };
    return ['Kamyonların arasındaki rampaya ' + (dir === 'reverse' ? 'geri geri yanaş.' : 'gir.')];
  },

  // Karışık: solda dik, sağda eğik park yerleri aynı koridorda
  mixed(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), ang = (lerp(45, 60, dl) * P) / 180, A = R(lerp(236, 176, dl));
    const ext = (w / 2) * Math.cos(ang) + (h / 2) * Math.sin(ang), stepA = (w + 2) / Math.sin(ang);
    const cx = R(360 - (ext * 2 - h) / 2), xl = cx - A / 2 - h / 2, xr = cx + A / 2 + ext, oL = xl - h / 2, oR = xr + ext;
    L.h = R(lerp(1150, 1400, dl) / 10) * 10;
    const yl = [], ya = []; for (let y = 200 + w / 2; y < L.h - 320; y += w + 2) yl.push(y); for (let y = 200 + ext; y < L.h - 320; y += stepA) ya.push(y);
    const side = r() < 0.5 ? 0 : 1, list = side ? ya : yl, ti = 1 + Math.floor(r() * (list.length - 2)), dir = side ? 'forward' : dirFor(dl, r);
    const eL = empties(r, yl.length, side ? -9 : ti, dl), eR = empties(r, ya.length, side ? ti : -9, dl);
    yl.forEach((y, i) => k.spotAt(xl, y, -P / 2, { w, h, target: !side && i === ti, dir, empty: eL.has(i), flip: 0.3 }));
    ya.forEach((y, i) => k.spotAt(xr, y, ang, { w, h, target: !!side && i === ti, dir: 'forward', empty: eR.has(i), flip: 0 }));
    sideStreet(k, 0, oL, L.h, r, ['office', 'shop', 'flat']); sideStreet(k, oR, 720, L.h, r, ['shop2', 'brick', 'office']);
    k.planter(cx, 80, oR - oL, 160); for (let x = oL + 40; x < oR - 30; x += 90 + r() * 40) k.tree(x, 70, 24);
    for (let y = L.h - 200; y > 300; y -= 320) k.arrow(cx, y);
    for (let i = 0, c = Math.floor(Math.max(0, dl - 0.3) * 6); i < c; i++) { const y = 300 + r() * (L.h - 700); if (Math.abs(y - list[ti]) > 130) k.cone(cx + (r() < 0.5 ? -1 : 1) * (A / 2 - 22), y); }
    L.start = { x: cx, y: L.h - 100, a: 0 };
    return [side ? '{SIDE} eğik yere burnunla.' : '{SIDE} dik yere.', side ? '' : DIRTXT[dir]];
  },
};

Object.assign(BUILD, makePlaces({ spotSize, dirFor, empties, pick }));

// ---------- karıştırıcılar: her bölüme 0-3 ek zorluk (yol çalışması, yola park etmiş araba, ters başlangıç)
function freeBox(L, b, pad = 8) {
  const B = { ...b, w: b.w + pad * 2, h: b.h + pad * 2 };
  if (B.x - B.w / 2 < 10 || B.x + B.w / 2 > L.w - 10 || B.y - B.h / 2 < 10 || B.y + B.h / 2 > L.h - 10) return false;
  for (const o of L.obstacles) if (obbOverlap(B, o.r != null ? { x: o.x, y: o.y, w: o.r * 2, h: o.r * 2, a: 0 } : o)) return false;
  for (const l of L.lines) if (obbOverlap(B, l)) return false;
  for (const t of L.paint) if (t.type === 'text' && obbOverlap(B, { x: t.x, y: t.y, w: t.text.length * 5.4 * t.s + 10, h: 9.4 * t.s + 10, a: 0 })) return false;
  for (const o of L._haz ?? []) if (Math.hypot(o.x - b.x, o.y - b.y) < 170) return false;
  for (const g of L.goals ?? []) if (obbOverlap(B, { ...g, w: g.w + 16, h: g.h + 16 })) return false;
  return !obbOverlap(B, { ...L.spot, w: L.spot.w + 40, h: L.spot.h + 40 });
}
function samplePoint(L, r, ok) {
  const s = L.start, t = L.spot;
  for (let i = 0; i < 60; i++) {
    const u = 0.3 + r() * 0.45, x = s.x + (t.x - s.x) * u + (r() - 0.5) * 180, y = s.y + (t.y - s.y) * u + (r() - 0.5) * 180;
    if (Math.hypot(x - s.x, y - s.y) < 300 || Math.hypot(x - t.x, y - t.y) < 170) continue;
    if (x < 0 || y < 0 || x > L.w || y > L.h) continue;
    if (L._lane && (x < L._lane[0] || x > L._lane[1])) continue;
    const res = ok(x, y); if (res) return res;
  }
  return null;
}
const NO_MOD = new Set(['alley', 'driveway', 'ferry', 'barrels', 'spiral', 'containers']);
function modify(L, arch, d, r, ultra = 0) {
  const mods = [];
  if (d < 0.1 || NO_MOD.has(arch)) return mods;
  if (r() < lerp(0.25, 0.75, d) + 0.25 * ultra) { // yol çalışması: taranmış alan + huniler + bariyer
    const p = samplePoint(L, r, (x, y) => { const vert = r() < 0.5, b = { x, y, w: vert ? 56 : 110, h: vert ? 110 : 56, a: 0 }; return freeBox(L, b, 6) ? b : null; });
    if (p) {
      L.paint.push({ type: 'hatch', x: p.x, y: p.y, w: p.w, h: p.h, a: 0, color: 'yellow' });
      const vert = p.h > p.w, nC = 3;
      for (let i = 0; i < nC; i++) { const u = (i + 0.5) / nC - 0.5; L.obstacles.push({ type: 'cone', x: p.x + (vert ? 0 : u * (p.w - 20)), y: p.y + (vert ? u * (p.h - 20) : 0), r: 11 }); }
      L.deco.push({ type: 'barrier', x: p.x + (vert ? p.w / 2 + 4 : 0), y: p.y + (vert ? 0 : p.h / 2 + 4), a: vert ? 0 : P / 2, len: vert ? p.h : p.w });
      (L._haz ??= []).push(p); mods.push('Yol çalışması var.');
    }
  }
  for (let q = 0, nq = ultra > 0.5 ? 3 : d > 0.6 ? 2 : 1; q < nq; q++) if (r() < lerp(0.2, 0.65, d) + 0.25 * ultra) { // yola park etmiş araba (dörtlüleri yanıyor)
    const a0 = Math.abs(L.spot.x - L.start.x) > Math.abs(L.spot.y - L.start.y) ? P / 2 : 0;
    const p = samplePoint(L, r, (x, y) => { const b = { x, y, w: 44, h: 86, a: a0 + (r() < 0.5 ? 0 : P) + (r() - 0.5) * 0.3 }; return freeBox(L, b, 10) ? b : null; });
    if (p) { L.obstacles.push({ type: 'car', ...p, hazard: true }); (L._haz ??= []).push(p); }
  }
  const nh = L.obstacles.filter(o => o.hazard).length;
  if (nh) mods.push(nh > 1 ? 'İki araba yola park etmiş.' : 'Biri yola park etmiş.');
  delete L._haz; delete L._lane;
  if (d > 0.25 && L.mode !== 'exit' && r() < 0.22 && ['row', 'maze', 'station', 'mixed', 'column', 'garage'].includes(arch)) {
    const s = { ...L.start, a: L.start.a + P }; if (!collides(L, s)) { L.start = s; mods.push('Ters bakıyorsun: önce dön.'); }
  }
  return mods;
}
// Hareketli trafik: koridorda ileri gidip geri geri dönen araba. Oyuncuya değecekse durur (yol verir).
function placeMovers(L, count, r, ultra) {
  L.movers = [];
  for (let c = 0; c < count; c++) for (let tries = 0; tries < 120; tries++) {
    const s = L.start, t = L.spot, u = 0.2 + r() * 0.6;
    const cx = s.x + (t.x - s.x) * u + (r() - 0.5) * 300, cy = s.y + (t.y - s.y) * u + (r() - 0.5) * 300;
    const vert = r() < 0.5, len = 170 + r() * 220, dir = r() < 0.5 ? 1 : -1;
    const x1 = vert ? cx : cx - (dir * len) / 2, y1 = vert ? cy - (dir * len) / 2 : cy, x2 = vert ? cx : cx + (dir * len) / 2, y2 = vert ? cy + (dir * len) / 2 : cy;
    const a = Math.atan2(x2 - x1, -(y2 - y1));
    let ok = true;
    for (let i = 0, m = Math.ceil(len / 25), k = 0; i <= m && ok; i++, k = i / m) { // iki uç dahil
      const x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k;
      if (Math.hypot(x - s.x, y - s.y) < 230 || Math.hypot(x - t.x, y - t.y) < 150) ok = false;
      else if (!freeBox(L, { x, y, w: 44, h: 86, a }, 10)) ok = false;
      else for (const m of L.movers) if (Math.hypot(x - (m.x1 + m.x2) / 2, y - (m.y1 + m.y2) / 2) < 200) ok = false;
    }
    if (!ok) continue;
    L.movers.push({ x1: R(x1), y1: R(y1), x2: R(x2), y2: R(y2), sp: R(70 + r() * 40 + 30 * ultra), pause: +(0.5 + r() * 0.8).toFixed(2), ph: +(r() * 4).toFixed(2), skin: Math.floor(r() * 1000) });
    break;
  }
  return L.movers.length;
}
// Hareketli arabanın saatteki pozu: ileri (sp), bekle, geri geri (0,7 sp), bekle
export function moverPose(m, t) {
  const len = Math.hypot(m.x2 - m.x1, m.y2 - m.y1), T1 = len / m.sp, T2 = len / (m.sp * 0.7), P0 = T1 + m.pause + T2 + m.pause;
  let k = ((t % P0) + P0) % P0, u, mode;
  if (k < T1) { u = k / T1; mode = 'fwd'; } else if ((k -= T1) < m.pause) { u = 1; mode = 'stop'; } else if ((k -= m.pause) < T2) { u = 1 - k / T2; mode = 'rev'; } else { u = 0; mode = 'stop'; }
  return { x: m.x1 + (m.x2 - m.x1) * u, y: m.y1 + (m.y2 - m.y1) * u, a: Math.atan2(m.x2 - m.x1, -(m.y2 - m.y1)), w: 44, h: 86, mode };
}
// Toplanabilir coinler: rotaya yakın boş yerlerde 3 tane (harita bitmiş haliyle, aynalamadan sonra)
export function placePickups(L) {
  const r = rng(L.id * 7331 + 17), out = [];
  for (let tries = 0; tries < 300 && out.length < 3; tries++) {
    const s = L.start, t = L.spot, u = 0.15 + r() * 0.75;
    const x = s.x + (t.x - s.x) * u + (r() - 0.5) * 340, y = s.y + (t.y - s.y) * u + (r() - 0.5) * 340;
    if (Math.hypot(x - s.x, y - s.y) < 120 || out.some(p => Math.hypot(p.x - x, p.y - y) < 90)) continue;
    if (!freeBox(L, { x, y, w: 30, h: 30, a: 0 }, 6)) continue;
    out.push({ x: R(x), y: R(y) });
  }
  L.pickups = out; return L;
}
// Hava ve saat: yalnızca görüntü (sürüş aynı); bölgeye uygun olanlardan. Aynı hava art arda gelmez (neon hep gece).
export const weatherOf = n => {
  const pick1 = m => { const w = THEMES[themeOf(m)].weather; return w[Math.floor(rng(m * 733 + 29)() * w.length)]; };
  if (n < 16) return ''; const w = pick1(n); return themeOf(n) !== 'neon' && w && w === pick1(n - 1) ? '' : w;
};

// ---------- oyun türleri: aynı haritada farklı iş. L.goals sırayla tamamlanan hedeflerdir; sonuncusuna varınca bölüm biter.
function applyMode(L, mode, dl, r) {
  if (mode === 'exit') { // park yerinden başla, eski başlangıca var
    const s = L.start, t = L.spot, a = t.dir === 'reverse' ? t.a + P : t.dir === 'forward' ? t.a : t.a + (r() < 0.7 ? 0 : P);
    L.lines.push({ x: t.x, y: t.y, w: t.w, h: t.h, a: t.a }); L.start = { x: t.x, y: t.y, a };
    L.spot = { x: s.x, y: s.y, w: 100, h: 100, a: s.a + P, r: 46, dir: 'any', kind: 'exit' }; L.goals = [L.spot]; return true;
  }
  if (mode === 'valet') { // 2-3 araba: diğer yerlerden biri boşaltılıp hedef yapılır
    const n = dl > 0.45 ? 2 : 1, c = L.bays.filter(b => b.box.w < 80 && Math.hypot(b.box.x - L.start.x, b.box.y - L.start.y) > 230), extra = [];
    while (extra.length < n && c.length) { const b = c.splice(Math.floor(r() * c.length), 1)[0]; if (b.car) L.obstacles.splice(L.obstacles.indexOf(b.car), 1); extra.push({ ...b.box, dir: 'any' }); }
    if (!extra.length) return false;
    L.goals = [L.spot, ...extra].sort((a, b) => Math.hypot(b.x - L.start.x, b.y - L.start.y) - Math.hypot(a.x - L.start.x, a.y - L.start.y)); // uzaktan yakına: park edilen araba yolu kapatmasın
    L.spot = L.goals[0]; return true;
  }
  if (mode === 'delivery') { // yol üstünde durulacak paket noktaları
    const n = dl > 0.4 ? 2 : 1, stops = [], s = L.start, t = L.spot;
    for (let i = 0; i < 400 && stops.length < n; i++) {
      const x = 70 + r() * (L.w - 140), y = 70 + r() * (L.h - 140), z = { x: R(x), y: R(y), w: 84, h: 84, a: 0, r: 34, dir: 'any', kind: 'stop' };
      if (Math.hypot(x - s.x, y - s.y) < 190 || Math.hypot(x - t.x, y - t.y) < 170 || stops.some(o => Math.hypot(o.x - x, o.y - y) < 230)) continue;
      if (freeBox(L, z, 2)) stops.push(z);
    }
    if (!stops.length) return false;
    stops.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)); L.goals = [...stops, t]; return true;
  }
  return true;
}

// 200'den sonra: ultra 0→1 (300. bölümde 1). Haritalar kendi en zor hallerinin de ötesine daralır,
// karıştırıcılar sıklaşır, koridorlarda hareketli trafik çıkar.
export const ultraOf = n => (n > 200 ? clamp((n - 200) / 100) : 0);
export function generate(n, salt = 0) {
  const arch = archOf(n), theme = themeOf(n), d = difficulty(n), ultra = ultraOf(n);
  const dl = Math.max(0, localD(arch, d) + 0.2 * ultra - 0.05 * Math.max(0, salt - 3)); // ilk 4 tuz aynı zorlukta farklı harita
  const r = rng(n * 1009 + salt * 7919 + 3);
  let hint = [];
  const L = lv(n, { name: nameOf(n, arch), hint: '', par: 0, theme, seed: n * 977 + salt * 31 }, (k, L) => { hint = BUILD[arch](k, L, dl, d, r); });
  L.mode = modeOf(n); if (!applyMode(L, L.mode, dl, rng(n * 353 + salt * 23 + 9))) L.mode = 'park';
  L.goals ??= [L.spot];
  const mods = modify(L, arch, d, rng(n * 613 + salt * 17 + 5), ultra);
  const nm = n > 120 && !NO_MOD.has(arch) ? placeMovers(L, n > 200 ? 1 + (rng(n * 31 + salt)() < ultra ? 1 : 0) : rng(n * 37 + salt)() < 0.35 ? 1 : 0, rng(n * 4241 + salt * 13 + 11), ultra) : 0;
  if (nm) mods.push(nm > 1 ? 'Trafik yoğun: arabalar geçerken bekle.' : 'Trafik var: araba geçerken bekle.');
  L.hint = [MODES[L.mode].tip, ...(L.mode === 'exit' ? [] : hint), ...mods].filter(Boolean).join(' ');
  L.arch = arch; L.d = d; L.dl = dl; L.mods = mods.length; L.ultra = ultra; delete L.bays;
  // Tek can yalnızca patron bölümlerinde (her 10.); çok aşamalı işlerde bir can fazla
  L.hearts = Math.min(3, (n % 10 === 0 && d > 0.5 ? 1 : d > 0.45 ? 2 : 3) + (L.goals.length > 1 ? 1 : 0)); L.weather = weatherOf(n);
  const T = transform(L, r() < 0.5, r() < 0.3), sa = Math.abs(Math.atan2(Math.sin(T.spot.a), Math.cos(T.spot.a)));
  T.hint = T.hint.replace('{SIDE}', T.spot.x < T.w / 2 ? 'Soldaki' : 'Sağdaki').replace('{VDIR}', sa > P / 2 ? 'aşağı' : 'yukarı').replace('{UP}', T.start.y > T.spot.y ? 'yukarı' : 'aşağı');
  return T;
}
// Zamana karşı bölümün geri sayımı: 3 yıldız süresinin üstüne pay
export const limitOf = par => Math.ceil(par * 1.35) + 5;

// Doğrulanmış bölümler (salt ve par tablodan)
export function generated() {
  return Object.entries(TABLE).map(([n, [salt, par, rev = 0]]) => { const L = Object.assign(generate(+n, salt), { par, rev }); if (L.mode === 'rush') L.limit = limitOf(par); return L; });
}

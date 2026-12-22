// Bölümler. Her bölüm gerçek bir yer ve tek bir beceri öğretir; zorluk sırayla artar.
// Dünya birimi: araba 44×86 (≈1,8 m × 3,5 m), park yeri 62×106 (≈2,5 m × 4,3 m), koridor 200-250 (≈6-7 m).
// Açı: 0 = yukarı bakar. Park yeri kutusunun "başı" (çizgili kısa kenarı) a yönündedir, ağzı ters taraftadır.
//
// Katmanlar:
//   obstacles  çarpılır  (car, building, sidewalk, planter, hedge, garden, wall, pillar, bin, booth, shelter | r'li: cone, bollard, lamp, hydrant)
//   lines      park yeri çizgileri (boya)
//   paint      yol boyası: line, arrow, zebra, hatch, text, zone (zemin malzemesi)
//   deco       çarpılmayan süs: tree, cart, barrier, light
const P = Math.PI;
export const SPOT_W = 62, SPOT_H = 106;

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

function lv(id, meta, build) {
  const L = { id, w: 720, h: 1280, ground: 'asphalt', lines: [], obstacles: [], paint: [], deco: [], spot: null, ...meta };
  const r = rng(id * 7919 + 13), O = L.obstacles, D = L.deco, PT = L.paint;
  const k = {
    r,
    car(x, y, a, jitter = true) {
      const j = jitter ? 1 : 0;
      O.push({ type: 'car', x: x + (r() - 0.5) * 3 * j, y: y + (r() - 0.5) * 3 * j, w: 44, h: 86, a: a + (r() - 0.5) * 0.05 * j });
    },
    // n park yeri: (cx, cy)'den step=[dx,dy] adımlarla; target: hedef sırası; empty: boş bırakılacaklar; flip: ters park etmiş araba olasılığı
    row(cx, cy, n, a, step, { target = -1, dir = 'any', empty = [], flip = 0.25, numbers = 0 } = {}) {
      for (let i = 0; i < n; i++) {
        const x = cx + i * step[0], y = cy + i * step[1], box = { x, y, w: SPOT_W, h: SPOT_H, a };
        L.lines.push(box);
        if (numbers) PT.push({ type: 'text', x: x + Math.sin(a) * 38, y: y - Math.cos(a) * 38, text: String(numbers + i), s: 2, color: 'paint' });
        if (i === target) L.spot = { ...box, dir };
        else if (!empty.includes(i)) k.car(x + Math.sin(a) * 3, y - Math.cos(a) * 3, a + (r() < flip ? P : 0));
      }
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
  build(k);
  if (!L.spot) throw new Error(`Bölüm ${id}: hedef park yeri yok`);
  return L;
}

export const LEVELS = [
  // 1 — Düz gir. Market otoparkı, giriş bariyerinden dümdüz boş yere.
  lv(1, { name: 'Market', hint: 'Dümdüz ilerle, yeşil yere gir ve dur.', par: 10, start: { x: 360, y: 1060, a: 0 } }, k => {
    k.building(360, 70, 720, 140, 'market', { sign: 'MARKET', awning: true });
    k.walk(360, 165, 720, 50);
    k.cart(40, 165, P / 2); k.cart(70, 165, P / 2); k.cart(100, 165, P / 2); k.cart(676, 162, 0.3);
    k.row(104, 249, 9, 0, [64, 0], { target: 4, empty: [7], numbers: 1 });
    k.planter(130, 690, 200, 300); k.planter(590, 690, 200, 300);
    k.tree(90, 620, 30); k.tree(170, 760, 26); k.tree(560, 640, 28); k.tree(630, 770, 30);
    k.lamp(130, 515); k.lamp(590, 515);
    k.zebra(360, 470, 220, 40);
    k.arrow(360, 640); k.arrow(360, 930);
    k.hatch(130, 1000, 200, 120); k.hatch(590, 1000, 200, 120);
    k.booth(475, 1190); k.barrier(450, 1150, -P / 2 + 0.25, 70);
    k.line(360, 1100, 360, 1280, { dash: [24, 18] });
  }),

  // 2 — 90° dönerek gir. Dükkânların yanındaki uzun otopark.
  lv(2, { name: 'Sağa Kıvrıl', hint: 'Yukarı çık, sağdaki boş yere burnunla dönerek gir.', par: 13, start: { x: 445, y: 1185, a: 0 } }, k => {
    k.block(85, 640, 170, 1280, ['shop', 'shop2', 'brick2', 'flat']); k.building(85, 640, 170, 230, 'shop', { sign: 'FIRIN' });
    k.walk(192, 640, 45, 1280); k.walk(697, 640, 46, 1280);
    k.row(274, 230, 14, -P / 2, [0, 64], { empty: [9], numbers: 1 });
    k.row(616, 230, 14, P / 2, [0, 64], { target: 5, numbers: 15 });
    k.planter(444, 75, 459, 150); k.tree(300, 70, 30); k.tree(420, 60, 26); k.tree(560, 80, 32);
    for (const y of [330, 650, 970]) k.tree(697, y, 20);
    k.arrow(445, 1050); k.arrow(445, 720); k.arrow(445, 390);
  }),

  // 3 — Düz geri git. Dar arka sokak, boş yer sokağın sonunda.
  lv(3, { name: 'Arka Sokak', hint: 'Yer arkanda. Geri vitesle, çöplere sürtmeden düz in.', par: 13, start: { x: 360, y: 430, a: 0 } }, k => {
    k.block(150, 640, 300, 1280, ['brick', 'brick2', 'flat']); k.block(570, 640, 300, 1280, ['brick2', 'brick', 'shop2']);
    k.wall(360, 1262, 120, 36, 'brick');
    k.row(360, 1185, 1, P, [0, 0], { target: 0 });
    k.bin(318, 700); k.bin(402, 905); k.bin(318, 1040, 0.08);
    k.hydrant(410, 560);
    k.text(360, 300, 'YAVAS', 3); k.line(300, 330, 420, 330, { w: 5 });
  }),

  // 4 — Açılı park. Tek yönlü koridor, 45° park yerleri.
  lv(4, { name: 'Açılı Park', hint: 'Tek yön. Çapraz yere burnunla gir; yön önemli.', par: 13, start: { x: 462, y: 1200, a: 0 } }, k => {
    k.block(100, 640, 200, 1280, ['office', 'flat', 'mall']); k.building(100, 640, 200, 260, 'office', { sign: 'OFIS' });
    k.walk(217, 640, 34, 1280); k.walk(703, 640, 34, 1280);
    k.row(300, 200, 10, -P / 4, [0, 90], { empty: [3] });
    k.row(625, 200, 10, P / 4, [0, 90], { target: 4, dir: 'forward' });
    k.planter(462, 60, 330, 120); k.tree(340, 55, 28); k.tree(590, 60, 28);
    k.arrow(462, 1110); k.arrow(462, 800); k.arrow(462, 470);
    k.text(462, 960, 'TEK YON', 2);
  }),

  // 5 — Geri geri dikey park. Ofis otoparkı, burnu dışarıda bırak.
  lv(5, { name: 'Burnu Dışarıda', hint: 'Geçip geri geri gir: araba koridora baksın.', par: 15, h: 1000, start: { x: 60, y: 473, a: P / 2 } }, k => {
    k.building(360, 95, 720, 190, 'office', { sign: 'PLAZA' });
    k.walk(360, 215, 720, 50);
    k.row(104, 300, 9, 0, [64, 0], { target: 5, dir: 'reverse', empty: [1], numbers: 1 });
    k.row(104, 646, 9, P, [64, 0], { empty: [6], numbers: 10 });
    k.planter(360, 735, 720, 60); for (const x of [80, 280, 480, 660]) k.tree(x, 735, 24);
    k.row(104, 824, 9, 0, [64, 0], { empty: [2, 3] });
    k.arrow(300, 473, P / 2); k.arrow(560, 473, P / 2);
    k.arrow(360, 940, -P / 2);
  }),

  // 6 — Paralel park. İki yönlü cadde, kaldırım kenarında boşluk.
  lv(6, { name: 'Cadde', hint: 'Boşluğu geç, sonra geri geri kaldırıma yanaş.', par: 15, start: { x: 467, y: 1180, a: 0 },
    spot: { x: 550, y: 600, w: 58, h: 168, a: 0, dir: 'any' } }, k => {
    k.block(90, 640, 180, 1280); k.block(685, 640, 70, 1280, ['shop', 'brick', 'shop2']);
    k.walk(215, 640, 70, 1280); k.walk(615, 640, 70, 1280);
    k.line(415, 0, 415, 1280, { dash: [30, 26] });
    k.line(520, 0, 520, 1280, { w: 2, dash: [8, 30] }); k.line(310, 0, 310, 1280, { w: 2, dash: [8, 30] });
    for (const y of [70, 170, 270, 370, 470, 730, 830, 930, 1030]) k.car(550, y, 0);
    for (const y of [120, 230, 360, 470, 700, 810, 1000, 1110]) k.car(280, y, P);
    k.zebra(415, 1245, 210, 40);
    for (const y of [300, 900]) { k.tree(615, y, 22); k.tree(215, y + 120, 22); }
    k.lamp(592, 500); k.lamp(238, 760); k.hydrant(592, 640);
  }),

  // 7 — Katlı otopark. Sütunlar arasında geri geri park.
  lv(7, { name: 'Katlı Otopark', hint: 'Kat B2. Sütuna dikkat: geri geri gir.', par: 18, ground: 'concrete', start: { x: 360, y: 105, a: P } }, k => {
    k.zone(59, 640, 118, 1280, 'void'); k.zone(661, 640, 118, 1280, 'void');
    k.wall(133, 640, 30, 1280, 'concrete'); k.wall(587, 640, 30, 1280, 'concrete');
    const groups = [170, 402, 634, 866, 1098];
    groups.forEach((y0, g) => {
      k.row(207, y0, 3, -P / 2, [0, 64], { empty: g === 1 ? [1] : [], numbers: 1 + g * 3, flip: 0.5 });
      k.row(513, y0, 3, P / 2, [0, 64], { target: g === 2 ? 2 : -1, dir: 'reverse', numbers: 16 + g * 3, flip: 0.5 });
      if (g < groups.length - 1) { k.pillar(172, y0 + 180); k.pillar(548, y0 + 180); }
    });
    k.hatch(360, 60, 200, 90); k.text(360, 300, 'B2', 4);
    k.arrow(360, 520, P); k.arrow(360, 980, P);
  }),

  // 8 — Sıkı paralel. Tek yönlü cadde, solda dar boşluk, otobüs durağı.
  lv(8, { name: 'Dar Boşluk', hint: 'Sol tarafa paralel park. Boşluk dar: sabırlı ol.', par: 17, start: { x: 342, y: 1180, a: 0 },
    spot: { x: 260, y: 560, w: 58, h: 152, a: 0, dir: 'any' } }, k => {
    k.block(80, 640, 160, 1280); k.block(675, 640, 90, 1280, ['brick', 'brick2', 'shop']);
    k.walk(195, 640, 70, 1280); k.walk(595, 640, 70, 1280);
    k.line(395, 0, 395, 1280, { dash: [30, 26] });
    for (const y of [138, 238, 338, 438, 682, 782]) k.car(260, y, 0);
    k.hatch(260, 980, 58, 170, 'yellow'); k.shelter(197, 980);
    for (const y of [150, 250, 360, 470, 580, 700, 810, 920, 1030]) k.car(530, y, 0);
    k.arrow(342, 1050); k.arrow(448, 1050); k.arrow(342, 760); k.arrow(448, 760);
    k.text(260, 1110, 'DURAK', 2, 'yellow');
    k.tree(195, 300, 22); k.tree(595, 420, 22); k.tree(595, 1000, 22); k.lamp(218, 620);
  }),

  // 9 — Garaj. Sokaktan geri geri bahçe yoluna, sonra garaja.
  lv(9, { name: 'Ev Garajı', hint: 'Bahçe yolunu geç, geri geri garaja gir: burun sokağa baksın.', par: 18, h: 1040, start: { x: 640, y: 790, a: -P / 2 } }, k => {
    k.building(170, 250, 300, 300, 'house'); k.building(570, 250, 270, 300, 'house2');
    k.wall(334, 335, 14, 210, 'plain'); k.wall(426, 335, 14, 210, 'plain'); k.wall(380, 236, 106, 14, 'plain');
    k.row(380, 330, 1, 0, [0, 0], { target: 0, dir: 'reverse' });
    k.garden(162, 525, 325, 230); k.garden(578, 525, 285, 230);
    k.tree(80, 500, 30); k.tree(250, 560, 24); k.tree(660, 520, 32);
    k.zone(380, 540, 110, 210, 'concrete'); k.zone(380, 665, 110, 50, 'concrete');
    k.walk(162, 665, 325, 50); k.walk(578, 665, 285, 50);
    k.line(0, 865, 720, 865, { dash: [30, 26] });
    k.car(140, 722, -P / 2);
    k.walk(360, 1015, 720, 50); k.car(520, 965, P / 2); k.tree(150, 1015, 22); k.tree(600, 1015, 22);
    k.lamp(700, 665); k.hydrant(300, 665);
  }),

  // 10 — Final. Büyük AVM otoparkı: doğru koridoru bul, geri geri gir.
  lv(10, { name: 'AVM', hint: 'Yeri bul: en üst koridor, sol taraf. Geri geri gir.', par: 28, h: 1500, start: { x: 640, y: 1440, a: 0 } }, k => {
    k.building(360, 80, 720, 160, 'mall', { sign: 'AVM', awning: true });
    k.walk(360, 185, 720, 50);
    k.cart(40, 185, P / 2); k.cart(68, 185, P / 2); k.cart(690, 180, 0.4);
    const xs = 200;
    k.row(xs, 263, 6, 0, [64, 0], { empty: [4], numbers: 1 });
    k.row(xs, 569, 6, P, [64, 0], { target: 1, dir: 'reverse', numbers: 7 });
    k.row(xs, 675, 6, 0, [64, 0], { numbers: 13 });
    k.row(xs, 981, 6, P, [64, 0], { empty: [3], numbers: 19 });
    k.row(xs, 1087, 6, 0, [64, 0], { empty: [0, 5], numbers: 25 });
    k.arrow(360, 416, -P / 2); k.arrow(360, 828, P / 2); k.arrow(360, 1240, -P / 2);
    k.arrow(640, 1180); k.arrow(640, 760); k.arrow(80, 760, P); k.arrow(80, 1180, P);
    k.hatch(85, 622, 120, 60); k.hatch(635, 622, 120, 60); k.hatch(85, 1034, 120, 60); k.hatch(635, 1034, 120, 60);
    k.zebra(360, 235, 120, 44, P / 2);
    k.booth(545, 1420); k.barrier(570, 1385, -P / 2 + 0.3, 70);
    k.planter(300, 1430, 380, 80); k.tree(170, 1430, 26); k.tree(300, 1425, 30); k.tree(430, 1430, 26);
  }),
];

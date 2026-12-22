// Bölümler. Dünya 720×1280 birim (dikey telefon oranı). Açı: 0 = yukarı bakar.
// Engeller: wall (beton), planter (saksı/çimen), car (park etmiş araba), cone (huni, daire), sidewalk (kaldırım)
// spot: hedef park yeri { x, y, w, h, a, dir: 'any' | 'forward' | 'reverse' }
// lines: sadece çizgisi çizilen süs park yerleri
const P = Math.PI;
const COLORS = ['#3b82c4', '#e8e4da', '#2f3640', '#c9a227', '#6c8f5a', '#8a5aa8', '#d9d9d9', '#b54a3c', '#4aa3a3', '#e07b39'];
let ci = 0;
const car = (x, y, a = 0) => ({ type: 'car', x, y, w: 44, h: 86, a, color: COLORS[ci++ % COLORS.length] });
const wall = (x, y, w, h, a = 0) => ({ type: 'wall', x, y, w, h, a });
const planter = (x, y, w, h, a = 0) => ({ type: 'planter', x, y, w, h, a });
const walk = (x, y, w, h) => ({ type: 'sidewalk', x, y, w, h, a: 0 });
const cone = (x, y) => ({ type: 'cone', x, y, r: 11 });
const box = (x, y, a = 0, w = 64, h = 108) => ({ x, y, w, h, a });
const coneRow = (x0, x1, y, gap = 30) => { const out = []; for (let x = x0; x <= x1; x += gap) out.push(cone(x, y)); return out; };

// Bir sıra park yeri: hedef hariç hepsine araba koy
function row(xs, y, a, target, flip = []) {
  const lines = [], obstacles = [];
  xs.forEach((x, i) => { lines.push(box(x, y, a)); if (x !== target) obstacles.push(car(x, y, a + (flip.includes(i) ? P : 0))); });
  return { lines, obstacles };
}
function col(x, ys, a, target, flip = []) {
  const lines = [], obstacles = [];
  ys.forEach((y, i) => { lines.push(box(x, y, a)); if (y !== target) obstacles.push(car(x, y, a + (flip.includes(i) ? P : 0))); });
  return { lines, obstacles };
}
const merge = (...parts) => ({ lines: parts.flatMap(p => p.lines ?? []), obstacles: parts.flatMap(p => p.obstacles ?? []) });

function L(n, name, hint, par, start, spot, parts) {
  const m = merge(...parts);
  return { id: n, name, hint, par, w: 720, h: 1280, start, spot, lines: m.lines, obstacles: m.obstacles };
}

export const LEVELS = [
  L(1, 'İlk Park', 'Düz ilerle ve yeşil alana gir. Direksiyon bırakınca yerinde kalır; ters yöne çevirince ortada durur.', 12,
    { x: 360, y: 1060, a: 0 }, { ...box(360, 220), dir: 'any' },
    [row([200, 280, 360, 440, 520], 220, 0, 360, [1, 4]), { obstacles: [walk(360, 70, 720, 140)] }]),

  L(2, 'Sağa Kıvrıl', 'Yukarı çık, sonra sağdaki boş yere dön.', 15,
    { x: 220, y: 1120, a: 0 }, { ...box(620, 470, P / 2), dir: 'any' },
    [col(620, [310, 390, 470, 550, 630], P / 2, 470, [2]), { obstacles: [walk(360, 70, 720, 140), planter(40, 700, 80, 1000)] }]),

  L(3, 'Geri Vites', 'Park yeri arkanda. Geri vitesle düz in.', 12,
    { x: 360, y: 560, a: 0 }, { ...box(360, 1110), dir: 'any' },
    [{ obstacles: [wall(140, 760, 280, 1040), wall(580, 760, 280, 1040), wall(360, 1250, 720, 60), planter(140, 120, 280, 240), planter(580, 120, 280, 240)] },
     { lines: [box(360, 1110)] }]),

  L(4, 'Paralel Park', 'İki arabanın arasına paralel park et: önce geç, sonra geri gir.', 25,
    { x: 340, y: 1160, a: 0 }, { ...box(536, 650, 0, 54, 172), dir: 'any' },
    [{ obstacles: [walk(640, 640, 160, 1280), walk(60, 640, 120, 1280),
      car(536, 200), car(536, 310), car(536, 520), car(536, 780), car(536, 1000), car(536, 1110),
      car(166, 260), car(166, 380), car(166, 820), car(166, 940)] }]),

  L(5, 'Açılı Park', 'Çapraz park yerine burnunla gir. Yön önemli!', 15,
    { x: 360, y: 1140, a: 0 }, { ...box(560, 510, P / 4), dir: 'forward' },
    [row([], 0, 0), col(560, [330, 420, 510, 600, 690], P / 4, 510), col(160, [380, 470, 560, 650, 740], -P / 4, -1),
     { obstacles: [walk(360, 70, 720, 140)] }]),

  L(6, 'Dar Koridor', 'Kıvrılan koridoru duvarlara sürtmeden geç.', 28,
    { x: 360, y: 1160, a: 0 }, { ...box(300, 230), dir: 'any' },
    [{ obstacles: [wall(140, 990, 280, 580), wall(580, 1090, 280, 380), wall(360, 560, 400, 280), wall(80, 560, 160, 280)] },
     row([220, 300, 380], 230, 0, 300, [0])]),

  L(7, 'Sıkı Paralel', 'Bu sefer boşluk dar. Yavaş ve sabırlı ol.', 30,
    { x: 330, y: 1160, a: 0 }, { ...box(536, 650, 0, 54, 156), dir: 'any' },
    [{ obstacles: [walk(640, 640, 160, 1280), walk(60, 640, 120, 1280),
      car(536, 180), car(536, 290), car(536, 418), car(536, 528), car(536, 772), car(536, 882), car(536, 1100),
      car(170, 300), car(170, 420), car(170, 700), car(170, 820), car(170, 940), cone(300, 470)] }]),

  L(8, 'Garaj', 'Garaja geri geri gir: araba çıkışa baksın.', 30,
    { x: 360, y: 1120, a: 0 }, { ...box(360, 195, 0, 70, 112), dir: 'reverse' },
    [{ obstacles: [wall(305, 195, 16, 150), wall(415, 195, 16, 150), wall(360, 112, 126, 16),
      planter(110, 190, 220, 380), planter(610, 190, 220, 380), cone(250, 330), cone(470, 330),
      car(110, 760, P / 2), car(610, 760, -P / 2), planter(360, 760, 120, 60)] }]),

  L(9, 'Huni Slalomu', 'Hunilerin arasından geç, sağ üstteki yere park et.', 32,
    { x: 120, y: 1160, a: 0 }, { ...box(600, 180, P / 2), dir: 'any' },
    [{ obstacles: [...coneRow(15, 460, 920), ...coneRow(260, 705, 660), ...coneRow(15, 460, 400), car(600, 100, P / 2), car(600, 260, -P / 2)] },
     { lines: [box(600, 100, P / 2), box(600, 180, P / 2), box(600, 260, P / 2)] }]),

  L(10, 'Büyük Otopark', 'Ortadaki boş yere geri geri park et.', 38,
    { x: 640, y: 1150, a: 0 }, { ...box(360, 628), dir: 'reverse' },
    [row([200, 280, 360, 440, 520], 520, 0, -1, [0, 2, 3]), row([200, 280, 360, 440, 520], 628, 0, 360, [1, 4]),
     row([120, 200, 280, 360, 440, 520, 600], 150, 0, -1, [2, 5]),
     { obstacles: [planter(120, 574, 80, 216), planter(600, 574, 80, 216), walk(360, 40, 720, 80), cone(450, 900), cone(270, 1000)] }]),
];

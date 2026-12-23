// Yeni mekân yapıları: dikey koridor olmayan haritalar (meydan, kavşak, feribot, spiral, konteyner sahası...).
// Her fonksiyon gen.js'teki BUILD ile aynı imzada: (k, L, dl, d, r) → ipucu parçaları.
const P = Math.PI, R = Math.round, lerp = (a, b, t) => a + (b - a) * t;
const DIRTXT = { any: 'İleri ya da geri, nasıl istersen gir.', forward: 'Burnunla gir.', reverse: 'Geri geri gir: burun dışarı baksın.' };

export const makePlaces = ({ spotSize, dirFor, empties, pick }) => ({
  // Yuvarlak meydan: arabalar çember boyunca ışınsal dizili, ortada havuz
  circle(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), rin = lerp(262, 225, dl), pond = R(lerp(42, 66, dl)), rs = rin + h / 2, out = rin + h + 14;
    L.w = R(2 * out + 80); const cx = L.w / 2, cy = out + 40; L.h = R(cy + out + 190);
    const step = (w + 5) / rin, gate = Math.asin(105 / rin) + step / 2, n = Math.floor((2 * P - 2 * gate) / step) + 1, a0 = -((n - 1) * step) / 2;
    k.zone(cx, cy, L.w, 2 * out + 80, 'lawn'); k.disc(cx, cy, rin + h + 6);
    k.zone(cx, (cy + rin + L.h) / 2, 200, L.h - cy - rin, 'road');
    k.round('fountain', cx, cy, pond);
    const ti = Math.floor(r() * n), dir = dirFor(dl, r), e = empties(r, n, ti, dl);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * step, s = Math.sin(a), c = -Math.cos(a);
      k.spotAt(cx + s * rs, cy + c * rs, a, { w, h, target: i === ti, dir, empty: e.has(i) });
      k.hedgeAt(cx + s * out, cy + c * out, step * out * 0.98, 18, a);
    }
    const lw = cx - 100, y0 = cy + rin + h * 0.72;
    for (const s of [-1, 1]) k.land(s < 0 ? lw / 2 : L.w - lw / 2, (y0 + L.h) / 2, lw, L.h - y0);
    for (const [x, y] of [[50, 50], [L.w - 50, 50], [60, cy + out - 30], [L.w - 60, cy + out - 30]]) k.tree(x, y, 26);
    k.arrow(cx, L.h - 175);
    L.start = { x: cx, y: L.h - 75, a: 0 };
    return ['Meydan: havuzun etrafından dolaş.', DIRTXT[dir]];
  },

  // Döner kavşak: üç kolun ucunda park yerleri
  roundabout(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), isl = R(lerp(62, 80, dl)), q = isl + R(lerp(158, 136, dl)), n = 3, aw = n * (w + 2) + 14, arm = h + R(lerp(70, 40, dl));
    L.w = 2 * (q + arm) + 24; const cx = L.w / 2, cy = q + arm + 12; L.h = cy + q + 230;
    k.round('island', cx, cy, isl);
    for (const s of [-1, 1]) {
      const X = (a, b) => [cx + s * (a + b) / 2, b - a], half = L.w / 2;
      let [x, ww] = X(aw / 2, half); k.land(x, (cy - q) / 2, ww, cy - q); // üst köşe
      k.land(x, (cy + q + L.h) / 2, ww, L.h - cy - q);                      // alt köşe
      [x, ww] = X(q, half); for (const v of [-1, 1]) k.land(x, cy + v * (aw / 2 + q) / 2, ww, q - aw / 2);
    }
    const dir = dirFor(dl, r), ta = Math.floor(r() * 3), ti = Math.floor(r() * n), nb = lerp(0.5, 0.05, dl);
    [[0, -1, 0], [-1, 0, -P / 2], [1, 0, P / 2]].forEach(([ux, uy, a], j) => {
      const D = q + arm - h / 2;
      for (let i = 0; i < n; i++) { const o = (i - 1) * (w + 2); k.spotAt(cx + ux * D + (ux ? 0 : o), cy + uy * D + (uy ? 0 : o), a, { w, h, target: j === ta && i === ti, dir, empty: r() < nb }); }
    });
    for (let i = 0; i < 4; i++) { const a = (i * P) / 2 + P / 4, rr = isl + (q - isl) / 2; k.arrow(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr, a - P / 2, 50); }
    k.zebra(cx, cy + q + 30, aw - 20, 34);
    L.start = { x: cx + R(aw / 5), y: L.h - 70, a: 0 };
    return ['Kavşaktan doğru kola sap.', DIRTXT[dir]];
  },

  // Feribot: rıhtımdan dar rampaya, güvertede dizili arabaların yanına
  ferry(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), n = 5, dw = n * (w + 4) + 16, rows = 4 + (dl > 0.5 ? 1 : 0), ramp = R(lerp(170, 112, dl));
    L.w = 760; const cx = 380 + R((r() - 0.5) * 120), x0 = cx - dw / 2, x1 = cx + dw / 2, top = 120, deckH = rows * (h + 4) + R(lerp(230, 190, dl)), ry = top + deckH; L.h = ry + 110 + 270;
    k.zone(cx, (top + ry) / 2, dw + 24, deckH + 24, 'deck'); k.zone(cx, ry + 55, ramp + 16, 130, 'deck');
    k.land(L.w / 2, (top - 14) / 2, L.w, top - 14, 'water'); k.land((x0 - 14) / 2, L.h / 2 - 135 + top / 2, x0 - 14, L.h - 270 - top, 'water'); k.land((x1 + 14 + L.w) / 2, L.h / 2 - 135 + top / 2, L.w - x1 - 14, L.h - 270 - top, 'water');
    k.wall(x0 - 7, (top + ry) / 2, 14, deckH + 28, 'plain'); k.wall(x1 + 7, (top + ry) / 2, 14, deckH + 28, 'plain'); k.wall(cx, top - 7, dw, 14, 'plain');
    for (const [a, b] of [[x0, cx - ramp / 2], [cx + ramp / 2, x1]]) { k.wall((a + b) / 2, ry + 7, b - a, 14, 'plain'); k.land((a + b) / 2, ry + 62, b - a, 96, 'water'); }
    const tl = Math.floor(r() * n), tr = 1 + Math.floor(r() * (rows - 1)), dir = dirFor(dl, r);
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * (w + 4), fill = i === tl ? tr : Math.min(rows, Math.max(1, tr + Math.floor(r() * 3) - (dl > 0.4 ? 0 : 1)));
      for (let j = 0; j < rows; j++) if (j < fill || (i === tl && j === tr)) k.spotAt(x, top + 6 + h / 2 + j * (h + 4), 0, { w, h, target: i === tl && j === tr, dir, flip: 0 });
    }
    k.line(20, ry + 118, cx - ramp / 2 - 10, ry + 118, { color: 'yellow' }); k.line(cx + ramp / 2 + 10, ry + 118, L.w - 20, ry + 118, { color: 'yellow' });
    k.text(cx, ry + 165, 'FERIBOT', 3); k.booth(cx < 380 ? L.w - 60 : 60, L.h - 170);
    for (const x of [70, L.w - 70]) k.bollard(x, ry + 128);
    L.start = { x: cx + R((r() - 0.5) * 160), y: L.h - 70, a: 0 };
    return ['Rampadan feribota bin, sırandaki yere gir.', dir === 'reverse' ? DIRTXT.reverse : ''];
  },

  // Virajlı yol: su, orman ya da kumul arasında kıvrılan tek yol; park yerleri yolun sonunda
  zigzag(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(222, 176, dl)), G = dl < 0.4 ? 2 : 3, T0 = 96, n = 3, end = Math.max(A, n * (w + 2) + 10);
    const T = []; for (let i = 0; i < G; i++) T.push(T0 + R(r() * 90));
    L.w = 740; L.h = R(20 + end + T.reduce((a, b) => a + b, 0) + G * A + 60);
    let y = 20 + end, left = r() < 0.5; k.land(L.w / 2, 10, L.w, 20); const first = left;
    for (let i = 0; i < G; i++, left = !left) { const ww = L.w - A - R(r() * 50 * (1 - dl)); k.land(left ? L.w - ww / 2 : ww / 2, y + T[i] / 2, ww, T[i]); k.arrow(left ? A / 2 : L.w - A / 2, y + T[i] / 2); y += T[i] + A; }
    const dir = dirFor(dl, r), ti = Math.floor(r() * n), ex = first ? L.w - h / 2 - 10 : h / 2 + 10, nb = lerp(0.5, 0, dl);
    for (let i = 0; i < n; i++) k.spotAt(ex, 20 + end / 2 + (i - 1) * (w + 2), first ? P / 2 : -P / 2, { w, h, target: i === ti, dir, empty: r() < nb });
    for (let i = 0, yy = 20 + end; i < G; i++) { yy += T[i] + A; if (r() < 0.35 + 0.5 * dl) k.cone(L.w * (0.35 + r() * 0.3), yy - A / 2 + (r() < 0.5 ? -1 : 1) * (A / 2 - 16)); }
    k.line(80, y - A / 2, L.w - 80, y - A / 2, { dash: [24, 20] });
    L.start = { x: left ? 90 : L.w - 90, y: L.h - 60 - A / 2, a: left ? P / 2 : -P / 2 };
    return ['Kıvrılan yolu sonuna kadar izle.', DIRTXT[dir]];
  },

  // Konteyner sahası: istif blokları arasında ızgara yollar
  containers(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(188, 158, dl)), cols = 3, rows = 3 + (dl > 0.4 ? 1 : 0), bw = 124, bh = 150;
    L.w = cols * bw + (cols - 1) * A + 2 * 96; L.h = 40 + rows * (bh + A) + 130;
    const tc = Math.floor(r() * cols), tr = Math.floor(r() * Math.max(1, rows - 1)), dir = dirFor(dl, r);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = 96 + bw / 2 + i * (bw + A), y = 40 + bh / 2 + j * (bh + A);
      if (i === tc && j === tr) { // iki konteyner arasında cep
        const up = r() < 0.5 && j > 0, a = up ? P : 0, off = (bh - h) / 2 - 16;
        for (const s of [-1, 1]) k.container(x + s * (w / 2 + 6 + 20), y, 40, bh, 0);
        k.container(x, y + (up ? 1 : -1) * (bh / 2 - 9), w + 10, 18, 0);
        k.spotAt(x, y + (up ? 1 : -1) * -(18 - (bh - h) / 2 + 2), a, { w, h, target: true, dir }); void off; continue;
      }
      const t = r();
      if (t < 0.45) for (let q = 0; q < 3; q++) k.container(x + (q - 1) * 41, y, 40, bh, 0);
      else if (t < 0.85) for (let q = 0; q < 3; q++) k.container(x, y + (q - 1) * 50, bw, 48, 1);
      else { k.container(x - 21, y, 40, bh, 0); k.container(x + 21, y - 36, 40, 78, 0); }
    }
    for (let i = 0; i < 1 + dl * 3; i++) { const x = 60 + r() * (L.w - 120), y = 40 + bh + A / 2 + Math.floor(r() * (rows - 1)) * (bh + A); k.barrel(x, y + (r() < 0.5 ? -1 : 1) * (A / 2 - 16)); }
    k.line(20, L.h - 135, L.w - 20, L.h - 135, { color: 'yellow', dash: [24, 16] });
    L.start = { x: r() < 0.5 ? 90 : L.w - 90, y: L.h - 70, a: 0 };
    return ['İstiflerin arasındaki cebi bul.', DIRTXT[dir]];
  },

  // Şehir ızgarası: iki sokak, köşeden dön, yan sokakta paralel park
  crossroads(k, L, dl, d, r) {
    const rw = R(lerp(262, 226, dl)), gap = R(lerp(186, 136, dl)), bw = 310, bh1 = 170, bh2 = 260;
    L.w = 2 * bw + rw; L.h = 20 + bh1 + rw + bh2 + rw + 170; const cx = L.w / 2, ys = [20 + bh1, 20 + bh1 + rw + bh2]; // yatay sokakların üst kenarı
    const lots = [[0, 20 + bh1], [20 + bh1 + rw, bh2], [20 + bh1 + 2 * rw + bh2, 170]];
    for (const [y, hh] of lots) for (const s of [0, 1]) { const x = s ? L.w - bw / 2 : bw / 2; k.walk(x, y + hh / 2, bw, hh); k.block(x + (s ? 14 : -14), y + hh / 2, bw - 28, hh - 44); }
    const row = r() < 0.6 ? 0 : 1, side = r() < 0.5 ? 0 : 1;
    ys.forEach((y, j) => {
      k.line(20, y + rw / 2, bw - 20, y + rw / 2, { dash: [26, 22] }); k.line(L.w - bw + 20, y + rw / 2, L.w - 20, y + rw / 2, { dash: [26, 22] });
      for (const s of [0, 1]) for (const v of [0, 1]) { // kaldırım kenarı park şeritleri: üst (v=0) ve alt (v=1)
        const isT = j === row && s === side && v === 0, yy = v ? y + rw - 32 : y + 32, x0 = s ? L.w - bw + 26 : 14, x1 = s ? L.w - 14 : bw - 26;
        if (v && dl < 0.35 && r() < 0.6) continue;
        if (isT) {
          const tx = s ? x0 + 96 + gap / 2 : x1 - 96 - gap / 2;
          L.spot = { x: tx, y: yy, w: 58, h: gap - 6, a: P / 2, dir: 'any' };
          k.car(tx - gap / 2 - 45, yy, P / 2); k.car(tx + gap / 2 + 45, yy, P / 2);
        } else for (let x = x0 + 45; x < x1 - 40; x += 98 + r() * 30) if (r() < lerp(0.45, 0.8, dl)) k.car(x, yy, v ? P / 2 : -P / 2);
      }
      k.zebra(cx, y - 24, rw - 50, 30); 
    });
    k.line(cx, 30, cx, 20 + bh1 - 50, { dash: [26, 22] }); k.line(cx, ys[0] + rw + 10, cx, ys[1] - 50, { dash: [26, 22] });
    for (const y of ys) { k.lamp(bw - 16, y - 16); k.lamp(L.w - bw + 16, y - 16); }
    L.start = { x: cx + R(rw / 4), y: L.h - 70, a: 0 };
    return [row ? 'İlk sokaktan dön.' : 'İkinci sokaktan dön.', 'Boşluğa paralel park et.'];
  },

  // Çiftlik avlusu: ahır, traktörler, dağınık saman balyaları
  farmyard(k, L, dl, d, r) {
    const { w, h } = spotSize(dl); L.w = 780; L.h = 1040; const n = 5, st = R(lerp(94, 78, dl)), x0 = 390 - ((n - 1) * st) / 2;
    k.building(390, 85, 430, 170, 'barn'); k.land(80, 210, 160, 420); k.land(700, 210, 160, 420);
    const ti = Math.floor(r() * n), dir = dirFor(dl, r), y = 180 + h / 2;
    for (let i = 0; i < n; i++) {
      if (i === ti) k.spotAt(x0 + i * st, y, 0, { w, h, target: true, dir });
      else if (r() > lerp(0.4, 0.06, dl)) (r() < 0.45 ? k.prop('tractor', x0 + i * st, y + 4, 0) : k.car(x0 + i * st, y, r() < 0.5 ? 0 : P));
    }
    k.fence(0, 500, lerp(230, 285, dl)); k.fence(L.w, 500, -lerp(230, 285, dl)); // kapı aralığı
    k.scatter(3 + R(dl * 6), 90, 570, 690, 880, 74, (x, yy) => k.prop('haybale', x, yy, r() * P), [[390, 520, 80], [390, 950, 120]]);
    k.scatter(1 + R(dl * 2), 190, 340, 590, 440, 60, (x, yy) => k.barrel(x, yy), [[x0 + ti * st, 350, 110], [390, 480, 80]]);
    k.land(45, 780, 90, 520); k.land(L.w - 45, 780, 90, 520);
    L.start = { x: 390 + R((r() - 0.5) * 240), y: L.h - 75, a: 0 };
    return ['Balyaların arasından geç, ahırın önüne gir.', DIRTXT[dir]];
  },

  // Uçak apronu: park etmiş uçakların kanatlarının arasından terminale
  apron(k, L, dl, d, r) {
    const { w, h } = spotSize(dl); L.w = 920; L.h = 1180; const n = Math.floor(560 / (w + 2)), x0 = 460 - ((n - 1) * (w + 2)) / 2;
    k.building(460, 70, 920, 140, 'office', { sign: 'TERMINAL' }); k.walk(460, 160, 920, 40);
    const ti = Math.floor(r() * n), dir = dirFor(dl, r), e = empties(r, n, ti, dl);
    for (let i = 0; i < n; i++) k.spotAt(x0 + i * (w + 2), 184 + h / 2, 0, { w, h, target: i === ti, dir, empty: e.has(i) });
    const ps = [[230, 560], [690, 600], [250, 880]].slice(0, dl < 0.25 ? 2 : 3); if (dl > 0.6) ps.push([670, 900]);
    for (const [x, y] of ps) { const X = x + (r() - 0.5) * 60, Y = y + (r() - 0.5) * 50; k.plane(X, Y, r() < 0.5 ? 0 : P); k.line(X, Y + 110, X, Y + 150, { color: 'yellow', w: 5 }); }
    k.line(460, 330, 460, L.h - 20, { color: 'yellow', w: 5 }); k.line(60, 400, 860, 400, { color: 'yellow', w: 3, dash: [20, 14] });
    k.prop(pick(r, ['bus', 'firetruck', 'ambulance']), 830, 320, 0); k.land(30, 700, 60, 960); k.land(890, 800, 60, 760);
    for (let i = 0; i < dl * 4; i++) k.cone(380 + r() * 160, 480 + r() * 460);
    L.start = { x: 460, y: L.h - 75, a: 0 };
    return ['Kanatlara dikkat: terminalin önüne git.', DIRTXT[dir]];
  },

  // Kamp alanı: ormanın içinde halka yol, çadırların yanında tek tek cepler
  campsite(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(196, 162, dl)), M = h + 26, iw = 230, ih = 440; L.w = 2 * M + 2 * A + iw; L.h = 40 + A + ih + A + 210;
    const cx = L.w / 2, cy = 40 + A + ih / 2, cw = w + 18, top = 40, bot = cy + ih / 2 + A;
    k.land(cx, cy, iw, ih); k.prop('tent', cx - 45, cy - 120, 0.2); k.prop('tent', cx + 40, cy + 60, -0.3); k.round('campfire', cx - 30, cy - 10, 16, true);
    k.land(cx, 20, L.w, 40);
    const side = r() < 0.5 ? 0 : 1, slots = 3, ti = Math.floor(r() * slots), dir = dirFor(dl, r);
    for (const s of [0, 1]) { // kenar ormanı ceplerle bölünür
      const x = s ? L.w - M / 2 : M / 2; let y = top;
      for (let i = 0; i < slots; i++) {
        const c = top + ((i + 0.5) / slots) * (bot - top) + (r() - 0.5) * 70, a = c - cw / 2, isT = s === side && i === ti;
        k.land(x, (y + a) / 2, M, a - y); y = c + cw / 2;
        k.land(s ? L.w - 6 : 6, c, 12, cw);
        k.spotAt(s ? L.w - 14 - h / 2 : 14 + h / 2, c, s ? P / 2 : -P / 2, { w, h, target: isT, dir, empty: !isT && r() < lerp(0.55, 0.2, dl) });
      }
      k.land(x, (y + bot) / 2, M, bot - y);
    }
    const gw = R(lerp(230, 175, dl)), sw = (L.w - gw) / 2; for (const s of [0, 1]) k.land(s ? L.w - sw / 2 : sw / 2, (bot + L.h) / 2, sw, L.h - bot);
    if (dl > 0.3) k.prop('logs', cx + (r() < 0.5 ? -1 : 1) * (iw / 2 + A - 44), cy + (r() - 0.5) * 200 , 0);
    k.arrow(cx, L.h - 160);
    L.start = { x: cx, y: L.h - 70, a: 0 };
    return ['Kamp yolunu dolaş, ormandaki cebi bul.', DIRTXT[dir]];
  },

  // Spiral otopark: dıştan içe kıvrılan tek yol, yerler ortada
  spiral(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(178, 152, dl)), T = 24, n = 4 + (dl > 0.5 ? 1 : 0), inner = Math.max(n * (w + 2) + 30, h + A + 150), N = inner + 2 * (A + T);
    L.w = N; L.h = N + 20; if (L.ground === 'asphalt') L.ground = 'concrete';
    const W = (x0, y0, x1, y1) => k.wall((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 'concrete');
    W(A, A, A + T, L.h); W(A + T, A, N - A, A + T); W(N - A - T, A + T, N - A, L.h - A); W(2 * A + T, L.h - A - T, N - A - T, L.h - A);
    const cx = N / 2, x0 = cx - ((n - 1) * (w + 2)) / 2, ti = Math.floor(r() * n), dir = dirFor(dl, r), e = empties(r, n, ti, dl);
    for (let i = 0; i < n; i++) k.spotAt(x0 + i * (w + 2), A + T + 6 + h / 2, 0, { w, h, target: i === ti, dir, empty: e.has(i), number: i + 1 });
    k.arrow(A / 2, N * 0.55); k.arrow(cx, A / 2, P / 2); k.arrow(N - A / 2, N * 0.5, P); k.arrow(cx + 60, L.h - A / 2, -P / 2); 
    k.hatch(A / 2, 60, A - 60, 60); k.lamp(N - A - T - 12, A + T + h + 30);
    L.start = { x: A / 2, y: L.h - 70, a: 0 };
    return ['Dıştan içe dolan, yerler ortada.', DIRTXT[dir]];
  },

  // Şantiye slalomu: varil sıralarındaki kapılardan geç
  barrels(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), G = 2 + R(dl * 2), gap = R(lerp(190, 128, dl)), gy = R(lerp(230, 205, dl)); L.w = 720; L.h = 330 + h + G * gy + 170;
    k.land(30, L.h / 2, 60, L.h); k.land(690, L.h / 2, 60, L.h); k.land(360, 25, 600, 50);
    const n = 5, st = R(lerp(100, 86, dl)), x0 = 360 - ((n - 1) * st) / 2, ti = Math.floor(r() * n), dir = dirFor(dl, r), y = 62 + h / 2 + 10;
    for (let i = 0; i < n; i++) {
      if (i === ti) k.spotAt(x0 + i * st, y, 0, { w, h, target: true, dir });
      else if (r() > lerp(0.4, 0.08, dl)) { const nm = pick(r, ['truck_small', 'dumptruck', 'excavator', 'tractor']); k.prop(nm, x0 + i * st, nm === 'excavator' ? y + 22 : nm === 'dumptruck' ? y + 10 : y, r() < 0.5 ? 0 : P); };
    }
    let prev = r() < 0.5 ? -1 : 1;
    for (let g = 0; g < G; g++) {
      const yy = 190 + h + 110 + g * gy, gx = 360 + prev * (90 + r() * 100); prev = -prev;
      for (let x = 78; x < 650; x += 38) if (Math.abs(x - gx) > gap / 2 + 17) k.barrel(x, yy + (r() - 0.5) * 6);
      k.arrow(gx, yy, 0, 54);
    }
    L.start = { x: 360, y: L.h - 80, a: 0 };
    return ['Varillerin arasındaki kapılardan geç.', DIRTXT[dir]];
  },

  // Avlu: dar kapıdan gir, üç kenarda park etmiş arabalar
  courtyard(k, L, dl, d, r) {
    const { w, h } = spotSize(dl), A = R(lerp(218, 176, dl)), n = 4 + (dl > 0.5 ? 1 : 0), core = 96, gate = R(lerp(150, 100, dl));
    const iw = Math.max(core + 2 * A, n * (w + 2)) , yw = iw + 2 * h, yh = h + 2 * A + core - 40; L.w = yw + 120; const cx = L.w / 2, top = 70; L.h = top + yh + 60 + 220;
    k.block(cx, top / 2, L.w, top); k.block(30, top + (yh + 60) / 2, 60, yh + 60); k.block(L.w - 30, top + (yh + 60) / 2, 60, yh + 60);
    const sw = (yw - gate) / 2, gx = R((r() - 0.5) * 120); 
    for (const s of [-1, 1]) { const a = s < 0 ? 60 : cx + gx + gate / 2, b = s < 0 ? cx + gx - gate / 2 : L.w - 60; k.building((a + b) / 2, top + yh + 30, b - a, 60, 'flat'); } void sw;
    k.planter(cx, top + h + A + core / 2 - 10, core, core); k.tree(cx, top + h + A + core / 2 - 10, 30);
    const all = []; for (let i = 0; i < n; i++) all.push([cx + (i - (n - 1) / 2) * (w + 2), top + h / 2 + 4, 0]);
    const m = Math.floor((yh - h - 50) / (w + 2)); for (let i = 0; i < m; i++) for (const s of [-1, 1]) all.push([cx + s * (yw / 2 - h / 2 - 4), top + h + 26 + w / 2 + i * (w + 2), (s * P) / 2]);
    const ti = Math.floor(r() * all.length), dir = dirFor(dl, r), e = empties(r, all.length, ti, dl);
    all.forEach(([x, y, a], i) => k.spotAt(x, y, a, { w, h, target: i === ti, dir, empty: e.has(i) }));
    k.arrow(cx + gx, L.h - 170);
    L.start = { x: cx + gx + R((r() - 0.5) * 80), y: L.h - 75, a: 0 };
    return ['Dar kapıdan avluya gir.', DIRTXT[dir]];
  },
});
export const PLACE_NAMES = {
  circle: ['Meydan', 'Havuzbaşı', 'Saat Kulesi', 'Tören Alanı'], roundabout: ['Döner Kavşak', 'Üç Yol', 'Göbek'], ferry: ['Feribot', 'Araba Vapuru', 'Gece Seferi'],
  zigzag: ['Virajlı Yol', 'Yılan Yol', 'Dolambaç', 'Keskin Viraj'], containers: ['Konteyner Sahası', 'İstif Alanı', 'Ambar'], crossroads: ['Köşe Başı', 'Dört Yol', 'Ara Sokak'],
  farmyard: ['Ahır Önü', 'Çiftlik', 'Garaj Avlusu'], apron: ['Uçak Apronu', 'Hangar Önü', 'VIP Terminal'], campsite: ['Kamp Yeri', 'Orman Yolu', 'Piknik Alanı'],
  spiral: ['Spiral Otopark', 'Salyangoz', 'Dönen Kat'], barrels: ['Varil Slalomu', 'Kazı Alanı', 'Parkur'], courtyard: ['Avlu', 'İç Bahçe', 'Han'],
};

// Garaj: oyuncu arabası modeli + rengi. Seçim tarayıcıda saklanır.
// Modeller: 'sport' (MinZinn spor araba, kırmızı gövde ton kaydırmayla boyanır), 'melocar' (kendi çizimimiz, kodla pixel pixel).
const KEY = 'park-ustasi.garaj';

export const COLORS = [
  { id: 'pink', name: 'Pembe', h: 328, s: 0.85 },
  { id: 'red', name: 'Kırmızı', h: 356, s: 0.85 },
  { id: 'orange', name: 'Turuncu', h: 24, s: 0.9 },
  { id: 'yellow', name: 'Sarı', h: 46, s: 0.95 },
  { id: 'green', name: 'Yeşil', h: 140, s: 0.7 },
  { id: 'teal', name: 'Turkuaz', h: 178, s: 0.75 },
  { id: 'blue', name: 'Mavi', h: 214, s: 0.85 },
  { id: 'purple', name: 'Mor', h: 272, s: 0.7 },
  { id: 'black', name: 'Siyah', h: 230, s: 0.12, tone: 'dark' },
  { id: 'white', name: 'Beyaz', h: 210, s: 0.1, tone: 'light' },
  // mağazadan alınanlar (price); grad: önden arkaya renk geçişi
  { id: 'lime', name: 'Limon', h: 78, s: 0.9, price: 300 },
  { id: 'bordo', name: 'Bordo', h: 348, s: 1, tone: 'deep', price: 400 },
  { id: 'navy', name: 'Lacivert', h: 226, s: 0.9, tone: 'deep', price: 400 },
  { id: 'mint', name: 'Nane', h: 156, s: 0.75, tone: 'pastel', price: 400 },
  { id: 'lilac', name: 'Leylak', h: 268, s: 0.8, tone: 'pastel', price: 400 },
  { id: 'sunset', name: 'Gün Batımı', h: 20, s: 0.95, grad: [48, -40], price: 1000 },
  { id: 'ocean', name: 'Okyanus', h: 200, s: 0.9, grad: [165, 250], price: 1000 },
  { id: 'rainbow', name: 'Gökkuşağı', h: 140, s: 0.9, grad: [0, 300], price: 2500 },
];
// Arabalar. sprite: atlas anahtarı; paint: renk seçilebilir mi; gacha: kapsülden çıkar mı. Hepsi aynı boyda ve aynı sürüşte.
export const RARITY = {
  common: { name: 'Yaygın', color: '#b9c2cc', rate: 0.6, refund: 50 },
  rare: { name: 'Nadir', color: '#4da3ff', rate: 0.27, refund: 100 },
  epic: { name: 'Epik', color: '#c56bff', rate: 0.1, refund: 200 },
  legend: { name: 'Efsane', color: '#ffd34d', rate: 0.03, refund: 500 },
};
export const CARS = [
  { id: 'sport', name: 'Spor', sprite: 'player', rarity: 'epic', paint: true, start: true },
  { id: 'melocar', name: 'Melocar', melo: true, rarity: 'legend', paint: true, start: true },
  { id: 'sedan', name: 'Sedan', sprite: 'p_sedan', rarity: 'common', paint: true, gacha: true },
  { id: 'hatchback', name: 'Hatchback', sprite: 'p_hatchback', rarity: 'common', paint: true, gacha: true },
  { id: 'coupe', name: 'Coupe', sprite: 'p_coupe', rarity: 'common', paint: true, gacha: true },
  { id: 'wagon', name: 'Station', sprite: 'p_wagon', rarity: 'common', paint: true, gacha: true },
  { id: 'van', name: 'Van', sprite: 'p_van', rarity: 'common', paint: true, gacha: true },
  { id: 'suv', name: 'SUV', sprite: 'p_suv', rarity: 'common', paint: true, gacha: true },
  { id: 'pickup', name: 'Pikap', sprite: 'p_pickup', rarity: 'common', paint: true, gacha: true },
  { id: 'minivan', name: 'Minivan', sprite: 'p_minivan', rarity: 'common', paint: true, gacha: true },
  { id: 'taxi', name: 'Taksi', sprite: 'p_taxi', rarity: 'rare', paint: false, gacha: true },
  { id: 'police', name: 'Polis', sprite: 'p_police', rarity: 'rare', paint: false, gacha: true, siren: true },
  { id: 'luxury', name: 'Lüks', sprite: 'p_luxury', rarity: 'rare', paint: true, gacha: true },
  { id: 'muscle', name: 'Muscle', sprite: 'p_muscle', rarity: 'epic', paint: true, gacha: true },
  { id: 'supercar', name: 'Süper Araba', sprite: 'p_supercar', rarity: 'epic', paint: true, gacha: true },
  { id: 'goldmelo', name: 'Altın Melocar', melo: true, gold: true, rarity: 'legend', paint: false, gacha: true },
];
export const carById = id => CARS.find(c => c.id === id) ?? CARS[0];
export const GOLD = { id: 'gold', name: 'Altın', h: 44, s: 0.95, tone: 'gold' };
// Geriye uyum: garajda model düğmeleri
export const MODELS = CARS;

export function loadLook() {
  try { const l = JSON.parse(localStorage.getItem(KEY) || '{}'); return { model: CARS.some(m => m.id === l.model) ? l.model : 'sport', color: COLORS.some(c => c.id === l.color) ? l.color : 'pink' }; }
  catch { return { model: 'sport', color: 'pink' }; }
}

// ---------- cüzdan: coin, sahip olunan arabalar, garanti sayacı
const WKEY = 'park-ustasi.cuzdan', PULL = 500, PITY = 10;
export const PULL_COST = PULL;
export function loadWallet() {
  let w; try { w = JSON.parse(localStorage.getItem(WKEY) || 'null'); } catch { w = null; }
  if (!w) w = { coins: 150, owned: [], pity: 0, pulls: 0 }; // hoş geldin hediyesi
  for (const c of CARS) if (c.start && !w.owned.includes(c.id)) w.owned.push(c.id);
  return w;
}
export function saveWallet(w) { localStorage.setItem(WKEY, JSON.stringify(w)); }
export function addCoins(n) { const w = loadWallet(); w.coins += n; saveWallet(w); return w; }

// Bölüm ödülü: başarı + yıldız + ilk bitiriş + yeni yıldız
// Aynı bölümü yeni yıldız almadan tekrarlamak az kazandırır (kolay bölümde coin biriktirme olmasın); günün bölümü tam öder
export function levelReward(prevStars, stars, perfect = false, full = false) {
  if (prevStars && stars <= prevStars && !full) { const parts = [['Tekrar', 5]]; if (perfect) parts.push(['Mükemmel', 5]); return { total: perfect ? 10 : 5, parts }; }
  const parts = [['Park', 10], ['Yıldız', 5 * stars]];
  if (perfect) parts.push(['Mükemmel', 15]);
  if (!prevStars) parts.push(['İlk kez', 20]);
  if (stars > prevStars) parts.push(['Yeni yıldız', 10 * (stars - prevStars)]);
  return { total: parts.reduce((a, [, v]) => a + v, 0), parts };
}

// Kapsül çek: rnd() 0..1 (test için verilebilir). Yeterli coin yoksa null.
export function pull(rnd = Math.random) {
  const w = loadWallet(); if (w.coins < PULL) return null;
  w.coins -= PULL; w.pulls++; w.pity++;
  let r = rnd(), rar = 'common';
  for (const k of ['legend', 'epic', 'rare']) { if (r < RARITY[k].rate) { rar = k; break; } r -= RARITY[k].rate; }
  if (w.pity >= PITY && (rar === 'common' || rar === 'rare')) rar = 'epic'; // garanti
  if (rar === 'epic' || rar === 'legend') w.pity = 0;
  const pool = CARS.filter(c => c.gacha && c.rarity === rar), car = pool[Math.floor(rnd() * pool.length)];
  const dup = w.owned.includes(car.id), refund = dup ? RARITY[rar].refund : 0;
  if (dup) w.coins += refund; else w.owned.push(car.id);
  saveWallet(w);
  return { car, rarity: rar, dup, refund, wallet: w };
}
export function saveLook(look) { localStorage.setItem(KEY, JSON.stringify(look)); }
export const colorOf = id => COLORS.find(c => c.id === id) ?? COLORS[0];

function hsl(h, s, l) { // → [r,g,b] 0-255
  const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - C / 2;
  const [r, g, b] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255].map(Math.round);
}
const hex = ([r, g, b]) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
// Rengin 5 tonu: k = -2 (en koyu) .. +2 (en açık)
export function shade(c, k) {
  const L0 = c.tone === 'dark' ? 0.2 : c.tone === 'deep' ? 0.3 : c.tone === 'pastel' ? 0.74 : c.tone === 'light' ? 0.82 : c.tone === 'gold' ? 0.56 : 0.52, st = c.tone === 'dark' ? 0.08 : c.tone === 'light' ? 0.07 : c.tone === 'gold' ? 0.16 : 0.13;
  return hsl(c.h, c.s, Math.max(0.04, Math.min(0.96, L0 + k * st)));
}
export const swatch = c => hex(shade(c, 0));
// Renk düğmesi: geçişli boyalarda sert basamaklı şerit
export const swatchCss = c => { if (!c.grad) return swatch(c); const n = 5; return `linear-gradient(${Array.from({ length: n }, (_, i) => { const k = hex(hsl((c.grad[0] + (c.grad[1] - c.grad[0]) * i / (n - 1) + 360) % 360, c.s, 0.55)); return `${k} ${i * 100 / n}% ${(i + 1) * 100 / n}%`; }).join(',')})`; };

// Spor araba: kırmızı gövde piksellerini seçilen renge çevir (açıklık korunur; beyaz şerit, cam, lastik değişmez)
export function recolor(g, w, h, c) {
  if (c.id === 'red') return;
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, ch = mx - mn;
    if (ch < 0.18 || mx !== r) continue;
    let hue = ((gg - b) / ch) * 60; if (hue < 0) hue += 360;
    if (hue > 25 && hue < 330) continue;
    const sat = ch / (1 - Math.abs(2 * l - 1) || 1);
    const L2 = c.tone === 'dark' ? l * 0.42 : c.tone === 'deep' ? l * 0.62 : c.tone === 'pastel' ? Math.min(0.9, 0.42 + l * 0.52) : c.tone === 'light' ? Math.min(0.95, 0.55 + l * 0.45) : Math.min(0.88, l * 0.85 + 0.2);
    const y = Math.floor(i / 4 / w), hh = c.grad ? (c.grad[0] + (c.grad[1] - c.grad[0]) * Math.floor(y / h * 12) / 11 + 360) % 360 : c.h;
    const [R, G, B] = hsl(hh, Math.min(1, sat * c.s), L2);
    d[i] = R; d[i + 1] = G; d[i + 2] = B;
  }
  g.putImageData(im, 0, 0);
}

// ---------- Melocar: alçak, geniş bir süper araba. Burun yukarıda (y=0). 40×66 sanat pikseli.
export const MELO_W = 40, MELO_H = 66;
const halfW = y => // gövdenin yarı genişliği (y'ye göre profil)
  y < 4 ? 11 + y : y < 9 ? 15 + (y - 4) * 0.6 : y < 22 ? 18 : y < 26 ? 18 - (y - 22) * 0.5 : y < 42 ? 16 : y < 46 ? 16 + (y - 42) * 0.75 : y < 60 ? 19 : 19 - (y - 59) * 0.4;
const canopyW = y => (y < 20 || y > 45 ? 0 : y < 27 ? 4 + (y - 20) : y < 39 ? 11 : 11 - (y - 39) * 0.85);
const M_GLYPH = ['10001', '11011', '10101', '10001']; // hood logosu

export function melocarCanvas(c) {
  const W = MELO_W, H = MELO_H, cx = (W - 1) / 2;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const put = (x, y, col) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; };
  const S = [-2, -1, 0, 1, 2].map(k => shade(c, k)), [K2, K1, B0, L1, L2] = S;
  const ink = [14, 14, 18], tire = [28, 28, 32], tireHi = [70, 72, 80], rim = [150, 156, 166];
  const glass = [22, 30, 44], glassHi = [110, 160, 210], glassLo = [40, 54, 76];
  const stripe = c.tone === 'gold' ? [40, 30, 10] : c.tone === 'light' || c.id === 'yellow' ? [26, 26, 30] : [245, 245, 250];
  // gövde
  for (let y = 0; y < H; y++) {
    const hw = halfW(y);
    for (let x = 0; x < W; x++) {
      const dx = x - cx, e = hw - Math.abs(dx);
      if (e < 0) continue;
      let col;
      if (e < 1 || y === 0 || y === H - 1) col = ink;
      else if (e < 2.2) col = dx < 0 ? L1 : K2;          // ışık sol üstten
      else if (Math.abs(dx) < 1) col = L2;                 // orta sırt parlaması
      else col = dx < -hw * 0.45 ? L1 : dx > hw * 0.5 ? K1 : B0;
      if (y === 1 && e >= 1) col = L1;
      put(x, y, col);
    }
  }
  // lastikler: gövdenin biraz dışına taşar
  for (const [y0, y1] of [[10, 21], [47, 58]]) for (let y = y0; y <= y1; y++) for (const s of [-1, 1]) {
    const edge = Math.round(cx + s * 19.5);
    for (let k = 0; k < 3; k++) { const x = edge - s * k; put(x, y, k === 0 ? ink : (y === y0 || y === y1) ? ink : k === 2 && (y - y0) % 3 === 1 ? rim : (y - y0) % 3 === 0 ? tireHi : tire); }
  }
  // kokpit (damla kanopi)
  for (let y = 20; y <= 45; y++) {
    const w = canopyW(y);
    for (let x = 0; x < W; x++) {
      const dx = x - cx, e = w - Math.abs(dx);
      if (e < 0) continue;
      let col = e < 1 ? K2 : glass;
      if (e >= 1 && (dx + (y - 20) * 0.55) > -6.5 && (dx + (y - 20) * 0.55) < -4.5) col = glassHi; // yansıma çizgisi
      else if (e >= 1 && y > 38) col = glassLo;
      put(x, y, col);
    }
  }
  // yarış şeritleri (ön kaput ve arka güverte)
  for (let y = 1; y < 60; y++) { if (y >= 19 && y <= 46) continue; for (const x of [cx - 2.5, cx - 1.5, cx + 1.5, cx + 2.5]) put(Math.round(x), y, stripe); }
  // kaput hava kanalları
  for (let y = 8; y <= 14; y++) for (const s of [-1, 1]) { put(Math.round(cx + s * 7), y, ink); put(Math.round(cx + s * 8), y, K2); }
  // logo
  M_GLYPH.forEach((row, j) => [...row].forEach((v, i) => v === '1' && put(Math.round(cx - 2 + i), 14 + j, stripe)));
  // yan hava girişleri
  for (let y = 38; y <= 45; y++) for (const s of [-1, 1]) { const hw = halfW(y), n = Math.round((y - 38) / 2.5); for (let k = 2; k <= 2 + n; k++) put(Math.round(cx + s * (hw - k)), y, ink); }
  // farlar: ince LED
  for (const s of [-1, 1]) for (let k = 6; k <= 11; k++) { put(Math.round(cx + s * k), 3, [216, 251, 255]); put(Math.round(cx + s * k), 4, [120, 210, 235]); }
  // arka kanat + destekler
  for (let x = 1; x < W - 1; x++) { put(x, 60, ink); put(x, 61, K1); put(x, 62, x < cx ? L1 : B0); put(x, 63, ink); }
  for (const s of [-1, 1]) for (let y = 56; y < 60; y++) put(Math.round(cx + s * 9), y, ink);
  // stop lambası: tam genişlik LED, egzozlar
  for (let x = 4; x < W - 4; x++) put(x, 64, [255, 51, 85]);
  for (const s of [-1, 1]) { put(Math.round(cx + s * 2), 65, [170, 175, 185]); put(Math.round(cx + s * 3), 65, [90, 94, 104]); }
  g.putImageData(im, 0, 0);
  return cv;
}

// Neon alt ışık rengi: gövdeyle zıt düşsün
export const glowColor = c => c.tone === 'gold' ? '#ffe27a' : (c.h > 280 || c.h < 20) && !c.tone ? '#3cf2ff' : '#ff4fd8';

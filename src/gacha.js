// Kapsül makinesi animasyonu: 100×100 sanat pikselinde çizilir, tam sayı ölçekle büyütülür (keskin pixel).
// Aşamalar (çekilişten sonraki saniye): 0-0,4 kapsül düşer · 0,4-1,4 sallanır (sonda nadirlik rengi sızar) · 1,4 açılır · sonra araba ve ışınlar.
const S = 100;
export const T_OPEN = 1.4;
const art = document.createElement('canvas'); art.width = art.height = S;
const g = art.getContext('2d');
const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
function disc(cx, cy, r, f) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r) { const c = f(d, x - cx, y - cy); if (c) px(x, y, c); } } }
const MINI = ['#ff4fa3', '#4da3ff', '#ffd34d', '#5cf08f', '#c56bff', '#ff8a3d'];

function machine(t, shake) {
  // gövde
  g.fillStyle = '#15181c'; g.fillRect(20, 62, 60, 36); g.fillStyle = '#d23b5a'; g.fillRect(22, 64, 56, 32);
  g.fillStyle = '#ff6f8e'; g.fillRect(22, 64, 56, 3); g.fillStyle = '#8e1f38'; g.fillRect(22, 92, 56, 4);
  g.fillStyle = '#15181c'; g.fillRect(42, 78, 16, 12); g.fillStyle = '#2a3038'; g.fillRect(44, 80, 12, 8); // çıkış
  disc(68, 72, 4, d => (d > 3 ? '#15181c' : '#ffd34d')); g.fillStyle = '#15181c'; g.fillRect(67, 70, 3, 5); // çevirme kolu
  // cam kubbe + içindeki mini kapsüller
  const ox = shake ? Math.round(Math.sin(t * 60) * 1) : 0;
  disc(50 + ox, 38, 27, d => (d > 26 ? '#15181c' : null));
  disc(50 + ox, 38, 26, (d, dx, dy) => (dx + dy < -22 && d > 19 ? '#ffffff55' : '#9fd3ee22'));
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, rr = 6 + (i % 4) * 4.5, x = 50 + ox + Math.cos(a) * rr, y = 46 + Math.sin(a) * rr * 0.6 - (i % 3) * 2 + (shake ? Math.round(Math.sin(t * 40 + i) * 1.4) : Math.round(Math.sin(t * 2 + i) * 0.4));
    disc(x, y, 4, (d, dx, dy) => (d > 3.3 ? '#15181c' : dy < 0 ? MINI[i % MINI.length] : '#f2ecdc'));
  }
  g.fillStyle = '#15181c'; g.fillRect(30, 60, 40, 4);
}
function capsule(cx, cy, col, split = 0, glow = 0) {
  if (glow > 0) disc(cx, cy, 15 + glow * 4, (d, dx, dy) => ((Math.floor(dx) + Math.floor(dy)) & 1 && d > 13 ? col : null));
  disc(cx, cy - split, 12, (d, dx, dy) => (dy > 0 ? null : d > 11 ? '#15181c' : dx + dy < -9 ? '#ffffffaa' : col));
  disc(cx, cy + split, 12, (d, dx, dy) => (dy < 0 ? null : d > 11 ? '#15181c' : '#f2ecdc'));
  g.fillStyle = '#15181c'; g.fillRect(cx - 12, cy - split - 1, 24, 1); g.fillRect(cx - 12, cy + split, 24, 1);
}
// idle: makine; t: çekilişten bu yana sn (null → bekleme); res: { rarityColor, sprite (canvas) }
export function drawGacha(cv, clock, t, res) {
  g.clearRect(0, 0, S, S);
  if (t == null) { machine(clock, false); }
  else if (t < T_OPEN) {
    const drop = Math.min(1, t / 0.4), y = -14 + drop * 64 - (drop === 1 ? 0 : 0) + (drop < 1 ? 0 : Math.round(Math.abs(Math.sin(t * 9)) * 2 * Math.max(0, 0.7 - t)));
    const sh = t > 0.4 ? Math.round(Math.sin(t * 50) * Math.min(3, (t - 0.4) * 4)) : 0;
    const glow = t > 1.0 ? (t - 1.0) / 0.4 : 0;
    capsule(50 + sh, y, t > 1.0 ? res.color : '#ff4fa3', 0, glow);
  } else {
    const k = t - T_OPEN;
    // ışınlar
    const n = 12, rot = k * 0.8;
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n * 0.9;
      for (let r = 14; r < 70; r += 1) for (let a = a0; a < a1; a += 0.6 / r) if ((r + i) % 2 === 0) px(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, res.color + '66');
    }
    // kapsül yarıları uçar
    if (k < 0.6) { const sp = 4 + k * 90; capsule(50, 50, res.color, sp, 0); }
    // araba: büyüyerek gelir (piksel ölçek adımlarıyla)
    const spr = res.sprite, sc = k < 0.15 ? 0.5 : 1;
    if (spr) { g.imageSmoothingEnabled = false; g.drawImage(spr, Math.round(50 - spr.width * sc / 2), Math.round(50 - spr.height * sc / 2), Math.round(spr.width * sc), Math.round(spr.height * sc)); }
    // parıltılar
    for (let i = 0; i < 10; i++) { const a = i * 2.39 + k, r = 30 + ((k * 30 + i * 13) % 20); if ((Math.floor(k * 8) + i) % 3) px(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, '#ffffff'); }
    if (k < 0.12) { g.fillStyle = '#ffffff'; g.globalAlpha = 1 - k / 0.12; g.fillRect(0, 0, S, S); g.globalAlpha = 1; }
  }
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
  const sc = Math.floor(Math.min(cv.width, cv.height) / S); c.drawImage(art, (cv.width - S * sc) / 2, (cv.height - S * sc) / 2, S * sc, S * sc);
}

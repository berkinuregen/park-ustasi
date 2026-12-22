// Kuşbakışı çizim. Tüm şekiller kodla çiziliyor (dış görsel yok).
import { CAR, carBox } from './car.js';
import { corners } from './geom.js';

let asphalt = null;
function asphaltPattern(ctx) {
  if (asphalt) return asphalt;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3d4147'; g.fillRect(0, 0, 256, 256);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const v = 50 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 8},${0.25 + rnd() * 0.35})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 20 + rnd() * 40, 10 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); }
  asphalt = ctx.createPattern(c, 'repeat');
  return asphalt;
}

function withBox(ctx, b, fn) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); fn(b.w, b.h); ctx.restore(); }

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function spotLines(ctx, b, color = 'rgba(255,255,255,0.85)') {
  withBox(ctx, b, (w, h) => {
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2); ctx.moveTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
  });
}

function target(ctx, s, t, progress) {
  withBox(ctx, s, (w, h) => {
    const pulse = 0.55 + 0.25 * Math.sin(t * 4);
    ctx.fillStyle = `rgba(60, 220, 120, ${0.18 + 0.12 * pulse + progress * 0.35})`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 20;
    ctx.strokeStyle = progress > 0 ? '#ffffff' : '#5cf08f'; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
    ctx.setLineDash([]);
    // yön oku: forward = park yeri yönü, reverse = ters
    ctx.save(); if (s.dir === 'reverse') ctx.rotate(Math.PI);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (s.dir === 'forward' || s.dir === 'reverse') { ctx.beginPath(); ctx.moveTo(0, -h / 2 + 12); ctx.lineTo(12, -h / 2 + 30); ctx.lineTo(-12, -h / 2 + 30); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.rotate(-s.a); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', 0, 2); ctx.restore();
    if (progress > 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-w / 2 + 6, h / 2 - 12, (w - 12) * progress, 6); }
  });
}

// Araç görselleri: MinZinn "Pixel Vehicles" (CC BY 4.0), tek atlas
import SPR from './sprites.json';
const atlas = new Image(); let atlasReady = false;
atlas.onload = () => { atlasReady = true; }; atlas.src = 'sprites/cars.png';
const PARKED = Object.keys(SPR).filter(k => k !== 'player');
function spriteFor(b, player) {
  if (player) return SPR.player;
  if (!b._spr) { const h = Math.abs(Math.round(b.x * 31 + b.y * 17)); b._spr = SPR[PARKED[h % PARKED.length]]; }
  return b._spr;
}

export function drawCar(ctx, b, color, opts = {}) {
  const { steer = 0, brake = false, reverse = false, player = false, hurt = false } = opts;
  if (atlasReady) return drawSpriteCar(ctx, b, opts);
  withBox(ctx, b, (w, h) => {
    // gölge
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, -w / 2 + 3, -h / 2 + 5, w, h, 10); ctx.fill();
    // tekerlekler
    ctx.fillStyle = '#16181b';
    for (const [x, y, s] of [[-w / 2 - 1, -h / 2 + 18, steer], [w / 2 + 1, -h / 2 + 18, steer], [-w / 2 - 1, h / 2 - 18, 0], [w / 2 + 1, h / 2 - 18, 0]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(s); ctx.fillRect(-4, -9, 8, 18); ctx.restore();
    }
    // gövde
    const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    grad.addColorStop(0, shade(color, -0.25)); grad.addColorStop(0.5, color); grad.addColorStop(1, shade(color, -0.25));
    ctx.fillStyle = grad; rr(ctx, -w / 2, -h / 2, w, h, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (player) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-7, -h / 2 + 2, 5, h - 4); ctx.fillRect(2, -h / 2 + 2, 5, h - 4); }
    // ön cam, tavan, arka cam
    ctx.fillStyle = '#9fd3ee'; rr(ctx, -w / 2 + 6, -h / 2 + 20, w - 12, 15, 4); ctx.fill();
    ctx.fillStyle = shade(color, -0.12); rr(ctx, -w / 2 + 6, -h / 2 + 35, w - 12, 30, 4); ctx.fill();
    if (player) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-7, -h / 2 + 35, 5, 30); ctx.fillRect(2, -h / 2 + 35, 5, 30); }
    ctx.fillStyle = '#7fb6d1'; rr(ctx, -w / 2 + 7, h / 2 - 20, w - 14, 10, 3); ctx.fill();
    // farlar ve stoplar
    ctx.fillStyle = '#fff6c2'; rr(ctx, -w / 2 + 3, -h / 2 + 1, 10, 5, 2); ctx.fill(); rr(ctx, w / 2 - 13, -h / 2 + 1, 10, 5, 2); ctx.fill();
    ctx.fillStyle = brake ? '#ff3b30' : '#a32020'; rr(ctx, -w / 2 + 3, h / 2 - 5, 10, 4, 2); ctx.fill(); rr(ctx, w / 2 - 13, h / 2 - 5, 10, 4, 2); ctx.fill();
    if (brake) { ctx.fillStyle = 'rgba(255,60,48,0.25)'; ctx.beginPath(); ctx.ellipse(0, h / 2 + 8, w * 0.7, 12, 0, 0, 7); ctx.fill(); }
    if (reverse) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, h / 2 - 5, 8, 4); }
    if (player) { ctx.fillStyle = 'rgba(255,240,180,0.18)'; ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2); ctx.lineTo(-w / 2 - 14, -h / 2 - 60); ctx.lineTo(w / 2 + 14, -h / 2 - 60); ctx.lineTo(w / 2 - 6, -h / 2); ctx.fill(); }
  });
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
}

function obstacle(ctx, o) {
  if (o.type === 'cone') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(o.x + 2, o.y + 3, o.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.55, 0, 7); ctx.stroke();
    ctx.fillStyle = '#c95500'; ctx.beginPath(); ctx.arc(o.x, o.y, 2.5, 0, 7); ctx.fill();
    return;
  }
  if (o.type === 'car') { drawCar(ctx, o, o.color); return; }
  withBox(ctx, o, (w, h) => {
    if (o.type === 'wall') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
      ctx.fillStyle = '#8c8f94'; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = '#6d7075'; ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
      // sarı-siyah uyarı kenarı
      ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
      ctx.strokeStyle = 'rgba(240,190,40,0.9)'; ctx.lineWidth = 6; ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
      ctx.restore();
    } else if (o.type === 'planter') {
      ctx.fillStyle = '#b9b2a3'; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#4f8a3c'; ctx.fillRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
      let seed = Math.round(o.x * 7 + o.y * 13); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const n = Math.max(2, Math.round(w * h / 2600));
      for (let i = 0; i < n; i++) { const x = -w / 2 + 14 + rnd() * (w - 28), y = -h / 2 + 14 + rnd() * (h - 28), r = 9 + rnd() * 9;
        ctx.fillStyle = '#2f6b2a'; ctx.beginPath(); ctx.arc(x + 2, y + 2, r, 0, 7); ctx.fill(); ctx.fillStyle = '#5fa648'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    } else if (o.type === 'sidewalk') {
      ctx.fillStyle = '#bdb8ad'; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = '#a7a296'; ctx.lineWidth = 2;
      for (let y = -h / 2; y < h / 2; y += 40) { ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.stroke(); }
      for (let x = -w / 2; x < w / 2; x += 40) { ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x, h / 2); ctx.stroke(); }
      ctx.strokeStyle = '#e6e1d6'; ctx.lineWidth = 6; ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
    }
  });
}

// Tüm sahne. view: { scale, ox, oy } (dünya → ekran)
export function drawScene(ctx, level, state, view, t) {
  ctx.save();
  ctx.translate(view.ox, view.oy); ctx.scale(view.scale, view.scale);
  ctx.fillStyle = asphaltPattern(ctx); ctx.fillRect(0, 0, level.w, level.h);
  for (const l of level.lines) spotLines(ctx, l);
  target(ctx, level.spot, t, state.parkProgress);
  for (const o of level.obstacles) if (o.type === 'sidewalk') obstacle(ctx, o);
  // izler
  ctx.fillStyle = 'rgba(20,20,20,0.25)';
  for (const m of state.skids) { ctx.beginPath(); ctx.arc(m.x, m.y, 2.2, 0, 7); ctx.fill(); }
  for (const o of level.obstacles) if (o.type !== 'sidewalk') obstacle(ctx, o);
  const c = state.car;
  drawCar(ctx, carBox(c), state.flash > 0 ? '#ffb4a8' : '#e63946', { steer: c.steer, brake: state.braking, reverse: c.v < -1, player: true, hurt: state.flash > 0 });
  // dünya kenarı
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, level.w, level.h);
  if (state.hint) { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath(); state.hint.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.setLineDash([]); }
  for (const s of state.sparks) { ctx.fillStyle = `rgba(255,${180 + (s.life * 60 | 0)},60,${s.life})`; ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, 7); ctx.fill(); }
  ctx.restore();
}

export { corners };

function drawSpriteCar(ctx, b, { brake = false, reverse = false, player = false, hurt = false } = {}) {
  const [sx, sy, sw, sh] = spriteFor(b, player);
  const k = b.h / sh, dw = sw * k, dh = b.h;
  withBox(ctx, b, (w, h) => {
    if (player) { ctx.fillStyle = 'rgba(255,240,180,0.16)'; ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h / 2); ctx.lineTo(-w / 2 - 14, -h / 2 - 60); ctx.lineTo(w / 2 + 14, -h / 2 - 60); ctx.lineTo(w / 2 - 6, -h / 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, -w / 2 + 3, -h / 2 + 6, w, h, 8); ctx.fill();
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlas, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
    ctx.imageSmoothingEnabled = sm;
    if (hurt) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,80,60,0.35)'; rr(ctx, -w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    if (brake) { ctx.fillStyle = 'rgba(255,40,30,0.9)'; ctx.fillRect(-w / 2 + 4, h / 2 - 5, 8, 4); ctx.fillRect(w / 2 - 12, h / 2 - 5, 8, 4);
      ctx.fillStyle = 'rgba(255,60,48,0.22)'; ctx.beginPath(); ctx.ellipse(0, h / 2 + 8, w * 0.7, 12, 0, 0, 7); ctx.fill(); }
    if (reverse) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-w / 2 + 13, h / 2 - 4, 5, 3); ctx.fillRect(w / 2 - 18, h / 2 - 4, 5, 3); }
  });
}

// Pixel art çizim. Dünya düşük çözünürlüklü bir tuvale çizilir (1 sanat pikseli = PX dünya birimi),
// sonra ekrana yumuşatmasız büyütülür. Sabit sahne (zemin, çizgiler, engeller, park etmiş arabalar)
// bölüm başına bir kez pixel pixel üretilir; her karede yalnızca hedef, oyuncu ve efektler çizilir.
// Araç görselleri: MinZinn "Pixel Vehicles" (CC BY 4.0).
import SPR from './sprites.json';
import { toLocal, corners } from './geom.js';
import { carBox } from './car.js';

export const PX = 4 / 3;

// ---------- palet
const C = {
  asphalt: ['#3a3f47', '#363a42', '#40454e', '#33373e'], crack: '#2a2d33', oil: '#2f3239',
  line: '#ece8dc', lineWorn: '#b9b6ad',
  walk: '#c3beb2', walkLight: '#d6d1c5', grout: '#a6a094', curb: '#e9e4d7', curbShade: '#8c877c',
  grass: ['#4f8a3a', '#57943f', '#467f33'], grassDot: '#6aa84a', flower: ['#f2d14b', '#f08bb0', '#ffffff'],
  potHi: '#d2ccbe', potLo: '#8b8577',
  bushOut: '#244f20', bush: '#3f7d2f', bushMid: '#55993f', bushHi: '#8bcf5d', bushShadow: '#2c5e25',
  wall: '#8d9096', wallHi: '#a9acb1', wallLo: '#6c6f74', wallOut: '#34363a', hazY: '#f0be28', hazK: '#2a2a2a',
  coneOut: '#5a2300', cone: '#ff7a1a', coneLit: '#ff9a4a', coneDark: '#c95500', coneWhite: '#fff4e6', coneShadow: '#24272c',
  border: '#15181c', target: '#3ddc84', targetLine: '#b6ffd2',
};

// ---------- yardımcılar
function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

class Raster {
  constructor(w, h) { this.w = w; this.h = h; this.img = new ImageData(w, h); this.d = this.img.data; this.cache = new Map(); }
  put(x, y, hex) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !hex) return;
    let c = this.cache.get(hex); if (!c) this.cache.set(hex, (c = rgb(hex)));
    const i = (y * this.w + x) * 4, d = this.d; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  // Döndürülmüş kutuyu pixel pixel doldur: fn(lx, ly, x, y) bir renk ya da null döndürür (lx, ly: kutunun yerel dünya koordinatı)
  obb(b, fn, pad = 0) {
    const cs = corners({ ...b, w: b.w + pad * 2, h: b.h + pad * 2 });
    const x0 = Math.floor(Math.min(...cs.map(c => c[0])) / PX), x1 = Math.ceil(Math.max(...cs.map(c => c[0])) / PX);
    const y0 = Math.floor(Math.min(...cs.map(c => c[1])) / PX), y1 = Math.ceil(Math.max(...cs.map(c => c[1])) / PX);
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
      const [lx, ly] = toLocal(b, (x + 0.5) * PX, (y + 0.5) * PX);
      if (Math.abs(lx) > b.w / 2 + pad || Math.abs(ly) > b.h / 2 + pad) continue;
      this.put(x, y, fn(lx, ly, x, y));
    }
  }
  // Dünya koordinatında daire; fn(d, dx, dy, x, y)
  disc(cx, cy, r, fn) {
    for (let y = Math.floor((cy - r) / PX); y <= Math.ceil((cy + r) / PX); y++) for (let x = Math.floor((cx - r) / PX); x <= Math.ceil((cx + r) / PX); x++) {
      const dx = (x + 0.5) * PX - cx, dy = (y + 0.5) * PX - cy, d = Math.hypot(dx, dy);
      if (d <= r) this.put(x, y, fn(d, dx, dy, x, y));
    }
  }
}

// ---------- araç görselleri
const atlas = new Image(); let atlasReady = false; const readyCbs = [];
atlas.onload = () => { atlasReady = true; readyCbs.splice(0).forEach(f => f()); };
atlas.src = 'sprites/cars.png';
export const onArtReady = f => (atlasReady ? f() : readyCbs.push(f));
const PARKED = Object.keys(SPR).filter(k => k !== 'player');
const spriteCache = new Map();
function spriteCanvas(name, variant = 'base') {
  const key = name + ':' + variant; if (spriteCache.has(key)) return spriteCache.get(key);
  const [sx, sy, sw, sh] = SPR[name];
  const c = document.createElement('canvas'); c.width = sw; c.height = sh; const g = c.getContext('2d');
  g.drawImage(atlas, sx, sy, sw, sh, 0, 0, sw, sh);
  if (variant === 'shadow') { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, sw, sh); }
  if (variant === 'hurt') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,70,50,0.55)'; g.fillRect(0, 0, sw, sh); }
  if (variant === 'brake' || variant === 'reverse') {
    // arka kenarın iki köşesine lamba pikselleri
    const d = g.getImageData(0, 0, sw, sh).data, row = sh - 2; let l = 0, r = sw - 1;
    while (l < sw - 1 && d[(row * sw + l) * 4 + 3] === 0) l++;
    while (r > 0 && d[(row * sw + r) * 4 + 3] === 0) r--;
    if (variant === 'brake') { g.fillStyle = '#ff2a2a'; g.fillRect(l + 2, sh - 4, 5, 3); g.fillRect(r - 6, sh - 4, 5, 3); g.fillStyle = '#ffc0b0'; g.fillRect(l + 3, sh - 3, 2, 1); g.fillRect(r - 5, sh - 3, 2, 1); }
    else { g.fillStyle = '#ffffff'; g.fillRect(l + 8, sh - 3, 3, 2); g.fillRect(r - 10, sh - 3, 3, 2); }
  }
  spriteCache.set(key, c); return c;
}
const parkedName = o => PARKED[Math.abs(Math.round(o.x * 31 + o.y * 17 + o.a * 97)) % PARKED.length];

// Arabayı (dünya kutusu b) sanat tuvaline çiz; 0/90/180 derecede pixel pixel birebir
function blitCar(g, b, name, variant = 'base') {
  const spr = spriteCanvas(name, variant), sw = spr.width, sh = spr.height;
  const x = Math.round(b.x / PX), y = Math.round(b.y / PX);
  g.imageSmoothingEnabled = false;
  g.save(); g.globalAlpha = 0.35; g.translate(x + 2, y + 3); g.rotate(b.a); g.drawImage(spriteCanvas(name, 'shadow'), -Math.floor(sw / 2), -Math.floor(sh / 2)); g.restore();
  g.save(); g.translate(x, y); g.rotate(b.a); g.drawImage(spr, -Math.floor(sw / 2), -Math.floor(sh / 2)); g.restore();
}

// ---------- sabit sahne
function paintGround(R) {
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
    const n = hash(x, y), m = hash(x >> 3, y >> 3, 7);
    let c = C.asphalt[0];
    if (n < 0.10) c = C.asphalt[1]; else if (n > 0.93) c = C.asphalt[2]; else if (m < 0.18 && ((x + y) & 1)) c = C.asphalt[3];
    R.put(x, y, c);
  }
  const r = rng(R.w * 7 + R.h);
  for (let k = 0; k < 7; k++) { // yağ lekeleri (dama deseniyle)
    const cx = r() * R.w, cy = r() * R.h, rx = 6 + r() * 10, ry = 4 + r() * 7;
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const px = Math.round(cx + x), py = Math.round(cy + y);
      if ((x / rx) ** 2 + (y / ry) ** 2 < 1 && ((px + py) & 1)) R.put(px, py, C.oil);
    }
  }
  for (let k = 0; k < 9; k++) { // çatlaklar
    let x = r() * R.w, y = r() * R.h, a = r() * 6.28;
    for (let i = 0, n = 10 + r() * 26; i < n; i++) { R.put(Math.round(x), Math.round(y), C.crack); a += (r() - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a); }
  }
}

function paintLines(R, b) {
  const t = 1.8; // çizgi yarı kalınlığı (dünya birimi)
  R.obb(b, (lx, ly, x, y) => {
    const onSide = Math.abs(Math.abs(lx) - b.w / 2) <= t && ly >= -b.h / 2 - t && ly <= b.h / 2;
    const onTop = Math.abs(ly + b.h / 2) <= t && Math.abs(lx) <= b.w / 2 + t;
    if (!onSide && !onTop) return null;
    return hash(x, y, 3) < 0.12 ? C.lineWorn : C.line;
  }, t);
}

function paintSidewalk(R, o) {
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 3) return C.curb; if (e < 5) return C.curbShade;
    const gx = ((lx + o.w / 2) % 32 + 32) % 32, gy = ((ly + o.h / 2) % 32 + 32) % 32;
    if (gx < 1.4 || gy < 1.4) return C.grout;
    if (gx < 3 || gy < 3) return C.walkLight;
    return hash(x, y, 5) < 0.06 ? C.grout : C.walk;
  });
}

function paintPlanter(R, o) {
  R.obb(o, (lx, ly, x, y) => {
    const ex = o.w / 2 - Math.abs(lx), ey = o.h / 2 - Math.abs(ly), e = Math.min(ex, ey);
    if (e < 1.4) return C.wallOut;
    if (e < 7) return (ex <= ey ? lx < 0 : ly < 0) ? C.potHi : C.potLo;
    const n = hash(x, y, 11);
    if (n < 0.012) return C.flower[Math.floor(hash(x, y, 12) * 3)];
    if (n < 0.08) return C.grassDot;
    return C.grass[(x * 3 + y * 5 + Math.floor(n * 9)) % 3];
  });
  const r = rng(Math.round(o.x * 7 + o.y * 13)), n = Math.max(2, Math.round(o.w * o.h / 2600));
  const ca = Math.cos(o.a), sa = Math.sin(o.a);
  for (let i = 0; i < n; i++) { // çalılar
    const lx = -o.w / 2 + 16 + r() * (o.w - 32), ly = -o.h / 2 + 16 + r() * (o.h - 32);
    const cx = o.x + lx * ca - ly * sa, cy = o.y + lx * sa + ly * ca, rad = 10 + r() * 9;
    R.disc(cx + 2, cy + 3, rad, () => C.bushShadow);
    R.disc(cx, cy, rad, (d, dx, dy, x, y) => {
      if (d > rad - PX * 1.1) return C.bushOut;
      const l = (-dx - dy) / rad;
      if (l > 0.75 && d < rad * 0.6) return C.bushHi;
      if (l > 0.25) return hash(x, y, 13) < 0.3 ? C.bushHi : C.bushMid;
      return hash(x, y, 14) < 0.2 ? C.bushMid : C.bush;
    });
  }
}

function paintWall(R, o) {
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return C.wallOut;
    if (e < 8) return Math.floor((x + y) / 4) % 2 ? C.hazY : C.hazK;
    if (e < 9.5) return C.wallOut;
    if (e < 12) return ly < 0 || lx < 0 ? C.wallHi : C.wallLo;
    const n = hash(x, y, 21); return n < 0.07 ? C.wallLo : n > 0.95 ? C.wallHi : C.wall;
  });
}

function paintCone(R, o) {
  R.disc(o.x + 2, o.y + 3, o.r, () => C.coneShadow);
  R.disc(o.x, o.y, o.r, (d, dx, dy) => {
    if (d > o.r - PX) return C.coneOut;
    if (d < 2.2) return C.coneDark;
    if (d > o.r * 0.42 && d < o.r * 0.68) return C.coneWhite;
    return dx + dy < -o.r * 0.3 ? C.coneLit : C.cone;
  });
}

const artCache = new Map();
export function levelArt(level) {
  const key = level.id + (atlasReady ? ':s' : ':n'); if (artCache.has(key)) return artCache.get(key);
  const W = Math.round(level.w / PX), H = Math.round(level.h / PX);
  const R = new Raster(W, H);
  paintGround(R);
  for (const l of level.lines) paintLines(R, l);
  for (const o of level.obstacles) if (o.type === 'sidewalk') paintSidewalk(R, o);
  for (const o of level.obstacles) if (o.type === 'planter') paintPlanter(R, o);
  for (const o of level.obstacles) if (o.type === 'wall') paintWall(R, o);
  for (const o of level.obstacles) if (o.type === 'cone') paintCone(R, o);
  for (let x = 0; x < W; x++) { R.put(x, 0, C.border); R.put(x, H - 1, C.border); }
  for (let y = 0; y < H; y++) { R.put(0, y, C.border); R.put(W - 1, y, C.border); }
  const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
  const g = bg.getContext('2d'); g.putImageData(R.img, 0, 0);
  if (atlasReady) for (const o of level.obstacles) if (o.type === 'car') blitCar(g, o, parkedName(o));
  const world = document.createElement('canvas'); world.width = W; world.height = H;
  const art = { bg, W, H, spot: spotArt(level.spot), world, g: world.getContext('2d') };
  artCache.set(key, art); return art;
}

// Hedef alan: iç pikseller (yerel koordinatlarıyla), kenar pikselleri, yön oku ve P harfi
const P_GLYPH = ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'];
function spotArt(s) {
  const fill = [], edge = [], arrow = [];
  const cs = corners(s), xs = cs.map(c => c[0] / PX), ys = cs.map(c => c[1] / PX);
  const inside = (x, y) => { const [lx, ly] = toLocal(s, (x + 0.5) * PX, (y + 0.5) * PX); return Math.abs(lx) <= s.w / 2 && Math.abs(ly) <= s.h / 2 ? [lx, ly] : null; };
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
    const p = inside(x, y); if (!p) continue;
    const [lx, ly] = p;
    if (!inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1)) { edge.push([x, y, lx, ly]); continue; }
    fill.push([x, y, lx, ly]);
    if (s.dir === 'forward' || s.dir === 'reverse') {
      const fy = s.dir === 'reverse' ? -ly : ly, top = -s.h / 2 + 10;
      if (fy >= top && fy <= top + 16 && Math.abs(lx) <= (fy - top) * 0.75) arrow.push([x, y]);
    }
  }
  const cx = Math.round(s.x / PX), cy = Math.round(s.y / PX), glyph = [];
  P_GLYPH.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') glyph.push([cx - 5 + i * 2, cy - 7 + j * 2]); }));
  return { fill, edge, arrow, glyph };
}

// ---------- kare çizimi
export function drawScene(ctx, level, state, view, t) {
  const art = levelArt(level), g = art.g, s = art.spot, sp = level.spot;
  g.imageSmoothingEnabled = false;
  g.drawImage(art.bg, 0, 0);
  // hedef alan: adım adım (yumuşak değil) nabız
  g.fillStyle = C.target; g.globalAlpha = Math.round((0.28 + 0.1 * Math.sin(t * 4) + state.parkProgress * 0.3) * 10) / 10;
  for (const [x, y] of s.fill) g.fillRect(x, y, 1, 1);
  g.globalAlpha = 0.85; g.fillStyle = '#ffffff';
  for (const [x, y] of s.arrow) g.fillRect(x, y, 1, 1);
  for (const [x, y] of s.glyph) g.fillRect(x, y, 2, 2);
  g.globalAlpha = 1;
  const off = Math.floor(t * 8);
  for (const [x, y, lx, ly] of s.edge) { g.fillStyle = (Math.floor((lx + ly) / (PX * 3)) + off) & 1 ? C.target : C.targetLine; g.fillRect(x, y, 1, 1); }
  if (state.parkProgress > 0) {
    g.fillStyle = '#ffffff';
    const lim = -sp.w / 2 + 6 + (sp.w - 12) * state.parkProgress;
    for (const [x, y, lx, ly] of s.fill) if (ly > sp.h / 2 - 12 && ly < sp.h / 2 - 5 && lx > -sp.w / 2 + 6 && lx < lim) g.fillRect(x, y, 1, 1);
  }
  // lastik izleri
  g.fillStyle = 'rgba(20,20,22,0.5)';
  for (const m of state.skids) g.fillRect(Math.round(m.x / PX), Math.round(m.y / PX), 1, 1);
  // geri vites yörünge çizgileri (geri görüş kamerası gibi): sonu çarpışmaysa sarı → kırmızı
  if (state.guide) drawGuide(g, state.guide, t);
  // oyuncu
  const c = state.car, b = carBox(c);
  if (atlasReady) blitCar(g, b, 'player', state.flash > 0 ? 'hurt' : state.braking ? 'brake' : c.v < -1 ? 'reverse' : 'base');
  else { g.save(); g.translate(Math.round(b.x / PX), Math.round(b.y / PX)); g.rotate(b.a); g.fillStyle = '#e63946'; g.fillRect(-16, -32, 32, 64); g.restore(); }
  // park sensörü çubukları
  if (state.sensor) drawSensor(g, c, state.sensor, t);
  // kıvılcımlar
  for (const p of state.sparks) { g.fillStyle = p.life > 0.6 ? '#fff6b0' : p.life > 0.3 ? '#ffb02e' : '#d9541e'; g.fillRect(Math.round(p.x / PX), Math.round(p.y / PX), 2, 2); }
  // ekrana: yumuşatmasız büyüt (sanat pikseli < 1,5 cihaz pikseliyse yumuşat, titreşmesin)
  const k = view.scale * PX, dpr = view.dpr || 1;
  ctx.imageSmoothingEnabled = k * dpr < 1.5;
  ctx.drawImage(art.world, Math.round(view.ox * dpr) / dpr, Math.round(view.oy * dpr) / dpr, art.W * k, art.H * k);
}

// Menü arka planı: bir otopark bölümünün pixel sahnesi, karartılmış ve yavaşça kayan
export function drawMenuBg(ctx, level, W, H, t, dpr = 1) {
  const art = levelArt(level);
  const k = Math.max(1, Math.round(Math.max(W / art.W, H / art.H) * dpr)) / dpr;
  const dw = art.W * k, dh = art.H * k, ox = (W - dw) / 2, travel = Math.max(0, dh - H);
  const oy = travel ? -(travel / 2) * (1 - Math.cos(t * 0.08)) : (H - dh) / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art.bg, Math.round(ox * dpr) / dpr, Math.round(oy * dpr) / dpr, dw, dh);
  ctx.fillStyle = 'rgba(12,16,22,0.72)'; ctx.fillRect(0, 0, W, H);
}

// Ekran kenarındaki hedef oku (pixel bitmap, koyu dış çizgili)
const ARROW = ['#......', '###....', '#####..', '#######', '#####..', '###....', '#......'];
let arrowCanvas = null;
export function pixelArrow() {
  if (arrowCanvas) return arrowCanvas;
  const c = document.createElement('canvas'); c.width = 9; c.height = 9; const g = c.getContext('2d');
  const each = f => ARROW.forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && f(i + 1, j + 1)));
  g.fillStyle = '#0d3b20'; each((x, y) => g.fillRect(x - 1, y - 1, 3, 3));
  g.fillStyle = '#5cf08f'; each((x, y) => g.fillRect(x, y, 1, 1));
  return (arrowCanvas = c);
}

const SENS_COL = ['', '#5cf08f', '#ffd34d', '#ff4d5a'];
function drawSensor(g, c, sens, t) {
  const x = Math.round(c.x / PX), y = Math.round(c.y / PX), half = 33, w = 28;
  g.save(); g.translate(x, y); g.rotate(c.a);
  for (const [side, L] of [[-1, sens.frontL], [1, sens.rearL]]) {
    if (!L || (L === 3 && Math.floor(t * 10) % 2)) continue;
    g.fillStyle = SENS_COL[L];
    for (let k = 0; k < L; k++) {
      const bw = Math.round(w * (1 - k * 0.2)), off = half + 3 + k * 4;
      g.fillRect(-Math.floor(bw / 2), side < 0 ? -off - 2 : off, bw, 2);
    }
  }
  g.restore();
}
function drawGuide(g, p, t) {
  const n = p.left.length;
  for (const arr of [p.left, p.right]) arr.forEach(([wx, wy], i) => {
    const fromEnd = n - 1 - i;
    g.fillStyle = p.hit && fromEnd < 4 ? '#ff4d5a' : p.hit && fromEnd < 9 ? '#ffd34d' : '#5cf08f';
    g.globalAlpha = 1 - (i / Math.max(n, 1)) * 0.45;
    g.fillRect(Math.round(wx / PX) - 1, Math.round(wy / PX) - 1, 2, 2);
  });
  // enine mesafe çizgileri (her ~36 birimde)
  for (let i = 5; i < n; i += 6) {
    const [ax, ay] = p.left[i], [bx, by] = p.right[i], steps = 10;
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.6;
    for (let k = 0; k <= steps; k++) g.fillRect(Math.round((ax + (bx - ax) * k / steps) / PX), Math.round((ay + (by - ay) * k / steps) / PX), 1, 1);
  }
  g.globalAlpha = 1;
}

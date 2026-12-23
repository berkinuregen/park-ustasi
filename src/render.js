// Pixel art çizim. Dünya düşük çözünürlüklü bir tuvale çizilir (1 sanat pikseli = PX dünya birimi),
// sonra ekrana yumuşatmasız büyütülür. Sabit sahne (zemin, çizgiler, engeller, park etmiş arabalar)
// bölüm başına bir kez pixel pixel üretilir; her karede yalnızca hedef, oyuncu ve efektler çizilir.
// Araç görselleri: MinZinn "Pixel Vehicles" (CC BY 4.0).
import SPR from './sprites.json';
import atlasUrl from './assets/cars.png';
import { toLocal, corners } from './geom.js';
import { carBox } from './car.js';
import { moverPose } from './gen.js';
import PROPS from './props.json';
import propsUrl from './assets/props.png';
import { makeTerrain, WALK } from './terrain.js';
import { equipped } from './shop.js';
import { loadLook, colorOf, recolor, melocarCanvas, glowColor, carById, GOLD } from './garage.js';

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
  mix(x, y, hex, f) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !hex) return;
    let c = this.cache.get(hex); if (!c) this.cache.set(hex, (c = rgb(hex)));
    const i = (y * this.w + x) * 4, d = this.d; d[i] += (c[0] - d[i]) * f; d[i + 1] += (c[1] - d[i + 1]) * f; d[i + 2] += (c[2] - d[i + 2]) * f;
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
const propAtlas = new Image(); let toLoad = 2;
atlas.onload = propAtlas.onload = () => { if (--toLoad === 0) { atlasReady = true; readyCbs.splice(0).forEach(f => f()); } };
propAtlas.src = propsUrl;
atlas.src = atlasUrl; // Vite içerik hash'li ad verir: atlas değişince eski önbellek kullanılmaz
export const onArtReady = f => (atlasReady ? f() : readyCbs.push(f));
const PARKED = Object.keys(SPR).filter(k => k !== 'player' && !k.startsWith('p_'));
const T = makeTerrain(hash);
const propCache = new Map();
function propCanvas(name, shadow) {
  const key = name + shadow; if (propCache.has(key)) return propCache.get(key);
  const [x, y, w, h] = PROPS[name], c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(propAtlas, x, y, w, h, 0, 0, w, h);
  if (shadow) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
  propCache.set(key, c); return c;
}
function blitProp(g, o) {
  const s = propCanvas(o.name, false), sh = propCanvas(o.name, true), x = Math.round(o.x / PX), y = Math.round(o.y / PX), up = o.high ? 9 : 3;
  g.imageSmoothingEnabled = false;
  for (const [im, dx, dy, al] of [[sh, up, up + 1, 0.33], [s, 0, 0, 1]]) { g.save(); g.globalAlpha = al; g.translate(x + dx, y + dy); g.rotate(o.a); g.drawImage(im, -Math.floor(s.width / 2), -Math.floor(s.height / 2)); g.restore(); }
}
const spriteCache = new Map();
let look = loadLook();
// mağazadan takılan ışık ve lastik izi
let fx = { glow: equipped('glow'), trail: equipped('trail') };
export function refreshFx() { fx = { glow: equipped('glow'), trail: equipped('trail') }; }
export const playerFx = () => fx;
// Garajda seçim değişince oyuncu sprite'larını yeniden üret
export function setPlayerLook(l) { look = { ...l }; for (const k of [...spriteCache.keys()]) if (k.startsWith('player:')) spriteCache.delete(k); }
export const playerLook = () => look;
export const carThumb = (id, color) => (atlasReady ? spriteCanvas(`car:${id}:${color}`).toDataURL() : '');
// Garaj önizlemesi: oyuncu arabasını tuvale tam sayı ölçekle, ortalı ve hafif gölgeli çiz
export function drawPlayerPreview(cv, id = look.model, color = look.color) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
  if (!atlasReady) return;
  const nm = `car:${id}:${color}`, def = carById(id);
  const spr = spriteCanvas(nm), sc = Math.max(1, Math.floor(Math.min(cv.width / (spr.height + 10), cv.height / (spr.width + 10))));
  g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(Math.PI / 2);
  if (def.melo || fx.glow) { const gl = spriteCanvas(nm, fx.glow ? 'glow' + fx.glow.colors[0] : 'glow'); g.globalAlpha = 0.9; g.drawImage(gl, -gl.width * sc / 2, -gl.height * sc / 2, gl.width * sc, gl.height * sc); g.globalAlpha = 1; }
  g.globalAlpha = 0.35; g.drawImage(spriteCanvas(nm, 'shadow'), -spr.width * sc / 2 + 2 * sc, -spr.height * sc / 2 - 3 * sc, spr.width * sc, spr.height * sc); g.globalAlpha = 1;
  g.drawImage(spr, -spr.width * sc / 2, -spr.height * sc / 2, spr.width * sc, spr.height * sc); g.restore();
}
function spriteCanvas(name, variant = 'base') {
  const key = name + ':' + variant; if (spriteCache.has(key)) return spriteCache.get(key);
  const c = document.createElement('canvas'); let g, sw, sh;
  // 'player' → seçili araba; 'car:<id>:<renk>' → önizleme için herhangi bir araba
  let carDef = null, colId = look.color;
  if (name === 'player') carDef = carById(look.model);
  else if (name.startsWith('car:')) { const [, id, col] = name.split(':'); carDef = carById(id); colId = col; }
  if (carDef?.melo) {
    const m = melocarCanvas(carDef.gold ? GOLD : colorOf(colId)); sw = c.width = m.width; sh = c.height = m.height; g = c.getContext('2d'); g.drawImage(m, 0, 0);
  } else {
    let key2 = carDef ? carDef.sprite : name;
    const r0 = SPR[key2]; if (!r0 || r0[1] + r0[3] > atlas.naturalHeight || r0[0] + r0[2] > atlas.naturalWidth) key2 = 'player'; // eski/eksik atlas: görünmez araba yerine Spor
    const [sx, sy] = SPR[key2]; [sw, sh] = SPR[key2].slice(2); c.width = sw; c.height = sh; g = c.getContext('2d');
    g.drawImage(atlas, sx, sy, sw, sh, 0, 0, sw, sh);
    if (carDef?.paint) recolor(g, sw, sh, colorOf(colId));
  }
  if (variant.startsWith('glow')) { // neon alt ışık: arabanın çevresinde 3 piksellik, dama desenli hale
    const src = g.getImageData(0, 0, sw, sh).data, P2 = 4, W2 = sw + P2 * 2, H2 = sh + P2 * 2, o = document.createElement('canvas'); o.width = W2; o.height = H2;
    const og = o.getContext('2d'), im = og.createImageData(W2, H2), col = (variant[4] === '#' ? variant.slice(4) : glowColor(carById(name === 'player' ? look.model : name.split(':')[1]).gold ? GOLD : colorOf(name === 'player' ? look.color : name.split(':')[2]))).match(/\w\w/g).map(h => parseInt(h, 16));
    const solid = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && src[(y * sw + x) * 4 + 3] > 0;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      let dmin = 9; for (let dy = -P2; dy <= P2; dy++) for (let dx = -P2; dx <= P2; dx++) if (solid(x - P2 + dx, y - P2 + dy)) dmin = Math.min(dmin, Math.max(Math.abs(dx), Math.abs(dy)));
      if (dmin > P2) continue;
      const a = dmin <= 1 ? 1 : dmin === 2 ? 0.75 : dmin === 3 ? ((x + y) & 1 ? 0.45 : 0) : ((x + y) % 3 === 0 ? 0.3 : 0);
      const i = (y * W2 + x) * 4; im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = a * 255;
    }
    og.putImageData(im, 0, 0); spriteCache.set(key, o); return o;
  }
  if (variant === 'shadow') { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, sw, sh); }
  if (variant === 'ghost') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(160,220,255,0.55)'; g.fillRect(0, 0, sw, sh); }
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
    const [wk, wl, gr, cu, cs] = R.walk ?? [C.walk, C.walkLight, C.grout, C.curb, C.curbShade];
    if (e < 3) return cu; if (e < 5) return cs;
    const gx = ((lx + o.w / 2) % 32 + 32) % 32, gy = ((ly + o.h / 2) % 32 + 32) % 32;
    if (gx < 1.4 || gy < 1.4) return gr;
    if (gx < 3 || gy < 3) return wl;
    return hash(x, y, 5) < 0.06 ? gr : wk;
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

// ---------- zemin malzemeleri, boya, binalar, süsler
const PAINT = { paint: ['#ece8dc', '#bdb9ae'], yellow: ['#e8c03a', '#b39532'] };
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110',
  T: '111010010010010', U: '101101101101111', V: '101101101101010', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '-': '000000111000000', ' ': '000000000000000',
};
// Pixel yazı: (cx, cy) ortalı, s sanat pikseli ölçek
function paintText(R, cx, cy, text, s, cols, wear = 0.1) {
  const t = text.toUpperCase().replace(/İ/g, 'I').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ş/g, 'S').replace(/Ç/g, 'C').replace(/Ğ/g, 'G');
  const W = t.length * 4 * s - s, x0 = Math.round(cx / PX - W / 2), y0 = Math.round(cy / PX - 2.5 * s);
  [...t].forEach((ch, i) => {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1')
      for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) { const x = x0 + i * 4 * s + c * s + a, y = y0 + r * s + b; R.put(x, y, hash(x, y, 31) < wear ? cols[1] : cols[0]); }
  });
}

function paintConcrete(R, x0 = 0, y0 = 0, x1 = R.w, y1 = R.h) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const n = hash(x, y, 2), m = hash(x >> 4, y >> 4, 9);
    let c = n < 0.08 ? '#74787e' : n > 0.94 ? '#8f9399' : m < 0.2 && ((x + y) & 1) ? '#7a7e84' : '#82868c';
    if ((Math.round(x * PX) % 96 < PX) || (Math.round(y * PX) % 96 < PX)) c = '#6c7076';
    R.put(x, y, c);
  }
}

function paintZone(R, z) {
  R.obb(z, (lx, ly, x, y) => {
    const n = hash(x, y, 17);
    if (z.mat === 'void') return n < 0.05 ? '#14171b' : '#0e1013';
    if (z.mat === 'concrete') return n < 0.08 ? '#8b8a85' : n > 0.93 ? '#a8a7a1' : (Math.abs(lx) > z.w / 2 - 2 || Math.abs(ly) > z.h / 2 - 2) ? '#77766f' : '#9a9993';
    if (z.mat === 'grass') return n < 0.1 ? C.grassDot : C.grass[(x * 3 + y * 5) % 3];
    return null;
  });
}

function paintLight(R, o) { // lamba ışık havuzu: dama desenli hafif aydınlatma
  R.disc(o.x, o.y, o.r, (d, dx, dy, x, y) => { const f = 1 - d / o.r; if (f > 0.15 && hash(x, y, 41) < f * 0.8 && ((x + y) & 1)) R.mix(x, y, '#f6e7b0', 0.16); return null; });
}

function paintLineSeg(R, p) {
  const cols = PAINT[p.color] ?? PAINT.paint, len = Math.hypot(p.x2 - p.x1, p.y2 - p.y1), ux = (p.x2 - p.x1) / len, uy = (p.y2 - p.y1) / len, hw = p.w / 2;
  const x0 = Math.floor((Math.min(p.x1, p.x2) - hw) / PX), x1 = Math.ceil((Math.max(p.x1, p.x2) + hw) / PX);
  const y0 = Math.floor((Math.min(p.y1, p.y2) - hw) / PX), y1 = Math.ceil((Math.max(p.y1, p.y2) + hw) / PX);
  for (let y = Math.max(0, y0); y <= Math.min(R.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(R.w - 1, x1); x++) {
    const wx = (x + 0.5) * PX - p.x1, wy = (y + 0.5) * PX - p.y1, t = wx * ux + wy * uy;
    if (t < 0 || t > len || Math.abs(wx * uy - wy * ux) > hw) continue;
    if (p.dash && t % (p.dash[0] + p.dash[1]) > p.dash[0]) continue;
    R.put(x, y, hash(x, y, 3) < 0.12 ? cols[1] : cols[0]);
  }
}
function paintArrow(R, p) {
  const len = p.len, hl = 24;
  R.obb({ x: p.x, y: p.y, w: 34, h: len, a: p.a }, (lx, ly, x, y) => {
    const fromTip = ly + len / 2;
    const on = fromTip < hl ? Math.abs(lx) <= (fromTip / hl) * 16 : Math.abs(lx) <= 4.5;
    return on ? (hash(x, y, 4) < 0.14 ? PAINT.paint[1] : PAINT.paint[0]) : null;
  });
}
function paintZebra(R, p) {
  R.obb(p, (lx, ly, x, y) => (Math.floor((lx + p.w / 2) / 13) % 2 === 0 ? (hash(x, y, 5) < 0.15 ? PAINT.paint[1] : PAINT.paint[0]) : null));
}
function paintHatch(R, p) {
  const cols = PAINT[p.color] ?? PAINT.yellow;
  R.obb(p, (lx, ly, x, y) => {
    const e = Math.min(p.w / 2 - Math.abs(lx), p.h / 2 - Math.abs(ly));
    if (e < 3) return cols[0];
    return (((lx + ly) % 18) + 18) % 18 < 5 ? (hash(x, y, 6) < 0.15 ? cols[1] : cols[0]) : null;
  });
}

// Gölge: kutunun sağ-altına kaydırılmış koyulaştırma (yüksek nesneler)
function shadowBox(R, o, off = 7, f = 0.38) { R.obb({ ...o, x: o.x + off, y: o.y + off * 1.2 }, (lx, ly, x, y) => { R.mix(x, y, '#000000', f); return null; }); }

const ROOF = {
  market: ['#b9bcc2', '#a8abb1', '#cfd2d7'], mall: ['#a3afbb', '#929eaa', '#bcc6d0'], office: ['#8f98a3', '#7f8893', '#a7afb8'], flat: ['#9a9da3', '#8a8d93', '#b0b3b8'],
  shop: ['#c9b48f', '#b8a37f', '#dcc9a6'], shop2: ['#a8b8a0', '#97a790', '#bccbb4'], brick: ['#6b5f57', '#5e534c', '#7f736a'], brick2: ['#7a6a5c', '#6c5d50', '#8e7d6e'],
  barn: ['#a83a2e', '#84291f', '#c4564a'], adobe: ['#d8a868', '#c09050', '#ecc388'], neon: ['#2a2745', '#201d38', '#3d3862'], neon2: ['#1f2f45', '#172438', '#2f4664'], neon3: ['#3a2140', '#2c1832', '#54305c'],
  house: ['#b5553c', '#94402c', '#c96a4f'], house2: ['#8e5a45', '#704434', '#a66d56'],
};
const SIGN = { market: '#c8372d', mall: '#2f6fd6', office: '#2c5aa0', shop: '#b5651d' };
function paintBuilding(R, o) {
  const [base, dark, light] = ROOF[o.style] ?? ROOF.flat, pitched = o.style.startsWith('house') || o.style === 'barn';
  shadowBox(R, o, 9, 0.42);
  R.obb(o, (lx, ly, x, y) => {
    const ex = o.w / 2 - Math.abs(lx), ey = o.h / 2 - Math.abs(ly), e = Math.min(ex, ey), n = hash(x, y, 51);
    if (e < 1.4) return '#2b2d31';
    if (pitched) { // kırma çatı: uzun eksende mahya, iki yan farklı ışıkta, kiremit sıraları
      const along = o.w >= o.h, d = along ? ly : lx, ridge = Math.abs(d) < 2;
      if (ridge) return '#5e2a1d';
      const row = Math.floor((along ? Math.abs(ly) : Math.abs(lx)) / 7);
      const tile = (along ? Math.floor((lx + row * 5) / 10) : Math.floor((ly + row * 5) / 10)) & 1;
      if ((along ? Math.abs(ly) : Math.abs(lx)) % 7 < 1.4) return dark;
      const lit = d < 0;
      return lit ? (tile ? light : base) : (tile ? base : dark);
    }
    if (e < 6) return ly < 0 || lx < 0 ? light : dark; // parapet
    if (e < 7.4) return dark;
    return n < 0.1 ? dark : n > 0.92 ? light : base; // çakıl dokulu düz çatı
  });
  if (!pitched) { // çatı üstü: her binaya farklı donanım (güneş paneli, çatı penceresi, su deposu, klima)
    const r = rng(Math.round(o.x * 13 + o.y * 7)), n = Math.max(1, Math.round((o.w * o.h) / 30000));
    const kind = o.sign ? 'ac' : ['ac', 'solar', 'sky', 'tank', 'solar', 'sky'][Math.floor(r() * 6)];
    const iw = o.w - 34, ih = o.h - 34;
    if (kind === 'solar' && iw > 50 && ih > 50) { // panel sıraları
      const cols = Math.max(1, Math.floor(iw / 56)), rows = Math.max(1, Math.floor(ih / 40));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        if (r() < 0.15) continue;
        const u = { x: o.x - iw / 2 + 28 + i * (iw / cols), y: o.y - ih / 2 + 20 + j * (ih / rows), w: 46, h: 28, a: 0 };
        shadowBox(R, u, 2, 0.3);
        R.obb(u, (lx, ly) => (Math.min(23 - Math.abs(lx), 14 - Math.abs(ly)) < 1.4 ? '#c7ccd2' : (Math.round(lx + 23) % 9 < 1.4 || Math.round(ly + 14) % 7 < 1.4) ? '#4a6f9e' : (lx + ly < -10 ? '#3a5a88' : '#2c4670')));
      }
    } else if (kind === 'sky' && iw > 40 && ih > 40) { // çatı pencereleri
      const cols = Math.max(1, Math.floor(iw / 70)), rows = Math.max(1, Math.floor(ih / 70));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const u = { x: o.x - iw / 2 + (i + 0.5) * (iw / cols), y: o.y - ih / 2 + (j + 0.5) * (ih / rows), w: 30, h: 30, a: 0 };
        R.obb(u, (lx, ly) => (Math.min(15 - Math.abs(lx), 15 - Math.abs(ly)) < 2.5 ? '#d9dde2' : (lx - ly > 4 && lx - ly < 9) ? '#e8f6ff' : '#8fc7e6'));
      }
    } else if (kind === 'tank') { // su deposu
      const tx = o.x + (r() - 0.5) * iw * 0.5, ty = o.y + (r() - 0.5) * ih * 0.5, tr = 16;
      R.disc(tx + 4, ty + 5, tr, (d, dx, dy, x, y) => { R.mix(x, y, '#000', 0.35); return null; });
      R.disc(tx, ty, tr, (d, dx, dy) => (d > tr - PX ? '#2b2d31' : d < 4 ? '#6b7078' : dx + dy < -5 ? '#d7dbe0' : '#aeb3b9'));
    }
    for (let i = 0; i < (kind === 'ac' ? n : Math.ceil(n / 2)); i++) {
      const u = { x: o.x - o.w / 2 + 30 + r() * (o.w - 60), y: o.y - o.h / 2 + 30 + r() * (o.h - 60), w: 26, h: 20, a: 0 };
      shadowBox(R, u, 3, 0.35);
      R.obb(u, (lx, ly, x, y) => (Math.min(u.w / 2 - Math.abs(lx), u.h / 2 - Math.abs(ly)) < 1.4 ? '#3a3d42' : Math.abs(lx) < 6 && Math.abs(ly) < 6 ? '#5d6168' : (Math.floor(ly / 2.7) & 1 ? '#c3c6cb' : '#aeb2b8')));
    }
  } else { // baca
    const ch = { x: o.x + o.w * 0.22, y: o.y - o.h * 0.18, w: 22, h: 22, a: 0 };
    shadowBox(R, ch, 4); R.obb(ch, (lx, ly) => (Math.min(11 - Math.abs(lx), 11 - Math.abs(ly)) < 1.4 ? '#2b2d31' : Math.min(11 - Math.abs(lx), 11 - Math.abs(ly)) < 4 ? '#9b6b52' : '#3b302b'));
  }
  if (o.awning) { // tente: alt kenarda kırmızı-beyaz çizgili
    const col = o.style === 'mall' ? ['#2f6fd6', '#eef2f7'] : ['#d23b31', '#f3eee4'];
    R.obb({ x: o.x, y: o.y + o.h / 2 - 9, w: o.w - 4, h: 18, a: 0 }, (lx, ly, x, y) => (ly > 7 ? '#2b2d31' : Math.floor((lx + o.w) / 12) & 1 ? col[0] : col[1]));
  }
  if (o.sign) { // tabela
    const s = o.sign.length > 4 ? 3 : 4, tw = (o.sign.length * 4 * s - s) * PX, th = 5 * s * PX;
    const vertical = o.h > o.w * 2, sx = o.x, sy = vertical ? o.y : o.y - (o.awning ? 6 : 0);
    if (vertical) {
      R.obb({ x: sx, y: sy, w: th + 16, h: o.sign.length * 6 * s * PX + 10, a: 0 }, (lx, ly, x, y) => (Math.min((th + 16) / 2 - Math.abs(lx), 999) < 1.4 ? '#2b2d31' : SIGN[o.style] ?? '#b5651d'));
      [...o.sign].forEach((ch, i) => paintText(R, sx, sy - ((o.sign.length - 1) / 2 - i) * 6 * s * PX, ch, s, ['#fff8e6', '#e9dcc0'], 0));
    } else {
      R.obb({ x: sx, y: sy, w: tw + 20, h: th + 14, a: 0 }, (lx, ly) => (Math.min((tw + 20) / 2 - Math.abs(lx), (th + 14) / 2 - Math.abs(ly)) < 1.4 ? '#2b2d31' : SIGN[o.style] ?? '#c8372d'));
      paintText(R, sx, sy, o.sign, s, ['#fff8e6', '#e9dcc0'], 0);
    }
  }
}

function paintGarden(R, o) {
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly)), n = hash(x, y, 61);
    if (e < 3) return ((x + y) % 3 === 0) ? '#8a8378' : '#f3efe6'; // beyaz çit
    if (e < 4.4) return '#5d574e';
    if (n < 0.015) return C.flower[Math.floor(hash(x, y, 62) * 3)];
    if (n < 0.09) return C.grassDot;
    return C.grass[(x * 3 + y * 5 + Math.floor(n * 9)) % 3];
  });
}
function paintHedge(R, o) {
  shadowBox(R, o, 4, 0.35);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly)), n = hash(x >> 1, y >> 1, 63);
    if (e < 1.4) return C.bushOut;
    if (e < 3 && (ly < 0 || lx < 0)) return C.bushHi;
    return n < 0.25 ? C.bushHi : n < 0.6 ? C.bushMid : C.bush;
  });
}
function paintWallStyled(R, o) {
  if (!o.style || o.style === 'hazard') return paintWall(R, o);
  shadowBox(R, o, 5, 0.35);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly)), n = hash(x, y, 71);
    if (e < 1.4) return '#2b2d31';
    if (o.style === 'brick') { const row = Math.floor((ly + o.h) / 6), off = row & 1 ? 6 : 0; if (((ly + o.h) % 6) < 1.4 || ((lx + o.w + off) % 12) < 1.4) return '#8e8578'; return n < 0.2 ? '#93432f' : '#a94e37'; }
    if (o.style === 'plain') return e < 3 ? '#f1ece0' : n < 0.1 ? '#cfc8b9' : '#ddd6c8';
    return e < 4 && (ly < 0 || lx < 0) ? '#b3b7bc' : n < 0.08 ? '#8c9096' : '#9da1a7'; // beton
  });
}
function paintPillar(R, o) {
  shadowBox(R, o, 5, 0.4);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return '#26282c';
    if (e < 6) return Math.floor((x + y) / 3) % 2 ? C.hazY : C.hazK;
    return lx + ly < -6 ? '#c3c6cb' : '#a3a7ad';
  });
}
function paintBin(R, o) {
  shadowBox(R, o, 4, 0.38);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return '#17231b';
    if (Math.abs(ly) < 1.2) return '#1d3324';
    if (e < 3.5) return lx < 0 || ly < 0 ? '#4f9a69' : '#24533a';
    return Math.floor(lx / 4) & 1 ? '#2f6b45' : '#357a4e';
  });
}
function paintBooth(R, o) {
  shadowBox(R, o, 6, 0.4);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return '#2b2d31'; if (e < 5) return '#2f6fd6'; if (e < 8) return '#9fd3ee';
    return hash(x, y, 81) < 0.1 ? '#d6d6cf' : '#ecece6';
  });
}
function paintShelter(R, o) {
  shadowBox(R, o, 6, 0.3);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return '#2b2d31'; if (e < 4) return '#6b7078';
    return (((lx - ly) % 22) + 22) % 22 < 3 ? '#d7efff' : '#8fc7e6';
  });
}
function paintRound(R, o) {
  const pal = { bollard: ['#3a2c08', '#f0be28', '#fff0a8'], lamp: ['#22252a', '#6b7078', '#e9edf1'], hydrant: ['#4a0f0c', '#d8342c', '#ff8a7e'] }[o.type] ?? ['#222', '#888', '#ddd'];
  R.disc(o.x + 2, o.y + 3, o.r, () => '#1f2226');
  R.disc(o.x, o.y, o.r, (d, dx, dy) => (d > o.r - PX ? pal[0] : d < o.r * 0.45 && o.type !== 'bollard' ? pal[2] : dx + dy < -o.r * 0.4 ? pal[2] : pal[1]));
}
function paintTree(R, o) {
  R.disc(o.x + 6, o.y + 8, o.r, (d, dx, dy, x, y) => { R.mix(x, y, '#000000', 0.35); return null; });
  R.disc(o.x, o.y, o.r, (d, dx, dy, x, y) => {
    if (d > o.r - PX * 1.1) return '#1f4a1c';
    const l = (-dx - dy) / o.r, n = hash(x >> 1, y >> 1, 91);
    if (l > 0.55 && n < 0.6) return '#9ad66a';
    if (l > 0.1) return n < 0.35 ? '#7cc155' : '#5aa043';
    if (l < -0.5) return n < 0.4 ? '#2f6a28' : '#3a7a30';
    return n < 0.3 ? '#4a8f3a' : '#3f7d2f';
  });
}
function paintCart(R, o) {
  R.obb({ x: o.x, y: o.y, w: 16, h: 22, a: o.a }, (lx, ly, x, y) => {
    const e = Math.min(8 - Math.abs(lx), 11 - Math.abs(ly));
    if (ly < -9) return '#c8372d';
    return e < 1.5 ? '#8d939a' : (Math.round(lx + 8) % 4 < 1.4 || Math.round(ly + 11) % 4 < 1.4) ? '#b8bec4' : null;
  });
}
function paintBarrier(R, o) {
  const ux = Math.sin(o.a), uy = -Math.cos(o.a);
  for (let t = 0; t <= o.len; t += PX * 0.7) for (const off of [-1.2, 1.2]) {
    const x = Math.round((o.x + ux * t - uy * off) / PX), y = Math.round((o.y + uy * t + ux * off) / PX);
    R.put(x, y, Math.floor(t / 10) & 1 ? '#d23b31' : '#f3eee4');
  }
  R.disc(o.x, o.y, 5, () => '#2b2d31');
}

// ---------- yayalar: kaldırımlarda gidip gelen pixel insanlar (süs; çarpışma yok, kaldırımlar zaten engel)
const SKIN = ['#f1c7a0', '#d9a273', '#a86b45', '#6e4630'], HAIR = ['#2b1d14', '#5a3a1f', '#c9a14a', '#1a1a1a', '#8c3b2b', '#d8d2c4'];
const SHIRT = ['#e5484d', '#2f6fd6', '#38c172', '#ffd34d', '#c56bff', '#ff8a3d', '#f2ecdc', '#2c323a', '#ff4fa3', '#33c3d6'];
function makeWalkers(level) {
  const out = [], r = rng(level.id * 7 + 3 + (typeof level.id === 'string' ? level.id.length : 0));
  for (const o of level.obstacles) {
    if (o.type !== 'sidewalk') continue;
    const vert = o.h > o.w, len = (vert ? o.h : o.w) - 30, wid = vert ? o.w : o.h, n = Math.min(4, Math.floor(len / 200));
    for (let i = 0; i < n; i++) out.push({
      x0: vert ? o.x : o.x - len / 2, y0: vert ? o.y - len / 2 : o.y, vert, len,
      off: (r() - 0.5) * Math.max(0, wid - 22), speed: 14 + r() * 16, phase: r() * len * 2,
      skin: SKIN[Math.floor(r() * SKIN.length)], hair: HAIR[Math.floor(r() * HAIR.length)], shirt: SHIRT[Math.floor(r() * SHIRT.length)], bag: r() < 0.25,
    });
    if (out.length > 28) break;
  }
  return out;
}
function drawWalkers(g, ws, t) {
  for (const w of ws) {
    const s = (w.phase + w.speed * t) % (w.len * 2), fwd = s < w.len, u = fwd ? s : w.len * 2 - s, dir = fwd ? 1 : -1;
    const wx = w.vert ? w.x0 + w.off : w.x0 + u, wy = w.vert ? w.y0 + u : w.y0 + w.off;
    const x = Math.round(wx / PX), y = Math.round(wy / PX), step = Math.floor(t * w.speed / 6) & 1;
    // yön: ax ilerleme ekseni, px dik eksen (sanat pikseli)
    const R = (a, b, c, d2, col) => { g.fillStyle = col; if (w.vert) g.fillRect(x + b, y + a * dir, d2, c); else g.fillRect(x + a * dir, y + b, c, d2); };
    // gerçek oran: araba 33 piksel ≈ 1,8 m → omuz ~8, baş ~4 piksel
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x - 3, y - 2, 10, 9);
    R(step ? 3 : -4, -3, 2, 2, '#15181c'); R(step ? -4 : 3, 1, 2, 2, '#15181c');          // ayaklar: adım adım
    R(step ? 2 : -3, -3, 2, 2, '#3a414a'); R(step ? -3 : 2, 1, 2, 2, '#3a414a');
    if (w.bag) R(-2, 4, 4, 3, '#8a5a2b');
    R(-3, -5, 6, 10, '#15181c'); R(-2, -4, 4, 8, w.shirt);                                   // omuzlar (koyu kenarlı)
    R(-2, -4, 1, 8, 'rgba(255,255,255,0.25)');
    R(-3, -3, 6, 6, '#15181c'); R(-2, -2, 4, 4, w.skin); R(-2, -2, 3, 4, w.hair);            // baş: saç arkada, yüz önde
  }
}


function paintPump(R, o) { // pompa adası: beton bordür, sarı-siyah uçlar, iki kırmızı pompa
  shadowBox(R, o, 4, 0.35);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return '#26282c';
    if (o.h / 2 - Math.abs(ly) < 12) return Math.floor((x + y) / 3) % 2 ? C.hazY : C.hazK;
    if (Math.abs(Math.abs(ly) - 30) < 13 && Math.abs(lx) < 10) { const ee = Math.min(10 - Math.abs(lx), 13 - Math.abs(Math.abs(ly) - 30)); return ee < 1.4 ? '#4a0f0c' : ee < 3 ? '#ff6a5e' : Math.abs(ly) - 30 < -6 && Math.abs(lx) < 6 ? '#1d2530' : '#d8342c'; }
    if (Math.abs(lx) < 2 && Math.abs(ly) < 17) return '#1a1a1a'; // hortum
    return e < 3.5 ? '#cfd2d6' : hash(x, y, 91) < 0.1 ? '#a8acb2' : '#b8bcc2';
  });
}
const TRUCK = [['#e9e6dd', '#c9c5b9', '#2f6fd6'], ['#e9e6dd', '#c9c5b9', '#c8372d'], ['#d4dbe2', '#aeb8c2', '#e8a530'], ['#3c4a5a', '#2c3743', '#e9e6dd']];
function paintTruck(R, o) { // kamyon: uzun dorse (kaburgalı) + önde kabin
  shadowBox(R, o, 8, 0.45);
  const [body, rib, cab] = TRUCK[o.hue ?? 0];
  R.obb(o, (lx, ly, x, y) => {
    const ex = o.w / 2 - Math.abs(lx), ey = o.h / 2 - Math.abs(ly), e = Math.min(ex, ey), front = -ly > o.h / 2 - 40;
    if (e < 1.4) return '#1d2025';
    if (front) {
      const f = o.h / 2 + ly; // kabin önü 0
      if (Math.abs(-ly - (o.h / 2 - 41)) < 2) return '#1d2025';
      if (f < 12 && ex > 5) return f < 4 ? '#2a2f36' : '#7fb3d6'; // ön cam
      if (ex < 4) return '#1d2025';
      return f > 30 ? cab : ly < 0 && lx < 0 ? shade(cab, 0.25) : cab;
    }
    if (Math.abs(ly - o.h / 2 + 4) < 2) return '#f0be28';
    return (Math.floor((ly + o.h) / 9) & 1) && ex > 3 ? rib : ex < 3 ? rib : body;
  });
}
function paintPallet(R, o) { // palet üstünde koliler
  shadowBox(R, o, 5, 0.38);
  R.obb(o, (lx, ly, x, y) => {
    const e = Math.min(o.w / 2 - Math.abs(lx), o.h / 2 - Math.abs(ly));
    if (e < 1.4) return '#3b2a17';
    if (e < 4) return Math.floor(ly / 6) & 1 ? '#a87b47' : '#8a6236';
    const bx = Math.abs(lx) < 1.2 || Math.abs(ly) < 1.2;
    return bx ? '#7a5a34' : hash(x, y, 33) < 0.08 ? '#b48a57' : lx < 0 === ly < 0 ? '#c99d63' : '#d8ae73';
  });
}
function shade(hex, f) { const [r, g, b] = rgb(hex); const k = v => Math.round(v * (1 - f)).toString(16).padStart(2, '0'); return '#' + k(r) + k(g) + k(b); }
// hava: yağmurda zemin koyulaşır + su birikintisi; karda zemine kar serpilir, çatılar beyazlar
function paintWeatherGround(R, level) {
  const r = rng(level.id * 91 + 7), voids = (level.paint ?? []).filter(z => z.type === 'zone' && z.mat === 'void');
  if (level.weather === 'rain') {
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) R.mix(x, y, '#15202c', 0.22);
    for (let k = 0; k < 14; k++) {
      const cx = r() * R.w, cy = r() * R.h, rx = 8 + r() * 16, ry = 4 + r() * 8;
      if (voids.some(z => Math.abs(cx * PX - z.x) < z.w / 2 + rx * PX && Math.abs(cy * PX - z.y) < z.h / 2 + ry * PX)) continue;
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const q = (x / rx) ** 2 + (y / ry) ** 2; if (q < 1) R.mix(Math.round(cx + x), Math.round(cy + y), q > 0.7 ? '#6d86a3' : '#3d5470', 0.5); }
    }
  }
  if (level.weather === 'snow') for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const n = hash(x, y, 404); R.mix(x, y, n < 0.08 ? '#c9d2dc' : n > 0.96 ? '#ffffff' : '#e4eaf0', level.theme === 'snow' ? 0.22 : 0.62); }
}
function paintWeatherTop(R, level) {
  if (level.weather !== 'snow') return;
  for (const o of level.obstacles) if (o.type === 'building' || o.type === 'container' || o.type === 'wall' || o.type === 'booth' || o.type === 'shelter' || o.type === 'pump')
    R.obb(o, (lx, ly, x, y) => { R.mix(x, y, '#f4f7fb', hash(x, y, 77) < 0.75 ? 0.5 : 0.25); return null; });
  for (const o of level.deco) if (o.type === 'tree') R.disc(o.x - 3, o.y - 3, o.r * 0.7, (d, dx, dy, x, y) => { R.mix(x, y, '#f4f7fb', hash(x, y, 78) < 0.6 ? 0.6 : 0.2); return null; });
}
// gece maskesi: karanlık katman, lamba havuzları ve hedef yer aydınlık (basamaklı)
function nightMask(level, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = 'rgba(6,10,32,0.66)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-out';
  const disc = (x, y, rad, a) => { g.globalAlpha = a; g.beginPath(); g.arc(Math.round(x / PX), Math.round(y / PX), Math.round(rad / PX), 0, 7); g.fill(); };
  for (const o of level.deco) if (o.type === 'light') { disc(o.x, o.y, o.r * 1.5, 0.3); disc(o.x, o.y, o.r * 1.1, 0.35); disc(o.x, o.y, o.r * 0.6, 0.4); }
  for (const o of level.obstacles) if (o.type === 'building' && o.sign) disc(o.x, o.y + o.h / 2, 90, 0.35);
  for (const o of level.deco) if (o.type === 'fire') { disc(o.x, o.y, 90, 0.35); disc(o.x, o.y, 50, 0.4); }
  for (const s of level.goals ?? [level.spot]) { g.globalAlpha = 0.55; g.save(); g.translate(s.x / PX, s.y / PX); g.rotate(s.a); g.fillRect(-s.w / 2 / PX - 3, -s.h / 2 / PX - 3, s.w / PX + 6, s.h / PX + 6); g.restore(); }
  return c;
}

// Neon bölge: binaların çevresinde parlayan şeritler (gece maskesinin üstüne çizilir)
const NEON = ['#ff4fa3', '#33e0ff', '#c56bff', '#ffd34d', '#5cf08f'];
function neonGlow(level, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  level.obstacles.forEach((o, i) => {
    if (!['building', 'round', 'pump'].includes(o.type)) return;
    g.strokeStyle = NEON[Math.floor(hash(i, Math.round(o.x), 5) * NEON.length)];
    for (const [lw, al] of [[9, 0.1], [5, 0.2], [1, 1]]) { g.lineWidth = lw; g.globalAlpha = al; g.beginPath(); if (o.r) g.arc(Math.round(o.x / PX), Math.round(o.y / PX), o.r / PX - 6, 0, 7); else { const x = Math.round((o.x - o.w / 2) / PX) + 6.5, y = Math.round((o.y - o.h / 2) / PX) + 6.5; g.rect(x, y, Math.round(o.w / PX) - 13, Math.round(o.h / PX) - 13); } g.stroke(); }
  });
  return c;
}
// Suda yanıp sönen pırıltılar
function glints(level) {
  const out = [], r = rng(level.id * 17 + 5);
  for (const o of level.obstacles) { const f = o.type === 'round' && o.kind === 'fountain'; if (o.mat !== 'water' && !f) continue; const w = f ? o.r : o.w - 24, h = f ? o.r : o.h - 24; if (w < 6 || h < 6) continue; for (let i = 0, n = Math.min(40, Math.ceil((w * h) / 2600)); i < n; i++) out.push([Math.round((o.x + (r() - 0.5) * w) / PX), Math.round((o.y + (r() - 0.5) * h) / PX), r() * 6]); }
  return out;
}

const artCache = new Map(), spotCache = new WeakMap();
export function levelArt(level) {
  const key = level.id + (level.weather || '') + (atlasReady ? ':s' : ':n'); if (artCache.has(key)) return artCache.get(key);
  const W = Math.round(level.w / PX), H = Math.round(level.h / PX);
  const R = new Raster(W, H), O = level.obstacles, D = level.deco ?? [], PT = level.paint ?? [];
  const each = (arr, type, f) => { for (const o of arr) if (o.type === type) f(R, o); };
  R.walk = WALK[level.theme];
  if (level.ground === 'concrete') paintConcrete(R); else if (!T.ground(R, level.ground)) paintGround(R);
  each(PT, 'zone', (R, z) => (['lawn', 'deck', 'road'].includes(z.mat) ? T.zone(R, z, level) : paintZone(R, z)));
  each(PT, 'disc', (R, z) => T.disc(R, z, level));
  if (level.weather) paintWeatherGround(R, level);
  each(D, 'light', paintLight);
  for (const l of level.lines) paintLines(R, l);
  each(PT, 'line', paintLineSeg); each(PT, 'arrow', paintArrow); each(PT, 'zebra', paintZebra); each(PT, 'hatch', paintHatch);
  for (const t of PT) if (t.type === 'text') paintText(R, t.x, t.y, t.text, t.s, PAINT[t.color] ?? PAINT.paint, 0.15);
  each(O, 'land', T.land); each(O, 'round', T.round);
  each(O, 'sidewalk', paintSidewalk); each(O, 'garden', paintGarden); each(O, 'planter', paintPlanter); each(O, 'hedge', paintHedge);
  each(D, 'tree', paintTree);
  each(O, 'wall', paintWallStyled); each(O, 'pillar', paintPillar); each(O, 'bin', paintBin);
  each(O, 'building', paintBuilding); each(O, 'booth', paintBooth); each(O, 'shelter', paintShelter);
  each(O, 'container', T.container); each(O, 'fence', T.fence); each(O, 'barrel', T.barrel);
  each(O, 'cone', paintCone); for (const o of O) if (o.type === 'bollard' || o.type === 'lamp' || o.type === 'hydrant') paintRound(R, o);
  each(O, 'pump', paintPump); each(O, 'truck', paintTruck); each(O, 'pallet', paintPallet);
  each(D, 'cart', paintCart); each(D, 'barrier', paintBarrier);
  paintWeatherTop(R, level);
  for (let x = 0; x < W; x++) { R.put(x, 0, C.border); R.put(x, H - 1, C.border); }
  for (let y = 0; y < H; y++) { R.put(0, y, C.border); R.put(W - 1, y, C.border); }
  const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
  const g = bg.getContext('2d'); g.putImageData(R.img, 0, 0);
  if (atlasReady) {
    for (const o of O) if (o.type === 'prop') blitProp(g, o);
    for (const o of D) if (o.type === 'prop' && !o.high) blitProp(g, o);
    for (const o of O) if (o.type === 'car' && !o.valet) blitCar(g, o, parkedName(o));
    for (const o of D) if (o.high) blitProp(g, o);
  }
  const world = document.createElement('canvas'); world.width = W; world.height = H;
  const art = { bg, W, H, world, glow: level.theme === 'neon' ? neonGlow(level, W, H) : null, glints: glints(level), fires: D.filter(o => o.type === 'fire'), g: world.getContext('2d'), walkers: level.weather === 'rain' || level.weather === 'snow' ? makeWalkers(level).slice(0, 6) : makeWalkers(level),
    night: level.weather === 'night' ? nightMask(level, W, H) : null, hazards: O.filter(o => o.hazard), flakes: level.weather === 'rain' || level.weather === 'snow' ? Array.from({ length: 260 }, (_, i) => [hash(i, 1, 9), hash(i, 2, 9), hash(i, 3, 9)]) : null };
  artCache.set(key, art); return art;
}

// Hedef alan: iç pikseller (yerel koordinatlarıyla), kenar pikselleri, yön oku ve P harfi
const P_GLYPH = ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'];
const BOX_GLYPH = ['#######', '#..#..#', '#..#..#', '#######', '#.....#', '#.....#', '#######'], EXIT_GLYPH = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'];
function spotArt(s) {
  if (spotCache.has(s)) return spotCache.get(s);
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
  (s.kind === 'stop' ? BOX_GLYPH : s.kind === 'exit' ? EXIT_GLYPH : P_GLYPH).forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') glyph.push([cx - 5 + i * 2, cy - 7 + j * 2]); }));
  const art = { fill, edge, arrow, glyph }; spotCache.set(s, art); return art;
}

const valetName = (level, i) => PARKED[(level.id * 7 + i * 13) % PARKED.length];
// ---------- kare çizimi
export function drawScene(ctx, level, state, view, t) {
  const art = levelArt(level), g = art.g, goals = level.goals ?? [level.spot], sp = goals[Math.min(state.stage ?? 0, goals.length - 1)], s = spotArt(sp);
  g.imageSmoothingEnabled = false;
  g.drawImage(art.bg, 0, 0);
  g.fillStyle = '#e8fbff'; for (const [x, y, ph] of art.glints) if (Math.sin(t * 1.7 + ph) > 0.55) g.fillRect(x, y, 3, 1);
  for (const o of art.fires) { const f = Math.floor(t * 8) & 3, x = Math.round(o.x / PX), y = Math.round(o.y / PX); g.fillStyle = '#3b302b'; g.fillRect(x - 7, y - 7, 14, 14); g.fillStyle = '#e0591e'; g.fillRect(x - 5 + (f & 1), y - 5, 9, 10); g.fillStyle = '#ffd34d'; g.fillRect(x - 2, y - 3 + (f >> 1), 5, 5); }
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
  if (art.walkers?.length) drawWalkers(g, art.walkers, t);
  // lastik izleri
  g.fillStyle = 'rgba(20,20,22,0.5)';
  if (!fx.trail) for (const m of state.skids) g.fillRect(Math.round(m.x / PX), Math.round(m.y / PX), 1, 1);
  else { const K = fx.trail.colors; g.globalAlpha = 0.75; state.skids.forEach((m, i) => { g.fillStyle = K[Math.floor((m.n ?? i) / 10) % K.length]; g.fillRect(Math.round(m.x / PX) - 1, Math.round(m.y / PX) - 1, 3, 3); }); g.globalAlpha = 1; }
  // yerdeki coinler: dönen pixel para (daha önce toplananlar soluk)
  (level.pickups ?? []).forEach((pk, i) => {
    if (state.got?.includes(i)) return;
    const f = Math.floor(t * 7 + i * 2) % 4, wd = [8, 6, 3, 6][f], x = Math.round(pk.x / PX), y = Math.round(pk.y / PX) + (Math.floor(t * 3 + i) & 1) - 1, banked = state.banked?.has(i);
    g.globalAlpha = banked ? 0.35 : 1;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - wd + 2, y + 9, wd * 2, 3);
    if (!banked) { g.globalAlpha = 0.25 + 0.15 * (f & 1); g.fillStyle = '#ffe27a'; g.fillRect(x - 11, y - 11, 22, 22); g.globalAlpha = 1; }
    g.fillStyle = '#5a3a04'; g.fillRect(x - wd - 1, y - 9, wd * 2 + 2, 19); g.fillRect(x - wd - 2, y - 7, wd * 2 + 4, 15);
    g.fillStyle = '#ffd34d'; g.fillRect(x - wd, y - 8, wd * 2, 17); g.fillRect(x - wd - 1, y - 6, wd * 2 + 2, 13);
    g.fillStyle = '#fff3b0'; g.fillRect(x - wd, y - 8, Math.max(1, wd - 2), 3);
    if (wd > 3) { g.fillStyle = '#c99a1d'; g.fillRect(x - 1, y - 4, 3, 9); g.fillRect(x - 3, y - 4, 7, 2); }
    if (f === 0 && !banked) { g.fillStyle = '#ffffff'; g.fillRect(x + wd + 2, y - 11, 2, 2); g.fillRect(x - wd - 4, y + 6, 1, 1); }
    g.globalAlpha = 1;
  });
  // sıradaki hedefler soluk çerçeveyle belli olsun
  g.globalAlpha = 0.45; g.fillStyle = '#ffd34d';
  for (let i = (state.stage ?? 0) + 1; i < goals.length; i++) for (const [x, y] of spotArt(goals[i]).edge) if ((x + y) & 2) g.fillRect(x, y, 1, 1);
  g.globalAlpha = 1;
  // vale: park edilmiş müşteri arabaları
  if (atlasReady && level.valet) level.valet.slice(0, state.stage ?? 0).forEach((v, i) => blitCar(g, v, valetName(level, i)));
  // hareketli trafik
  if (atlasReady && level.movers) level.movers.forEach((m, i) => {
    const p = moverPose(m, state.mt?.[i] ?? m.ph + (state.time ?? 0));
    blitCar(g, p, PARKED[m.skin % PARKED.length], p.mode === 'rev' ? 'reverse' : p.mode === 'stop' ? 'brake' : 'base');
  });
  if (state.puffs) for (const p of state.puffs) { // egzoz dumanı
    const sz = 2 + Math.round((1 - p.life) * 5); g.globalAlpha = Math.min(0.7, p.life * 0.9); g.fillStyle = p.life > 0.5 ? '#c9ccd1' : '#9aa0a8';
    g.fillRect(Math.round(p.x / PX) - (sz >> 1), Math.round(p.y / PX) - (sz >> 1), sz, sz);
  }
  g.globalAlpha = 1;
  const c = state.car, b = carBox(c);
  if (art.night) {
    g.drawImage(art.night, 0, 0);
    // farlar: önde basamaklı sarımsı koni (toplamalı)
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(Math.round(b.x / PX), Math.round(b.y / PX)); g.rotate(b.a);
    for (const [len, wd, al] of [[70, 30, 0.1], [50, 22, 0.1], [30, 16, 0.12]]) { g.globalAlpha = al; g.fillStyle = '#ffe9a8'; g.beginPath(); g.moveTo(-12, -30); g.lineTo(12, -30); g.lineTo(wd, -30 - len); g.lineTo(-wd, -30 - len); g.fill(); }
    g.restore();
  }
  if (art.glow) { g.globalAlpha = 0.8 + 0.2 * (Math.floor(t * 3) & 1); g.drawImage(art.glow, 0, 0); g.globalAlpha = 1; }
  for (const o of art.hazards) if (Math.floor(t * 2.5) & 1) { // dörtlüler
    g.save(); g.translate(Math.round(o.x / PX), Math.round(o.y / PX)); g.rotate(o.a); g.fillStyle = '#ffb02e';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(sx * 15 - 1 - (sx < 0 ? 1 : 0), sy * 31 - 1, 3, 3);
    g.globalAlpha = 0.3; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(sx * 15 - 4, sy * 31 - 4, 8, 8); g.restore();
  }
  // oyuncu
  const valet = level.mode === 'valet', me = valet ? valetName(level, state.stage ?? 0) : 'player', pdef = valet ? {} : carById(look.model);
  if (atlasReady && state.ghostPose) { // hayalet: en iyi sürüş, yarı saydam ve mavimsi
    const gb = carBox(state.ghostPose), spr = spriteCanvas('player', 'ghost');
    g.save(); g.globalAlpha = 0.42; g.translate(Math.round(gb.x / PX), Math.round(gb.y / PX)); g.rotate(gb.a); g.drawImage(spr, -Math.floor(spr.width / 2), -Math.floor(spr.height / 2)); g.restore();
  }
  const lit = valet ? null : fx.glow;
  if (atlasReady && (pdef.melo || lit)) { // neon alt ışık, hafifçe nabız atar
    const gl = spriteCanvas('player', lit ? 'glow' + lit.colors[Math.floor(t * 4) % lit.colors.length] : 'glow'), x = Math.round(b.x / PX), y = Math.round(b.y / PX);
    g.save(); g.globalAlpha = lit ? 0.9 + 0.1 * Math.sin(t * 5) : 0.55 + 0.25 * Math.sin(t * 5); g.translate(x, y); g.rotate(b.a); g.drawImage(gl, -Math.floor(gl.width / 2), -Math.floor(gl.height / 2)); g.restore();
  }
  if (atlasReady) blitCar(g, b, me, state.flash > 0 ? 'hurt' : state.braking ? 'brake' : c.v < -1 ? 'reverse' : 'base');
  else { g.save(); g.translate(Math.round(b.x / PX), Math.round(b.y / PX)); g.rotate(b.a); g.fillStyle = '#e63946'; g.fillRect(-16, -32, 32, 64); g.restore(); }
  if (atlasReady && pdef.siren) { // polis tepe lambası: kırmızı/mavi yanıp söner
    const on = Math.floor(t * 6) & 1, x = Math.round(b.x / PX), y = Math.round(b.y / PX);
    g.save(); g.translate(x, y); g.rotate(b.a);
    g.fillStyle = on ? '#ff3b4a' : '#5a1218'; g.fillRect(-6, -3, 5, 3); g.fillStyle = on ? '#1f3a8a' : '#4aa3ff'; g.fillRect(1, -3, 5, 3);
    g.globalAlpha = 0.25; g.fillStyle = on ? '#ff3b4a' : '#4aa3ff'; g.fillRect(on ? -12 : 1, -8, 11, 13); g.restore();
  }
  // park sensörü çubukları
  if (state.sensor) drawSensor(g, c, state.sensor, t);
  // kıvılcımlar
  for (const p of state.sparks) { g.fillStyle = p.life > 0.6 ? '#fff6b0' : p.life > 0.3 ? '#ffb02e' : '#d9541e'; g.fillRect(Math.round(p.x / PX), Math.round(p.y / PX), 2, 2); }
  if (art.flakes) { // yağış: dünya üzerinde döngüsel, tohumlu
    const snow = level.weather === 'snow';
    g.fillStyle = snow ? '#f4f7fb' : '#a9c3e0';
    for (const [hx, hy, hs] of art.flakes) {
      const sp = snow ? 10 + hs * 14 : 150 + hs * 90, x = ((hx * art.W + (snow ? Math.sin(t * 1.3 + hs * 9) * 6 : -t * sp * 0.25)) % art.W + art.W) % art.W, y = (hy * art.H + t * sp) % art.H;
      g.globalAlpha = snow ? 0.9 : 0.55;
      if (snow) g.fillRect(Math.round(x), Math.round(y), hs > 0.7 ? 2 : 1, hs > 0.7 ? 2 : 1); else g.fillRect(Math.round(x), Math.round(y), 1, 4);
    }
    g.globalAlpha = 1;
  }
  // ekrana: yumuşatmasız büyüt (sanat pikseli < 1,5 cihaz pikseliyse yumuşat, titreşmesin)
  const k = view.scale * PX, dpr = view.dpr || 1;
  ctx.imageSmoothingEnabled = k * dpr < 1.5;
  ctx.drawImage(art.world, Math.round(view.ox * dpr) / dpr, Math.round(view.oy * dpr) / dpr, art.W * k, art.H * k);
}

// Menü arka planı: bir otopark bölümünün pixel sahnesi, karartılmış ve yavaşça kayan
export function drawMenuBg(ctx, level, W, H, t, dpr = 1, dim = 0.72) {
  const art = levelArt(level);
  const k = Math.max(1, Math.round(Math.max(W / art.W, H / art.H) * dpr)) / dpr;
  const dw = art.W * k, dh = art.H * k, ox = (W - dw) / 2, travel = Math.max(0, dh - H);
  const oy = travel ? -(travel / 2) * (1 - Math.cos(t * 0.08)) : (H - dh) / 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art.bg, Math.round(ox * dpr) / dpr, Math.round(oy * dpr) / dpr, dw, dh);
  if (level.weather === 'night') { const n = art.night; if (n) ctx.drawImage(n, Math.round(ox * dpr) / dpr, Math.round(oy * dpr) / dpr, dw, dh); if (art.glow) ctx.drawImage(art.glow, Math.round(ox * dpr) / dpr, Math.round(oy * dpr) / dpr, dw, dh); }
  ctx.fillStyle = `rgba(12,16,22,${dim})`; ctx.fillRect(0, 0, W, H);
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

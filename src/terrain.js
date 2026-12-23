// Bölge zeminleri ve arazi boyaları (hepsi kodla, pixel pixel). R: Raster, hash: tohumlu gürültü.
const PX = 4 / 3;
export function makeTerrain(hash) {
  const pick = (cols, n) => cols[Math.floor(n * cols.length) % cols.length];
  // ---- yol zemini: [ana, koyu, açık, leke] + desen
  const GROUND = {
    promenade: { c: ['#7d7468', '#746b60', '#887f72', '#6d655a'], brick: '#665e54' },
    dirt: { c: ['#7a5c3e', '#715438', '#846546', '#694e33'], ruts: '#644a30', tuft: ['#6f9a3f', '#86b04c'] },
    leaves: { c: ['#4a4644', '#45413f', '#524d4a', '#403c3a'], bits: ['#d8742a', '#b5482a', '#e0a03a', '#8c3b2b'], rate: 0.018 },
    gravel: { c: ['#6b6257', '#5f574d', '#786e61', '#554d44'], bits: ['#8d8272', '#4a433b'], rate: 0.05 },
    ice: { c: ['#5b6876', '#546170', '#64717f', '#4e5a68'], snow: true },
    desert: { c: ['#8f7650', '#876f4a', '#987f58', '#7d6643'], bits: ['#b3935f', '#6e5939'], rate: 0.03, drift: '#c4a46c' },
    tarmac: { c: ['#555b63', '#50565e', '#5b616a', '#4b5058'], slab: '#474c54' },
    neon: { c: ['#262438', '#222033', '#2b2940', '#1e1c2d'], bits: ['#3a3560'], rate: 0.02 },
  };
  function ground(R, kind) {
    const G = GROUND[kind]; if (!G) return false;
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const n = hash(x, y), m = hash(x >> 3, y >> 3, 7), b = hash(x >> 5, y >> 5, 8);
      let c = n < 0.1 ? G.c[1] : n > 0.92 ? G.c[2] : m < 0.2 && ((x + y) & 1) ? G.c[3] : G.c[0];
      if (G.brick) { const row = y >> 3, off = row & 1 ? 8 : 0; if ((y & 7) === 0 || ((x + off) & 15) === 0) c = G.brick; else if (hash((x + off) >> 4, row, 5) < 0.18) c = G.c[2]; }
      if (G.slab && (x % 90 === 0 || y % 90 === 0)) c = G.slab;
      if (G.ruts && hash(x >> 1, y >> 4, 12) < 0.05) c = G.ruts;
      if (G.tuft && b < 0.12 && n > 0.72) c = pick(G.tuft, hash(x, y, 3));
      if (G.snow) { const q = Math.hypot((x & 63) - 32, (y & 63) - 32) / 40, k = hash(x >> 6, y >> 6, 15); if (k < 0.4 && q < k * 1.8 + n * 0.25) c = n < 0.15 ? '#76869a' : '#8294a6'; }
      if (G.drift && Math.sin(x * 0.05 + y * 0.12 + Math.sin(y * 0.04) * 3) > 0.93) c = n < 0.6 ? G.drift : c;
      if (G.bits && hash(x >> 1, y >> 1, 19) < G.rate) c = pick(G.bits, hash(x >> 1, y >> 1, 20));
      R.put(x, y, c);
    }
    return true;
  }
  // ---- arazi (çarpılan alanlar). e: kenara uzaklık (dünya birimi)
  const grassy = (x, y, n, a) => (n < 0.08 ? a[3] : a[(x * 3 + y * 5 + Math.floor(n * 9)) % 3]);
  const LAND = {
    grass: (e, x, y, n) => (e < 4 ? '#e9e4d7' : e < 6 ? '#8c877c' : grassy(x, y, n, ['#4f8a3a', '#57943f', '#467f33', '#6aa84a'])),
    sand: (e, x, y, n) => (e < 3 ? '#b9985f' : Math.sin(x * 0.18 + Math.sin(y * 0.09) * 4) > 0.95 ? '#d9ba7d' : n < 0.07 ? '#d2b173' : n > 0.985 ? '#fff4d6' : '#e6cb91'),
    water: (e, x, y, n) => { if (e < 4) return '#d8d2c4'; if (e < 7) return '#6d6a62'; if (e < 11) return '#bfe9f0'; const w = Math.sin(x * 0.13 + Math.sin(y * 0.21) * 2.2 + y * 0.05); return e < 20 ? (w > 0.6 ? '#7fd0dd' : '#48a9c4') : w > 0.92 ? '#66bdd4' : n < 0.05 ? '#2f86ad' : w < -0.8 ? '#2b7ba3' : '#3490b5'; },
    field: (e, x, y, n) => (e < 3 ? '#7d5f3c' : e < 4.5 ? '#caa46a' : grassy(x, y, n, ['#6a9a3c', '#74a544', '#5f8d35', '#8fbf57'])),
    crop: (e, x, y, n) => (e < 3 ? '#7d5f3c' : (y % 9) < 4 ? (n < 0.3 ? '#5d4327' : '#6b4d2e') : (x + (y / 9 | 0) * 3) % 6 < 4 ? (n < 0.4 ? '#8fc24d' : '#6fa53a') : '#4d7a2a'),
    leafy: (e, x, y, n) => (e < 4 ? '#e0d5c2' : e < 6 ? '#8d7f6c' : hash(x >> 1, y >> 1, 23) < 0.12 ? pick(['#d8742a', '#b5482a', '#e0a03a'], hash(x >> 1, y >> 1, 24)) : grassy(x, y, n, ['#7f8a3a', '#88943f', '#757f33', '#a3a84a'])),
    mud: (e, x, y, n) => (e < 4 ? (Math.floor((x + y) / 5) & 1 ? '#f0be28' : '#2a2a2a') : e < 6 ? '#3c332a' : hash(x >> 4, y >> 4, 26) < 0.2 ? '#6e5138' : n < 0.12 ? '#745a40' : n > 0.93 ? '#a08464' : '#8a6c4d'),
    snowy: (e, x, y, n) => (e < 3 ? '#4d6076' : e < 7 ? '#a3b8cc' : e < 10 ? '#d5e0eb' : Math.sin(x * 0.07 + y * 0.11) > 0.9 ? '#dbe5ef' : n < 0.05 ? '#d3deea' : n > 0.985 ? '#ffffff' : '#edf2f8'),
    dune: (e, x, y, n) => { const w = Math.sin(x * 0.06 + Math.sin(y * 0.05) * 3 + y * 0.16); return e < 3 ? '#a97f42' : w > 0.85 ? '#f0cf8d' : w < -0.88 ? '#cf9f5a' : n < 0.06 ? '#d6a963' : '#e2b871'; },
    turf: (e, x, y, n) => (e < 4 ? '#e8c03a' : e < 6 ? '#5a5f66' : ((x >> 5) & 1) ? grassy(x, y, n, ['#5c8f45', '#64994b', '#55863f', '#79ab5c']) : grassy(x, y, n, ['#528440', '#5a8d46', '#4b7b3a', '#6d9f53'])),
  };
  const CONT = ['#c8453a', '#2f6fb5', '#e0912f', '#3c8f5a', '#7d8791', '#b5a23a'];
  const dk = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
  function container(R, o) {
    const c = CONT[o.hue % 6], A = [dk(c, 0.62), dk(c, 0.85), c, dk(c, 1.22)];
    R.obb({ ...o, x: o.x + 7, y: o.y + 9 }, (lx, ly, x, y) => { R.mix(x, y, '#000000', 0.38); return null; });
    R.obb(o, (lx, ly, x, y) => {
      const ex = o.w / 2 - Math.abs(lx), ey = o.h / 2 - Math.abs(ly), e = Math.min(ex, ey), u = o.w > o.h ? lx : ly, eu = o.w > o.h ? ex : ey;
      if (e < 1.4) return '#1d2025'; if (e < 4) return lx < -o.w / 2 + 4 || ly < -o.h / 2 + 4 ? A[3] : A[0];
      if (eu < 9 && eu > 7.4) return A[0];
      return hash(x, y, 31) < 0.012 ? '#8a5a3a' : Math.floor((u + 400) / 4) & 1 ? A[1] : A[2];
    });
  }
  function land(R, o) {
    if (o.mat === 'cont') { // istif: alanı dolduran konteynerler
      const v = o.h > o.w, cw = 44, cl = 110, nx = Math.max(1, Math.floor(o.w / (v ? cw : cl))), ny = Math.max(1, Math.floor(o.h / (v ? cl : cw)));
      R.obb(o, (lx, ly, x, y) => (hash(x, y, 2) < 0.1 ? '#4a4e55' : '#53585f'));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) container(R, { x: o.x - o.w / 2 + ((i + 0.5) * o.w) / nx, y: o.y - o.h / 2 + ((j + 0.5) * o.h) / ny, w: o.w / nx - 3, h: o.h / ny - 3, a: 0, hue: Math.floor(hash(i + Math.round(o.x), j + Math.round(o.y), 33) * 6) });
      return;
    }
    const f = LAND[o.mat] ?? LAND.grass;
    R.obb(o, (lx, ly, x, y) => { // harita kenarına dayanan taraflarda kenarlık çizme
      const wx = o.x + lx, wy = o.y + ly, W = R.w * PX, H = R.h * PX, L = o.x - o.w / 2, T = o.y - o.h / 2;
      const e = Math.min(L < 3 ? 99 : wx - L, T < 3 ? 99 : wy - T, L + o.w > W - 3 ? 99 : L + o.w - wx, T + o.h > H - 3 ? 99 : T + o.h - wy);
      return f(e, x, y, hash(x, y, 61));
    });
  }
  function round(R, o) {
    R.disc(o.x + 4, o.y + 5, o.r, (d, dx, dy, x, y) => { R.mix(x, y, '#000000', 0.32); return null; });
    R.disc(o.x, o.y, o.r, (d, dx, dy, x, y) => {
      const e = o.r - d, n = hash(x, y, 61);
      if (e < 1.4) return '#2b2d31'; if (e < 9) return dx + dy < 0 ? '#e9e4d7' : '#b9b2a3'; if (e < 10.5) return '#6d685e';
      if (o.kind === 'fountain') { if (d < 5) return '#e9e4d7'; if (d < 9) return '#8c877c'; return Math.sin(d * 0.55) > 0.75 ? '#bfe9f0' : n < 0.1 ? '#7fd0dd' : '#48a9c4'; }
      return n < 0.02 ? pick(['#f2d14b', '#f08bb0', '#ffffff'], hash(x, y, 62)) : grassy(x, y, n, ['#4f8a3a', '#57943f', '#467f33', '#6aa84a']);
    });
  }
  function barrel(R, o) {
    R.disc(o.x + 3, o.y + 4, o.r, (d, dx, dy, x, y) => { R.mix(x, y, '#000000', 0.4); return null; });
    R.disc(o.x, o.y, o.r, (d, dx, dy) => (d > o.r - PX * 1.1 ? '#5a2300' : d > o.r * 0.74 ? (dx + dy < 0 ? '#ff9a4a' : '#d96510') : d > o.r * 0.5 ? '#fff4e6' : d > o.r * 0.24 ? (dx + dy < 0 ? '#ff8a30' : '#e06a12') : '#3a3f47'));
  }
  function fence(R, o) {
    R.obb({ ...o, y: o.y + 5 }, (lx, ly, x, y) => { R.mix(x, y, '#000000', 0.3); return null; });
    R.obb(o, (lx, ly, x, y) => { const p = ((lx + o.w / 2) % 34), post = p < 9; if (post) return p < 1.4 || p > 7.6 || Math.abs(ly) > o.h / 2 - 1.4 ? '#3b2a17' : '#c08a4e'; return Math.abs(Math.abs(ly) - 3) < 1.7 ? (hash(x, y, 7) < 0.2 ? '#8a6236' : '#a87b47') : null; });
  }
  const ZONE = {
    lawn: (x, y, n) => grassy(x, y, n, ['#4f8a3a', '#57943f', '#467f33', '#6aa84a']),
    deck: (x, y, n) => (y % 12 === 0 ? '#3f6b57' : n < 0.07 ? '#4a7d66' : n > 0.95 ? '#649c82' : '#55896f'),
  };
  // Meydanın çimi temaya uyar; "road" bölgenin kendi yol zemini
  const LAWN = { beach: 'sand', snow: 'snowy', desert: 'dune', autumn: 'leafy', farm: 'field' };
  function groundAt(kind, x, y) { const G = GROUND[kind], c = G ? G.c : ['#3a3f47', '#363a42', '#40454e', '#33373e'], n = hash(x, y); return n < 0.1 ? c[1] : n > 0.92 ? c[2] : c[0]; }
  function zone(R, z, level) {
    const lw = LAWN[level.theme];
    R.obb(z, (lx, ly, x, y) => { const n = hash(x, y, 61); return z.mat === 'road' ? groundAt(level.ground, x, y) : z.mat === 'lawn' && lw ? LAND[lw](50, x, y, n) : ZONE[z.mat](x, y, n); });
  }
  const disc = (R, o, level) => R.disc(o.x, o.y, o.r, (d, dx, dy, x, y) => groundAt(level.ground, x, y));
  return { ground, land, container, round, barrel, fence, zone, disc };
}
// Kaldırım renkleri: [taş, açık, derz, bordür, bordür gölgesi]
export const WALK = {
  beach: ['#d8c49a', '#e6d6b0', '#b9a378', '#f1e7cd', '#a08c66'], farm: ['#a58a62', '#b59a70', '#8a7250', '#c9ae82', '#6f5a3c'], desert: ['#cdb184', '#dcc398', '#b0956a', '#ecd9b2', '#97804f'],
  snow: ['#cfd9e4', '#e2eaf2', '#aebccb', '#f4f8fc', '#8fa0b2'], neon: ['#3c3858', '#4a456c', '#2e2b46', '#6a5fb0', '#232038'], airport: ['#a9adb3', '#bcc0c6', '#8d9198', '#e8c03a', '#6c7076'],
};

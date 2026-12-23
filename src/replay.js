// Tekrar: oyun sırasında her karede arabanın durumu kaydedilir; ReplaySim bu kayıttan sahne durumunu
// (araba, lastik izleri, kıvılcımlar, sensör) yeniden kurar. recordVideo aynı tekrarı dikey (720×1280)
// bir video dosyasına çevirir.
import { drawScene } from './render.js';
import { playerFx } from './render.js';
import { leavesTrail } from './shop.js';
import { fitView, updateCamera } from './camera.js';
import { carBox } from './car.js';
import { corners } from './geom.js';
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Oyun döngüsünden çağrılır: tek kare
export function snap(s) {
  const c = s.car;
  return { t: s.time, x: c.x, y: c.y, a: c.a, v: c.v, st: c.steer, br: s.braking ? 1 : 0, fl: s.flash > 0 ? 1 : 0, h: s.hits, pp: s.parkProgress, sf: s.sensor?.frontL ?? 0, sr: s.sensor?.rearL ?? 0, sg: s.stage ?? 0, mt: s.mt?.slice(), pk: s.got?.slice() };
}

function rng(seed) { let x = seed >>> 0 || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); }

export class ReplaySim {
  constructor(rec) { this.rec = rec; this.duration = rec.length ? rec[rec.length - 1].t : 0; this.reset(); }
  reset() { this.i = 0; this.t = -1; this.n = 0; this.skids = []; this.sparks = []; this.hits = 0; this.r = rng(99); }
  // t anındaki sahne durumu (zaman yalnızca ileri akar; geri gidilirse baştan kurulur)
  at(t) {
    const R = this.rec; if (!R.length) return null;
    t = Math.max(0, Math.min(this.duration, t));
    if (t < this.t) this.reset();
    const dt = this.t < 0 ? 0 : t - this.t; this.t = t;
    while (this.i < R.length - 1 && R[this.i + 1].t <= t) {
      const f = R[++this.i];
      if (leavesTrail(f.st, f.v, playerFx().trail)) { const c = corners(carBox(f)), n = this.n = (this.n ?? 0) + 2; this.skids.push({ x: c[2][0], y: c[2][1], n }, { x: c[3][0], y: c[3][1], n }); }
      if (f.h > this.hits) for (const [x, y] of corners(carBox(f))) for (let k = 0; k < 4; k++) this.sparks.push({ x, y, vx: (this.r() - 0.5) * 160, vy: (this.r() - 0.5) * 160, life: 1 });
      this.hits = f.h;
    }
    for (const p of this.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 2; }
    this.sparks = this.sparks.filter(p => p.life > 0);
    const a = R[this.i], b = R[Math.min(R.length - 1, this.i + 1)], u = b.t > a.t && a.sg === b.sg ? Math.min(1, (t - a.t) / (b.t - a.t)) : 0;
    const car = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: a.a + turn(a.a, b.a) * u, v: a.v + (b.v - a.v) * u, steer: a.st };
    return { car, stage: a.sg ?? 0, time: t, braking: !!a.br, flash: a.fl ? 1 : 0, hits: a.h, parkProgress: a.pp, sensor: { frontL: a.sf, rearL: a.sr }, skids: this.skids, sparks: this.sparks, mt: a.mt, got: a.pk ?? [] };
  }
}

// ---------- video
const VW = 720, VH = 1280, TOP = 120, BOTTOM = 150;
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const STAR = ['0001000', '0011100', '1111111', '0111110', '0110110', '1100011'];
function glyph(g, rows, x, y, s, col) { g.fillStyle = col; rows.forEach((r, j) => [...r].forEach((v, i) => v === '1' && g.fillRect(x + i * s, y + j * s, s, s))); }
function text(g, str, x, y, size, col, align = 'left') {
  g.font = `${size}px "Jersey 15", monospace`; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.fillStyle = '#15181c'; g.fillText(str, x + 3, y + 3); g.fillStyle = col; g.fillText(str, x, y);
}

export function videoType() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
  for (const t of ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'])
    if (MediaRecorder.isTypeSupported(t)) return t;
  return null;
}

// Tekrarı gerçek zamanlı olarak tuvale çizip kaydeder. result: { ok, stars, time, hits }
export function recordVideo(level, rec, result, onProgress) {
  return new Promise((resolve, reject) => {
    const type = videoType(); if (!type) return reject(new Error('Bu tarayıcı video kaydetmeyi desteklemiyor'));
    const cv = document.createElement('canvas'); cv.width = VW; cv.height = VH;
    const g = cv.getContext('2d'), view = { shake: 0 }, sim = new ReplaySim(rec);
    fitView(view, VW, VH, TOP, BOTTOM, level, 1);
    const stream = cv.captureStream(30), chunks = [];
    const mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5_000_000 });
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => resolve(new Blob(chunks, { type: type.split(';')[0] }));
    mr.onerror = e => reject(e.error || e);
    const END = 2.2, total = sim.duration + END; let t0 = null;
    const draw = now => {
      if (t0 == null) t0 = now;
      const el = (now - t0) / 1000, t = Math.min(el, sim.duration), st = sim.at(t);
      g.fillStyle = '#101317'; g.fillRect(0, 0, VW, VH);
      updateCamera(view, st, level);
      drawScene(g, level, st, view, el);
      // üst bant: bölüm, süre, can
      g.fillStyle = '#15181c'; g.fillRect(0, 0, VW, TOP); g.fillStyle = '#2c323a'; g.fillRect(0, TOP - 6, VW, 6);
      text(g, `${level.id}. ${level.name}`, 30, 64, 52, '#ffffff');
      text(g, `${st.time.toFixed(1)} sn`, VW - 30, 64, 44, '#ffd34d', 'right');
      for (let i = 0; i < (level.maxHits ?? 3); i++) glyph(g, HEART, 32 + i * 40, 80, 4, i < (level.maxHits ?? 3) - st.hits ? '#ff4d5a' : '#4a4f57');
      g.fillStyle = (Math.floor(el * 2) & 1) ? '#ff3b30' : '#a32620'; g.fillRect(VW - 172, 84, 14, 14);
      text(g, 'TEKRAR', VW - 30, 100, 30, '#ffffff', 'right');
      // alt bant: imza
      g.fillStyle = '#15181c'; g.fillRect(0, VH - BOTTOM, VW, BOTTOM); g.fillStyle = '#2c323a'; g.fillRect(0, VH - BOTTOM, VW, 6);
      g.fillStyle = '#2f6fd6'; g.fillRect(30, VH - 118, 76, 76); text(g, 'P', 68, VH - 54, 78, '#ffffff', 'center');
      text(g, 'Park Ustası', 128, VH - 72, 58, '#ffffff'); text(g, 'cokobik.work/park', 130, VH - 36, 30, '#9aa3ad');
      // bitiş kartı
      if (el > sim.duration) {
        const k = Math.min(1, (el - sim.duration) / 0.25);
        g.fillStyle = `rgba(10,12,15,${0.55 * k})`; g.fillRect(0, TOP, VW, VH - TOP - BOTTOM);
        const sc = 1 + (1 - k) * 1.5;
        g.save(); g.translate(VW / 2, VH * 0.42); g.scale(sc, sc);
        text(g, result.ok ? (result.perfect ? 'MÜKEMMEL!' : level.mode === 'exit' ? 'ÇIKTIN!' : 'PARK!') : result.why === 'time' ? 'SÜRE!' : 'KAZA!', 0, 0, result.perfect ? 112 : 150, result.perfect ? '#ffd34d' : result.ok ? '#5cf08f' : '#ff4d5a', 'center'); g.restore();
        if (result.ok) for (let i = 0; i < 3; i++) if (el - sim.duration > 0.3 + i * 0.2) glyph(g, STAR, VW / 2 - 150 + i * 110, VH * 0.47, 10, i < result.stars ? '#ffd34d' : '#4a4f57');
        text(g, result.ok ? `${result.time.toFixed(1)} sn · ${result.hits ? result.hits + ' çarpma' : 'hiç çarpmadan'}` : result.why === 'time' ? 'süre bitti' : `${result.hits} kez çarptı`, VW / 2, VH * 0.6, 44, '#ffffff', 'center');
      }
      onProgress?.(Math.min(1, el / total));
      if (el < total) requestAnimationFrame(draw); else mr.stop();
    };
    mr.start(250); requestAnimationFrame(draw);
  });
}

// Telefona kaydet: paylaşım menüsü (iOS'ta "Videoyu Kaydet", Android'de Galeri/Drive...), yoksa dosya indirme
export async function saveVideo(blob, name) {
  const ext = blob.type.includes('mp4') ? 'mp4' : 'webm', file = new File([blob], `${name}.${ext}`, { type: blob.type });
  const phone = matchMedia('(pointer: coarse)').matches; // masaüstünde doğrudan indir
  if (phone && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Park Ustası tekrarı' }); return 'share'; }
    catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'download';
}

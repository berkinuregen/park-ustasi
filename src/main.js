import './style.css';
// pixel font (public/fonts, OFL)
const pixelFont = new FontFace('Jersey 15', 'url(fonts/Jersey15-Regular.ttf)');
pixelFont.load().then(f => document.fonts.add(f)).catch(() => {});
import { LEVELS } from './levels.js';
import { stepCar, collides, isParked, inSpot, starsFor, MAX_HITS, carBox } from './car.js';
import { corners } from './geom.js';
import { drawScene, drawMenuBg, pixelArrow, onArtReady, PX } from './render.js';
import { ic } from './icons.js';
import { Input } from './input.js';
import { loadProgress, saveStars, isUnlocked } from './progress.js';

const $ = s => document.querySelector(s);
const canvas = $('#game'), ctx = canvas.getContext('2d');
const input = new Input();
const isTouch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', isTouch);

let level = null, state = null, view = { scale: 1, ox: 0, oy: 0 }, screen = 'menu', last = 0, clock = 0;

// ---------- düzen
function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.dpr = dpr;
  const top = 64, bottom = isTouch ? 150 : 12;
  const lw = level?.w ?? 720, lh = level?.h ?? 1280;
  // görünen alan: üst bar ile kontroller arası
  view.area = { x: 0, y: top, w: W, h: H - top - bottom };
  view.fit = Math.min(view.area.w / lw, view.area.h / lh);          // tüm bölüm
  // arabayı takip eden yakın görünüm; bir sanat pikseli tam sayı cihaz pikseline denk gelsin (keskin pixel)
  const near = Math.max(view.fit, Math.min(view.area.w / 540, view.area.h / 860));
  view.near = Math.max(1, Math.round(near * PX * dpr)) / dpr / PX;
}

// Kamera: bölüm başında tüm harita, sonra arabayı yumuşakça takip eder
function updateCamera(dt) {
  // Ölü bölgeli kamera: araba ortadaki geniş alanda kaldıkça kamera sabit durur,
  // yalnızca kenara yaklaşınca aştığı kadar kayar. Vites/yön/hızdan etkilenmez.
  const intro = Math.max(0, Math.min(1, (state.time - 1.1) / 0.7)), e = intro * intro * (3 - 2 * intro);
  const A = view.area, near = view.near, vw = A.w / near, vh = A.h / near;
  const clampC = (c, size, world) => (size >= world ? world / 2 : Math.max(size / 2, Math.min(world - size / 2, c)));
  const c = state.car;
  if (!view.follow || state.time < 0.05) view.follow = { x: clampC(c.x, vw, level.w), y: clampC(c.y, vh, level.h) };
  const f = view.follow, zx = vw * 0.22, zy = vh * 0.2;
  if (c.x > f.x + zx) f.x = c.x - zx; else if (c.x < f.x - zx) f.x = c.x + zx;
  if (c.y > f.y + zy) f.y = c.y - zy; else if (c.y < f.y - zy) f.y = c.y + zy;
  f.x = clampC(f.x, vw, level.w); f.y = clampC(f.y, vh, level.h);
  const scale = view.fit + (near - view.fit) * e;
  const cx = level.w / 2 + (f.x - level.w / 2) * e, cy = level.h / 2 + (f.y - level.h / 2) * e;
  view.scale = scale;
  view.ox = A.x + A.w / 2 - cx * scale; view.oy = A.y + A.h / 2 - cy * scale;
}

// Hedef ekran dışındaysa kenarda ok göster
function drawTargetArrow() {
  const A = view.area, sx = view.ox + level.spot.x * view.scale, sy = view.oy + level.spot.y * view.scale, m = 34;
  if (sx > A.x + m && sx < A.x + A.w - m && sy > A.y + m && sy < A.y + A.h - m) return;
  const cx = A.x + A.w / 2, cy = A.y + A.h / 2, ang = Math.atan2(sy - cy, sx - cx);
  const t = Math.min((A.w / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (A.h / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
  const step = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4); // 8 yön: pixel ok bozulmasın
  ctx.save(); ctx.translate(Math.round(cx + Math.cos(ang) * t), Math.round(cy + Math.sin(ang) * t)); ctx.rotate(step);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(pixelArrow(), -13, -13, 27, 27); ctx.restore();
}
addEventListener('resize', layout);

// ---------- menü
function showMenu() {
  screen = 'menu';
  const prog = loadProgress();
  $('#levels').innerHTML = LEVELS.map(l => {
    const st = prog.stars[l.id] ?? 0, open = isUnlocked(prog, l.id);
    return `<button class="lvl ${open ? '' : 'locked'}" data-id="${l.id}" ${open ? '' : 'disabled'}>
      <span class="n">${open ? l.id : ic('lock', '#5b5346', 3, null)}</span><span class="st">${stars(st, 2)}</span></button>`;
  }).join('');
  const total = Object.values(prog.stars).reduce((a, b) => a + b, 0);
  $('#total').innerHTML = `${ic('star', '#ffd34d', 3)} ${total} / ${LEVELS.length * 3}`;
  setScreen('menu');
}
$('#levels').addEventListener('click', e => { const b = e.target.closest('.lvl'); if (b && !b.disabled) start(+b.dataset.id); });

function setScreen(name) {
  for (const id of ['menu', 'hud', 'result']) $('#' + id).hidden = true;
  $('#controls').hidden = name !== 'game';
  if (name === 'menu') $('#menu').hidden = false;
  if (name === 'game') $('#hud').hidden = false;
  if (name === 'result') { $('#hud').hidden = false; $('#result').hidden = false; }
}

// ---------- oyun
function start(id) {
  level = LEVELS.find(l => l.id === id);
  state = { car: { ...level.start, v: 0, steer: 0 }, hits: 0, time: 0, parkProgress: 0, cooldown: 0, flash: 0, skids: [], sparks: [], braking: false, done: false, hint: null };
  input.reset();
  $('#lvlname').textContent = `${level.id}. ${level.name}`;
  $('#hint').textContent = level.hint;
  $('#hint').classList.remove('fade'); void $('#hint').offsetWidth; $('#hint').classList.add('fade');
  screen = 'game'; layout(); setScreen('game'); updateHud();
}

function updateHud() {
  if ($('#hits').dataset.n !== String(state.hits)) { $('#hits').dataset.n = state.hits; $('#hits').innerHTML = Array.from({ length: MAX_HITS }, (_, i) => ic('heart', i < MAX_HITS - state.hits ? '#ff4d5a' : '#4a4f57', 2)).join(''); }
  $('#time').textContent = state.time.toFixed(1) + ' sn';
}

function bump() {
  state.hits++; state.cooldown = 0.6; state.flash = 0.25;
  navigator.vibrate?.(60);
  const b = carBox(state.car);
  for (const [x, y] of corners(b)) for (let i = 0; i < 4; i++) state.sparks.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, life: 1 });
  if (state.hits >= MAX_HITS) finish(false);
}

function finish(ok) {
  state.done = true;
  const stars = ok ? starsFor(state.hits, state.time, level.par) : 0;
  if (ok) saveStars(level.id, stars);
  $('#res-title').textContent = ok ? 'Park edildi!' : 'Araba hasar gördü';
  $('#res-stars').innerHTML = ok ? starsHtml(stars, 7) : '';
  $('#res-info').textContent = ok
    ? `${state.time.toFixed(1)} sn · ${state.hits === 0 ? 'hiç çarpmadın' : state.hits + ' çarpma'} · 3 yıldız için: çarpmadan ${level.par} sn`
    : `${MAX_HITS} kez çarptın. Tekrar dene!`;
  const hasNext = ok && LEVELS.some(l => l.id === level.id + 1);
  $('#res-next').hidden = !hasNext;
  $('#res-done').hidden = !(ok && !hasNext);
  if (ok) navigator.vibrate?.([30, 40, 30]);
  setTimeout(() => setScreen('result'), ok ? 450 : 250);
}

function update(dt) {
  const s = state; if (!s || s.done) return;
  s.time += dt; s.cooldown -= dt; s.flash -= dt;
  const inp = input.read();
  s.braking = inp.brake || (inp.throttle < 0 && s.car.v > 5) || (inp.throttle > 0 && s.car.v < -5);
  const SUB = 4, h = dt / SUB;
  for (let i = 0; i < SUB; i++) {
    const next = stepCar(s.car, inp, h);
    if (collides(level, next)) {
      s.car = { ...s.car, v: -s.car.v * 0.3 };
      if (s.cooldown <= 0 && Math.abs(next.v) > 8) { bump(); if (s.done) return; }
      else if (s.cooldown <= 0) s.car.v = 0;
    } else s.car = next;
  }
  // lastik izi
  if (Math.abs(s.car.steer) > 0.4 && Math.abs(s.car.v) > 140) {
    const b = carBox(s.car), c = corners(b); s.skids.push({ x: c[2][0], y: c[2][1] }, { x: c[3][0], y: c[3][1] });
    if (s.skids.length > 800) s.skids.splice(0, 2);
  }
  for (const p of s.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 2; }
  s.sparks = s.sparks.filter(p => p.life > 0);
  // park: yeşil alanda durunca dolan çubuk
  if (isParked(level, s.car)) { s.parkProgress = Math.min(1, s.parkProgress + dt / 0.6); if (s.parkProgress >= 1) finish(true); }
  else s.parkProgress = inSpot(level, s.car) ? s.parkProgress * 0.9 : 0;
  updateHud();
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; clock += dt;
  if (screen === 'game') update(dt);
  ctx.fillStyle = '#101317'; ctx.fillRect(0, 0, innerWidth, innerHeight);
  if (level && screen === 'game') { updateCamera(dt); drawScene(ctx, level, state, view, clock); drawTargetArrow(); }
  else drawMenuBg(ctx, LEVELS[LEVELS.length - 1], innerWidth, innerHeight, clock, view.dpr);
  requestAnimationFrame(frame);
}

const stars = (n, px) => Array.from({ length: 3 }, (_, i) => ic('star', i < n ? '#ffd34d' : '#00000030', px, i < n ? undefined : null)).join('');
const starsHtml = stars;

// ---------- düğmeler
$('#btn-menu').onclick = showMenu;
$('#btn-restart').onclick = () => start(level.id);
$('#res-retry').onclick = () => start(level.id);
$('#res-next').onclick = () => start(level.id + 1);
$('#res-menu').onclick = showMenu;
$('#res-done').onclick = showMenu;
addEventListener('keydown', e => {
  if (screen !== 'game') return;
  if (e.code === 'KeyR') start(level.id);
  if (e.code === 'Escape') showMenu();
  if (e.code === 'Enter' && state?.done && !$('#res-next').hidden) start(level.id + 1);
});
input.bindTouch($('#controls'));
// pixel ikonlar
$('#btn-menu').innerHTML = ic('menu', '#fff', 4); $('#btn-restart').innerHTML = ic('restart', '#fff', 3);
for (const [k, n, c] of [['left', 'left', '#fff'], ['right', 'right', '#fff'], ['down', 'rev', '#fff'], ['up', 'up', '#fff']]) $(`.pad[data-k="${k}"]`).innerHTML = ic(n, c, 6);
$('#res-next').innerHTML = `Sonraki ${ic('next', '#fff', 3)}`;
onArtReady(() => {}); // görseller yüklenince sahne kendini yeniler (önbellek anahtarı)

layout(); showMenu(); requestAnimationFrame(frame);

// test ve hata ayıklama için (oyunu etkilemez)
window.__park = { get state() { return state; }, get screen() { return screen; }, start, LEVELS };

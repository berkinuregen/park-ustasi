import './style.css';
// pixel font (public/fonts, OFL)
const pixelFont = new FontFace('Jersey 15', 'url(fonts/Jersey15-Regular.ttf)');
pixelFont.load().then(f => document.fonts.add(f)).catch(() => {});
import { LEVELS } from './levels.js';
import { generate } from './gen.js';
import { stepCar, collides, isParked, inSpot, starsFor, MAX_HITS, carBox, carsTouch, parkedCar } from './car.js';
import { corners, obbOverlap, circleObbOverlap } from './geom.js';
import { moverPose } from './gen.js';
import { startMusic, unlockMusic, setMusicMuted, isMusicMuted } from './music.js';
import { drawScene, drawMenuBg, pixelArrow, onArtReady, PX, levelArt, setPlayerLook, playerLook, refreshFx, playerFx, drawPlayerPreview, carThumb } from './render.js';
import { COLORS, CARS, RARITY, saveLook, swatchCss, colorOf, carById, loadWallet, levelReward, addCoins, pull, PULL_COST } from './garage.js';
import { POWERS, PAINTS, LOOKS, loadShop, owns, countOf, buy, equip, equipped, spend, leavesTrail } from './shop.js';
import { drawGacha, T_OPEN } from './gacha.js';
import { loadDaily, describe as missionText, claimLogin, missionEvent, claimMission, claimable, today } from './missions.js';
import { achievementEvent, listAchievements, claimAchievement, claimableAch } from './achievements.js';
import { THEMES, MODES, themeOf } from './themes.js';
import { cupEvent, loadCup, peekCup, cupTwist, claimCup, cupClaimable } from './events.js';
import { ic, bitmap } from './icons.js';
import { sensorDistances, sensorLevel } from './sensor.js';
import { sfx, unlock, engineUpdate, isMuted, setMuted } from './sfx.js';
import { Input } from './input.js';
import { fitView, updateCamera } from './camera.js';
import { snap, ReplaySim, recordVideo, saveVideo, videoType } from './replay.js';
import { loadProgress, saveStars, skipLevel, isUnlocked as isUnlockedReal } from './progress.js';
import { isCheat, toggleCheat } from './cheat.js';
import { saveGhost, loadGhost, ghostPose } from './ghost.js';
const isUnlocked = (p, id) => isCheat() || isUnlockedReal(p, id);

const $ = s => document.querySelector(s);
const canvas = $('#game'), ctx = canvas.getContext('2d');
const input = new Input();
const isTouch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', isTouch);

let level = null, state = null, view = { scale: 1, ox: 0, oy: 0, shake: 0, flash: 0, flashColor: '#fff' }, screen = 'menu', last = 0, clock = 0;
let confetti = [], flat = false;

// ---------- düzen
function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // telefon yatay kullanılmaz: uyarı çıkar, oyun bekler
  flat = isTouch && W > H && H < 500; document.body.classList.toggle('flat', flat); if (flat) input.reset();
  fitView(view, W, H, 64, isTouch && screen !== 'replay' ? 150 : 12, level, dpr);
}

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
  screen = 'menu'; engineUpdate(false, 0); confetti = []; $('#slam').hidden = true; $('#intro').hidden = true;
  const prog = loadProgress();
  const PAGE = 10, pages = Math.ceil(LEVELS.length / PAGE);
  if (menuPage == null) { let hi = 1; for (const l of LEVELS) if (isUnlockedReal(prog, l.id)) hi = l.id; menuPage = Math.floor((hi - 1) / PAGE); }
  menuPage = Math.max(0, Math.min(pages - 1, menuPage));
  const shown = LEVELS.slice(menuPage * PAGE, menuPage * PAGE + PAGE);
  $('#pg-label').textContent = `${shown[0].id}–${shown[shown.length - 1].id}`;
  const th = THEMES[themeOf(shown[0].id)], got = shown.reduce((a, l) => a + (prog.stars[l.id] ?? 0), 0);
  $('#district').innerHTML = `<b style="color:${th.color}">${th.name}</b><span>${menuPage + 1}. bölge · ${ic('star', '#ffd34d', 2)} ${got}/30</span>`; $('#menu').style.setProperty('--th', th.color);
  $('#pg-prev').disabled = menuPage === 0; $('#pg-next').disabled = menuPage === pages - 1;
  $('#levels').innerHTML = shown.map(l => {
    const st = prog.stars[l.id] ?? 0, open = isUnlocked(prog, l.id), cheatOnly = open && !isUnlockedReal(prog, l.id);
    const WX = { night: 'moon', rain: 'drop', snow: 'flake' }, cur = l.id === nextLevel(prog).id;
    return `<button class="lvl ${open ? '' : 'locked'} ${cheatOnly ? 'cheat-open' : ''} ${cur ? 'cur' : ''}" data-id="${l.id}" ${open ? '' : 'disabled'}><span class="ics">${l.weather ? ic(WX[l.weather], '#5b5346', 2, null) : ''}${l.hearts === 1 ? ic('heart', '#e5484d', 2, null) : ''}${MODES[l.mode]?.icon ? ic(MODES[l.mode].icon, '#2f6fd6', 2, null) : ''}</span>
      <span class="n">${open ? l.id : ic('lock', '#5b5346', 3, null)}</span><span class="st">${stars(st, 2)}</span></button>`;
  }).join('');
  $('#legend').innerHTML = [...new Set(shown.map(l => l.mode))].filter(m => MODES[m]?.icon).map(m => `<span>${ic(MODES[m].icon, '#9fd0ff', 2)} ${MODES[m].name}</span>`).join('');
  $('#total2').innerHTML = totalHtml(prog);
  setScreen('menu'); startMusic('menu');
}
const totalHtml = prog => `${ic('star', '#ffd34d', 3)} ${Object.values(prog.stars).reduce((a, b) => a + b, 0)} / ${LEVELS.length * 3}`;
// Sıradaki bölüm: açık olanlardan ilk yıldızsızı (yoksa en sonuncusu)
function nextLevel(prog) {
  let hi = LEVELS[0];
  for (const l of LEVELS) { if (!isUnlockedReal(prog, l.id)) break; hi = l; if (!(prog.stars[l.id] > 0) && !prog.skipped?.[l.id]) return l; }
  return hi;
}
// ---------- ana menü
let homeBg = null;
const WXI = { night: 'moon', rain: 'drop', snow: 'flake' };
function showHome() {
  screen = 'home'; engineUpdate(false, 0); confetti = []; $('#slam').hidden = true; $('#intro').hidden = true;
  const prog = loadProgress(), nx = nextLevel(prog);
  if (!homeBg) { const pool = LEVELS.filter(l => l.id > 10 && l.weather); homeBg = pool[Math.floor(Math.random() * pool.length)] ?? LEVELS[9]; }
  $('#total').innerHTML = totalHtml(prog);
  $('#coins').innerHTML = coinsHtml(loadWallet().coins);
  $('#h-next').textContent = `Bölüm ${nx.id} · ${nx.name}`;
  $('#h-play').onclick = () => go(() => start(nx.id));
  const dl = loadDailyLevel();
  $('#h-daily').innerHTML = `Günün Bölümü <span class="sub">${dl.done ? 'yarın yenisi' : `${ic(WXI[dl.weather], '#15181c', 2, null)} Bölüm ${dl.id} · ${ic('coin', '#15181c', 2, null)} x3`}</span>`;
  $('#h-daily').classList.toggle('done', dl.done);
  $('#h-daily').onclick = () => go(() => start(dl.id, { weather: dl.weather, daily: true, name: 'Günün Bölümü' }));
  musicBtn(); startMusic('menu');
  $('#cheatbar').hidden = !isCheat();
  const cup = peekCup(), tw = cupTwist(), nCup = cupClaimable();
  $('#h-cup').innerHTML = `Haftalık Kupa <span class="sub">${ic(WXI[tw.weather], '#fff', 2, null)} ${cup?.total ? `${cup.total} puan` : tw.name}</span>${nCup ? `<span class="badge">${nCup}</span>` : ''}`;
  for (const [id, n] of [['#miss-badge', claimable()], ['#ach-badge', claimableAch()]]) { $(id).hidden = !n; $(id).textContent = n; }
  const lg = claimLogin();
  if (lg) { $('#coins').innerHTML = coinsHtml(lg.total); setTimeout(() => { toast(`${ic('coin', '#ffd34d', 3)} Günlük ödül <b>+${lg.coins}</b> · ${lg.streak}. gün serisi`, 3600); for (let i = 0; i < 5; i++) setTimeout(() => sfx.coin(i), i * 80); }, 500); }
  setScreen('home');
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('#controls') && !b.disabled && b.id !== 'ga-pull') sfx.click(); });
$('#h-levels').onclick = () => { menuPage = null; showMenu(); };
$('#m-home').onclick = showHome;
let menuPage = null;
$('#pg-prev').onclick = () => { menuPage--; showMenu(); };
$('#pg-next').onclick = () => { menuPage++; showMenu(); };
$('#levels').addEventListener('click', e => { const b = e.target.closest('.lvl'); if (b && !b.disabled) go(() => start(+b.dataset.id)); });

// ---------- garaj
function showGarage() {
  screen = 'garage'; setScreen('garage'); renderGarage();
}
function renderGarage() {
  const L = playerLook(), c = colorOf(L.color), def = carById(L.model), w = loadWallet();
  $('#gname').innerHTML = `<span style="color:${RARITY[def.rarity].color}">${def.name}</span>${def.paint ? ' · ' + c.name : ''}`;
  $('#gcount').textContent = `Koleksiyon: ${w.owned.length} / ${CARS.length} araba`;
  $('#gmodels').innerHTML = CARS.map(m => {
    const own = w.owned.includes(m.id), rc = RARITY[m.rarity].color;
    return own
      ? `<button class="gmodel ${m.id === L.model ? 'on' : ''}" data-m="${m.id}" style="--rc:${rc}"><img alt="" src="${carThumb(m.id, m.paint ? L.color : 'red')}">${m.name}</button>`
      : `<button class="gmodel locked" disabled style="--rc:${rc}"><span class="q">?</span>${RARITY[m.rarity].name}</button>`;
  }).join('');
  $('#gcolors').hidden = !def.paint;
  $('#gcolors').innerHTML = COLORS.filter(k => !k.price || owns('paint', k.id)).map(k => `<button class="gcol ${k.id === L.color ? 'on' : ''}" data-c="${k.id}" style="background:${swatchCss(k)}" aria-label="${k.name}"></button>`).join('');
  onArtReady(() => { drawPlayerPreview($('#gprev')); if (!$('#gmodels img')?.src.startsWith('data')) renderGarage(); });
}
function changeLook(patch) { const L = { ...playerLook(), ...patch }; setPlayerLook(L); saveLook(L); renderGarage(); }
$('#gmodels').addEventListener('click', e => { const b = e.target.closest('.gmodel'); if (b) changeLook({ model: b.dataset.m }); });
$('#gcolors').addEventListener('click', e => { const b = e.target.closest('.gcol'); if (b) changeLook({ color: b.dataset.c }); });
$('#btn-garage').onclick = showGarage;

// ---------- kapsül (gacha)
let gacha = null; // { t, res } çekiliş animasyonu
function coinsHtml(n) { return `${ic('coin', '#ffd34d', 3)} ${n}`; }
function showGacha() { screen = 'gacha'; gacha = null; setScreen('gacha'); renderGacha(); }
function renderGacha() {
  const w = loadWallet(), busy = gacha && !gacha.revealed;
  $('#ga-coins').innerHTML = coinsHtml(w.coins);
  const b = $('#ga-pull'); b.innerHTML = `Çek · ${ic('coin', '#fff', 3)} ${PULL_COST}`; b.disabled = busy || w.coins < PULL_COST;
  if (!gacha) { $('#ga-rar').textContent = ''; $('#ga-name').textContent = w.coins < PULL_COST ? `${PULL_COST - w.coins} coin daha lazım` : 'Bir kapsül çek!'; }
}
function gachaReveal() {
  const r = gacha.res, R = RARITY[r.rarity];
  $('#ga-rar').innerHTML = `<span style="color:${R.color}">${R.name.toLocaleUpperCase('tr')}!</span>`;
  $('#ga-name').innerHTML = r.dup ? `${r.car.name} · kopya: ${ic('coin', '#ffd34d', 2)} +${r.refund}` : `${r.car.name} · <span style="color:#5cf08f">YENİ!</span>`;
  sfx.reveal(r.rarity); if (r.rarity === 'epic' || r.rarity === 'legend') { burst(innerWidth / 2, innerHeight * 0.4, r.rarity === 'legend' ? 120 : 70); view.flash = 0.4; view.flashColor = R.color; }
  renderGacha();
}
$('#ga-pull').onclick = () => {
  const r = pull(); if (!r) return renderGacha();
  const dm = missionEvent({ type: 'pull' }), da = achievementEvent({ type: 'pull' });
  if (dm.length || da.length) setTimeout(() => toast([...dm.map(m => `Görev tamam: <b>${missionText(m)}</b>`), ...da.map(a => `Başarım: <b>${a.name}</b>`)].join('<br>')), 2200);
  const def = r.car, col = def.paint ? playerLook().color : 'red';
  gacha = { t: 0, res: { ...r, color: RARITY[r.rarity].color, sprite: null }, revealed: false, rattles: 0 };
  onArtReady(() => { const im = new Image(); im.src = carThumb(def.id, col); im.onload = () => { if (gacha) gacha.res.sprite = im; }; });
  $('#ga-rar').textContent = ''; $('#ga-name').textContent = '...'; renderGacha();
};
$('#ga-garage').onclick = () => { const r = gacha?.res; if (r && !r.dup) changeLook({ model: r.car.id }); showGarage(); };
$('#ga-back').onclick = showHome;
$('#btn-gacha').onclick = showGacha;

// ---------- günlük görevler
function showMissions() { screen = 'missions'; setScreen('missions'); renderMissions(); }
function renderMissions() {
  const d = loadDaily();
  $('#mi-coins').innerHTML = coinsHtml(loadWallet().coins);
  $('#mi-streak').textContent = d.streak ? `Giriş serisi: ${d.streak} gün (her gün ödül biraz artar)` : '';
  $('#mi-list').innerHTML = d.missions.map((m, i) => {
    const ready = m.prog >= m.goal && !m.claimed;
    return `<div class="mi ${m.claimed ? 'done' : ''}"><span class="t">${missionText(m)}</span>
      <button data-i="${i}" class="${ready ? 'ready' : ''}" ${ready ? '' : 'disabled'}>${m.claimed ? 'Alındı' : `${ic('coin', '#15181c', 2)} ${m.reward}`}</button>
      <span class="bar"><i style="width:${Math.min(100, (100 * m.prog) / m.goal)}%"></i></span><span class="p">${Math.min(m.prog, m.goal)} / ${m.goal}</span></div>`;
  }).join('');
}
$('#mi-list').addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  const r = claimMission(+b.dataset.i); if (!r) return;
  for (let i = 0; i < 5; i++) setTimeout(() => sfx.coin(i), i * 80);
  burst(b.getBoundingClientRect().left + 30, b.getBoundingClientRect().top, 40); renderMissions();
});
$('#btn-missions').onclick = showMissions;
$('#mi-back').onclick = showHome;

// ---------- başarımlar
const claimFx = b => { const r = b.getBoundingClientRect(); for (let i = 0; i < 5; i++) setTimeout(() => sfx.coin(i), i * 80); burst(r.left + r.width / 2, r.top, 40); };
function showAchievements() { screen = 'achievements'; setScreen('achievements'); renderAchievements(); $('#ach-list').scrollTop = 0; }
function renderAchievements() {
  const all = listAchievements(), rank = a => (a.claimed ? 2 : a.done ? 0 : 1); // alınabilirler üstte, alınmışlar altta
  $('#ach-coins').innerHTML = coinsHtml(loadWallet().coins);
  $('#ach-count').textContent = `${all.filter(a => a.done).length} / ${all.length} tamam`;
  $('#ach-list').innerHTML = [...all].sort((a, b) => rank(a) - rank(b)).map(a => {
    const ready = a.done && !a.claimed;
    return `<div class="mi ach ${a.claimed ? 'got' : ''}"><span class="aic">${ic(a.icon, a.done ? '#ffd34d' : '#7d8792', a.icon === 'medal' ? 3 : 4)}</span><span class="t">${a.name}</span>
      <button data-id="${a.id}" class="${ready ? 'ready' : ''}" ${ready ? '' : 'disabled'}>${a.claimed ? 'Alındı' : `${ic('coin', '#15181c', 2)} ${a.reward}`}</button>
      <span class="d">${a.desc}</span>${a.claimed ? '' : `<span class="pr"><span class="bar"><i style="width:${(100 * a.prog) / a.goal}%"></i></span><span class="p">${a.prog} / ${a.goal}</span></span>`}</div>`;
  }).join('');
}
$('#ach-list').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b || !claimAchievement(b.dataset.id)) return;
  claimFx(b); renderAchievements();
});
$('#btn-ach').onclick = showAchievements;
$('#ach-back').onclick = showHome;

// ---------- haftalık kupa
const TIER_COLOR = { bronze: '#d98a4b', silver: '#d5dde6', gold: '#ffd34d' };
function showCup() { screen = 'cup'; engineUpdate(false, 0); setScreen('cup'); renderCup(); startMusic('menu'); }
function renderCup() {
  const c = loadCup(), top = c.tiers[c.tiers.length - 1].points;
  $('#cup-sub').innerHTML = `${ic(WXI[c.weather], '#cfe3ff', 2)} ${c.name} · ${c.daysLeft === 1 ? 'son gün!' : `${c.daysLeft} gün kaldı`}`;
  $('#cup-total').textContent = `${c.total} puan`; $('#cup-coins').innerHTML = coinsHtml(loadWallet().coins);
  $('#cup-tiers').innerHTML = `<span class="bar"><i style="width:${Math.min(100, (100 * c.total) / top)}%"></i></span>` + c.tiers.map(t => {
    const ready = t.done && !t.claimed;
    return `<div class="tier">${ic('medal', t.done ? TIER_COLOR[t.id] : '#5d6570', 3)}<span class="tn">${t.name}</span><span class="p">${t.points} puan</span>
      <button data-t="${t.id}" class="${ready ? 'ready' : ''}" ${ready ? '' : 'disabled'}>${t.claimed ? 'Alındı' : `${ic('coin', '#15181c', 2)} ${t.reward}`}</button></div>`;
  }).join('');
  $('#cup-levels').innerHTML = c.levels.map((id, i) => {
    const l = LEVELS.find(x => x.id === id), sc = c.scores[id]; if (!l) return '';
    return `<button class="cl ${sc ? 'played' : ''}" data-id="${id}"><span class="no">${i + 1}</span><span class="nm">${l.name}<small>Bölüm ${id} · ${l.par} sn</small></span><span class="sc">${sc ? `${sc}<small>puan</small>` : 'Oyna'}</span></button>`;
  }).join('');
}
$('#cup-levels').addEventListener('click', e => {
  const b = e.target.closest('.cl'); if (!b) return;
  const id = +b.dataset.id, { weather } = loadCup(); go(() => start(id, { weather, cup: true, name: 'Haftalık Kupa' }));
});
$('#cup-tiers').addEventListener('click', e => {
  const b = e.target.closest('button[data-t]'); if (!b || !claimCup(b.dataset.t)) return;
  const da = achievementEvent({ type: 'cup', tier: b.dataset.t }); if (da.length) toast(`Başarım: <b>${da[0].name}</b>`);
  claimFx(b); renderCup();
});
$('#h-cup').onclick = showCup;
$('#cup-back').onclick = showHome;
let toastT = 0;
function toast(html, ms = 3000) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), ms); }
function tickGacha(dt) {
  if (gacha) {
    gacha.t += dt;
    if (gacha.t > 0.4 && gacha.t < T_OPEN && Math.floor((gacha.t - 0.4) / 0.12) > gacha.rattles) sfx.rattle(gacha.rattles++);
    if (!gacha.revealed && gacha.t >= T_OPEN) { gacha.revealed = true; gachaReveal(); }
  }
  drawGacha($('#ga-stage'), clock, gacha ? gacha.t : null, gacha?.res);
}
$('#g-done').onclick = showHome;

// ---------- mağaza
const TABS = [['power', 'Güçler', 'Bölüm başında kullan. Yıldız kazandırmaz: çarpma yine sayılır.'], ['paint', 'Boya', 'Garajdaki renklerine eklenir.'], ['glow', 'Işık', 'Arabanın altında yanar.'], ['trail', 'İz', 'Dönüşlerde yola renk bırakır.'], ['party', 'Kutlama', 'Park edince ekrana yağar.']];
let shopTab = 'power', armed = null; // armed: ilk dokunuşta onay bekleyen ürün
function showShop() { screen = 'shop'; setScreen('shop'); armed = null; renderShop(); $('#sh-list').scrollTop = 0; }
const pricetag = n => `${ic('coin', '#15181c', 2)} ${n}`;
function renderShop() {
  const w = loadWallet(), s = loadShop(), L = playerLook(), T = TABS.find(t => t[0] === shopTab);
  $('#sh-coins').innerHTML = coinsHtml(w.coins); $('#sh-note').textContent = T[2];
  $('#sh-tabs').innerHTML = TABS.map(([id, n]) => `<button data-tab="${id}" class="${id === shopTab ? 'on' : ''}">${n}</button>`).join('');
  const label = x => (armed === x.id ? 'Onayla' : pricetag(x.price)), st = x => `${armed === x.id ? 'arm' : ''} ${w.coins < x.price ? 'poor' : ''}`;
  const list = $('#sh-list'); list.className = `scroll ${shopTab === 'power' ? 'mi-list' : 'sh-grid'}`;
  if (shopTab === 'power') { list.innerHTML = POWERS.map(p => `<div class="mi ach"><span class="aic">${ic(p.icon, p.color, 4)}</span><span class="t">${p.name}</span><button data-buy="${p.id}" class="${st(p)}">${label(p)}</button><span class="d">${p.desc}</span><span class="p">Çantada: ${s.bag[p.id] ?? 0}</span></div>`).join(''); return; }
  const car = carById(L.model).paint ? L.model : 'sport';
  list.innerHTML = (shopTab === 'paint' ? PAINTS : LOOKS[shopTab]).map(x => {
    const own = owns(shopTab, x.id, s), on = own && (shopTab === 'paint' ? L.color === x.id : s.on[shopTab] === x.id);
    const bg = x.colors && `linear-gradient(90deg,${x.colors.map((c, i, a) => `${c} ${i * 100 / a.length}% ${(i + 1) * 100 / a.length}%`).join(',')})`;
    const pic = shopTab === 'paint' ? `<img alt="" src="${carThumb(car, x.id)}">` : shopTab === 'glow' ? `<span class="gl" style="background:${bg}"><img alt="" src="${carThumb(L.model, L.color)}"></span>`
      : shopTab === 'trail' ? `<span class="tr"><i style="background:${bg.replace('90deg', '180deg')}"></i><i style="background:${bg.replace('90deg', '180deg')}"></i></span>` : `<span class="pt">${[4, 3, 3].map((k, i) => ic(x.icon, x.colors[i % 2], k)).join('')}</span>`;
    return `<button class="si ${own ? 'own' : st(x)} ${on ? 'on' : ''}" data-id="${x.id}"><span class="pic">${pic}</span><span class="nm">${x.name}</span><span class="pr">${own ? (on ? 'Takılı' : 'Tak') : label(x)}</span></button>`;
  }).join('');
  onArtReady(() => { if (screen === 'shop' && $('#sh-list img') && !$('#sh-list img').src.startsWith('data')) renderShop(); });
}
$('#sh-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { shopTab = b.dataset.tab; armed = null; renderShop(); $('#sh-list').scrollTop = 0; } });
$('#sh-list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.dataset.buy ?? b.dataset.id, kind = shopTab, it = (kind === 'power' ? POWERS : kind === 'paint' ? PAINTS : LOOKS[kind]).find(x => x.id === id);
  const wear = () => { if (kind === 'paint') { const L = { ...playerLook(), color: id }; if (!carById(L.model).paint) { toast(`Boya garajda hazır: <b>${carById(L.model).name}</b> boyanamıyor`); return; } setPlayerLook(L); saveLook(L); } else if (kind !== 'power') { equip(kind, id); refreshFx(); if (kind === 'party' && equipped('party')) party(innerWidth / 2, innerHeight * 0.4, 60); } };
  if (kind !== 'power' && owns(kind, id)) { armed = null; wear(); return renderShop(); }
  const miss = it.price - loadWallet().coins;
  if (miss > 0) { armed = null; toast(`${ic('coin', '#ffd34d', 2)} <b>${miss}</b> coin daha lazım`, 1600); return renderShop(); }
  if (armed !== id) { armed = id; return renderShop(); } // yanlış dokunuşla coin gitmesin
  armed = null; if (!buy(kind, id)) return renderShop();
  claimFx(b); wear();
  const da = achievementEvent({ type: 'buy', kind }); if (da.length) toast(`${ic('trophy', '#ffd34d', 2)} Başarım: <b>${da[0].name}</b>`);
  renderShop();
});
$('#h-shop').onclick = showShop;
$('#sh-back').onclick = showHome;

// ---------- güçler: bölüm başlamadan takılır, ilk hareketle birlikte harcanır
function renderBoosts() {
  const el = $('#boosts'), can = state && !state.started && !state.done ? POWERS.filter(p => p.id !== 'skip' && countOf(p.id) > 0 && (p.id !== 'time' || level.limit)) : [];
  el.hidden = !can.length || screen !== 'game';
  el.innerHTML = can.map(p => `<button data-p="${p.id}" class="${state.boost[p.id] ? 'on' : ''}">${ic(p.icon, p.color, 3)} ${p.name} ${state.boost[p.id] ? '✓' : `x${countOf(p.id)}`}</button>`).join('');
}
$('#boosts').addEventListener('click', e => {
  const b = e.target.closest('[data-p]'); if (!b || state.started) return;
  const id = b.dataset.p, on = (state.boost[id] = !state.boost[id]);
  if (id === 'life') { level.maxHits += on ? 1 : -1; $('#hits').dataset.n = ''; } else state.bonus += on ? 10 : -10;
  b.blur(); updateHud(); renderBoosts();
});
$('#res-skip').onclick = () => { const id = level.id; if (!spend('skip')) return; skipLevel(id); go(() => start(id + 1)); };

function setScreen(name) {
  document.body.dataset.screen = name;
  for (const id of ['home', 'menu', 'hud', 'result', 'garage', 'replay', 'gacha', 'missions', 'achievements', 'cup', 'shop', 'boosts']) $('#' + id).hidden = true;
  if (name === 'home') $('#home').hidden = false;
  if (['missions', 'achievements', 'cup', 'shop'].includes(name)) $('#' + name).hidden = false;
  if (name === 'gacha') $('#gacha').hidden = false;
  if (name === 'replay') $('#replay').hidden = false;
  if (name === 'garage') $('#garage').hidden = false;
  $('#controls').hidden = name !== 'game';
  if (name === 'menu') $('#menu').hidden = false;
  if (name === 'game') $('#hud').hidden = false;
  if (name === 'result') { $('#hud').hidden = false; $('#result').hidden = false; }
}

// ---------- oyun
function start(id, over = null) {
  // Canlı kopya: vale bölümünde park edilen arabalar engellere eklenir, asıl bölüm değişmez
  const base = LEVELS.find(l => l.id === id); level = { ...base, ...over, over, goals: base.goals ?? [base.spot], obstacles: [...base.obstacles], valet: [], mode: base.mode ?? 'park' };
  level.spot = level.goals[0]; level.help = (fails.get(id) ?? 0) >= 3 ? 1 : 0; level.maxHits = (base.hearts ?? MAX_HITS) + level.help;
  startMusic('game'); menuPage = Math.floor((id - 1) / 10);
  state = { car: { ...level.start, v: 0, steer: 0 }, hits: 0, time: 0, stage: 0, bonus: 0, parkProgress: 0, cooldown: 0, flash: 0, freeze: 0, beepT: 0, skids: [], sparks: [], braking: false, done: false, sensor: null, rec: [], boost: {} };
  confetti = []; view.shake = 0; view.flash = 0; $('#slam').hidden = true; sfx.start();
  input.reset();
  $('#lvlname').textContent = `${level.id}. ${level.name}`;
  $('#btn-skip').hidden = !isCheat();
  $('#toast').hidden = true; // menüden kalan bildirim arabayı kapatmasın
  $('#hits').dataset.n = ''; // yeni bölüm: can sayısı değişmiş olabilir
  state.ghost = loadGhost(id, level.rev); state.ghostPose = null;
  state.mt = (level.movers ?? []).map(m => m.ph); state.got = []; state.banked = new Set(loadPicked()[level.id] ?? []);
  $('#hint').innerHTML = `${level.help ? 'Yardım: bu bölümde +1 canın var. ' : ''}${level.hint}<span class="goal">${ic('star', '#ffd34d', 2)}${ic('star', '#ffd34d', 2)}${ic('star', '#ffd34d', 2)} çarpmadan, ${level.par} sn içinde${state.ghost ? ` · rekorun ${state.ghost.time.toFixed(1)} sn (hayalet)` : ''}</span>`;
  $('#hint').classList.remove('fade', 'gone', 'ghost'); $('#intro').classList.remove('ghost'); void $('#hint').offsetWidth; $('#hint').classList.add('fade');
  screen = 'game'; layout(); setScreen('game'); updateHud(); renderBoosts();
  const WXN = { night: ['moon', 'GECE'], rain: ['drop', 'YAĞMUR'], snow: ['flake', 'KAR'] }, tags = [];
  if (level.weather) tags.push(`<span class="tag">${ic(WXN[level.weather][0], '#cfe3ff', 2)}${WXN[level.weather][1]}</span>`);
  tags.push(maxHits() === 1 ? `<span class="tag red">${ic('heart', '#fff', 2)}TEK CAN!</span>` : `<span class="tag">${ic('heart', '#ff4d5a', 2)}${maxHits()} CAN</span>`);
  if (MODES[level.mode].icon) tags.unshift(`<span class="tag mode">${ic(MODES[level.mode].icon, '#ffd34d', 2)}${MODES[level.mode].name.toLocaleUpperCase('tr')}${level.limit ? ` ${level.limit} SN` : ''}</span>`);
  const it = $('#intro'); it.innerHTML = `<b>BÖLÜM ${level.id}</b><span class="nm">${level.name}</span><span class="tags">${tags.join('')}</span>`;
  it.hidden = false; it.style.animation = 'none'; void it.offsetWidth; it.style.animation = ''; clearTimeout(introT); introT = setTimeout(() => (it.hidden = true), 1750);
}
let introT = 0;
const fails = new Map(); // bu oturumda bölüm başına üst üste kaza sayısı
const restart = () => start(level.id, level.over);
const leave = () => (level?.over?.cup ? showCup() : level?.over?.daily ? showHome() : showMenu());
// toplanan coinler: bölüm başına bir kez para verir (sonra soluk görünür)
const PKEY = 'park-ustasi.toplanan';
const loadPicked = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch { return {}; } };
function savePicked(id, arr) { const p = loadPicked(); p[id] = [...new Set(arr)]; localStorage.setItem(PKEY, JSON.stringify(p)); }
// Günün bölümü: açılmış bölümlerden tarihe göre seçilir, farklı havada oynanır, ilk bitirişte 3 kat coin
const DKEY = 'park-ustasi.gunun';
function loadDailyLevel() {
  const d = today(); let o = null; try { o = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch {}
  const prog = loadProgress(); let hi = 1; for (const l of LEVELS) { if (!isUnlockedReal(prog, l.id)) break; hi = l.id; }
  if (o?.date === d && (o.done || o.hi === hi)) return o; // ilerleme değiştiyse ve henüz oynanmadıysa yeniden seç
  let h = 0; for (const ch of d) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  const lo = hi > 15 ? 11 : 1, id = lo + (Math.abs(h) % (hi - lo + 1)), base = LEVELS.find(l => l.id === id);
  const ws = ['night', 'rain', 'snow'].filter(w => w !== base.weather);
  o = { date: d, id, hi, weather: ws[Math.abs(h >> 4) % ws.length], done: false }; localStorage.setItem(DKEY, JSON.stringify(o)); return o;
}
// Arabanın ekrandaki kutusu bir yazı kartının altına giriyorsa o kartı saydamlaştır
function coverCheck() {
  const k = view.scale, cx = view.ox + state.car.x * k, cy = view.oy + state.car.y * k, r = 52 * k;
  for (const id of ['hint', 'intro', 'toast']) {
    const el = $('#' + id); if (el.hidden) continue;
    const b = el.getBoundingClientRect();
    el.classList.toggle('ghost', cx + r > b.left && cx - r < b.right && cy + r > b.top && cy - r < b.bottom);
  }
}
// Pixel perde: kareler köşeden köşeye kapanır, arkada ekran değişir, sonra açılır
let wipe = null;
const wipeCv = document.getElementById('wipe'), wg = wipeCv.getContext('2d');
function go(fn) { if (wipe) return fn(); wipe = { t: 0, fn, out: false }; }
function drawWipe(dt) {
  if (!wipe) return;
  const D = 0.22; wipe.t += dt;
  if (!wipe.out && wipe.t >= D) { wipe.fn(); wipe.out = true; wipe.t = 0; }
  const p = wipe.out ? 1 - wipe.t / D : wipe.t / D, W = innerWidth, H = innerHeight;
  if (wipeCv.width !== W) { wipeCv.width = W; wipeCv.height = H; }
  wg.clearRect(0, 0, W, H); wg.fillStyle = '#101317';
  const C = 32, cols = Math.ceil(W / C), rows = Math.ceil(H / C);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const thr = (i + j) / (cols + rows), k = Math.max(0, Math.min(1, p * 1.8 - thr * 0.8)), sz = Math.ceil((C * k) / 4) * 4;
    if (sz > 0) wg.fillRect(i * C + (C - sz) / 2, j * C + (C - sz) / 2, sz, sz);
  }
  if (wipe.out && wipe.t >= D) { wipe = null; wg.clearRect(0, 0, W, H); }
}

function updateHud() {
  if ($('#hits').dataset.n !== String(state.hits)) { $('#hits').dataset.n = state.hits; $('#hits').classList.toggle('last', maxHits() - state.hits === 1 && state.hits > 0); $('#hits').innerHTML = Array.from({ length: maxHits() }, (_, i) => ic('heart', i < maxHits() - state.hits ? '#ff4d5a' : '#4a4f57', 2)).join(''); }
  const left = level.limit ? Math.max(0, level.limit + state.bonus - state.time) : null;
  $('#time').textContent = (left ?? state.time).toFixed(1) + ' sn'; $('#time').classList.toggle('hurry', left != null && left < 5);
  const ng = level.goals.length; $('#stage').hidden = ng < 2; if (ng > 1) $('#stage').innerHTML = `${ic(MODES[level.mode].icon, '#9fd0ff', 2)}${state.stage}/${level.mode === 'delivery' ? ng - 1 : ng}`;
  const np = level.pickups?.length ?? 0; $('#pk').hidden = !np; if (np) $('#pk').innerHTML = `${ic('coin', '#ffd34d', 2)}${state.got.length}/${np}`;
  $('#time').classList.toggle('over', state.hits > 0 || state.time > level.par);
}

function bump() {
  state.hits++; state.cooldown = 0.6; state.flash = 0.25; state.freeze = 0.07;
  view.shake = 9; view.flash = 0.35; view.flashColor = '#ff3b30';
  sfx.crash(); navigator.vibrate?.(60);
  const b = carBox(state.car);
  for (const [x, y] of corners(b)) for (let i = 0; i < 4; i++) state.sparks.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, life: 1 });
  if (state.hits >= maxHits()) finish(false);
}

const maxHits = () => level?.maxHits ?? MAX_HITS;
// Çok aşamalı bölümler: paket alındı ya da müşterinin arabası park edildi, sıradaki hedefe geç
function nextStage() {
  const s = state, valet = level.mode === 'valet', last = s.stage === level.goals.length - 2;
  if (valet) { const v = parkedCar(s.car); level.valet.push(v); level.obstacles.push(v); s.car = { ...level.start, v: 0, steer: 0 }; s.skids = []; s.puffs = []; view.follow = null; input.reset(); }
  s.stage++; s.parkProgress = 0; s.wasBack = false; level.spot = level.goals[s.stage];
  sfx.star(s.stage); view.flash = 0.25; view.flashColor = '#ffffff'; burst(innerWidth / 2, innerHeight * 0.4, 30); navigator.vibrate?.(25);
  toast(valet ? `Sıradaki araba! <b>${s.stage + 1} / ${level.goals.length}</b>` : last ? '<b>Paketler tamam!</b> Şimdi park et' : `Paket alındı <b>${s.stage} / ${level.goals.length - 1}</b>`, 1500); updateHud();
}
function finish(ok, why = 'hit') {
  const exit = level.mode === 'exit';
  state.done = true; state.rec.push(snap(state));
  const stars = ok ? starsFor(state.hits, state.time, level.par) : 0;
  state.result = { ok, stars, time: state.time, hits: state.hits, why };
  fails.set(level.id, ok ? 0 : (fails.get(level.id) ?? 0) + 1); state.video = null;
  const prevStars = loadProgress().stars[level.id] ?? 0;
  // park kalitesi: merkeze uzaklık ve açı hatası (yön serbestse yakın olan yön)
  const sp = level.spot, car = state.car, dA = (x) => Math.abs(Math.atan2(Math.sin(x), Math.cos(x)));
  const errF = dA(car.a - sp.a), errR = dA(car.a - sp.a - Math.PI), backIn = errR < errF;
  const angErr = sp.dir === 'forward' ? errF : sp.dir === 'reverse' ? errR : Math.min(errF, errR);
  const perfect = ok && !exit && Math.hypot(car.x - sp.x, car.y - sp.y) < 5 && angErr < (2.5 * Math.PI) / 180;
  state.result.perfect = perfect;
  const ev = { type: 'finish', ok, stars, hits: state.hits, perfect, backIn: backIn && !exit, id: level.id, mode: level.mode, theme: themeOf(level.id), weather: level.weather || '', time: state.time, par: level.par, coins: state.got.length, cup: !!level.cup };
  const doneMissions = missionEvent(ev), cupRes = level.cup ? cupEvent(ev) : null;
  if (doneMissions.length) setTimeout(() => toast(`${ic('star', '#ffd34d', 2)} Görev tamam: <b>${missionText(doneMissions[0])}</b>`), ok ? 2300 : 1200);
  // kupa, henüz açılmamış bir bölümü oynatabilir: ilerlemeye delik açmasın
  if (ok && isUnlockedReal(loadProgress(), level.id)) saveStars(level.id, stars);
  const doneAch = achievementEvent(ev);
  if (doneAch.length) setTimeout(() => toast(`${ic('trophy', '#ffd34d', 2)} Başarım: <b>${doneAch[0].name}</b>`), (ok ? 2300 : 1200) + (doneMissions.length ? 3100 : 0));
  $('#res-coins').innerHTML = '';
  if (ok) {
    const rw = levelReward(prevStars, stars, perfect, !!level.daily && !loadDailyLevel().done);
    const fresh = state.got.filter(i => !state.banked.has(i));
    if (fresh.length) { rw.parts.push(['Toplanan', 5 * fresh.length]); rw.total += 5 * fresh.length; savePicked(level.id, [...state.banked, ...fresh]); }
    const dd = loadDailyLevel();
    if (level.daily && !dd.done) { rw.parts.push(['Günün bölümü', rw.total * 2]); rw.total *= 3; dd.done = true; localStorage.setItem(DKEY, JSON.stringify(dd)); }
    const w = addCoins(rw.total);
    $('#res-coins').innerHTML = `${ic('coin', '#ffd34d', 3)} +<span id="rc-n">0</span> <span class="sum">toplam ${w.coins}</span><span class="gnote">${rw.parts.filter(p => p[1]).map(p => p[0] + ' ' + p[1]).join(' · ')}</span>`;
    const steps = 10; for (let i = 1; i <= steps; i++) setTimeout(() => { const el = document.getElementById('rc-n'); if (el) el.textContent = Math.round((rw.total * i) / steps); if (i % 2) sfx.coin(i >> 1); }, 1800 + i * 60);
  }
  $('#res-title').textContent = ok ? (exit ? 'Çıkış yapıldı!' : level.mode === 'valet' ? 'Hepsi park edildi!' : level.mode === 'delivery' ? 'Teslimat tamam!' : 'Park edildi!') : why === 'time' ? 'Süre bitti' : 'Araba hasar gördü';
  $('#res-stars').innerHTML = ok ? starsHtml(stars, 7) : '';
  $('#res-info').textContent = ok
    ? `${state.time.toFixed(1)} sn · ${state.hits === 0 ? 'hiç çarpmadın' : state.hits + ' çarpma'}${stars < 3 ? ` · 3 yıldız için: çarpmadan ${level.par} sn` : ''}`
    : `${why === 'time' ? 'Bir dahaki sefere daha hızlı!' : `${maxHits()} kez çarptın. Tekrar dene!`}${fails.get(level.id) === 3 ? ' Yardım: artık +1 canın var.' : ''}`;
  if (cupRes) $('#res-info').insertAdjacentHTML('beforeend', `<br>Kupa puanı: ${cupRes.score}${cupRes.improved ? ' · en iyi!' : ` (en iyi ${cupRes.best})`}`);
  if (ok && saveGhost(level.id, state.rec, state.time, level.rev) && state.ghost) $('#res-info').insertAdjacentHTML('beforeend', '<span class="newrec">YENİ REKOR!</span>');
  const hasNext = !level.over && (ok || isCheat()) && LEVELS.some(l => l.id === level.id + 1);
  const nSkip = countOf('skip'), next = LEVELS.some(l => l.id === level.id + 1) && !level.over && !ok && !isUnlockedReal(loadProgress(), level.id + 1);
  $('#res-skip').hidden = !(next && nSkip); $('#res-skip').innerHTML = `${ic('next', '#15181c', 2)} Bileti kullan, geç (${nSkip})`;
  $('#res-next').hidden = !hasNext; $('#result').classList.toggle('failed', !ok);
  $('#res-done').hidden = !(ok && !hasNext); $('#res-done').textContent = level.cup ? 'Kupaya dön' : level.daily ? 'Ana menü' : 'Tüm bölümler bitti!'; $('#res-menu').hidden = !!level.over && ok;
  engineUpdate(false, 0); state.sensor = null;
  if (ok) {
    navigator.vibrate?.(perfect ? [30, 40, 30, 40, 60] : [30, 40, 30]); sfx.park(); slam(perfect ? 'MÜKEMMEL!' : exit ? 'ÇIKTIN!' : 'PARK!', perfect ? '#ffd34d' : '#5cf08f');
    if (perfect) setTimeout(() => sfx.reveal('legend'), 350);
    view.flash = 0.5; view.flashColor = '#ffffff'; party(innerWidth / 2, innerHeight * 0.42, 90);
    for (let i = 0; i < stars; i++) setTimeout(() => sfx.star(i), 1000 + i * 260);
  } else { sfx.fail(); slam(why === 'time' ? 'SÜRE!' : 'KAZA!', '#ff4d5a'); }
  setTimeout(() => { if (state?.done) { $('#slam').hidden = true; setScreen('result'); } }, ok ? 900 : 700);
}

function update(dt) {
  const s = state; if (!s || s.done) return;
  if (s.freeze > 0) { s.freeze -= dt; return; } // çarpışmada kısa donma: darbe hissi
  const inp = input.read();
  // hareketli trafik: oyuncuya değecekse bekler (yol verir)
  const M = level.movers ?? [], pad = { ...carBox(s.car), w: 58, h: 100 };
  M.forEach((m, i) => { const nt = s.mt[i] + dt; if (!obbOverlap(pad, moverPose(m, nt))) s.mt[i] = nt; });
  // süre ilk dokunuşta başlar; o ana kadar yazılar okunabilir, araba arkalarında kalırsa saydamlaşır
  if (!s.started) {
    if (!(inp.throttle || inp.steer || inp.brake)) { coverCheck(); return; }
    s.started = true; for (const id in s.boost) if (s.boost[id]) spend(id); $('#boosts').hidden = true; $('#hint').classList.add('gone'); $('#intro').hidden = true;
  }
  s.time += dt; s.cooldown -= dt;
  if (level.limit) { const left = level.limit + s.bonus - s.time; if (left <= 0) return finish(false, 'time'); if (left < 5 && Math.ceil(left) !== s.tick) { s.tick = Math.ceil(left); sfx.beep(2); } } s.flash -= dt;
  s.braking = inp.brake || (inp.throttle < 0 && s.car.v > 5) || (inp.throttle > 0 && s.car.v < -5);
  const SUB = 4, h = dt / SUB;
  for (let i = 0; i < SUB; i++) {
    const next = stepCar(s.car, inp, h);
    if (collides(level, next) || M.some((m, i) => carsTouch(next, moverPose(m, s.mt[i])))) {
      s.car = { ...s.car, v: -s.car.v * 0.3 };
      if (s.cooldown <= 0 && Math.abs(next.v) > 8) { bump(); if (s.done) return; }
      else if (s.cooldown <= 0) s.car.v = 0;
    } else s.car = next;
  }
  // yerdeki coinler
  (level.pickups ?? []).forEach((pk, i) => {
    if (s.got.includes(i) || !circleObbOverlap(pk.x, pk.y, 18, carBox(s.car))) return;
    if (level.limit) s.bonus += 2;
    s.got.push(i); sfx.coin(s.got.length * 2); navigator.vibrate?.(15);
    burst(view.ox + pk.x * view.scale, view.oy + pk.y * view.scale, 14);
  });
  // lastik izi
  if (leavesTrail(s.car.steer, s.car.v, playerFx().trail)) {
    const b = carBox(s.car), c = corners(b), n = s.skidN = (s.skidN ?? 0) + 2; s.skids.push({ x: c[2][0], y: c[2][1], n }, { x: c[3][0], y: c[3][1], n });
    if (s.skids.length > 800) s.skids.splice(0, 2);
  }
  for (const p of s.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 2; }
  s.sparks = s.sparks.filter(p => p.life > 0);
  // egzoz: kalkışta ve yavaşken gaza basınca arka tampondan pixel duman
  s.puffT = (s.puffT ?? 0) - dt; s.puffs ??= [];
  if (inp.throttle !== 0 && Math.abs(s.car.v) < 130 && s.puffT <= 0) {
    const bx = s.car.x - Math.sin(s.car.a) * 46, by = s.car.y + Math.cos(s.car.a) * 46;
    s.puffs.push({ x: bx + (Math.random() - 0.5) * 10, y: by + (Math.random() - 0.5) * 10, vx: -Math.sin(s.car.a) * 20, vy: Math.cos(s.car.a) * 20, life: 1 }); s.puffT = 0.06;
  }
  for (const p of s.puffs) { p.x += p.vx * dt; p.y += p.vy * dt - 6 * dt; p.life -= dt * 1.3; }
  s.puffs = s.puffs.filter(p => p.life > 0);
  // vites: geri vitese geçiş sesi
  const goingBack = s.car.v < -1 || (inp.throttle < 0 && s.car.v < 5);
  if (goingBack && !s.wasBack) sfx.gear(); s.wasBack = goingBack;
  // park sensörü: gidilen yöndeki tampon biplesin
  const d = sensorDistances(level, s.car);
  s.sensor = { frontL: sensorLevel(d.front), rearL: sensorLevel(d.rear) };
  const moving = Math.abs(s.car.v) > 2 || inp.throttle !== 0;
  const L = !moving ? 0 : goingBack ? s.sensor.rearL : s.sensor.frontL;
  s.beepT -= dt;
  if (L && s.beepT <= 0) { sfx.beep(L); s.beepT = L === 3 ? 0.11 : L === 2 ? 0.24 : 0.48; }
  engineUpdate(true, s.car.v);
  // park: yeşil alanda durunca dolan çubuk
  if (isParked(level, s.car)) { s.parkProgress = Math.min(1, s.parkProgress + dt / (level.spot.kind === 'stop' ? 0.35 : level.spot.kind === 'exit' ? 0.05 : 0.6)); if (s.parkProgress >= 1) { if (s.stage < level.goals.length - 1) nextStage(); else finish(true); } }
  else s.parkProgress = inSpot(level, s.car) ? s.parkProgress * 0.9 : 0;
  updateHud();
  s.rec.push(snap(s));
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; clock += dt;
  if (screen === 'game' && !flat) update(dt);
  ctx.fillStyle = '#101317'; ctx.fillRect(0, 0, innerWidth, innerHeight);
  if (level && screen === 'game') {
    updateCamera(view, state, level);
    if (view.shake > 0.3) { view.ox += Math.round((Math.random() - 0.5) * view.shake * 2); view.oy += Math.round((Math.random() - 0.5) * view.shake * 2); view.shake *= Math.exp(-dt * 14); } else view.shake = 0;
    state.ghostPose = state.ghost && !state.done ? ghostPose(state.ghost, state.time) : null;
    drawScene(ctx, level, state, view, clock); drawTargetArrow();
  }
  else if (screen === 'missions') drawMenuBg(ctx, LEVELS[9], innerWidth, innerHeight, clock, view.dpr);
  else if (screen === 'gacha') { drawMenuBg(ctx, LEVELS[9], innerWidth, innerHeight, clock, view.dpr); tickGacha(dt); }
  else if (screen === 'replay' && replay) {
    replay.t += dt; if (replay.t > replay.sim.duration + 1.5) replay.t = 0;
    const st = replay.sim.at(replay.t);
    updateCamera(view, st, level); drawScene(ctx, level, st, view, clock);
    $('#rp-fill').style.width = (100 * Math.min(1, replay.t / Math.max(0.01, replay.sim.duration))) + '%';
    $('#rp-time').textContent = st.time.toFixed(1) + ' sn';
  }
  else if (screen === 'home') drawMenuBg(ctx, homeBg ?? LEVELS[9], innerWidth, innerHeight, clock, view.dpr, 0.6);
  else drawMenuBg(ctx, LEVELS[9], innerWidth, innerHeight, clock, view.dpr);
  // son can: kenarlarda kırmızı nabız
  if (screen === 'game' && state && !state.done && state.hits > 0 && maxHits() - state.hits === 1) {
    const a = 0.18 + 0.12 * (Math.floor(clock * 3) & 1), e = 14; ctx.fillStyle = `rgba(255,40,50,${a})`;
    ctx.fillRect(0, 0, innerWidth, e); ctx.fillRect(0, innerHeight - e, innerWidth, e); ctx.fillRect(0, 0, e, innerHeight); ctx.fillRect(innerWidth - e, 0, e, innerHeight);
  }
  // ekran flaşı ve pixel konfeti (ekran uzayında)
  if (view.flash > 0) { ctx.globalAlpha = Math.min(1, view.flash) * 0.6; ctx.fillStyle = view.flashColor; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.globalAlpha = 1; view.flash -= dt * 2.2; }
  for (const p of confetti) { p.vy += 900 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; ctx.fillStyle = p.c; if (p.bm) { const X = Math.round(p.x), Y = Math.round(p.y); p.bm.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') ctx.fillRect(X + i * p.s, Y + j * p.s, p.s, p.s); }); continue; } ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, (Math.floor(p.life * 12) & 1) ? p.s : Math.max(2, p.s >> 1)); }
  confetti = confetti.filter(p => p.life > 0 && p.y < innerHeight + 20);
  drawWipe(dt);
  requestAnimationFrame(frame);
}

const CONF = ['#ffd34d', '#5cf08f', '#ff4d5a', '#4da3ff', '#ffffff', '#ff8fd0'];
function burst(x, y, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 250 + Math.random() * 520; confetti.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 380, s: 4 + 2 * Math.floor(Math.random() * 3), c: CONF[i % CONF.length], life: 1.6 + Math.random() }); }
}
// Kutlama: mağazadan takılan şekil varsa onunla, yoksa düz konfeti
function party(x, y, n) {
  const P = equipped('party'), from = confetti.length; burst(x, y, P ? Math.round(n * 0.7) : n);
  if (P) for (const [i, p] of confetti.slice(from).entries()) { p.c = P.colors[i % P.colors.length]; p.bm = bitmap(P.icon); p.s = 2 + (i % 3); }
}
function slam(text, color) {
  const el = $('#slam'); el.textContent = text; el.style.color = color; el.hidden = false;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}

const stars = (n, px) => Array.from({ length: 3 }, (_, i) => ic('star', i < n ? '#ffd34d' : '#00000030', px, i < n ? undefined : null)).join('');
// sonuç ekranında yıldızlar sırayla 'pat' diye gelir
const starsHtml = (n, px) => Array.from({ length: 3 }, (_, i) => `<span class="pop" style="animation-delay:${0.1 + i * 0.26}s">${ic('star', i < n ? '#ffd34d' : '#00000040', px, i < n ? undefined : null)}</span>`).join('');

// ---------- düğmeler
$('#btn-menu').onclick = () => go(leave);
$('#btn-restart').onclick = restart;
// ---------- hile modu (test)
$('#btn-skip').onclick = () => { if (LEVELS.some(l => l.id === level.id + 1)) start(level.id + 1); else showMenu(); };
$('#ch-coins').onclick = () => { addCoins(1000); for (let i = 0; i < 5; i++) setTimeout(() => sfx.coin(i), i * 70); showHome(); };
$('#ch-off').onclick = () => { toggleCheat(); showHome(); toast('Hile modu kapandı'); };
let verTaps = 0, verT = 0;
document.querySelector('.ver').addEventListener('click', e => {
  if (e.target.closest('a')) return;
  clearTimeout(verT); verT = setTimeout(() => (verTaps = 0), 1500);
  if (++verTaps >= 5) { verTaps = 0; const on = toggleCheat(); showHome(); toast(on ? 'Hile modu açık: bütün bölümler açık, oyunda "Atla" düğmesi' : 'Hile modu kapandı'); }
});
$('#res-retry').onclick = restart;

// ---------- tekrar ve video
let replay = null;
function showReplay() {
  if (!state?.rec?.length) return;
  replay = { sim: new ReplaySim(state.rec), t: 0 };
  screen = 'replay'; engineUpdate(false, 0); layout(); setScreen('replay');
  $('#rp-label').textContent = `TEKRAR · ${level.id}. ${level.name}`;
  setVideoButton();
}
function setVideoButton() {
  const b = $('#rp-video');
  if (!videoType()) { b.hidden = true; $('#rp-note').textContent = 'Bu tarayıcı video kaydetmeyi desteklemiyor.'; return; }
  b.hidden = false; b.disabled = false; $('#rp-note').textContent = '';
  b.textContent = state.video ? 'Telefona kaydet' : 'Videoyu indir';
}
$('#res-replay').onclick = showReplay;
$('#rp-again').onclick = () => { if (replay) replay.t = 0; };
$('#rp-close').onclick = () => { replay = null; screen = 'game'; layout(); setScreen('result'); };
$('#rp-video').onclick = async () => {
  const b = $('#rp-video'), st = state;
  if (st.video) { // hazır video: dokunuşun içinde paylaş/indir (iOS paylaşım menüsü dokunuş ister)
    const r = await saveVideo(st.video, `park-ustasi-bolum-${level.id}`);
    $('#rp-note').textContent = r === 'download' ? 'Video indirildi.' : r === 'share' ? 'Video kaydedildi.' : '';
    return;
  }
  b.disabled = true; $('#rp-note').textContent = 'Video hazırlanıyor, ekranı kapatma...';
  try {
    st.video = await recordVideo(level, st.rec, st.result, p => { b.textContent = `Hazırlanıyor %${Math.round(p * 100)}`; });
    if (state !== st) return;
    b.disabled = false; b.textContent = 'Telefona kaydet';
    $('#rp-note').textContent = 'Video hazır. Kaydetmek için dokun.';
  } catch (e) { b.disabled = false; b.textContent = 'Videoyu indir'; $('#rp-note').textContent = 'Video hazırlanamadı: ' + (e.message || e); }
};
$('#res-next').onclick = () => go(() => start(level.id + 1));
$('#res-menu').onclick = () => go(leave);
$('#res-done').onclick = () => go(leave);
addEventListener('keydown', e => {
  if (screen !== 'game' || flat) return;
  if (e.code === 'KeyR') restart();
  if (e.code === 'Escape') leave();
  if (e.code === 'Enter' && state?.done && !$('#res-next').hidden) start(level.id + 1);
});
input.bindTouch($('#controls'));
// pixel ikonlar
$('#btn-menu').innerHTML = ic('menu', '#fff', 4); $('#btn-restart').innerHTML = ic('restart', '#fff', 3);
$('#pg-prev').innerHTML = ic('left', '#fff', 3); $('#pg-next').innerHTML = ic('right', '#fff', 3);
const soundIcon = () => { $('#btn-sound').innerHTML = ic(isMuted() ? 'mute' : 'sound', isMuted() ? '#8a929c' : '#fff', 3); };
$('#btn-sound').onclick = () => { setMuted(!isMuted()); soundIcon(); };
function musicBtn() { $('#h-music').textContent = isMusicMuted() ? 'Müzik: kapalı' : 'Müzik: açık'; }
$('#h-music').onclick = () => { setMusicMuted(!isMusicMuted()); musicBtn(); if (!isMusicMuted()) startMusic('menu'); };
soundIcon();
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { unlock(); unlockMusic(); }, { passive: true });
for (const [k, n, c] of [['left', 'left', '#fff'], ['right', 'right', '#fff'], ['down', 'rev', '#fff'], ['up', 'up', '#fff']]) $(`.pad[data-k="${k}"]`).innerHTML = ic(n, c, 6);
$('#h-shop').innerHTML = `${ic('bag', '#fff', 3)} Mağaza`;
for (const [id, n] of [['garage', 'car'], ['gacha', 'capsule'], ['missions', 'list'], ['ach', 'medal']]) $(`#btn-${id} .tic`).innerHTML = ic(n, '#fff', n === 'medal' ? 3 : 4);
$('#res-next').innerHTML = `Sonraki ${ic('next', '#fff', 3)}`;
onArtReady(() => {}); // görseller yüklenince sahne kendini yeniler (önbellek anahtarı)

layout(); showHome(); requestAnimationFrame(frame);

// test ve hata ayıklama için (oyunu etkilemez)
window.__park = { get state() { return state; }, get screen() { return screen; }, start, LEVELS, artPng: id => levelArt(LEVELS.find(l => l.id === id)).bg.toDataURL(), genPng: n => levelArt({ ...generate(n), id: 'g' + n }).bg.toDataURL() };

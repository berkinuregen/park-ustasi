// Günlük görevler ve günlük giriş ödülü. Her gün (yerel tarih) tarihten tohumlanan 3 görev gelir.
// Olaylar: { type: 'finish', ok, stars, hits, perfect, backIn, mode, theme, weather, coins, cup } ve { type: 'pull' }.
import { addCoins } from './garage.js';
import { highestUnlocked } from './progress.js';
const KEY = 'park-ustasi.gunluk';

// kind: bir günde aynı türden iki görev gelmez; min: görevin çıkması için açılmış olması gereken bölüm;
// add: olay başına ilerleme (yoksa 1)
const MODES = 13, won = e => e.type === 'finish' && e.ok;
const POOL = [
  { id: 'finish', kind: 'count', text: n => `${n} bölüm bitir`, goal: [3, 4, 5], reward: 40, test: e => e.type === 'finish' && e.ok },
  { id: 'clean', kind: 'skill', text: n => `${n} kez hiç çarpmadan park et`, goal: [2, 3], reward: 50, test: e => e.type === 'finish' && e.ok && e.hits === 0 },
  { id: 'three', kind: 'skill', text: n => `${n} bölümde 3 yıldız al`, goal: [1, 2, 3], reward: 50, test: e => e.type === 'finish' && e.stars === 3 },
  { id: 'perfect', kind: 'precision', text: n => (n > 1 ? `${n} kez MÜKEMMEL park yap` : 'MÜKEMMEL park yap'), goal: [1, 2], reward: 60, test: e => e.type === 'finish' && e.perfect },
  { id: 'reverse', kind: 'precision', text: n => `${n} kez geri geri park et`, goal: [1, 2], reward: 45, test: e => e.type === 'finish' && e.ok && e.backIn },
  { id: 'pull', kind: 'capsule', min: Infinity, /* kapsül artık her gün alınamaz; eski kayıtlar için duruyor */ text: () => 'Bir kapsül aç', goal: [1], reward: 30, test: e => e.type === 'pull' },
  { id: 'valet', kind: 'mode', min: MODES, text: n => `${n} vale bölümü bitir`, goal: [1, 2], reward: 60, test: e => won(e) && e.mode === 'valet' },
  { id: 'delivery', kind: 'mode', min: MODES, text: n => `${n} teslimat bölümü bitir`, goal: [1, 2], reward: 60, test: e => won(e) && e.mode === 'delivery' },
  { id: 'exit', kind: 'mode', min: MODES, text: n => `${n} çıkış bölümü bitir`, goal: [1, 2], reward: 60, test: e => won(e) && e.mode === 'exit' },
  { id: 'rush', kind: 'mode', min: MODES, text: n => `${n} zamana karşı bölümü bitir`, goal: [1, 2], reward: 60, test: e => won(e) && e.mode === 'rush' },
  { id: 'weather', kind: 'weather', min: MODES, text: n => `Gece, yağmur veya karda ${n} kez park et`, goal: [1, 2], reward: 50, test: e => won(e) && !!e.weather },
  { id: 'coins', kind: 'coins', min: MODES, text: n => `Haritalarda ${n} coin topla`, goal: [3, 5], reward: 25, test: e => won(e) && e.coins > 0, add: e => e.coins },
  { id: 'cup', kind: 'cup', min: MODES, text: n => `Haftalık Kupa’da ${n} bölüm bitir`, goal: [1, 2], reward: 50, test: e => won(e) && !!e.cup },
];

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function seedRng(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296); }
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000);

export function makeDay(date, hi = 1) {
  const r = seedRng('park' + date), pick = a => a[Math.floor(r() * a.length)], open = POOL.filter(m => hi >= (m.min ?? 1));
  const kinds = [...new Set(open.map(m => m.kind))], out = [];
  while (out.length < 3) {
    const kind = kinds.splice(Math.floor(r() * kinds.length), 1)[0], m = pick(open.filter(x => x.kind === kind)), goal = pick(m.goal);
    out.push({ id: m.id, goal, prog: 0, claimed: false, reward: m.reward + (goal - 1) * 15 });
  }
  return out;
}

export function loadDaily(date = today()) {
  let d; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { d = null; }
  d ??= { date: null, missions: [], streak: 0, lastLogin: null, bonusFor: null };
  if (d.date !== date) { d.date = date; d.missions = makeDay(date, highestUnlocked()); }
  return d;
}
const save = d => localStorage.setItem(KEY, JSON.stringify(d));
const defOf = m => POOL.find(p => p.id === m.id); // eski/yeni sürümden kalan bilinmeyen görev: undefined
export const describe = m => defOf(m)?.text(m.goal) ?? 'Süresi geçmiş görev';

// Günün ilk girişi: seri ödülü (50, 60, ... 100 coin). Bugün zaten alındıysa null.
export function claimLogin(date = today()) {
  const d = loadDaily(date); if (d.lastLogin === date) return null;
  d.streak = d.lastLogin && dayDiff(d.lastLogin, date) === 1 ? d.streak + 1 : 1;
  d.lastLogin = date; save(d);
  const coins = Math.min(100, 40 + d.streak * 10), w = addCoins(coins);
  return { coins, streak: d.streak, total: w.coins };
}

// Olay → ilerleme. Yeni tamamlanan görevleri döndürür.
export function missionEvent(e, date = today()) {
  const d = loadDaily(date), done = [];
  for (const m of d.missions) {
    const p = defOf(m); if (m.prog >= m.goal || !p?.test(e)) continue;
    m.prog = Math.min(m.goal, m.prog + (p.add?.(e) ?? 1)); if (m.prog >= m.goal) done.push(m);
  }
  save(d); return done;
}
export function claimMission(i, date = today()) {
  const d = loadDaily(date), m = d.missions[i];
  if (!m || m.claimed || m.prog < m.goal) return null;
  m.claimed = true; save(d); return { reward: m.reward, total: addCoins(m.reward).coins };
}
export const claimable = (date = today()) => loadDaily(date).missions.filter(m => !m.claimed && m.prog >= m.goal).length;

// Günlük görevler ve günlük giriş ödülü. Her gün (yerel tarih) tarihten tohumlanan 3 görev gelir.
// Olaylar: { type: 'finish', ok, stars, hits, perfect, dir } ve { type: 'pull' }.
import { addCoins } from './garage.js';
const KEY = 'park-ustasi.gunluk';

const POOL = [
  { id: 'finish', text: n => `${n} bölüm bitir`, goal: [3, 4, 5], reward: 40, test: e => e.type === 'finish' && e.ok },
  { id: 'clean', text: n => `${n} kez hiç çarpmadan park et`, goal: [2, 3], reward: 50, test: e => e.type === 'finish' && e.ok && e.hits === 0 },
  { id: 'three', text: n => `${n} bölümde 3 yıldız al`, goal: [1, 2, 3], reward: 50, test: e => e.type === 'finish' && e.stars === 3 },
  { id: 'perfect', text: n => (n > 1 ? `${n} kez MÜKEMMEL park yap` : 'MÜKEMMEL park yap'), goal: [1, 2], reward: 60, test: e => e.type === 'finish' && e.perfect },
  { id: 'reverse', text: n => `${n} kez geri geri park et`, goal: [1, 2], reward: 45, test: e => e.type === 'finish' && e.ok && e.backIn },
  { id: 'pull', text: () => 'Bir kapsül aç', goal: [1], reward: 30, test: e => e.type === 'pull' },
];

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function seedRng(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296); }
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 86400000);

function makeDay(date) {
  const r = seedRng('park' + date), pool = [...POOL], out = [];
  while (out.length < 3) { const m = pool.splice(Math.floor(r() * pool.length), 1)[0], goal = m.goal[Math.floor(r() * m.goal.length)]; out.push({ id: m.id, goal, prog: 0, claimed: false, reward: m.reward + (goal - 1) * 15 }); }
  return out;
}

export function loadDaily(date = today()) {
  let d; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { d = null; }
  d ??= { date: null, missions: [], streak: 0, lastLogin: null, bonusFor: null };
  if (d.date !== date) { d.date = date; d.missions = makeDay(date); }
  return d;
}
const save = d => localStorage.setItem(KEY, JSON.stringify(d));
export const describe = m => POOL.find(p => p.id === m.id).text(m.goal);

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
    if (m.prog >= m.goal || !POOL.find(p => p.id === m.id).test(e)) continue;
    m.prog++; if (m.prog >= m.goal) done.push(m);
  }
  save(d); return done;
}
export function claimMission(i, date = today()) {
  const d = loadDaily(date), m = d.missions[i];
  if (!m || m.claimed || m.prog < m.goal) return null;
  m.claimed = true; save(d); return { reward: m.reward, total: addCoins(m.reward).coins };
}
export const claimable = (date = today()) => loadDaily(date).missions.filter(m => !m.claimed && m.prog >= m.goal).length;

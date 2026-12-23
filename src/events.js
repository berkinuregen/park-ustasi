// Haftalık Kupa: her ISO haftasında (yerel tarih) 5 bölüm, haftaya özel isim ve hava. Bölümler oyuncunun açtığı
// aralıktan haftaya göre seçilir ve kupa ilk açıldığında o hafta için sabitlenir. Bölüm başına en iyi puan sayılır.
import { addCoins } from './garage.js';
import { highestUnlocked } from './progress.js';
const KEY = 'park-ustasi.kupa';

const TWISTS = [
  { name: 'Gece Vardiyası', weather: 'night' }, { name: 'Sağanak Kupası', weather: 'rain' }, { name: 'Kartopu Kupası', weather: 'snow' },
  { name: 'Dolunay Kupası', weather: 'night' }, { name: 'Islak Asfalt', weather: 'rain' }, { name: 'Buzlu Yollar', weather: 'snow' },
  { name: 'Şehir Işıkları', weather: 'night' }, { name: 'Gök Gürültüsü', weather: 'rain' }, { name: 'Kış Lastiği', weather: 'snow' },
];
// Bölüm başına en çok 450 puan (3 yıldız 300 + süre 100 + çarpmasız 50), toplam 2250
export const CUP_TIERS = [
  { id: 'bronze', name: 'Bronz', points: 750, reward: 100 },
  { id: 'silver', name: 'Gümüş', points: 1300, reward: 200 },
  { id: 'gold', name: 'Altın', points: 1800, reward: 350 },
];

const isoDay = d => d.getDay() || 7;
export function isoWeek(d = new Date()) {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 4 - isoDay(d), 12); // haftanın perşembesi yılı belirler
  const n = 1 + Math.floor(Math.round((t - new Date(t.getFullYear(), 0, 1, 12)) / 86400000) / 7);
  return `${t.getFullYear()}-W${String(n).padStart(2, '0')}`;
}
function seedRng(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296); }

// Aralığı 5 eşit dilime böl, her dilimden bir bölüm: kolaydan zora, hep farklı
function pickLevels(week, hi) {
  const r = seedRng('kupa' + week), n = Math.max(10, hi);
  for (let i = 0; i < 3; i++) r();
  return Array.from({ length: 5 }, (_, i) => { const a = Math.floor((n * i) / 5), b = Math.floor((n * (i + 1)) / 5); return a + 1 + Math.floor(r() * (b - a)); });
}
// Hafta numarasıyla sırayla döner: art arda iki hafta aynı hava gelmez
export function cupTwist(d = new Date()) {
  const thu = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 4 - isoDay(d), 12);
  return TWISTS[Math.floor(Math.round(thu / 86400000) / 7) % TWISTS.length];
}

const stored = week => { try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); return c?.week === week && Array.isArray(c.levels) ? c : null; } catch { return null; } };
const save = c => localStorage.setItem(KEY, JSON.stringify({ week: c.week, levels: c.levels, scores: c.scores, claimed: c.claimed }));
function view(c, d) {
  const total = Object.values(c.scores).reduce((a, b) => a + b, 0);
  return { ...c, ...cupTwist(d), total, daysLeft: 8 - isoDay(d),
    tiers: CUP_TIERS.map(t => ({ ...t, done: total >= t.points, claimed: c.claimed.includes(t.id) })) };
}

// → { week, name, weather, levels: [id], scores: {id: puan}, claimed: [tier], total, daysLeft, tiers: [{id,name,points,reward,done,claimed}] }
export function loadCup(d = new Date()) {
  const week = isoWeek(d);
  let c = stored(week);
  if (!c) { c = { week, levels: pickLevels(week, highestUnlocked()), scores: {}, claimed: [] }; save(c); }
  return view(c, d);
}
// Kupa henüz açılmadıysa bölümleri sabitlemeden null döner (ana menü için)
export const peekCup = (d = new Date()) => { const c = stored(isoWeek(d)); return c ? view(c, d) : null; };

export function cupScore({ stars, hits, time, par }) {
  return stars * 100 + Math.min(100, Math.max(0, Math.round((par * 1.5 - time) * 5))) + (hits ? 0 : 50);
}
export function cupEvent(e, d = new Date()) {
  const c = loadCup(d); if (!e.ok || !c.levels.includes(e.id)) return null;
  const score = cupScore(e), old = c.scores[e.id] ?? 0, improved = score > old;
  if (improved) { c.scores[e.id] = score; save(c); }
  return { score, best: Math.max(score, old), improved };
}
export function claimCup(tier, d = new Date()) {
  const c = peekCup(d), t = c?.tiers.find(x => x.id === tier);
  if (!t || !t.done || t.claimed) return null;
  c.claimed.push(tier); save(c);
  return { reward: t.reward, total: addCoins(t.reward).coins };
}
export const cupClaimable = (d = new Date()) => peekCup(d)?.tiers.filter(t => t.done && !t.claimed).length ?? 0;

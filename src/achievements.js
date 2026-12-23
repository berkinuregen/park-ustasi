// Başarımlar: kalıcı hedefler. Sayaçların bir kısmı (bölüm, yıldız, araba) doğrudan kayıtlardan okunur,
// böylece eski oyuncular da hak ettiklerini hemen alır; kalanı bölüm sonu olaylarıyla birikir.
// Olaylar: { type: 'finish', ok, stars, hits, perfect, backIn, id, mode, theme, weather, coins, cup }, { type: 'pull' }, { type: 'cup', tier }.
import { addCoins, loadWallet, CARS } from './garage.js';
import { loadProgress } from './progress.js';
const KEY = 'park-ustasi.basarim';

// stat: hangi sayaç; goal: hedef. Aynı sayacın birkaç kademesi olabilir.
const LIST = [
  { id: 'level1', name: 'İlk Park', desc: 'İlk bölümünü bitir', icon: 'car', stat: 'levels', goal: 1, reward: 20 },
  { id: 'level25', name: 'Çırak', desc: '25 farklı bölüm bitir', icon: 'car', stat: 'levels', goal: 25, reward: 80 },
  { id: 'level100', name: 'Kalfa', desc: '100 farklı bölüm bitir', icon: 'car', stat: 'levels', goal: 100, reward: 250 },
  { id: 'level300', name: 'Park Ustası', desc: '300 farklı bölüm bitir', icon: 'trophy', stat: 'levels', goal: 300, reward: 1000 },
  { id: 'star50', name: 'Yıldız Avcısı', desc: '50 yıldız topla', icon: 'star', stat: 'stars', goal: 50, reward: 80 },
  { id: 'star250', name: 'Takımyıldız', desc: '250 yıldız topla', icon: 'star', stat: 'stars', goal: 250, reward: 250 },
  { id: 'star750', name: 'Galaksi', desc: '750 yıldız topla', icon: 'star', stat: 'stars', goal: 750, reward: 750 },
  { id: 'clean10', name: 'Çiziksiz', desc: '10 kez hiç çarpmadan park et', icon: 'heart', stat: 'clean', goal: 10, reward: 60 },
  { id: 'clean100', name: 'Pamuk Eller', desc: '100 kez hiç çarpmadan park et', icon: 'heart', stat: 'clean', goal: 100, reward: 300 },
  { id: 'perfect5', name: 'Milimetrik', desc: '5 kez MÜKEMMEL park yap', icon: 'medal', stat: 'perfect', goal: 5, reward: 80 },
  { id: 'perfect50', name: 'Cetvel Gibi', desc: '50 kez MÜKEMMEL park yap', icon: 'medal', stat: 'perfect', goal: 50, reward: 350 },
  { id: 'reverse20', name: 'Ayna Ustası', desc: '20 kez geri geri park et', icon: 'rev', stat: 'reverse', goal: 20, reward: 120 },
  { id: 'coin25', name: 'Bozuk Para', desc: 'Haritalarda 25 coin topla', icon: 'coin', stat: 'coins', goal: 25, reward: 60 },
  { id: 'coin200', name: 'Kumbara', desc: 'Haritalarda 200 coin topla', icon: 'coin', stat: 'coins', goal: 200, reward: 250 },
  { id: 'car5', name: 'Küçük Garaj', desc: '5 araban olsun', icon: 'capsule', stat: 'cars', goal: 5, reward: 60 },
  { id: 'carall', name: 'Koleksiyoncu', desc: 'Bütün arabaları topla', icon: 'capsule', stat: 'cars', goal: CARS.length, reward: 600 },
  { id: 'valet10', name: 'Vale', desc: '10 vale bölümü bitir', icon: 'key', stat: 'valet', goal: 10, reward: 150 },
  { id: 'delivery10', name: 'Kurye', desc: '10 teslimat bölümü bitir', icon: 'box', stat: 'delivery', goal: 10, reward: 150 },
  { id: 'exit10', name: 'Çıkış Yolu', desc: '10 çıkış bölümü bitir', icon: 'exit', stat: 'exit', goal: 10, reward: 150 },
  { id: 'rush10', name: 'Saate Karşı', desc: '10 zamana karşı bölümü bitir', icon: 'clock', stat: 'rush', goal: 10, reward: 150 },
  { id: 'weather20', name: 'Her Havada', desc: 'Gece, yağmur veya karda 20 kez park et', icon: 'moon', stat: 'weather', goal: 20, reward: 120 },
  { id: 'theme10', name: 'Gezgin', desc: '10 farklı mekânda park et', icon: 'exit', stat: 'themes', goal: 10, reward: 200 },
  { id: 'cup10', name: 'Yarışmacı', desc: 'Kupada 10 kez bölüm bitir', icon: 'trophy', stat: 'cup', goal: 10, reward: 100 },
  { id: 'cupgold', name: 'Altın Kupa', desc: 'Haftalık Kupa’da altın al', icon: 'trophy', stat: 'gold', goal: 1, reward: 200 },
  { id: 'buy1', name: 'İlk Alışveriş', desc: 'Mağazadan bir şey al', icon: 'bag', stat: 'buys', goal: 1, reward: 50 },
  { id: 'looks8', name: 'Modifiyeci', desc: 'Mağazadan 8 görünüm al', icon: 'bag', stat: 'looks', goal: 8, reward: 400 },
  { id: 'streak7', name: 'Müdavim', desc: '7 gün üst üste gel', icon: 'heart', stat: 'streak', goal: 7, reward: 150 },
];

const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const save = s => localStorage.setItem(KEY, JSON.stringify(s));

// Kayıtlardan doğrudan okunan sayaçlar (+ henüz kaydedilmemiş olabilecek bölüm sonucu)
function progOf(s, e) {
  const st = { ...loadProgress().stars };
  if (e?.type === 'finish' && e.ok && e.id != null) st[e.id] = Math.max(st[e.id] ?? 0, e.stars ?? 0);
  const v = Object.values(st);
  return { ...s.n, levels: v.filter(x => x > 0).length, stars: v.reduce((a, b) => a + b, 0), cars: CARS.filter(c => loadWallet().owned.includes(c.id)).length,
    themes: s.themes.length, streak: Math.max(s.n.streak ?? 0, read('park-ustasi.gunluk')?.streak ?? 0) };
}
function load() {
  const s = read(KEY);
  if (s?.n) return { n: {}, themes: [], done: [], claimed: [], ...s };
  // ilk açılış: eski kayıtlardan başlat; zaten hak edilmişler bildirim yağdırmadan "alınabilir" olur
  const picked = Object.values(read('park-ustasi.toplanan') ?? {}).reduce((a, x) => a + (x?.length ?? 0), 0);
  const f = { n: { coins: picked }, themes: [], done: [], claimed: [] }, p = progOf(f);
  f.done = LIST.filter(a => (p[a.stat] ?? 0) >= a.goal).map(a => a.id);
  save(f); return f;
}

// Olay → yeni tamamlanan başarımlar [{ id, name, reward }]
export function achievementEvent(e) {
  const s = load(), n = s.n, inc = (k, v = 1) => { n[k] = (n[k] ?? 0) + v; };
  if (e.type === 'finish' && e.ok) {
    if (!e.hits) inc('clean');
    if (e.perfect) inc('perfect');
    if (e.backIn) inc('reverse');
    if (e.coins > 0) inc('coins', e.coins);
    if (['valet', 'delivery', 'exit', 'rush'].includes(e.mode)) inc(e.mode);
    if (e.weather) inc('weather');
    if (e.cup) inc('cup');
    if (e.theme && !s.themes.includes(e.theme)) s.themes.push(e.theme);
  }
  if (e.type === 'buy') { inc('buys'); if (e.kind !== 'power') inc('looks'); }
  if (e.type === 'cup' && e.tier === 'gold') inc('gold');
  const p = progOf(s, e); n.streak = p.streak;
  const fresh = LIST.filter(a => !s.done.includes(a.id) && (p[a.stat] ?? 0) >= a.goal);
  s.done.push(...fresh.map(a => a.id)); save(s);
  return fresh.map(({ id, name, reward }) => ({ id, name, reward }));
}

export function listAchievements() {
  const s = load(), p = progOf(s);
  return LIST.map(({ id, name, desc, icon, stat, goal, reward }) => {
    const done = s.done.includes(id) || (p[stat] ?? 0) >= goal;
    return { id, name, desc, icon, prog: done ? goal : p[stat] ?? 0, goal, claimed: s.claimed.includes(id), done, reward };
  });
}
export function claimAchievement(id) {
  const a = listAchievements().find(x => x.id === id);
  if (!a || !a.done || a.claimed) return null;
  const s = load(); s.claimed.push(id); if (!s.done.includes(id)) s.done.push(id); save(s);
  return { id, reward: a.reward, total: addCoins(a.reward).coins };
}
export const claimableAch = () => listAchievements().filter(a => a.done && !a.claimed).length;

import { describe, it, expect, beforeEach } from 'vitest';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
const A = await import('../src/achievements.js');
const G = await import('../src/garage.js');
const { ic } = await import('../src/icons.js');
const FIN = { type: 'finish', ok: true, stars: 3, hits: 0, perfect: false, backIn: false, id: 1, mode: 'park', theme: 'city', weather: '', time: 9, par: 10, coins: 0, cup: false };
const get = id => A.listAchievements().find(a => a.id === id);
const starsUpTo = (n, s = 3) => { store['park-ustasi.v1'] = JSON.stringify({ stars: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, s])) }); };

describe('başarımlar', () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it('liste: benzersiz kimlikler, çizilebilir ikonlar, yeni oyuncuda hiçbiri tamam değil', () => {
    const l = A.listAchievements(); expect(l.length).toBeGreaterThanOrEqual(22); expect(new Set(l.map(a => a.id)).size).toBe(l.length);
    for (const a of l) { expect(ic(a.icon), a.id).toContain('<svg'); expect(a.done, a.id).toBe(false); expect(a.reward).toBeGreaterThan(0); }
    expect(A.claimableAch()).toBe(0);
  });
  it('eski kayıtlar sayılır: yıldızlar, arabalar, toplanan coinler', () => {
    starsUpTo(30); store['park-ustasi.toplanan'] = JSON.stringify({ 12: [0, 1], 13: [2] });
    G.saveWallet({ coins: 0, owned: ['sport', 'melocar', 'sedan', 'van', 'suv'], pity: 0, pulls: 3 });
    expect(get('level25').done).toBe(true); expect(get('star50').done).toBe(true); expect(get('car5').done).toBe(true); expect(get('coin25').prog).toBe(3);
    expect(get('level100').prog).toBe(30);
    expect(A.achievementEvent({ ...FIN }).map(a => a.id)).toEqual([]); // geçmişten gelenler bildirim olarak yağmaz
  });
  it('bölüm sonu olayı ilerletir ve yeni tamamlananı bir kez bildirir; yıldızın önce kaydedilmesi gerekmez', () => {
    A.listAchievements();
    expect(A.achievementEvent(FIN)).toEqual([{ id: 'level1', name: 'İlk Park', reward: 20 }]);
    starsUpTo(1); expect(A.achievementEvent(FIN)).toEqual([]);
    for (let i = 0; i < 8; i++) A.achievementEvent({ ...FIN, mode: 'valet', coins: 3, weather: 'rain', cup: true });
    expect(get('clean10').done).toBe(true); expect(get('valet10').prog).toBe(8); expect(get('coin25').prog).toBe(24); expect(get('cup10').prog).toBe(8); expect(get('weather20').prog).toBe(8);
  });
  it('kaza hiçbir şeyi ilerletmez', () => {
    const a = A.listAchievements(); expect(A.achievementEvent({ ...FIN, ok: false, stars: 0, hits: 3, coins: 5 })).toEqual([]); expect(A.listAchievements()).toEqual(a);
  });
  it('mekânlar farklı sayılır, altın kupa ayrı olaydır', () => {
    for (const theme of ['city', 'beach', 'city']) A.achievementEvent({ ...FIN, theme });
    expect(get('theme10').prog).toBe(2);
    expect(A.achievementEvent({ type: 'cup', tier: 'silver' })).toEqual([]);
    expect(A.achievementEvent({ type: 'cup', tier: 'gold' }).map(a => a.id)).toEqual(['cupgold']);
  });
  it('ödül bir kez alınır, bitmemişten alınmaz', () => {
    starsUpTo(1); const before = G.loadWallet().coins;
    expect(A.claimableAch()).toBe(1); expect(A.claimAchievement('level1')).toMatchObject({ reward: 20, total: before + 20 });
    expect(A.claimAchievement('level1')).toBeNull(); expect(A.claimAchievement('level300')).toBeNull(); expect(A.claimAchievement('yok')).toBeNull();
    expect(A.claimableAch()).toBe(0); expect(get('level1').claimed).toBe(true);
  });
  it('kapsül olayı ve bozuk kayıt çökertmez', () => {
    store['park-ustasi.basarim'] = '{bozuk'; expect(A.achievementEvent({ type: 'pull' })).toEqual([]);
  });
});

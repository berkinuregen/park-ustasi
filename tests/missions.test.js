import { describe, it, expect, beforeEach } from 'vitest';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
const M = await import('../src/missions.js');
const G = await import('../src/garage.js');

describe('günlük görevler', () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it('her gün 3 farklı görev, aynı gün hep aynı', () => {
    const a = M.loadDaily('2026-12-22').missions, b = M.loadDaily('2026-12-22').missions;
    expect(a).toHaveLength(3); expect(new Set(a.map(m => m.id)).size).toBe(3); expect(b).toEqual(a);
  });
  it('giriş serisi: ardışık günlerde artar, gün atlanınca sıfırlanır, aynı gün bir kez', () => {
    expect(M.claimLogin('2026-12-20').streak).toBe(1);
    expect(M.claimLogin('2026-12-20')).toBeNull();
    expect(M.claimLogin('2026-12-21').coins).toBe(60);
    expect(M.claimLogin('2026-12-23').streak).toBe(1);
  });
  it('olaylar ilerletir, tamamlanan görev bir kez ödül verir', () => {
    const date = '2026-12-22', d = M.loadDaily(date);
    for (let i = 0; i < 6; i++) { M.missionEvent({ type: 'finish', ok: true, stars: 3, hits: 0, perfect: true, backIn: true }, date); M.missionEvent({ type: 'pull' }, date); }
    const before = G.loadWallet().coins;
    d.missions.forEach((m, i) => expect(M.claimMission(i, date), m.id).not.toBeNull());
    expect(M.claimMission(0, date)).toBeNull();
    expect(G.loadWallet().coins).toBe(before + d.missions.reduce((a, m) => a + m.reward, 0));
  });
  it('kaza görev ilerletmez', () => {
    const date = '2026-12-24'; M.missionEvent({ type: 'finish', ok: false, stars: 0, hits: 3 }, date);
    expect(M.loadDaily(date).missions.every(m => m.prog === 0)).toBe(true);
  });
  it('13. bölümden önce yeni mod görevi çıkmaz; sonra çıkar; günün 3 görevi hep farklı türden', () => {
    const NEW = ['valet', 'delivery', 'exit', 'rush', 'weather', 'coins', 'cup'], KIND = { clean: 'skill', three: 'skill', perfect: 'precision', reverse: 'precision', valet: 'mode', delivery: 'mode', exit: 'mode', rush: 'mode' };
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const date = M.today(new Date(2026, 0, 1 + i));
      expect(M.makeDay(date, 12).some(m => NEW.includes(m.id)), date).toBe(false);
      for (const hi of [1, 13, 200]) { const day = M.makeDay(date, hi); expect(new Set(day.map(m => KIND[m.id] ?? m.id)).size, date).toBe(3); if (hi === 13) day.forEach(m => seen.add(m.id)); }
    }
    for (const id of NEW) expect(seen.has(id), id).toBe(true);
  });
  it('mod, coin ve kupa görevleri ilerler; coin adet kadar sayılır, hedefi aşmaz', () => {
    const date = '2026-12-22', mk = (id, goal) => ({ id, goal, prog: 0, claimed: false, reward: 10 });
    store['park-ustasi.gunluk'] = JSON.stringify({ date, missions: [mk('valet', 1), mk('coins', 5), mk('cup', 2)], streak: 2, lastLogin: date, bonusFor: null });
    const e = { type: 'finish', ok: true, stars: 2, hits: 1, mode: 'valet', coins: 3, cup: true };
    expect(M.missionEvent(e, date).map(m => m.id)).toEqual(['valet']); expect(M.missionEvent(e, date).map(m => m.id)).toEqual(['coins', 'cup']);
    expect(M.loadDaily(date).missions.map(m => m.prog)).toEqual([1, 5, 2]);
  });
  it('kayıttaki bilinmeyen görev çökertmez, kayıtlı gün korunur', () => {
    const date = '2026-12-22'; store['park-ustasi.gunluk'] = JSON.stringify({ date, missions: [{ id: 'yok', goal: 2, prog: 0, claimed: false, reward: 10 }], streak: 4, lastLogin: date });
    expect(M.missionEvent({ type: 'pull' }, date)).toEqual([]); expect(M.describe(M.loadDaily(date).missions[0])).toBeTypeOf('string'); expect(M.loadDaily(date).streak).toBe(4);
  });
  it('mükemmel park ödülü +15, tekrarda +5', () => { expect(G.levelReward(0, 3, true).total).toBe(90); expect(G.levelReward(3, 3, true).total).toBe(10); });
});

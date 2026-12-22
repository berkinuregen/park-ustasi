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
  it('mükemmel park ödülü +15', () => expect(G.levelReward(3, 3, true).total).toBe(40));
});

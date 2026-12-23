import { describe, it, expect, beforeEach } from 'vitest';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
const E = await import('../src/events.js');
const G = await import('../src/garage.js');
const starsUpTo = n => { store['park-ustasi.v1'] = JSON.stringify({ stars: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 2])) }); };
const D = new Date(2026, 11, 23), NEXT = new Date(2026, 11, 28);
const BEST = { ok: true, stars: 3, hits: 0, time: 5, par: 20 };

describe('haftalık kupa', () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it('ISO haftası: pazartesi başlar, yıl sınırı doğru', () => {
    expect(E.isoWeek(new Date(2026, 11, 27))).toBe('2026-W52'); expect(E.isoWeek(new Date(2026, 11, 28))).toBe('2026-W53');
    expect(E.isoWeek(new Date(2027, 0, 3))).toBe('2026-W53'); expect(E.isoWeek(new Date(2027, 0, 4))).toBe('2027-W01'); expect(E.isoWeek(new Date(2024, 11, 30))).toBe('2025-W01');
  });
  it('yeni oyuncu: 1-10 arasından 5 farklı bölüm; açılınca hafta boyunca sabit', () => {
    expect(E.peekCup(D)).toBeNull();
    const c = E.loadCup(D); expect(new Set(c.levels).size).toBe(5); expect(c.levels.every(i => i >= 1 && i <= 10)).toBe(true);
    starsUpTo(120); expect(E.loadCup(new Date(2026, 11, 27)).levels).toEqual(c.levels);
    const n = E.loadCup(NEXT); expect(n.week).not.toBe(c.week); expect(n.levels.every(i => i <= 121)).toBe(true); expect(n.levels[4]).toBeGreaterThan(90);
  });
  it('aynı hafta aynı aralık aynı bölümler; 300 tamamsa sınır aşılmaz', () => {
    starsUpTo(300); const a = E.loadCup(D).levels; delete store['park-ustasi.kupa']; expect(E.loadCup(D).levels).toEqual(a); expect(Math.max(...a)).toBeLessThanOrEqual(300);
  });
  it('art arda haftalarda hava değişir', () => {
    for (let i = 0; i < 60; i++) expect(E.cupTwist(new Date(2026, 11, 23 + 7 * i)).weather).not.toBe(E.cupTwist(new Date(2026, 11, 30 + 7 * i)).weather);
  });
  it('puan: yıldız + süre (en çok 100) + çarpmasız', () => {
    expect(E.cupScore({ stars: 3, hits: 0, time: 1, par: 20 })).toBe(450); expect(E.cupScore({ stars: 3, hits: 0, time: 20, par: 20 })).toBe(400); expect(E.cupScore({ stars: 1, hits: 2, time: 99, par: 20 })).toBe(100);
  });
  it('en iyi puan saklanır; kaza ve kupa dışı bölüm sayılmaz', () => {
    const id = E.loadCup(D).levels[0], out = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(i => !E.loadCup(D).levels.includes(i));
    expect(E.cupEvent({ ...BEST, id }, D)).toEqual({ score: 450, best: 450, improved: true });
    expect(E.cupEvent({ id, ok: true, stars: 1, hits: 1, time: 90, par: 20 }, D)).toEqual({ score: 100, best: 450, improved: false });
    expect(E.cupEvent({ ...BEST, id, ok: false }, D)).toBeNull(); expect(E.cupEvent({ ...BEST, id: out }, D)).toBeNull();
    expect(E.loadCup(D).total).toBe(450);
  });
  it('kademe ödülleri birer kez alınır, yeni hafta sıfırdan başlar', () => {
    const before = G.loadWallet().coins; expect(E.claimCup('bronze', D)).toBeNull();
    for (const id of E.loadCup(D).levels) E.cupEvent({ ...BEST, id }, D);
    expect(E.cupClaimable(D)).toBe(3); expect(E.claimCup('gold', D).reward).toBe(350); expect(E.claimCup('gold', D)).toBeNull(); expect(E.claimCup('yok', D)).toBeNull();
    expect(E.cupClaimable(D)).toBe(2); expect(G.loadWallet().coins).toBe(before + 350);
    expect(E.cupClaimable(NEXT)).toBe(0); expect(E.loadCup(NEXT).total).toBe(0);
  });
});

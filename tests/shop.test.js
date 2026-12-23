import { beforeEach, describe, expect, it } from 'vitest';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => delete store[k] };
const S = await import('../src/shop.js'), G = await import('../src/garage.js'), P = await import('../src/progress.js'), A = await import('../src/achievements.js');
const { ic } = await import('../src/icons.js');

describe('mağaza', () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it('coin yetmezse satılmaz, hiçbir şey değişmez', () => { expect(S.buy('glow', 'rainbow')).toBeNull(); expect(G.loadWallet().coins).toBe(150); expect(S.owns('glow', 'rainbow')).toBe(false); });
  it('görünüm bir kez alınır, takılıp çıkarılır; araba ve coin kaydı bozulmaz', () => {
    G.addCoins(1000); const own = G.loadWallet().owned; expect(S.buy('glow', 'cyan').price).toBe(500); expect(G.loadWallet()).toMatchObject({ coins: 650, owned: own });
    expect(S.buy('glow', 'cyan')).toBeNull(); expect(G.loadWallet().coins).toBe(650);
    S.equip('glow', 'cyan'); expect(S.equipped('glow').id).toBe('cyan'); S.equip('glow', 'cyan'); expect(S.equipped('glow')).toBeNull();
    S.equip('glow', 'gold'); expect(S.equipped('glow')).toBeNull(); // alınmamış takılamaz
  });
  it('güçler çantada birikir ve harcanır', () => { G.addCoins(1000); S.buy('power', 'life'); S.buy('power', 'life'); expect(S.countOf('life')).toBe(2); expect(S.spend('life')).toBe(true); expect(S.countOf('life')).toBe(1); expect(S.spend('skip')).toBe(false); });
  it('geçiş bileti sonraki bölümü açar, yıldız vermez, yıldızlar korunur', () => {
    P.saveStars(1, 3); P.skipLevel(2); const p = P.loadProgress(); expect(P.isUnlocked(p, 3)).toBe(true); expect(P.isUnlocked(p, 4)).toBe(false); expect(p.stars).toEqual({ 1: 3 }); P.saveStars(2, 1); expect(P.loadProgress().skipped[2]).toBe(1);
  });
  it('ürünlerin fiyatı, benzersiz kimliği ve ikonu var; alışveriş başarımı çalışıyor', () => {
    for (const l of [S.POWERS, S.PAINTS, ...Object.values(S.LOOKS)]) { expect(new Set(l.map(x => x.id)).size).toBe(l.length); for (const x of l) { expect(x.price).toBeGreaterThan(0); if (x.icon) expect(ic(x.icon)).toContain('<svg'); } }
    expect(A.achievementEvent({ type: 'buy', kind: 'power' }).map(a => a.id)).toEqual(['buy1']);
  });
});

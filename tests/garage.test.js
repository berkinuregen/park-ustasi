import { describe, it, expect, beforeEach } from 'vitest';
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => delete store[k] };
const G = await import('../src/garage.js');
import SPR from '../src/sprites.json';

describe('kapsül ve coin', () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it('başlangıç: 150 coin, Spor ve Melocar açık', () => {
    const w = G.loadWallet(); expect(w.coins).toBe(150); expect(w.owned).toEqual(expect.arrayContaining(['sport', 'melocar']));
  });
  it('bölüm ödülü: ilk 3 yıldız 75, tekrar 5 (günün bölümünde 25), 1→3 yıldız 45', () => {
    expect(G.levelReward(0, 3).total).toBe(75); expect(G.levelReward(3, 3).total).toBe(5); expect(G.levelReward(3, 1).total).toBe(5); expect(G.levelReward(3, 3, false, true).total).toBe(25); expect(G.levelReward(1, 3).total).toBe(45);
  });
  it('çekiliş 500 coin düşer, yetmezse çekilmez', () => {
    expect(G.pull(() => 0.99)).toBeNull(); G.addCoins(400);
    const r = G.pull(() => 0.99); expect(r.wallet.coins).toBe(50 + (r.dup ? r.refund : 0)); expect(G.pull(() => 0.99)).toBeNull();
  });
  it('oranlar yaklaşık doğru ve 10 çekilişte en az 1 epik', () => {
    const cnt = { common: 0, rare: 0, epic: 0, legend: 0 }; let since = 0, worst = 0;
    let seed = 7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 20000; i++) { G.addCoins(500); const r = G.pull(rnd); cnt[r.rarity]++; since = r.rarity === 'epic' || r.rarity === 'legend' ? 0 : since + 1; worst = Math.max(worst, since); }
    expect(worst).toBeLessThan(10);
    expect(cnt.legend / 20000).toBeGreaterThan(0.02); expect(cnt.legend / 20000).toBeLessThan(0.04);
    expect(cnt.common / 20000).toBeGreaterThan(0.5);
  });
  it('kopya araba coin iade eder, yeni araba koleksiyona girer', () => {
    G.addCoins(1000); const a = G.pull(() => 0.5); expect(a.dup).toBe(false);
    const b = G.pull(() => 0.5); expect(b.car.id).toBe(a.car.id); expect(b.dup).toBe(true); expect(b.refund).toBe(G.RARITY[b.rarity].refund);
  });
  it('her arabanın sprite\'ı var ve her nadirlikte kapsülden çıkacak araba var', () => {
    for (const c of G.CARS) if (!c.melo) expect(SPR[c.sprite], c.id).toBeTruthy();
    for (const k of Object.keys(G.RARITY)) expect(G.CARS.some(c => c.gacha && c.rarity === k), k).toBe(true);
  });
});

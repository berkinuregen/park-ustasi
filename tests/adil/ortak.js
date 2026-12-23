import { it, expect, describe } from 'vitest';
import { LEVELS } from '../../src/levels.js';
import { fair } from '../../tools/adil.mjs';
// Bölümler parçalara ayrılır: vitest dosyaları paralel çalıştırır
export const parca = (i, n) => describe('her bölüm insan payıyla geçilebiliyor', () => {
  it.each(LEVELS.filter(l => l.id % n === i).map(l => [l.id, l]))('bölüm %i', (_, l) => expect(fair(l), 'dar, çok manevralı ya da trafik yolu kapatıyor').not.toBeNull(), 60000);
});

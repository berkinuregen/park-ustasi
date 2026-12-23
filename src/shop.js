// Mağaza: coin karşılığı güçler (tüketilir) ve görünümler (kalıcı). Güçler yıldız kazandırmaz: çarpma ve süre yine sayılır.
import { COLORS, loadWallet, saveWallet } from './garage.js';
const KEY = 'park-ustasi.magaza';

export const RAINBOW = ['#ff4d5a', '#ff9a3d', '#ffd34d', '#5cf08f', '#4da3ff', '#c56bff'];
export const POWERS = [
  { id: 'life', name: 'Yedek Can', desc: 'Bölüme +1 canla başla', icon: 'heart', color: '#ff4d5a', price: 120 },
  { id: 'time', name: 'Ek Süre', desc: 'Zamana Karşı bölümünde +10 sn', icon: 'clock', color: '#9fd0ff', price: 100 },
  { id: 'skip', name: 'Geçiş Bileti', desc: 'Kaybettiğin bölümü yıldızsız geç', icon: 'next', color: '#5cf08f', price: 600 },
];
export const LOOKS = {
  glow: [
    { id: 'cyan', name: 'Buz', colors: ['#3cf2ff'], price: 500 }, { id: 'pink', name: 'Neon Pembe', colors: ['#ff4fd8'], price: 500 },
    { id: 'lime', name: 'Asit', colors: ['#9dff3c'], price: 500 }, { id: 'red', name: 'Kor', colors: ['#ff4a2e'], price: 700 },
    { id: 'gold', name: 'Altın', colors: ['#ffd34d'], price: 1200 }, { id: 'rainbow', name: 'Gökkuşağı', colors: RAINBOW, price: 2000 },
  ],
  trail: [
    { id: 'white', name: 'Tebeşir', colors: ['#f4f7fb'], price: 300 }, { id: 'pink', name: 'Sakız', colors: ['#ff6fc0'], price: 400 },
    { id: 'blue', name: 'Elektrik', colors: ['#4dc3ff'], price: 400 }, { id: 'fire', name: 'Alev', colors: ['#ffd34d', '#ff8a3d', '#ff4a2e'], price: 800 },
    { id: 'rainbow', name: 'Gökkuşağı', colors: RAINBOW, price: 1500 },
  ],
  party: [
    { id: 'heart', name: 'Kalpler', icon: 'heart', colors: ['#ff4d5a', '#ff8fd0'], price: 400 }, { id: 'star', name: 'Yıldızlar', icon: 'star', colors: ['#ffd34d', '#fff3b0'], price: 400 },
    { id: 'flake', name: 'Kar', icon: 'flake', colors: ['#ffffff', '#9fd0ff'], price: 400 }, { id: 'coin', name: 'Para Yağmuru', icon: 'coin', colors: ['#ffd34d', '#c99a1d'], price: 900 },
  ],
};
export const PAINTS = COLORS.filter(c => c.price);
const itemOf = (kind, id) => (kind === 'power' ? POWERS : kind === 'paint' ? PAINTS : LOOKS[kind])?.find(x => x.id === id);

export function loadShop() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  return { own: [], on: {}, bag: {}, ...s };
}
const save = s => { localStorage.setItem(KEY, JSON.stringify(s)); return s; };
export const owns = (kind, id, s = loadShop()) => s.own.includes(kind + ':' + id);
export const countOf = id => loadShop().bag[id] ?? 0;

// Satın al: yetmezse ya da zaten varsa null. Güçler çantaya girer, görünümler kalıcıdır.
export function buy(kind, id) {
  const it = itemOf(kind, id), s = loadShop(), w = loadWallet();
  if (!it || w.coins < it.price || (kind !== 'power' && owns(kind, id, s))) return null;
  if (kind === 'power') s.bag[id] = (s.bag[id] ?? 0) + 1; else s.own.push(kind + ':' + id);
  w.coins -= it.price; saveWallet(w); save(s); return it;
}
// Görünümü tak / çıkar (ışık, iz, kutlama)
export function equip(kind, id) {
  const s = loadShop(); if (!LOOKS[kind] || !owns(kind, id, s)) return s;
  s.on[kind] = s.on[kind] === id ? null : id; return save(s);
}
export const equipped = kind => { const s = loadShop(), id = s.on[kind]; return id && owns(kind, id, s) ? itemOf(kind, id) : null; };
export function spend(id) { const s = loadShop(); if (!(s.bag[id] > 0)) return false; s.bag[id]--; save(s); return true; }
// Lastik izi eşiği: renkli iz takılıysa her dönüşte görünsün
export const leavesTrail = (steer, v, trail) => (trail ? Math.abs(steer) > 0.2 && Math.abs(v) > 50 : Math.abs(steer) > 0.4 && Math.abs(v) > 140);

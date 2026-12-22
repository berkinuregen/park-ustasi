// Test için hile modu: ?hile=1 ile açılır (?hile=0 kapatır) ya da menüdeki sürüm yazısına 5 kez dokunarak.
// Açıkken: bütün bölümler açık, oyunda "Atla" düğmesi, menüde coin düğmesi.
const KEY = 'park-ustasi.hile';
const q = new URLSearchParams(location.search).get('hile');
if (q === '1') localStorage.setItem(KEY, '1');
if (q === '0') localStorage.removeItem(KEY);
export const isCheat = () => localStorage.getItem(KEY) === '1';
export function toggleCheat() { if (isCheat()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1'); return isCheat(); }

// İlerleme: bölüm başına en iyi yıldız, tarayıcıda saklanır.
const KEY = 'park-ustasi.v1';

export function loadProgress() {
  try { return { stars: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { stars: {} }; }
}

export function saveStars(id, stars) {
  const p = loadProgress();
  p.stars[id] = Math.max(p.stars[id] ?? 0, stars);
  localStorage.setItem(KEY, JSON.stringify(p));
  return p;
}

// Bir bölüm, öncekinden en az 1 yıldız alınınca (ya da o bölüm biletle geçilince) açılır
export function isUnlocked(p, id) { return id === 1 || (p.stars[id - 1] ?? 0) > 0 || !!p.skipped?.[id - 1]; }
// Geçiş bileti: bölüm yıldızsız kalır ama sonraki açılır; istenirse dönüp oynanır
export function skipLevel(id) { const p = loadProgress(); p.skipped = { ...p.skipped, [id]: 1 }; localStorage.setItem(KEY, JSON.stringify(p)); return p; }

// Kesintisiz açılmış en yüksek bölüm (ana menüdeki "sıradaki bölüm" ile aynı kural)
export function highestUnlocked(p = loadProgress(), max = 300) { let n = 1; while (n < max && isUnlocked(p, n + 1)) n++; return n; }

// Hayalet: her bölümde en iyi (en hızlı başarılı) sürüş 10 Hz'de saklanır ve sonraki denemelerde
// yarı saydam bir araba olarak aynı zamanda oynatılır.
const KEY = id => `park-ustasi.hayalet.${id}`, HZ = 10;

// rev: harita sürümü; bölümün haritası değiştiyse eski hayalet duvarlardan geçerdi, yok sayılır
export function saveGhost(id, rec, time, rev = 0) {
  const old = loadGhost(id, rev); if (old && old.time <= time) return false;
  const f = []; let next = 0;
  for (const s of rec) if (s.t >= next) { f.push([Math.round(s.x), Math.round(s.y), Math.round(s.a * 1000) / 1000]); next += 1 / HZ; }
  const last = rec[rec.length - 1]; f.push([Math.round(last.x), Math.round(last.y), Math.round(last.a * 1000) / 1000]);
  try { localStorage.setItem(KEY(id), JSON.stringify({ time: Math.round(time * 100) / 100, f, ...(rev && { rev }) })); } catch { return false; }
  return true;
}
export function loadGhost(id, rev = 0) { try { const g = JSON.parse(localStorage.getItem(KEY(id)) || 'null'); return g && (g.rev ?? 0) === rev ? g : null; } catch { return null; } }
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// t anındaki hayalet pozu (bitişten sonra yerinde durur)
export function ghostPose(g, t) {
  if (!g?.f?.length) return null;
  const k = t * HZ, i = Math.min(g.f.length - 1, Math.floor(k)), j = Math.min(g.f.length - 1, i + 1), u = Math.min(1, k - i);
  const A = g.f[i], B = g.f[j];
  return { x: A[0] + (B[0] - A[0]) * u, y: A[1] + (B[1] - A[1]) * u, a: A[2] + turn(A[2], B[2]) * u };
}

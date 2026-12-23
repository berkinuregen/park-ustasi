// Bölüm "adil" mi: çözücünün kusursuz sürüşü değil, insan payı olan bir sürüş de sığmalı.
import { solve } from '../src/solver.js';
import { collides, parkedCar } from '../src/car.js';
import { moverPose } from '../src/gen.js';

export const MAX_SWITCH = 3;                                  // en fazla ileri/geri değişimi
export const marginOf = L => ((L.d ?? 0) < 0.3 ? 8 : 6);      // arabanın her yanında kalması gereken boşluk (gövde 40 birim)
export const switches = path => { let n = 0; for (let i = 2; i < path.length; i++) if (path[i].dir !== path[i - 1].dir) n++; return n; };

// Bölümün aşamaları: her hedef için başlangıç pozu ve o anki engellerle ayrı bir alt bölüm
function* stagesOf(L, state) {
  for (let i = 0; i < L.goals.length; i++) yield { ...L, start: state.pose, spot: L.goals[i], obstacles: [...L.obstacles, ...state.parked] };
}
// Adilse { paths, sw }, değilse null
export function fair(L, maxNodes = 90000) {
  const m = marginOf(L), G = L.goals ?? [L.spot], state = { pose: L.start, parked: [] }, paths = []; let sw = 0;
  for (const S of stagesOf({ ...L, goals: G }, state)) {
    // çıkış bölümünde araba zaten iki arabanın arasında başlar: orada pay yerin izin verdiği kadar
    const ms = L.mode === 'exit' ? 4 : m;
    if (collides(S, S.start, Math.min(ms, 4))) return null;
    const r = solve(S, { weight: 2, margin: ms, maxNodes }); if (!r) return null;
    const c = switches(r.path); if (c > MAX_SWITCH) return null;
    // trafik arabası rotasının iki ucunda beklerken de yanından geçilebilmeli
    if (L.movers?.length) for (const e of [1, 2]) {
      const stop = L.movers.map(v => ({ type: 'car', x: v['x' + e], y: v['y' + e], w: 44, h: 86, a: moverPose(v, 0).a }));
      if (!solve({ ...S, obstacles: [...S.obstacles, ...stop] }, { weight: 2, margin: 4, maxNodes })) return null;
    }
    paths.push(r.path); sw = Math.max(sw, c);
    const end = r.path[r.path.length - 1];
    if (L.mode === 'valet') { state.parked.push(parkedCar(end)); if (collides({ ...S, obstacles: state.parked }, L.start, 12)) return null; state.pose = L.start; }
    else state.pose = { x: end.x, y: end.y, a: end.a };
  }
  return { paths, sw };
}

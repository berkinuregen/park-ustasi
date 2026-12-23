// Araba fiziği (bisiklet modeli) ve dünya kuralları. Saf fonksiyonlar: oyun, testler ve çözücü aynısını kullanır.
import { obbOverlap, circleObbOverlap, corners, pointInObb, angleDiff, deg, polyOverlap, circlePolyOverlap } from './geom.js';

export const CAR = {
  w: 40, h: 80,            // görünen gövde (dünya birimi); aynalar ve tampon ucu hariç
  wheelbase: 56,
  maxSteer: deg(36),
  steerRate: deg(220),     // direksiyon dönüş hızı (rad/sn)
  accel: 300, reverseAccel: 220,
  maxFwd: 240, maxRev: 140,
  brake: 700, drag: 220,
};

// Çarpışma gövdesi: arabaların görseli yuvarlak köşeli, düz dikdörtgen köşelerde boşluğa "çarpıyordu".
// Bütün araba görsellerinin ortak dolu alanına oturan sekizgen (yarım ölçüler); burun arkadan daha sivri.
const HULL = [[-13, -40], [13, -40], [20, -31], [20, 33], [15, 40], [-15, 40], [-20, 33], [-20, -31]];
export function carHull(p, m = 0) {
  const c = Math.cos(p.a), s = Math.sin(p.a);
  return HULL.map(([x, y]) => { const lx = x + Math.sign(x) * m, ly = y + Math.sign(y) * m; return [p.x + lx * c - ly * s, p.y + lx * s + ly * c]; });
}
// İki araba (oyuncu, park etmiş ya da trafik) gerçekten değiyor mu
export const carsTouch = (p, q, m = 0) => polyOverlap(carHull(p, m), carHull(q));

export function carBox(p) { return { x: p.x, y: p.y, w: CAR.w, h: CAR.h, a: p.a }; }

// input: { throttle: -1..1, steer: -1..1, brake: bool }
export function stepCar(car, input, dt) {
  const n = { ...car };
  // direksiyon hedefe doğru döner, bırakınca ortalanır
  const target = input.steer * CAR.maxSteer, ds = CAR.steerRate * dt;
  n.steer = car.steer + Math.max(-ds, Math.min(ds, target - car.steer));
  let v = car.v;
  const toward0 = (val, amt) => (Math.abs(val) <= amt ? 0 : val - Math.sign(val) * amt);
  if (input.brake) v = toward0(v, CAR.brake * dt);
  else if (input.throttle > 0) v = v < -5 ? toward0(v, CAR.brake * dt) : Math.min(CAR.maxFwd, v + CAR.accel * input.throttle * dt);
  else if (input.throttle < 0) v = v > 5 ? toward0(v, CAR.brake * dt) : Math.max(-CAR.maxRev, v + CAR.reverseAccel * input.throttle * dt);
  else v = toward0(v, CAR.drag * dt);
  n.v = v;
  n.a = car.a + (v / CAR.wheelbase) * Math.tan(n.steer) * dt;
  n.x = car.x + Math.sin(n.a) * v * dt;
  n.y = car.y - Math.cos(n.a) * v * dt;
  return n;
}

// Arabanın dünyada bir şeye çarpıp çarpmadığı. margin: her yandan ek pay (bölümlerin adil olduğunu ölçmek için)
export function collides(level, pose, margin = 0) {
  const b = { ...carBox(pose), w: CAR.w + 2 * margin, h: CAR.h + 2 * margin }, hull = carHull(pose, margin);
  for (const [x, y] of hull) if (x < 0 || y < 0 || x > level.w || y > level.h) return true;
  for (const o of level.obstacles) {
    // hızlı eleme: nesnenin çevre çemberi arabanınkine (yarı köşegen ~45) değmiyorsa atla
    const reach = (o._reach ??= (o.r ?? Math.hypot(o.w, o.h) / 2) + 49) + margin * 1.5;
    if (Math.abs(o.x - pose.x) > reach || Math.abs(o.y - pose.y) > reach) continue;
    // yuvarlak engeller (huni, direk, lamba, yangın musluğu...) r taşır; diğerleri döndürülmüş kutu
    if (o.r != null || o.type === 'cone') { const r = o.r ?? 11; if (circleObbOverlap(o.x, o.y, r, b) && circlePolyOverlap(o.x, o.y, r, hull)) return true; }
    else if (obbOverlap(b, o) && polyOverlap(hull, o.type === 'car' ? carHull(o) : corners(o))) return true;
  }
  return false;
}

export const PARK = { angleTol: deg(9), tol: 2, maxSpeed: 12 };

// Araba hedef park yerinin içinde ve doğru yöne bakıyor mu (hız hariç)
export function inSpot(level, pose) {
  const s = level.spot;
  if (s.r) return Math.hypot(pose.x - s.x, pose.y - s.y) < s.r; // paket noktası ve çıkış: merkez dairede
  for (const [x, y] of corners(carBox(pose))) if (!pointInObb(s, x, y, PARK.tol)) return false;
  // dir: 'any' her iki yön, 'forward' park yeriyle aynı yön, 'reverse' ters (geri geri girilmiş)
  const dir = s.dir ?? 'any';
  if (dir === 'forward') return angleDiff(pose.a, s.a) < PARK.angleTol;
  if (dir === 'reverse') return angleDiff(pose.a, s.a + Math.PI) < PARK.angleTol;
  return angleDiff(pose.a, s.a) < PARK.angleTol || angleDiff(pose.a, s.a + Math.PI) < PARK.angleTol;
}

export function isParked(level, car) {
  return (level.spot.kind === 'exit' || Math.abs(car.v) < PARK.maxSpeed) && inSpot(level, car);
}

// Vale: park edilen araba bir sonraki tur için engel olur
export const parkedCar = p => ({ type: 'car', x: p.x, y: p.y, a: p.a, w: 44, h: 86, valet: true });

export function starsFor(hits, time, par) {
  if (hits === 0 && time <= par) return 3;
  if (hits <= 1) return 2;
  return 1;
}

export const MAX_HITS = 3;

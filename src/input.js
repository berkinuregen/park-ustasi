// Klavye (ok tuşları / WASD, boşluk fren) ve dokunmatik düğmeler.
export class Input {
  constructor() {
    this.steer = 0; // direksiyon: tuşa basılı tutulunca döner, bırakınca olduğu yerde kalır (-1..1)
    this.keys = new Set(); this.touch = { up: 0, down: 0, left: 0, right: 0 };
    addEventListener('keydown', e => { if (MAP[e.code]) { this.keys.add(MAP[e.code]); e.preventDefault(); } });
    addEventListener('keyup', e => { if (MAP[e.code]) this.keys.delete(MAP[e.code]); });
    addEventListener('blur', () => this.reset());
  }
  reset() { this.steer = 0; this.detent = 0; this.keys.clear(); for (const k in this.touch) this.touch[k] = 0; document.querySelectorAll('.pad.on').forEach(b => b.classList.remove('on')); }
  bindTouch(root) {
    for (const btn of root.querySelectorAll('[data-k]')) {
      const k = btn.dataset.k;
      const on = e => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); this.touch[k] = 1; btn.classList.add('on'); navigator.vibrate?.(8); };
      const off = e => { e.preventDefault(); this.touch[k] = 0; btn.classList.remove('on'); };
      btn.addEventListener('pointerdown', on);
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, off);
    }
    root.addEventListener('contextmenu', e => e.preventDefault());
  }
  // dt: kare süresi. Direksiyon tam kilide ~0,4 sn'de gelir; bırakınca açı korunur.
  read(dt = 0) {
    const k = this.keys, t = this.touch;
    const up = k.has('up') || t.up, down = k.has('down') || t.down, left = k.has('left') || t.left, right = k.has('right') || t.right;
    let dir = (right ? 1 : 0) - (left ? 1 : 0);
    // orta tık: ters yöne çevirirken ortadan geçerse tam ortada durur; tuş bırakılıp yeniden basılınca devam eder
    if (this.detent && dir === this.detent) dir = 0; else if (dir !== this.detent) this.detent = 0;
    const next = Math.max(-1, Math.min(1, this.steer + dir * STEER_SPEED * dt));
    if (this.steer !== 0 && Math.sign(next) !== Math.sign(this.steer)) { this.steer = 0; this.detent = dir; }
    else this.steer = next;
    return { throttle: (up ? 1 : 0) - (down ? 1 : 0), steer: this.steer, brake: k.has('brake') };
  }
}
export const STEER_SPEED = 2.5; // tam açı / sn
const MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'brake' };

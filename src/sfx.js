// Ses: tümü Web Audio ile sentezlenir (dosya yok), 8-bit tınılı.
const KEY = 'park-ustasi.muted';
let ac = null, master = null, engine = null, muted = localStorage.getItem(KEY) === '1';

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
// İlk dokunuş/tuşta sesi aç (tarayıcı kuralı)
export function unlock() { ctx(); }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem(KEY, m ? '1' : '0'); if (master) master.gain.setTargetAtTime(m ? 0 : 0.6, ac.currentTime, 0.02); }

function tone(freq, dur, { type = 'square', vol = 0.15, at = 0, slide = 0 } = {}) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.3, cutoff = 900, at = 0 } = {}) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at, len = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start(t);
}

export const sfx = {
  click() { tone(660, 0.05, { vol: 0.08 }); },
  crash() { noise(0.25, { vol: 0.5, cutoff: 700 }); tone(110, 0.22, { type: 'triangle', vol: 0.35, slide: -70 }); },
  scrape() { noise(0.08, { vol: 0.12, cutoff: 2400 }); },
  gear() { tone(220, 0.04, { vol: 0.06 }); tone(330, 0.04, { vol: 0.06, at: 0.05 }); },
  beep(level) { tone(level >= 3 ? 1320 : level === 2 ? 1100 : 880, level >= 3 ? 0.09 : 0.06, { vol: 0.07 }); },
  park() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { vol: 0.12, at: i * 0.09 })); tone(1568, 0.3, { vol: 0.08, at: 0.38, type: 'triangle' }); },
  star(i) { tone(988 + i * 196, 0.12, { vol: 0.1 }); tone(1976 + i * 392, 0.18, { vol: 0.05, at: 0.04, type: 'triangle' }); },
  fail() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.18, { vol: 0.11, at: i * 0.12, type: 'square' })); },
  coin(i = 0) { tone(1320 + i * 60, 0.05, { vol: 0.07 }); tone(1760 + i * 80, 0.09, { vol: 0.06, at: 0.05 }); },
  rattle(i) { noise(0.04, { vol: 0.08 + i * 0.01, cutoff: 3000 }); tone(500 + i * 40, 0.03, { vol: 0.04 }); },
  reveal(rar) { const n = { common: 2, rare: 3, epic: 4, legend: 6 }[rar] ?? 2; for (let i = 0; i < n; i++) tone(660 * Math.pow(1.26, i), 0.14, { vol: 0.1, at: i * 0.08, type: i === n - 1 ? 'triangle' : 'square' }); },
  start() { tone(392, 0.08, { vol: 0.08 }); tone(784, 0.12, { vol: 0.08, at: 0.1 }); },
};

// Motor: hıza göre perdesi yükselen düşük uğultu
export function engineUpdate(on, speed) {
  const a = ac; if (!a) return;
  if (on && !engine) {
    const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start();
    engine = { o, o2, g, f };
  }
  if (!engine) return;
  const t = a.currentTime, s = Math.min(1, Math.abs(speed) / 240);
  engine.o.frequency.setTargetAtTime(46 + s * 70, t, 0.08); engine.o2.frequency.setTargetAtTime(23 + s * 35, t, 0.08);
  engine.f.frequency.setTargetAtTime(260 + s * 600, t, 0.1);
  engine.g.gain.setTargetAtTime(on ? 0.05 + s * 0.06 : 0, t, 0.06);
  if (!on) { const e = engine; engine = null; setTimeout(() => { try { e.o.stop(); e.o2.stop(); } catch {} }, 400); }
}

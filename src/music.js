// Müzik: Web Audio ile sentezlenen 8-bit arka plan döngüleri (dosya yok).
// Kendi AudioContext'i var (sfx ile çakışmaz). Lookahead zamanlayıcı ile sağlam tempo.
const KEY = 'park-ustasi.music';
const VOL = 0.15, FADE = 0.4, AHEAD = 0.12, TICK = 25;

// Nota adı -> frekans ("C5", "Bb4", "F#3")
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(n) { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Parça tanımı: lead 8'lik notalar ("-" uzat, "." sus), bas kök + kalıp, davul 16'lık kalıp.
const TRACKS = {
  // Menü: sakin, sıcak, F majör, 92 BPM, 8 ölçü
  menu: {
    bpm: 92, lead: 0.05, bass: 0.13,
    melody: [
      'A4 - C5 - F5 - E5 C5', 'E5 - - . D5 C5 A4 .', 'D5 - F5 - Bb4 - D5 C5', 'C5 - - - G4 - . .',
      'A4 C5 F5 - G5 - F5 E5', 'D5 - F5 - A5 - G5 F5', 'F5 - D5 - Bb4 - C5 D5', 'C5 - - - - - . .',
    ],
    roots: ['F2', 'A2', 'Bb2', 'C3', 'F2', 'D3', 'Bb2', 'C3'],
    bassPat: [0, null, 7, null, 12, null, 7, null],
    kick: 'x.........x.....', hat: '....x.......x...', snare: '................',
  },
  // Oyun: hafif, kıpır kıpır ama geri planda, C majör, 112 BPM, 16 ölçü
  game: {
    bpm: 112, lead: 0.035, bass: 0.11,
    melody: [
      'E5 . G5 . C6 - G5 .', 'D5 . G5 . B5 - G5 .', 'C5 . E5 . A5 - G5 E5', 'F5 - E5 - D5 - C5 .',
      'E5 . G5 . C6 - D6 .', 'B5 - G5 - D5 . G5 .', 'A5 - E5 - C5 E5 A5 .', 'G5 - - - . . . .',
      'A4 . C5 . F5 . A5 .', 'G5 - F5 - D5 - B4 .', 'E5 . G5 . B5 - G5 E5', 'C5 - E5 - A4 - . .',
      'F5 . A5 . C6 - A5 .', 'G5 . B5 . D6 - B5 .', 'C6 - G5 - E5 - G5 -', 'C5 - - - . . . .',
    ],
    roots: ['C3', 'G2', 'A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'F2', 'G2', 'E2', 'A2', 'F2', 'G2', 'C3', 'C3'],
    bassPat: [0, 0, 12, 0, null, 0, 7, 12],
    kick: 'x.......x.x.....', hat: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...',
  },
};

// Parçayı 16'lık adım olaylarına derle
function compile(t) {
  const bars = t.melody.length, len = bars * 16, ev = Array.from({ length: len }, () => []);
  t.melody.forEach((bar, b) => {
    const tok = bar.split(/\s+/);
    tok.forEach((n, i) => {
      if (n === '-' || n === '.') return;
      let d = 1; while (tok[i + d] === '-') d++;
      ev[b * 16 + i * 2].push({ ch: 'lead', m: midi(n), d: d * 2 });
    });
    const r = midi(t.roots[b]);
    t.bassPat.forEach((iv, i) => { if (iv !== null) ev[b * 16 + i * 2].push({ ch: 'bass', m: r + iv, d: 2 }); });
    for (let s = 0; s < 16; s++) {
      if (t.kick[s] === 'x') ev[b * 16 + s].push({ ch: 'kick' });
      if (t.hat[s] === 'x') ev[b * 16 + s].push({ ch: 'hat', acc: s % 4 === 0 });
      if (t.snare[s] === 'x') ev[b * 16 + s].push({ ch: 'snare' });
    }
  });
  return { ...t, len, ev, step: 60 / t.bpm / 4 };
}
const COMPILED = {};

let ac = null, master = null, pulse = null, noiseBuf = null, play = null;
let want = null, muted = false, loaded = false, visBound = false;

function loadPref() { if (loaded) return; loaded = true; try { muted = localStorage.getItem(KEY) === '0'; } catch {} }

function ctx() {
  if (!ac) {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return null;
    ac = new AC(); master = ac.createGain(); master.gain.value = VOL; master.connect(ac.destination);
    // %25 doluluk oranlı kare dalga (klasik 8-bit lead)
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) re[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * 0.25);
    pulse = ac.createPeriodicWave(re, im);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (!visBound && typeof document !== 'undefined') {
      visBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!ac) return;
        if (document.hidden) ac.suspend(); else if (play) ac.resume();
      });
    }
  }
  if (ac.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) ac.resume().catch(() => {});
  return ac;
}

// Tek bir notayı/vuruşu çal
function voice(e, t, bus, tr) {
  const g = ac.createGain(); g.connect(bus);
  if (e.ch === 'lead' || e.ch === 'bass') {
    const o = ac.createOscillator(), dur = e.d * tr.step;
    if (e.ch === 'lead') o.setPeriodicWave(pulse); else o.type = 'triangle';
    o.frequency.setValueAtTime(hz(e.m), t);
    const v = e.ch === 'lead' ? tr.lead : tr.bass;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.setTargetAtTime(v * 0.6, t + 0.03, 0.08); g.gain.setTargetAtTime(0, t + dur * 0.85, 0.03);
    o.connect(g); o.start(t); o.stop(t + dur + 0.2);
  } else if (e.ch === 'kick') {
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); o.start(t); o.stop(t + 0.18);
  } else {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), hat = e.ch === 'hat';
    s.buffer = noiseBuf; f.type = hat ? 'highpass' : 'bandpass'; f.frequency.value = hat ? 7000 : 1800;
    const v = hat ? (e.acc ? 0.06 : 0.035) : 0.08, dur = hat ? 0.035 : 0.09;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.01);
  }
}

function begin(name) {
  const tr = COMPILED[name] || (COMPILED[name] = compile(TRACKS[name]));
  const bus = ac.createGain(), t0 = ac.currentTime;
  bus.gain.setValueAtTime(0, t0); bus.gain.linearRampToValueAtTime(1, t0 + FADE); bus.connect(master);
  const p = { name, tr, bus, i: 0, next: t0 + 0.06, timer: 0 };
  p.timer = setInterval(() => {
    const now = ac.currentTime;
    if (p.next < now - 0.05) p.next = now + 0.03; // gecikme olursa toparlan
    while (p.next < now + AHEAD) {
      for (const e of tr.ev[p.i]) voice(e, p.next, bus, tr);
      p.next += tr.step; p.i = (p.i + 1) % tr.len;
    }
  }, TICK);
  return p;
}

function end(p) {
  if (!p) return;
  clearInterval(p.timer);
  const t = ac.currentTime;
  p.bus.gain.cancelScheduledValues(t); p.bus.gain.setValueAtTime(p.bus.gain.value, t); p.bus.gain.linearRampToValueAtTime(0, t + FADE);
  setTimeout(() => { try { p.bus.disconnect(); } catch {} }, (FADE + 0.3) * 1000);
}

// İstenen durumu uygula (çapraz geçişli)
function apply() {
  if (muted || !want) { if (play) { end(play); play = null; } return; }
  if (!ctx()) return;
  if (play && play.name === want) return;
  end(play); play = begin(want);
}

export function startMusic(track) { loadPref(); if (!TRACKS[track] || (want === track && play)) return; want = track; apply(); }
export function stopMusic() { want = null; apply(); }
export function unlockMusic() { loadPref(); if (ctx()) apply(); }
export function isMusicMuted() { loadPref(); return muted; }
export function setMusicMuted(m) {
  loadPref(); muted = !!m;
  try { localStorage.setItem(KEY, muted ? '0' : '1'); } catch {}
  apply();
}

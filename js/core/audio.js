/* Sons synthétisés avec WebAudio : aucun fichier audio. */
(function () {
  const NX = (window.NX = window.NX || {});
  const A = NX.audio = { ctx: null, out: null, sound: true, music: true };
  let musicTimer = 0, step = 0;
  const BASS = [55, 0, 55, 0, 65.41, 0, 49, 0, 55, 0, 55, 82.41, 73.42, 0, 65.41, 0];

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      A.ctx = new C();
      A.out = A.ctx.createGain();
      A.out.gain.value = 0.8;
      A.out.connect(A.ctx.destination);
      A.an = A.ctx.createAnalyser();           // sert à faire pulser la grille sur la basse
      A.an.fftSize = 256; A.an.smoothingTimeConstant = 0.6;
      A.out.connect(A.an);
      A.buf = new Uint8Array(A.an.frequencyBinCount);
    } catch (e) { A.ctx = null; }
    A.sync();
  };

  A.tone = function (f, d, type, v, slide, delay) {
    if (!A.ctx || !A.sound) return;
    const c = A.ctx, t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
    g.gain.setValueAtTime(v || 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(A.out);
    o.start(t); o.stop(t + d + 0.03);
  };

  A.noise = function (d, v) {
    if (!A.ctx || !A.sound) return;
    const c = A.ctx, n = Math.floor(c.sampleRate * d);
    const buf = c.createBuffer(1, n, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; g.gain.value = v || 0.05;
    s.connect(g); g.connect(A.out); s.start();
  };

  const T = A.tone;
  const PRESETS = {
    tick:  () => T(880 + Math.random() * 120, 0.025, 'square', 0.012),
    click: () => T(660, 0.05, 'square', 0.04),
    eat:   () => { T(520, 0.07, 'square', 0.05, 380); T(900, 0.08, 'square', 0.04, 300, 0.06); },
    move:  () => T(300, 0.05, 'triangle', 0.05, 120),
    place: () => T(420, 0.08, 'square', 0.05, -120),
    merge: () => T(360, 0.1, 'triangle', 0.07, 400),
    deny:  () => T(140, 0.14, 'sawtooth', 0.05, -50),
    power: () => { T(220, 0.28, 'sawtooth', 0.05, 900); A.noise(0.12, 0.03); },
    boss:  () => { T(110, 0.5, 'sawtooth', 0.07, -50); T(165, 0.5, 'square', 0.04, -60, 0.08); A.noise(0.3, 0.05); },
    win:   () => { [523, 659, 784, 1047].forEach((f, i) => T(f, 0.16, 'square', 0.05, 0, i * 0.1)); },
    lose:  () => { T(300, 0.5, 'sawtooth', 0.07, -240); A.noise(0.35, 0.05); }
  };
  A.play = function (name) { const p = PRESETS[name]; if (p) p(); };

  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      const f = BASS[step++ % BASS.length];
      if (f) A.tone(f, 0.22, 'triangle', 0.035);
    }, 240);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = 0; }
  A.sync = function () {
    if (NX.music) NX.music.sync();
    const real = NX.music && NX.music.active();
    if (A.ctx && A.sound && A.music && !real) startMusic(); else stopMusic();   // la basse synthétisée sert de secours
    if (NX.fx && NX.fx.pulseSync) NX.fx.pulseSync();
  };

  /* Niveau de basse lissé, de 0 à 1. */
  let lvl = 0;
  A.level = function () {
    if (!A.an) return 0;
    A.an.getByteFrequencyData(A.buf);
    let s = 0;
    for (let i = 1; i < 6; i++) s += A.buf[i];
    const raw = Math.max(0, s / 5 / 255 - 0.3) / 0.7;
    lvl = lvl * 0.6 + raw * 0.4;
    return Math.min(1, lvl * 1.5);
  };
})();

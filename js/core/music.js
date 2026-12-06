/* Musiques MP3 (dossier musics/ du site). Lecture en boucle avec fondu enchaîné.
   Si l'option « Musique réelle » est coupée ou si un fichier manque, la basse synthétisée prend le relais.
   Pour changer l'emplacement : NX.MUSIC_BASE = 'https://…/musics/' avant le chargement de ce fichier. */
(function () {
  const NX = (window.NX = window.NX || {});
  const A = NX.audio;
  const BASE = NX.MUSIC_BASE || 'musics/';
  const CACHE = 'singularite-music-v1';
  const VOL = 0.8, FADE = 1.2;
  const NAMES = ['menu', 'dialogue', 'act1_play', 'puzzle', 'boss_guardian', 'arcade', 'victory', 'defeat', 'fragment', 'highscore',
    'act2_play', 'act3_play', 'act4_play', 'boss_firewall', 'boss_judges', 'boss_final', 'ending_fusion', 'ending_free', 'credits'];
  const url = n => BASE + n + '.mp3';
  const missing = {};
  const slots = [mk(), mk()];
  let act = 0, want = null, tok = 0;

  function mk() { const a = new Audio(); a.loop = true; a.preload = 'none'; return { a, g: null, name: null, t: 0 }; }
  const enabled = () => { const s = NX.save.d.set; return !!(s.hq && s.music && s.sound && A.ctx); };

  function graph(sl) {
    if (sl.g || !A.ctx) return;
    try {
      const src = A.ctx.createMediaElementSource(sl.a);
      sl.g = A.ctx.createGain(); sl.g.gain.value = 0;
      src.connect(sl.g); sl.g.connect(A.out);
    } catch (e) { sl.g = null; }
  }
  function ramp(sl, v) {
    if (!sl.g) return;
    const t = A.ctx.currentTime;
    sl.g.gain.cancelScheduledValues(t);
    sl.g.gain.setValueAtTime(sl.g.gain.value, t);
    sl.g.gain.linearRampToValueAtTime(v, t + FADE);
  }
  function fadeIn(sl) { clearTimeout(sl.t); ramp(sl, VOL); }
  function fadeOut(sl) {
    ramp(sl, 0);
    clearTimeout(sl.t);
    sl.t = setTimeout(() => { sl.a.pause(); }, FADE * 1000 + 100);
  }
  async function srcFor(name) {
    try {
      if (window.caches) {
        const c = await caches.open(CACHE), r = await c.match(url(name));
        if (r) return URL.createObjectURL(await r.blob());
      }
    } catch (e) { /* cache indisponible : lecture directe */ }
    return url(name);
  }

  function apply() {
    const my = ++tok, name = want;
    if (!enabled() || !name || missing[name]) { slots.forEach(fadeOut); return; }
    const from = slots[act];
    if (from.name === name) { if (from.a.paused) from.a.play().catch(() => {}); fadeIn(from); return; }
    const to = slots[1 - act];
    srcFor(name).then(src => {
      if (my !== tok) return;
      graph(to);
      if (!to.g) return;
      clearTimeout(to.t);
      to.a.onerror = () => { missing[name] = 1; fadeOut(to); A.sync(); };   // fichier absent : retour à la basse synthétisée
      to.name = name; to.a.src = src; to.g.gain.value = 0;
      to.a.play().then(() => {
        if (my !== tok) { fadeOut(to); return; }
        const old = slots[act];
        act = 1 - act;
        fadeIn(to); if (old !== to) fadeOut(old);
        A.sync();
      }).catch(() => { /* lecture refusée avant un geste : réessai à la prochaine synchro */ });
    });
  }

  NX.music = {
    names: NAMES,
    play(name) { want = name; if (A.ctx) apply(); },
    sync() { if (A.ctx) apply(); },
    active() { const s = slots[act]; return enabled() && !!want && !missing[want] && s.name === want && !s.a.paused; },

    async cachedCount() {
      try { if (!window.caches) return 0; const c = await caches.open(CACHE); return (await c.keys()).length; } catch (e) { return 0; }
    },
    /* Garde toutes les pistes trouvées pour jouer hors ligne. cb(i, total). Renvoie le nombre de pistes gardées. */
    async downloadAll(cb) {
      if (!window.caches) throw new Error('Téléchargement indisponible ici : ouvre le jeu depuis son adresse en ligne (https).');
      const c = await caches.open(CACHE);
      let ok = 0;
      for (let i = 0; i < NAMES.length; i++) {
        if (cb) cb(i, NAMES.length);
        try {
          const r = await fetch(url(NAMES[i]), { cache: 'no-store' });
          if (r.ok && /audio|octet/.test(r.headers.get('content-type') || 'audio')) { await c.put(url(NAMES[i]), r); ok++; }
        } catch (e) { /* piste absente ou réseau coupé : on passe */ }
      }
      if (cb) cb(NAMES.length, NAMES.length);
      if (!ok) throw new Error('Aucune musique trouvée dans le dossier musics.');
      return ok;
    }
  };
})();

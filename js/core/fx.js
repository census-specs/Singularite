/* Effets partagés : tremblement, glitch, flash, vibration, particules,
   arrêt sur image, impact combiné, fissure d'écran, pulsation sur la basse.
   Le mode économie (fx.eco) ou l'allègement automatique (fx.auto) réduisent tout. */
(function () {
  const NX = (window.NX = window.NX || {});
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  let shakeT = 0, shakeI = 0, shakeRaf = 0, shakeLast = 0;
  const P = [];
  let pRaf = 0, pLast = 0, glitchTimer = 0;
  let frozenUntil = 0, pulseRaf = 0, pulseLast = 0;

  function shakeLoop(t) {
    const el = $('app');
    const dt = shakeLast ? Math.min(50, t - shakeLast) : 16;
    shakeLast = t;
    shakeT -= dt;
    if (shakeT <= 0 || !el) {
      if (el) el.style.transform = '';
      shakeRaf = 0; shakeLast = 0; shakeI = 0;
      return;
    }
    const k = shakeI * Math.min(1, shakeT / 160);
    el.style.transform = 'translate(' + ((Math.random() * 2 - 1) * k).toFixed(1) + 'px,' + ((Math.random() * 2 - 1) * k).toFixed(1) + 'px)';
    shakeRaf = requestAnimationFrame(shakeLoop);
  }

  function particleLoop(t) {
    const c = $('fxlayer');
    if (!c) { pRaf = 0; return; }
    const g = c.getContext('2d');
    const dt = pLast ? Math.min(0.05, (t - pLast) / 1000) : 0.016;
    pLast = t;
    const d = c._d || 1;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const glow = fx.lite() ? 0 : 8;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.life) { P.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt;
      g.globalAlpha = 1 - p.t / p.life;
      g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = glow;
      g.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    g.globalAlpha = 1;
    if (P.length) pRaf = requestAnimationFrame(particleLoop);
    else { pRaf = 0; pLast = 0; g.clearRect(0, 0, c.width, c.height); }
  }

  function pulseLoop(ts) {
    pulseRaf = requestAnimationFrame(pulseLoop);
    if (ts - pulseLast < 33) return;
    pulseLast = ts;
    const l = NX.audio.level();
    fx.pulse = l;
    const a = $('app');
    if (a) a.style.setProperty('--pulse', l.toFixed(2));
  }

  const fx = NX.fx = {
    on: true,
    vibe: true,
    eco: false,      // choix du joueur
    auto: false,     // allègement automatique si le téléphone rame
    pulse: 0,

    lite() { return fx.eco || fx.auto; },

    shake(intensity, ms) {
      if (!fx.on) return;
      shakeI = Math.max(shakeI, intensity || 6);
      shakeT = Math.max(shakeT, ms || 250);
      if (!shakeRaf) { shakeLast = 0; shakeRaf = requestAnimationFrame(shakeLoop); }
    },

    glitch(ms) {
      if (!fx.on || fx.lite()) return;
      const a = $('app');
      if (!a) return;
      a.classList.remove('glitch');
      void a.offsetWidth;
      a.classList.add('glitch');
      clearTimeout(glitchTimer);
      glitchTimer = setTimeout(() => a.classList.remove('glitch'), ms || 260);
    },

    flash(color) {
      if (!fx.on) return;
      const a = $('app');
      if (!a) return;
      const d = document.createElement('div');
      d.className = 'flash';
      d.style.background = color || '#fff';
      a.appendChild(d);
      setTimeout(() => d.remove(), 380);
    },

    vibrate(pattern) {
      if (!fx.vibe) return;
      try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* non supporté (iOS) */ }
    },

    /* Arrêt sur image : les jeux en temps réel se figent un instant sur les gros moments. */
    hitstop(ms) {
      if (!fx.on || fx.lite()) return;
      frozenUntil = Math.max(frozenUntil, performance.now() + (ms || 50));
    },
    frozen() { return performance.now() < frozenUntil; },

    /* Impact combiné, niveau 1 (léger) à 3 (énorme). */
    impact(level) {
      const l = Math.max(1, Math.min(3, level || 1));
      fx.shake([0, 5, 9, 14][l], 200 + l * 100);
      if (l >= 2) fx.glitch(200 + l * 60);
      if (l >= 3) fx.flash('#ffffff');
      fx.hitstop([0, 40, 70, 110][l]);
      fx.vibrate(l >= 3 ? [40, 30, 80] : l === 2 ? [30, 20, 40] : 15);
    },

    /* Particules aux coordonnées écran (clientX/clientY). */
    burst(x, y, color, n) {
      if (!fx.on) return;
      const c = $('fxlayer');
      if (!c) return;
      const r = c.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) {
        c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); c._d = d;
      }
      const count = fx.lite() ? Math.ceil((n || 14) / 2) : (n || 14);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * 6.283, s = 60 + Math.random() * 190;
        P.push({ x: x - r.left, y: y - r.top, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.45 + Math.random() * 0.45, t: 0, c: color || '#2ee6ff' });
      }
      const cap = fx.lite() ? 60 : 160;
      if (P.length > cap) P.splice(0, P.length - cap);
      if (!pRaf) { pLast = 0; pRaf = requestAnimationFrame(particleLoop); }
    },

    burstEl(el, color, n) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      fx.burst(r.left + r.width / 2, r.top + r.height / 2, color, n);
    },

    /* Fissure d'écran (défaite) : lignes qui partent d'un point d'impact. */
    crack(host) {
      if (!fx.on || !host) return;
      const ns = 'http://www.w3.org/2000/svg';
      const W = host.clientWidth || 360, H = host.clientHeight || 640;
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'crack');
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('preserveAspectRatio', 'none');
      const cx = W * rnd(0.35, 0.65), cy = H * rnd(0.28, 0.45);
      const branches = fx.lite() ? 6 : 10;
      for (let i = 0; i < branches; i++) {
        let a = i * (6.283 / branches) + rnd(-0.3, 0.3), x = cx, y = cy;
        let d = 'M' + x.toFixed(1) + ' ' + y.toFixed(1);
        const segs = 5 + Math.floor(rnd(0, 4));
        for (let k = 0; k < segs; k++) {
          a += rnd(-0.5, 0.5);
          const len = rnd(25, 75);
          x += Math.cos(a) * len; y += Math.sin(a) * len;
          d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1);
        }
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', d); p.setAttribute('pathLength', '1');
        p.style.animationDelay = (i * 35) + 'ms';
        svg.appendChild(p);
      }
      host.insertBefore(svg, host.firstChild);
    },

    /* Pulsation de la grille sur la basse de la musique. */
    pulseSync() {
      const A = NX.audio;
      const want = fx.on && !fx.lite() && A && A.ctx && A.sound && A.music;
      if (want && !pulseRaf) { pulseRaf = requestAnimationFrame(pulseLoop); }
      else if (!want && pulseRaf) {
        cancelAnimationFrame(pulseRaf); pulseRaf = 0; fx.pulse = 0;
        const a = $('app');
        if (a) a.style.setProperty('--pulse', '0');
      }
    }
  };
})();

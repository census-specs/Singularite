/* Effets partagés : tremblement d'écran, glitch, flash, vibration, particules. */
(function () {
  const NX = (window.NX = window.NX || {});
  const $ = id => document.getElementById(id);
  let shakeT = 0, shakeI = 0, shakeRaf = 0, shakeLast = 0;
  const P = [];
  let pRaf = 0, pLast = 0, glitchTimer = 0;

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
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.life) { P.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt;
      g.globalAlpha = 1 - p.t / p.life;
      g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 8;
      g.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    g.globalAlpha = 1;
    if (P.length) pRaf = requestAnimationFrame(particleLoop);
    else { pRaf = 0; pLast = 0; g.clearRect(0, 0, c.width, c.height); }
  }

  const fx = NX.fx = {
    on: true,
    vibe: true,

    shake(intensity, ms) {
      if (!fx.on) return;
      shakeI = Math.max(shakeI, intensity || 6);
      shakeT = Math.max(shakeT, ms || 250);
      if (!shakeRaf) { shakeLast = 0; shakeRaf = requestAnimationFrame(shakeLoop); }
    },

    glitch(ms) {
      if (!fx.on) return;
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
      const count = n || 14;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * 6.283, s = 60 + Math.random() * 190;
        P.push({ x: x - r.left, y: y - r.top, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.45 + Math.random() * 0.45, t: 0, c: color || '#2ee6ff' });
      }
      if (P.length > 160) P.splice(0, P.length - 160);
      if (!pRaf) { pLast = 0; pRaf = requestAnimationFrame(particleLoop); }
    },

    burstEl(el, color, n) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      fx.burst(r.left + r.width / 2, r.top + r.height / 2, color, n);
    }
  };
})();

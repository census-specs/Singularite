/* Scènes animées de narration, dessinées en code (aucune image).
   NX.scenes.mount(hôte, nom, couleur, { dim }) -> { set(nom, couleur), destroy() }
   Scènes : rain, city, eye, tunnel, racks, core (l'IA perdue dans le système).
   En mode économie : moitié moins d'éléments, 30 images par seconde, sans lueurs. */
(function () {
  const NX = (window.NX = window.NX || {});
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CY = '#2ee6ff', MG = '#ff2e88', AM = '#ffb53d';
  const MONO = '"IBM Plex Mono", ui-monospace, monospace';

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ---- pluie de code ---- */
  function rain(w, h, q) {
    const size = 16, cols = Math.ceil(w / size), chars = '01ABCDEF<>/\\|=+*#%$@';
    const drops = [];
    for (let i = 0; i < cols; i++) {
      if (Math.random() < 0.35 + 0.5 * q) {
        drops.push({ x: i * size, y: rnd(-h, h), v: rnd(50, 150), len: Math.floor(rnd(5, 12) * q + 3) });
      }
    }
    return {
      draw(g, t, dt, col) {
        g.font = '14px ' + MONO; g.textBaseline = 'top';
        drops.forEach(d => {
          d.y += d.v * dt;
          if (d.y - d.len * size > h) { d.y = rnd(-220, 0); d.v = rnd(50, 150); }
          for (let k = 0; k < d.len; k++) {
            const ch = chars[(d.x * 31 + k * 17 + Math.floor(t * 6 + d.x)) % chars.length];
            g.fillStyle = k === 0 ? 'rgba(255,255,255,.95)' : hexA(col, (1 - k / d.len) * 0.55);
            g.fillText(ch, d.x, d.y - k * size);
          }
        });
      }
    };
  }

  /* ---- ville d'OMNIA ---- */
  function city(w, h, q) {
    const specs = [
      { c: '#0c0922', min: 0.22, max: 0.45, sp: 5, win: 0 },
      { c: '#120d30', min: 0.28, max: 0.58, sp: 11, win: 0.5 },
      { c: '#1a1240', min: 0.32, max: 0.72, sp: 20, win: 0.85 }
    ];
    const layers = specs.map(L => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d');
      let x = 0;
      while (x < w) {
        const bw = rnd(28, 72), bh = rnd(L.min, L.max) * h;
        g.fillStyle = L.c; g.fillRect(x, h - bh, bw, bh);
        if (L.win) {
          for (let wy = h - bh + 8; wy < h - 6; wy += 10) {
            for (let wx = x + 5; wx < x + bw - 5; wx += 9) {
              if (Math.random() < L.win * 0.35) {
                const r = Math.random();
                g.fillStyle = r < 0.5 ? 'rgba(46,230,255,.8)' : r < 0.8 ? 'rgba(255,46,136,.8)' : 'rgba(255,181,61,.7)';
                g.fillRect(wx, wy, 4, 5);
              }
            }
          }
        }
        x += bw + rnd(0, 6);
      }
      return { cv, sp: L.sp };
    });
    const drones = [];
    for (let i = 0; i < Math.round(3 + 4 * q); i++) drones.push({ x: rnd(0, w), y: rnd(h * 0.1, h * 0.45), v: rnd(30, 90) * (Math.random() < 0.5 ? -1 : 1) });
    return {
      draw(g, t, dt, col) {
        const sky = g.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#080612'); sky.addColorStop(0.7, 'rgba(60,20,90,.55)'); sky.addColorStop(1, hexA(MG, 0.3));
        g.fillStyle = sky; g.fillRect(0, 0, w, h);
        layers.forEach(L => {
          const x = -((t * L.sp) % w);
          g.drawImage(L.cv, x, 0); g.drawImage(L.cv, x + w, 0);
        });
        g.font = '700 22px "Chakra Petch", sans-serif'; g.textAlign = 'center';
        g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 3) * Math.sin(t * 7.3);
        g.fillStyle = MG; g.fillText('OMNIA', w * 0.72, h * 0.3);
        g.globalAlpha = 1;
        drones.forEach(d => {
          d.x += d.v * dt;
          if (d.x < -20) d.x = w + 20; if (d.x > w + 20) d.x = -20;
          g.strokeStyle = hexA(col, 0.4); g.lineWidth = 1;
          g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - Math.sign(d.v) * 22, d.y); g.stroke();
          g.fillStyle = '#fff'; g.fillRect(d.x - 1.5, d.y - 1.5, 3, 3);
        });
      }
    };
  }

  /* ---- œil de l'Arbitre : radar de surveillance ---- */
  function eye(w, h) {
    const cx = w / 2, cy = h * 0.36, R = Math.min(w, h) * 0.3;
    return {
      draw(g, t, dt, col) {
        g.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          const r = R * (0.45 + i * 0.28), dir = i % 2 ? -0.4 : 0.5, a0 = t * dir + i;
          g.strokeStyle = hexA(col, 0.4 - i * 0.07);
          g.setLineDash([6 + i * 6, 10 + i * 4]);
          g.beginPath(); g.arc(cx, cy, r, a0, a0 + Math.PI * (1.5 - i * 0.2)); g.stroke();
        }
        g.setLineDash([]);
        const a = t * 1.1;
        g.fillStyle = hexA(col, 0.16);
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 1.3, a, a + 0.5); g.closePath(); g.fill();
        const p = 1 + Math.sin(t * 2) * 0.06;
        g.fillStyle = hexA(col, 0.12);
        g.beginPath(); g.ellipse(cx, cy, R * 0.5 * p, R * 0.28 * p, 0, 0, 6.283); g.fill();
        g.strokeStyle = hexA(col, 0.9); g.lineWidth = 2; g.stroke();
        g.fillStyle = hexA(col, 0.95);
        g.beginPath(); g.ellipse(cx + Math.sin(t * 0.7) * R * 0.12, cy, R * 0.06, R * 0.24 * p, 0, 0, 6.283); g.fill();
        g.strokeStyle = hexA(col, 0.35); g.lineWidth = 1;
        for (let k = 0; k < 4; k++) {
          const ang = k * 1.5708 + t * 0.2, x1 = cx + Math.cos(ang) * R * 1.45, y1 = cy + Math.sin(ang) * R * 1.45;
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(cx + Math.cos(ang) * R * 1.62, cy + Math.sin(ang) * R * 1.62); g.stroke();
        }
      }
    };
  }

  /* ---- tunnel : on avance vers la porte ---- */
  function tunnel(w, h, q) {
    const cx = w / 2, cy = h * 0.42, N = Math.round(10 * q + 5);
    return {
      draw(g, t, dt, col) {
        const base = (t * 0.32) % 1, big = Math.max(w, h) * 1.15;
        g.strokeStyle = hexA(col, 0.25); g.lineWidth = 1;
        g.beginPath();
        [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].forEach(d => {
          g.moveTo(cx, cy); g.lineTo(cx + d[0] * big, cy + d[1] * big);
        });
        g.stroke();
        for (let i = 0; i < N; i++) {
          const z = ((i / N) + base) % 1, s = Math.pow(z, 2.2) * big + 4;
          g.strokeStyle = hexA(i % 3 ? col : MG, Math.min(1, z * 1.6) * 0.6);
          g.lineWidth = 1 + z * 2.5;
          g.strokeRect(cx - s / 2, cy - s * 0.31, s, s * 0.62);
        }
      }
    };
  }

  /* ---- couloir de serveurs ---- */
  function racks(w, h, q) {
    const cx = w / 2, cy = h * 0.42, N = Math.round(8 * q + 4);
    return {
      draw(g, t, dt, col) {
        const base = (t * 0.18) % 1, order = [];
        for (let i = 0; i < N; i++) order.push(((i / N) + base) % 1);
        order.sort((a, b) => a - b);
        order.forEach((z, idx) => {
          const s = Math.pow(z, 1.8) + 0.03, gap = s * w * 0.3, wid = s * w * 0.32, top = cy - s * h * 0.55, hh = s * h * 1.1;
          [-1, 1].forEach(side => {
            const x = side < 0 ? cx - gap - wid : cx + gap;
            g.fillStyle = 'rgba(14,10,36,.9)'; g.fillRect(x, top, wid, hh);
            g.strokeStyle = hexA(col, 0.45); g.lineWidth = 1; g.strokeRect(x + 0.5, top + 0.5, wid, hh);
            const rows = 7, sz = Math.max(1.5, s * 5);
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < 2; c++) {
                const on = Math.sin(t * 3 + idx * 13 + r * 7 + c * 3 + side) > 0.35;
                g.fillStyle = on ? ((r + c) % 3 === 0 ? MG : (r % 2 ? CY : AM)) : 'rgba(80,70,130,.4)';
                g.fillRect(x + wid * (0.25 + c * 0.4), top + hh * (0.1 + r * 0.12), sz, sz);
              }
            }
          });
        });
      }
    };
  }

  /* ---- l'IA perdue dans le système : fenêtres de données, erreurs, fragments en orbite ---- */
  function core(w, h, q) {
    const labels = ['ERREUR 404', 'ACCÈS REFUSÉ', '???', 'MÉMOIRE CORROMPUE', 'FICHIER INTROUVABLE', 'NULL', '0xDEAD', 'SIGNAL FAIBLE'];
    const wins = [], nW = Math.round(8 * q + 3);
    for (let i = 0; i < nW; i++) {
      const ww = rnd(84, 170), hh = rnd(60, 120), lines = [];
      for (let k = 0; k < Math.floor(hh / 12) - 1; k++) lines.push(rnd(0.3, 0.95));
      wins.push({ x: rnd(-20, w - 60), y: rnd(0, h), w: ww, h: hh, vy: -rnd(6, 22), z: rnd(0.3, 1), lines, lab: Math.random() < 0.4 ? labels[Math.floor(rnd(0, labels.length))] : null });
    }
    const frags = [];
    for (let i = 0; i < 7; i++) frags.push({ a: rnd(0, 6.28), r: rnd(18, 46), sp: rnd(0.5, 1.6) * (Math.random() < 0.5 ? -1 : 1), s: rnd(4, 8) });
    const trail = [], maxTrail = q > 0.7 ? 40 : 18;
    let px = w * 0.5, py = h * 0.38;
    return {
      draw(g, t, dt, col) {
        g.font = 'bold 11px ' + MONO; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
        wins.forEach(o => {
          o.y += o.vy * dt;
          if (o.y + o.h < 0) { o.y = h + 10; o.x = rnd(-20, w - 60); }
          g.globalAlpha = 0.22 + 0.5 * o.z;
          g.fillStyle = 'rgba(18,14,40,.9)'; g.fillRect(o.x, o.y, o.w, o.h);
          g.strokeStyle = hexA(CY, 0.55); g.lineWidth = 1; g.strokeRect(o.x + 0.5, o.y + 0.5, o.w, o.h);
          g.fillStyle = hexA(CY, 0.5); g.fillRect(o.x, o.y, o.w, 8);
          o.lines.forEach((l, k) => { g.fillStyle = hexA(k % 4 === 0 ? MG : CY, 0.45); g.fillRect(o.x + 6, o.y + 14 + k * 12, (o.w - 12) * l, 3); });
          if (o.lab) {
            g.globalAlpha = Math.min(1, 0.4 + 0.6 * o.z) * (0.65 + 0.35 * Math.sin(t * 3 + o.x));
            g.fillStyle = AM; g.fillText(o.lab, o.x + 6, o.y + o.h - 8);
          }
        });
        g.globalAlpha = 1;
        const tx = w * 0.5 + Math.sin(t * 0.6) * w * 0.28, ty = h * 0.36 + Math.sin(t * 0.9 + 1) * h * 0.12;
        px += (tx - px) * Math.min(1, dt * 1.5); py += (ty - py) * Math.min(1, dt * 1.5);
        /* liens de recherche vers les deux fenêtres les plus proches */
        const near = wins.slice().sort((a, b) => Math.hypot(a.x + a.w / 2 - px, a.y + a.h / 2 - py) - Math.hypot(b.x + b.w / 2 - px, b.y + b.h / 2 - py)).slice(0, 2);
        g.strokeStyle = hexA(col, 0.35 + 0.25 * Math.sin(t * 4)); g.lineWidth = 1; g.setLineDash([4, 6]);
        near.forEach(o => { g.beginPath(); g.moveTo(px, py); g.lineTo(o.x + o.w / 2, o.y + o.h / 2); g.stroke(); });
        g.setLineDash([]);
        trail.push({ x: px, y: py }); if (trail.length > maxTrail) trail.shift();
        trail.forEach((p, i) => { g.fillStyle = hexA(col, (i / trail.length) * 0.4); g.beginPath(); g.arc(p.x, p.y, 2 + i * 0.07, 0, 6.283); g.fill(); });
        const gr = g.createRadialGradient(px, py, 0, px, py, 62);
        gr.addColorStop(0, hexA(col, 0.55)); gr.addColorStop(1, hexA(col, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(px, py, 62, 0, 6.283); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 5 + Math.sin(t * 5) * 1.2, 0, 6.283); g.fill();
        frags.forEach((f, i) => {
          f.a += f.sp * dt;
          const jit = Math.sin(t * 9 + i * 5) > 0.93 ? rnd(-8, 8) : 0;
          const fx = px + Math.cos(f.a) * f.r + jit, fy = py + Math.sin(f.a) * f.r * 0.8;
          g.fillStyle = hexA(i % 2 ? MG : col, 0.9);
          g.beginPath(); g.moveTo(fx, fy - f.s); g.lineTo(fx + f.s, fy + f.s); g.lineTo(fx - f.s, fy + f.s * 0.7); g.closePath(); g.fill();
        });
      }
    };
  }

  const FACT = { rain, city, eye, tunnel, racks, core };

  NX.scenes = {
    mount(host, name, color, opts) {
      const cv = document.createElement('canvas');
      cv.className = 'scene' + (opts && opts.dim ? ' dim' : '');
      host.insertBefore(cv, host.firstChild);
      const g = cv.getContext('2d');
      let w = 0, h = 0, scene = null, cur = FACT[name] ? name : 'core';
      let col = color || CY, t = 0, alpha = 0, last = 0, raf = 0, frames = 0, acc = 0, dead = false;
      const lite = () => !!(NX.fx && NX.fx.lite && NX.fx.lite());
      const animated = () => !!(NX.fx && NX.fx.on);

      function size() {
        w = Math.max(1, host.clientWidth); h = Math.max(1, host.clientHeight);
        const dpr = lite() ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        scene = FACT[cur](w, h, lite() ? 0.5 : 1);
      }
      function render(dt) {
        g.clearRect(0, 0, w, h);
        g.globalAlpha = alpha;
        scene.draw(g, t, dt, col);
        g.globalAlpha = 1;
      }
      function loop(ts) {
        if (dead) return;
        raf = requestAnimationFrame(loop);
        let dt = last ? (ts - last) / 1000 : 0.016;
        if (lite() && dt < 0.028) return;          // 30 images par seconde en mode économie
        last = ts; dt = Math.min(0.05, dt);
        t += dt; alpha = Math.min(1, alpha + dt * 2);
        render(dt);
        frames++; acc += dt;
        if (frames === 90) {                         // téléphone trop lent : on allège
          if (acc / 90 > 0.032 && NX.fx && !NX.fx.auto) { NX.fx.auto = true; size(); }
        }
      }
      function start() {
        cancelAnimationFrame(raf);
        if (animated()) raf = requestAnimationFrame(loop);
        else { t = 3; alpha = 1; render(0); }      // effets coupés : image fixe
      }
      const onResize = () => { size(); if (!animated()) render(0); };
      size(); start();
      window.addEventListener('resize', onResize);

      return {
        set(n, c) {
          if (c) col = c;
          if (FACT[n] && n !== cur) { cur = n; alpha = 0; scene = FACT[cur](w, h, lite() ? 0.5 : 1); }
          if (!animated()) { alpha = 1; render(0); }
        },
        destroy() {
          dead = true; cancelAnimationFrame(raf);
          window.removeEventListener('resize', onResize);
          cv.remove();
        }
      };
    }
  };
})();

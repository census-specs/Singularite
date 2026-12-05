/* 2048 : variantes via ctx.variant { target, locked:[indices] }.
   Pouvoir : PURGE (détruit une tuile). Les cases verrouillées (-1) bloquent le glissement. */
(function () {
  const NX = window.NX;
  NX.games = NX.games || {};
  const rnd = n => Math.floor(Math.random() * n);
  const N = 4;

  NX.games.g2048 = {
    powers: ['PURGE'],

    start(ctx, stage) {
      const v = ctx.variant, fx = NX.fx, au = NX.audio;
      const target = v.target || 256;
      const g = new Array(N * N).fill(0);
      (v.locked || []).forEach(i => { g[i] = -1; });

      stage.innerHTML = '<div class="tb"></div>';
      const tb = stage.firstChild;
      for (let i = 0; i < N * N; i++) { const t = document.createElement('div'); t.className = 't'; t.dataset.i = i; tb.appendChild(t); }
      const tiles = [...tb.children];

      function fit() {
        const s = Math.max(200, Math.min(stage.clientWidth, stage.clientHeight));
        tb.style.width = tb.style.height = s + 'px';
        const ts = (s - 16 - 8 * (N - 1)) / N;
        tiles.forEach(t => { t.style.fontSize = Math.round(ts * (t.textContent.length > 3 ? 0.28 : t.textContent.length > 2 ? 0.34 : 0.42)) + 'px'; });
        tb._ts = ts;
      }

      let armed = false, over = false, newIdx = -1, merged = [];

      function colorFor(val) {
        const h = (Math.log2(val) * 38 + 170) % 360;
        return ['hsl(' + h + ' 100% 64%)', 'hsl(' + h + ' 100% 60% / .15)'];
      }
      function render() {
        tiles.forEach((t, i) => {
          const val = g[i];
          t.className = 't' + (val === -1 ? ' lock' : '') + (armed && val > 0 ? ' target' : '') + (i === newIdx || merged.includes(i) ? ' pop' : '');
          t.removeAttribute('data-v');
          t.textContent = val > 0 ? val : val === -1 ? '▣' : '';
          if (val > 0) {
            const c = colorFor(val);
            t.dataset.v = val;
            t.style.setProperty('--c', c[0]); t.style.setProperty('--b', c[1]);
          }
          const len = t.textContent.length, ts = tb._ts || 60;
          t.style.fontSize = Math.round(ts * (len > 3 ? 0.28 : len > 2 ? 0.34 : 0.42)) + 'px';
        });
        const mx = Math.max.apply(null, g);
        ctx.goal(Math.log2(Math.max(2, mx)), Math.log2(target), 'Tuile ' + Math.max(0, mx) + ' / ' + target);
      }
      const onResize = () => { fit(); render(); };
      fit(); window.addEventListener('resize', onResize);

      function spawn() {
        const e = [];
        g.forEach((c, i) => { if (c === 0) e.push(i); });
        if (!e.length) return;
        const i = e[rnd(e.length)];
        g[i] = Math.random() < 0.9 ? 2 : 4;
        newIdx = i;
      }

      /* lignes selon la direction, de l'arête de départ vers l'intérieur */
      function linesFor(d) {
        const L = [];
        for (let a = 0; a < N; a++) {
          const row = [];
          for (let b = 0; b < N; b++) {
            if (d === 'left') row.push(a * N + b);
            else if (d === 'right') row.push(a * N + (N - 1 - b));
            else if (d === 'up') row.push(b * N + a);
            else row.push((N - 1 - b) * N + a);
          }
          L.push(row);
        }
        return L;
      }

      function move(d) {
        if (over || ctx.paused || ctx.ended) return;
        let moved = false, gain = 0, big = 0;
        merged = [];
        linesFor(d).forEach(line => {
          const segs = [];
          let seg = [];
          line.forEach(i => { if (g[i] === -1) { if (seg.length) segs.push(seg); seg = []; } else seg.push(i); });
          if (seg.length) segs.push(seg);
          segs.forEach(sg => {
            const vals = sg.map(i => g[i]).filter(Boolean), out = [];
            for (let k = 0; k < vals.length; k++) {
              if (vals[k] === vals[k + 1]) {
                const nv = vals[k] * 2;
                out.push(nv); gain += nv; big = Math.max(big, nv);
                merged.push(sg[out.length - 1]);
                k++;
              } else out.push(vals[k]);
            }
            sg.forEach((i, j) => {
              const nv = out[j] || 0;
              if (g[i] !== nv) moved = true;
              g[i] = nv;
            });
          });
        });
        if (!moved) { merged = []; return; }
        newIdx = -1;
        spawn();
        au.play(merged.length ? 'merge' : 'move');
        if (merged.length) {
          ctx.gain(3 * merged.length);
          merged.forEach(i => fx.burstEl(tiles[i], '#2ee6ff', big >= 64 ? 12 : 5));
          if (big >= 64) fx.vibrate(15);
          if (big >= 128) fx.shake(5, 220);
        }
        render();
        if (Math.max.apply(null, g) >= target) {
          over = true; fx.shake(10, 400); fx.vibrate([30, 20, 70]); ctx.win(); return;
        }
        if (!canMove()) {
          over = true; fx.shake(12, 450); fx.glitch(350); fx.vibrate([90, 40, 120]);
          ctx.lose('Plus aucun mouvement possible : la grille est saturée.');
        }
      }

      function canMove() {
        for (let i = 0; i < N * N; i++) {
          if (g[i] === 0) return true;
          if (g[i] < 0) continue;
          const x = i % N, y = Math.floor(i / N);
          if (x < N - 1 && g[i + 1] === g[i]) return true;
          if (y < N - 1 && g[i + N] === g[i]) return true;
        }
        return false;
      }

      /* ----- contrôles ----- */
      const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
      function onKey(e) { const d = KEYS[e.key]; if (d) { e.preventDefault(); move(d); } }
      window.addEventListener('keydown', onKey);
      let sx = 0, sy = 0, tracking = false;
      stage.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; tracking = true; }, { passive: true });
      stage.addEventListener('touchend', e => {
        if (!tracking) return;
        tracking = false;
        const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left'); else move(dy > 0 ? 'down' : 'up');
      }, { passive: true });

      tb.addEventListener('click', e => {
        if (!armed || over || ctx.paused || ctx.ended) return;
        const t = e.target.closest('.t');
        if (!t) return;
        const i = +t.dataset.i;
        if (g[i] <= 0) { au.play('deny'); return; }
        if (!ctx.spend('PURGE')) { armed = false; ctx.setArmed(null); render(); return; }
        fx.burstEl(tiles[i], '#ffb53d', 20); fx.shake(5, 220);
        g[i] = 0; armed = false; ctx.setArmed(null); newIdx = -1; merged = [];
        render();
      });

      spawn(); spawn();
      render();

      return {
        power(id) {
          if (id !== 'PURGE' || over) return;
          if (armed) { armed = false; ctx.setArmed(null); render(); return; }
          if (!g.some(c => c > 0)) return;
          if (!ctx.canAfford('PURGE')) { ctx.spend('PURGE'); return; }
          armed = true; ctx.setArmed('PURGE'); ctx.toast('CHOISIS UNE TUILE À DÉTRUIRE'); render();
        },
        destroy() {
          window.removeEventListener('keydown', onKey);
          window.removeEventListener('resize', onResize);
        }
      };
    }
  };
})();

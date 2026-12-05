/* MORPION : variantes via ctx.variant { n, len, mistake, erase }.
   Pouvoirs : EFFACER (supprime un pion adverse), DOUBLE (deux coups de suite). */
(function () {
  const NX = window.NX;
  NX.games = NX.games || {};
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];

  NX.games.morpion = {
    powers: ['EFFACER', 'DOUBLE'],

    start(ctx, stage) {
      const v = ctx.variant, fx = NX.fx, au = NX.audio;
      const n = v.n || 3, len = v.len || n, mistake = v.mistake == null ? 0.2 : v.mistake;
      const cells = new Array(n * n).fill(0);   // 0 vide, 1 joueur, 2 adversaire

      /* toutes les lignes gagnantes de longueur len */
      const lines = [];
      [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(d => {
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const ex = x + d[0] * (len - 1), ey = y + d[1] * (len - 1);
          if (ex < 0 || ex >= n || ey < 0 || ey >= n) continue;
          const L = [];
          for (let k = 0; k < len; k++) L.push((y + d[1] * k) * n + x + d[0] * k);
          lines.push(L);
        }
      });
      const winner = () => {
        for (const L of lines) {
          const a = cells[L[0]];
          if (a && L.every(i => cells[i] === a)) return { p: a, L };
        }
        return null;
      };

      const dots = new Array(len).fill('<i></i>').join('');
      stage.innerHTML = '<div class="mp-wrap"><div class="mp-status"></div><div class="mp"></div>' +
        '<div class="mp-rule"><span class="dots">' + dots + '</span><span>ALIGNE <b>' + len + '</b> PIONS · GRILLE ' + n + '×' + n + '</span></div></div>';
      const status = stage.querySelector('.mp-status'), board = stage.querySelector('.mp');
      board.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
      for (let i = 0; i < n * n; i++) {
        const b = document.createElement('button');
        b.className = 'mc'; b.dataset.i = i; b.setAttribute('aria-label', 'Case ' + (i + 1));
        board.appendChild(b);
      }
      const btns = [...board.children];

      function fit() {
        const s = Math.max(180, Math.min(stage.clientWidth, stage.clientHeight - 70));
        board.style.width = board.style.height = s + 'px';
        const cs = (s - 8 * (n - 1)) / n;
        btns.forEach(b => { b.style.fontSize = Math.round(cs * 0.55) + 'px'; });
      }
      fit();
      window.addEventListener('resize', fit);

      let busy = false, armed = null, bonus = 0, aiMoves = 0, over = false, timers = [];
      const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); };

      function render(popIdx) {
        btns.forEach((b, i) => {
          const c = cells[i];
          b.className = 'mc' + (c === 1 ? ' x' : c === 2 ? ' o' : '') + (armed === 'EFFACER' && c === 2 ? ' target' : '') + (i === popIdx ? ' pop' : '');
          b.textContent = c === 1 ? 'X' : c === 2 ? 'O' : '';
        });
      }
      const say = t => { status.textContent = t; };
      const turnText = () => (bonus > 0 ? 'COUP BONUS · JOUE ENCORE' : 'À TOI DE JOUER');

      function endCheck(who) {
        const w = winner();
        if (w) {
          over = true;
          w.L.forEach(i => btns[i].classList.add('win'));
          fx.shake(who === 1 ? 6 : 12, 350);
          if (who === 1) { say('LIGNE ÉTABLIE'); fx.vibrate([30, 20, 60]); later(() => ctx.win(), 700); }
          else { say('LA SENTINELLE A ALIGNÉ'); fx.vibrate([90, 40, 120]); later(() => ctx.lose('La Sentinelle a aligné ses pions.'), 700); }
          return true;
        }
        if (cells.every(c => c)) {
          busy = true; say('ÉGALITÉ · NOUVELLE GRILLE'); au.play('deny');
          later(() => { cells.fill(0); armed = null; ctx.setArmed(null); bonus = 0; busy = false; render(); say(turnText()); }, 900);
          return true;
        }
        return false;
      }

      function aiPick() {
        const empt = [];
        cells.forEach((c, i) => { if (!c) empt.push(i); });
        if (Math.random() < mistake) return pick(empt);
        for (const who of [2, 1]) {
          for (const i of empt) {
            cells[i] = who;
            const w = winner();
            cells[i] = 0;
            if (w) return i;
          }
        }
        const sc = cells.map(() => 0);
        lines.forEach(L => {
          let o = 0, x = 0;
          L.forEach(i => { if (cells[i] === 2) o++; else if (cells[i] === 1) x++; });
          if (!x) L.forEach(i => { if (!cells[i]) sc[i] += Math.pow(4, o); });
          if (!o) L.forEach(i => { if (!cells[i]) sc[i] += Math.pow(3, x); });
        });
        let best = -1, bi = [];
        empt.forEach(i => { if (sc[i] > best) { best = sc[i]; bi = [i]; } else if (sc[i] === best) bi.push(i); });
        return pick(bi);
      }

      function aiTurn() {
        if (over || ctx.ended) return;
        aiMoves++;
        if (v.erase && aiMoves % 3 === 0) {
          const mine = [];
          cells.forEach((c, i) => { if (c === 1) mine.push(i); });
          if (mine.length) {
            const i = pick(mine);
            cells[i] = 0;
            fx.burstEl(btns[i], '#ff2e88', 14); fx.glitch(260); fx.shake(5, 250); au.play('deny');
            render();
          }
        }
        const i = aiPick();
        cells[i] = 2;
        render(i);
        au.play('place'); fx.burstEl(btns[i], '#ff2e88', 8);
        if (endCheck(2)) return;
        busy = false;
        say(turnText());
      }

      board.addEventListener('click', e => {
        const b = e.target.closest('.mc');
        if (!b || busy || over || ctx.paused || ctx.ended) return;
        const i = +b.dataset.i;
        if (armed === 'EFFACER') {
          if (cells[i] !== 2) { au.play('deny'); return; }
          if (!ctx.spend('EFFACER')) { armed = null; ctx.setArmed(null); render(); return; }
          cells[i] = 0; armed = null; ctx.setArmed(null);
          fx.burstEl(btns[i], '#ffb53d', 18); fx.shake(5, 220);
          render(); say(turnText());
          return;
        }
        if (cells[i]) { au.play('deny'); return; }
        cells[i] = 1;
        render(i);
        au.play('place'); ctx.gain(8); fx.burstEl(btns[i], '#2ee6ff', 8); fx.vibrate(10);
        if (endCheck(1)) return;
        if (bonus > 0) { bonus--; say(turnText()); return; }
        busy = true; say('LA SENTINELLE CALCULE…');
        later(aiTurn, 520);
      });

      say(turnText());
      render();
      ctx.goal(0, 1, 'Aligner ' + len + (n !== len ? ' sur ' + n + '×' + n : ''));

      return {
        power(id) {
          if (busy || over) return;
          if (id === 'EFFACER') {
            if (armed === 'EFFACER') { armed = null; ctx.setArmed(null); render(); say(turnText()); return; }
            if (!cells.includes(2)) { ctx.toast('RIEN À EFFACER'); au.play('deny'); return; }
            if (!ctx.canAfford('EFFACER')) { ctx.spend('EFFACER'); return; }
            armed = 'EFFACER'; ctx.setArmed('EFFACER'); render(); say('CHOISIS UN PION ADVERSE');
          } else if (id === 'DOUBLE') {
            if (bonus > 0) return;
            if (!ctx.spend('DOUBLE')) return;
            bonus = 1; say(turnText());
          }
        },
        destroy() {
          timers.forEach(clearTimeout);
          window.removeEventListener('resize', fit);
        }
      };
    }
  };
})();

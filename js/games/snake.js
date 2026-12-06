/* SNAKE SINGULARITÉ — réécrit dans le design du jeu de référence (NEON 2048).
   Conservé de la version du dépôt : vitesse V0/ramp/vmin, barrières mobiles,
   PHASE (3 s), boss Gardien 3 phases (Traque / Murs / Fragmentation).
   Ajouts du dossier de production : blocs de données (avertissement rouge,
   clignotement ~800 ms, solidification, destructibles par PURGE), caches dorés
   (valeur décroissante, explosion de pixels dorés), pouvoir PURGE (cible un bloc
   ou une barrière).
   Énergie (règles validées) : +8 par paquet, cache doré 15 → 10 → 5, éclat +15.
   Score via ctx.gain, énergie via ctx.addEnergy (repli sûr si absent).
   Variantes : { goal, v0, ramp, vmin, bars, blocks, caches, boss }.
   Blocs et caches actifs dès qu'une variante d'obstacle est présente
   (bars/boss/blocks/caches), pour rester compatible avec le scénario actuel. */
(function () {
  'use strict';
  const NX = window.NX;
  NX.games = NX.games || {};

  /* ---------- styles injectés (design de référence) ---------- */
  (function injectStyles() {
    if (document.getElementById('sn-styles')) return;
    const s = document.createElement('style');
    s.id = 'sn-styles';
    s.textContent = [
      '.sn-wrap{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;}',
      '.sn-boardwrap{position:relative;}',
      '.sn-board{position:relative;background:rgba(19,10,54,.75);border:1px solid #2c1b66;border-radius:10px;box-shadow:0 0 24px rgba(0,229,255,.08), inset 0 0 18px rgba(0,0,0,.5);overflow:hidden;}',
      '.sn-chips{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;min-height:0;}',
      '.sn-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font:700 .6rem Rajdhani,sans-serif;letter-spacing:.06em;color:#eaf6ff;border:1px solid var(--bc,#2ee6ff);background:rgba(4,1,17,.7);}',
      '.sn-hint{display:none;padding:6px 10px;border-radius:8px;border:1px dashed #ffd75e;color:#ffd75e;background:rgba(4,1,17,.8);font:700 .68rem Rajdhani,sans-serif;letter-spacing:.06em;text-align:center;}',
      '.sn-hint.show{display:block;}',
      '.sn-shake{animation:snShake .45s ease;}',
      '@keyframes snShake{0%,100%{transform:none;}25%{transform:translate(-5px,2px);}50%{transform:translate(5px,-2px);}75%{transform:translate(-3px,-1px);}}',
      '@media (prefers-reduced-motion: reduce){.sn-boardwrap{animation:none!important;}}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  const COLS = 16, ROWS = 16;
  const rnd = n => Math.floor(Math.random() * n);

  NX.games.snake = {
    powers: ['PHASE', 'PURGE'],

    start(ctx, stage) {
      const v = ctx.variant || {};
      const fx = NX.fx, au = NX.audio;
      const addE = typeof ctx.addEnergy === 'function' ? ctx.addEnergy : function () {};

      /* obstacles actifs : toute variante qui les annonce */
      const blocksOn = v.blocks != null ? !!v.blocks : !!(v.bars || v.boss || v.caches);
      const cachesOn = v.caches != null ? !!v.caches : !!(v.bars || v.boss);

      /* ---------- DOM ---------- */
      const wrap = document.createElement('div'); wrap.className = 'sn-wrap';
      const chipsEl = document.createElement('div'); chipsEl.className = 'sn-chips';
      const boardWrap = document.createElement('div'); boardWrap.className = 'sn-boardwrap';
      const board = document.createElement('canvas'); board.className = 'sn-board';
      const hintBar = document.createElement('div'); hintBar.className = 'sn-hint';
      boardWrap.appendChild(board);
      wrap.appendChild(chipsEl); wrap.appendChild(boardWrap); wrap.appendChild(hintBar);
      stage.appendChild(wrap);
      const g = board.getContext('2d');
      let cell = 16;

      function fit() {
        const s = Math.max(160, Math.min(stage.clientWidth || 320, stage.clientHeight || 320));
        const d = Math.min(window.devicePixelRatio || 1, 2);
        cell = Math.max(8, Math.floor(s / COLS));
        const W = cell * COLS;
        board.style.width = board.style.height = W + 'px';
        board.width = board.height = Math.round(W * d);
        g.setTransform(d, 0, 0, d, 0, 0);
      }
      fit();

      /* ---------- vitesse ---------- */
      const V0 = v.v0 || 200, RAMP = v.ramp || 0.965, VMIN = v.vmin || 85;
      let progress = 0;
      const interval = () => Math.max(VMIN, V0 * Math.pow(RAMP, progress));

      /* ---------- état ---------- */
      let snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
      let dir = { x: 1, y: 0 }, q = [], started = false, over = false;
      let food = null, eaten = 0, tick = 0, phaseMs = 0;
      let armed = null;                       /* PURGE armée */
      const rings = [], trail = [];
      const ring = (p, c) => { if (fx.on) rings.push({ x: p.x, y: p.y, t: performance.now(), c }); if (rings.length > 8) rings.shift(); };

      /* barrières mobiles (référence) */
      const bars = v.bars ? [{ y: 3, x: 2, dx: 1 }, { y: 5, x: 10, dx: -1 }, { y: 12, x: 6, dx: 1 }] : [];
      const BL = 3;
      const isBar = (x, y) => bars.some(b => b.y === y && ((x - b.x + COLS) % COLS) < BL);
      const barAt = (x, y) => bars.find(b => b.y === y && ((x - b.x + COLS) % COLS) < BL) || null;

      /* blocs de données : avertissement rouge ~800 ms puis solidification */
      const WARN_MS = 800, SOLID_MS = 20000, BLOCK_EVERY = 11000;
      let blocks = [];                        /* { x, y, state:'warn'|'solid', t, age } */
      let blockTimer = 0;

      /* caches dorés : valeur décroissante 25 → 15 → 8, ttl 10 s */
      const CACHE_TTL = 10000;
      let caches = [];                        /* { x, y, t, grabbed(bool) } */
      let cacheTimer = 3000;

      /* boss : 3 phases (référence) */
      const PH = v.boss ? [
        { n: 10, t: 'PHASE 1 · LA TRAQUE' },
        { n: 10, t: 'PHASE 2 · LES MURS SE REFERMENT' },
        { n: 3, t: 'PHASE 3 · FRAGMENTATION' }
      ] : null;
      const BOSS_TOTAL = PH ? PH.reduce((s, p) => s + p.n, 0) : 0;
      let ph = 0, margin = 0, pt = 0, enemy = null, shard = null, shardWait = 0, got = 0, missed = 0, done = 0;
      if (PH) enemy = [{ x: 11, y: 2 }, { x: 12, y: 2 }, { x: 13, y: 2 }, { x: 14, y: 2 }, { x: 15, y: 2 }];

      const zone = (x, y) => margin > 0 && (x < margin || y < margin || x >= COLS - margin || y >= ROWS - margin);
      const on = (arr, x, y) => arr && arr.some(s => s.x === x && s.y === y);
      const blockAt = (x, y) => blocks.find(b => b.x === x && b.y === y) || null;
      const cacheAt = (x, y) => caches.find(c => c.x === x && c.y === y) || null;

      function free(x, y) {
        return !on(snake, x, y) && !on(enemy, x, y) && !isBar(x, y) && !zone(x, y) &&
          !blockAt(x, y) && !cacheAt(x, y) &&
          !(food && food.x === x && food.y === y) && !(shard && shard.x === x && shard.y === y);
      }
      function spawnFree() {
        for (let i = 0; i < 300; i++) { const x = rnd(COLS), y = rnd(ROWS); if (free(x, y)) return { x, y }; }
        return null;
      }

      function cacheValue(c) { const age = performance.now() - c.t; return age < 3500 ? 25 : age < 6800 ? 15 : 8; }

      function goalUpdate() {
        const mult = '×' + (V0 / interval()).toFixed(1);
        const parts = [];
        if (PH) {
          ctx.goal(done + (ph < 2 ? eaten : got), BOSS_TOTAL, 'GARDIEN ' + (ph + 1) + '/3 · ' + mult);
          return;
        }
        parts.push(eaten + ' / ' + v.goal + ' paquets', mult);
        if (cachesOn) parts.push('CACHE ' + (caches[0] ? cacheValue(caches[0]) + ' pts' : '—'));
        ctx.goal(eaten, v.goal, parts.join(' · '));
      }
      function chip(label, color) {
        const e = document.createElement('span'); e.className = 'sn-chip';
        e.style.setProperty('--bc', color); e.textContent = label;
        chipsEl.appendChild(e);
      }
      function renderChips() {
        chipsEl.innerHTML = '';
        if (phaseMs > 0) chip('PHASE', '#bd72ff');
        if (armed === 'PURGE') chip('PURGE ARMÉE · TOUCHE UNE CIBLE', '#ffe36b');
        blocks.filter(b => b.state === 'warn').forEach(() => chip('BLOC EN APPROCHE', '#ff3b5c'));
        if (PH && ph === 2 && missed) chip('ÉCLATS PERDUS ' + missed + '/3', '#ff3b5c');
      }

      function at(p) {
        const r = board.getBoundingClientRect();
        return [r.left + (p.x + 0.5) * cell, r.top + (p.y + 0.5) * cell];
      }

      function die(msg) {
        if (over) return;
        over = true;
        const p = at(snake[0]);
        fx.burst(p[0], p[1], '#ff3b5c', 26);
        fx.impact(3); ring(snake[0], '#ff3b5c');
        try { au.play('lose'); } catch (e) { /* audio non initialisé */ }
        try { ctx.lose(msg); } catch (e) { /* moteur absent */ }
      }
      function victory() {
        if (over) return;
        over = true;
        const p = at(snake[0]);
        fx.burst(p[0], p[1], '#9dff00', 30);
        fx.shake(8, 350);
        try { au.play('win'); } catch (e) { /* audio non initialisé */ }
        try { ctx.win(); } catch (e) { /* moteur absent */ }
      }

      function nextPhase() {
        done += PH[ph].n; ph++; eaten = 0; pt = 0;
        try { ctx.phase(PH[ph].t); } catch (e) { /* moteur absent */ }
        fx.impact(2); try { au.play('boss'); } catch (e) { /* audio non initialisé */ }
        if (ph === 1) { enemy = null; margin = 0; food = spawnFree(); }
        if (ph === 2) { margin = 0; food = null; shardWait = 6; }
      }

      function moveEnemy() {
        const h = enemy[0], opts = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let best = null, bd = 1e9;
        for (const o of opts) {
          const x = h.x + o[0], y = h.y + o[1];
          if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
          if (on(enemy.slice(0, -1), x, y)) continue;
          if (on(snake.slice(1), x, y)) continue;
          const d = Math.abs(x - snake[0].x) + Math.abs(y - snake[0].y) + Math.random() * 1.5;
          if (d < bd) { bd = d; best = { x, y }; }
        }
        if (best) { enemy.unshift(best); enemy.pop(); }
      }

      /* ---------- blocs de données ---------- */
      function spawnBlock() {
        if (blocks.length >= 3) return;
        const p = spawnFree(); if (!p) return;
        blocks.push({ x: p.x, y: p.y, state: 'warn', t: performance.now(), age: 0 });
        const s = at(p);
        fx.burst(s[0], s[1], '#ff3b5c', 10);
        try { au.play('deny'); } catch (e) { /* audio non initialisé */ }
        renderChips();
      }
      function tickBlocks(dt, ghost) {
        const now = performance.now();
        blocks.forEach(b => { b.age += dt; });
        /* avertissement → solidification */
        blocks.forEach(b => {
          if (b.state === 'warn' && b.age >= WARN_MS) {
            b.state = 'solid';
            const s = at(b);
            fx.burst(s[0], s[1], '#ff3b5c', 14);
            fx.shake(4, 200);
            try { au.play('place'); } catch (e) { /* audio non initialisé */ }
          }
        });
        /* disparition des blocs obsolètes */
        const dead = blocks.filter(b => b.state === 'solid' && b.age - WARN_MS > SOLID_MS);
        dead.forEach(b => { const s = at(b); fx.burst(s[0], s[1], '#8fa3c8', 8); });
        blocks = blocks.filter(b => b.state === 'warn' || b.age - WARN_MS <= SOLID_MS);
        /* collision */
        if (!ghost && !over) {
          const h = snake[0];
          const hit = blocks.find(b => b.state === 'solid' && b.x === h.x && b.y === h.y);
          if (hit) die('Un bloc de données t’a écrasée.');
        }
        /* apparition périodique */
        blockTimer += dt;
        if (blocksOn && !PH && blockTimer > BLOCK_EVERY) { blockTimer = 0; spawnBlock(); }
      }
      function destroyBlock(b) {
        const s = at(b);
        fx.burst(s[0], s[1], '#ffe36b', 24);
        fx.impact(2);
        ring(b, '#ffe36b');
        blocks = blocks.filter(x => x !== b);
        try { au.play('power'); } catch (e) { /* audio non initialisé */ }
        renderChips();
      }

      /* ---------- caches dorés ---------- */
      function spawnCache() {
        if (caches.length >= 1) return;
        const p = spawnFree(); if (!p) return;
        caches.push({ x: p.x, y: p.y, t: performance.now() });
        const s = at(p);
        fx.burst(s[0], s[1], '#ffd75e', 12);
      }
      function tickCaches(dt) {
        caches.forEach(c => { c.age = performance.now() - c.t; });
        const dead = caches.filter(c => c.age > CACHE_TTL);
        dead.forEach(c => { const s = at(c); fx.burst(s[0], s[1], '#8fa3c8', 8); });
        caches = caches.filter(c => c.age <= CACHE_TTL);
        cacheTimer += dt;
        if (cachesOn && !PH && cacheTimer > 9000) { cacheTimer = 0; spawnCache(); }
      }
      function grabCache(c) {
        const val = cacheValue(c);
        const s = at(c);
        fx.burst(s[0], s[1], '#ffd75e', 30);          /* explosion de pixels dorés */
        fx.impact(2);
        ring(c, '#ffd75e');
        try { au.play('eat'); } catch (e) { /* audio non initialisé */ }
        try { ctx.gain(val); } catch (e) { /* moteur absent */ }
        addE(val);
        caches = caches.filter(x => x !== c);
      }

      /* ---------- pas de jeu ---------- */
      function step() {
        if (q.length) dir = q.shift();
        tick++; pt++;
        if (bars.length && tick % 3 === 0) bars.forEach(b => { b.x = (b.x + b.dx + COLS) % COLS; });
        const ghost = phaseMs > 0;
        if (over) return;

        let hx = snake[0].x + dir.x, hy = snake[0].y + dir.y;
        if (hx < 0 || hy < 0 || hx >= COLS || hy >= ROWS) {
          if (ghost) { hx = (hx + COLS) % COLS; hy = (hy + ROWS) % ROWS; }
          else return die('Tu as percuté le mur du serveur.');
        }
        const eat = food && food.x === hx && food.y === hy;
        const body = eat ? snake : snake.slice(0, -1);
        if (!ghost) {
          if (on(body, hx, hy)) return die('Tu t’es mordu la queue.');
          if (isBar(hx, hy)) return die('Une barrière mobile t’a coupé.');
          if (on(enemy, hx, hy)) return die('Le Gardien t’a capturé.');
          if (zone(hx, hy)) return die('Les murs se sont refermés sur toi.');
          const blk = blockAt(hx, hy);
          if (blk && blk.state === 'solid') return die('Un bloc de données t’a écrasée.');
        }
        if (ghost) { trail.push({ x: hx, y: hy, t: performance.now() }); if (trail.length > 14) trail.shift(); }
        snake.unshift({ x: hx, y: hy });
        if (!eat) snake.pop();
        try { au.play('move'); } catch (e) { /* audio non initialisé */ }

        if (eat) {
          eaten++; progress++;
          try { ctx.gain(12); } catch (e) { /* moteur absent */ }
          addE(8);
          const p = at(snake[0]);
          fx.burst(p[0], p[1], '#00e5ff', 12); fx.vibrate(12);
          try { au.play('eat'); } catch (e) { /* audio non initialisé */ }
          ring(snake[0], '#00e5ff');
          food = null;
          goalUpdate();
          if (PH) {
            if (ph < 2 && eaten >= PH[ph].n) nextPhase();
            else if (ph < 2) food = spawnFree();
          } else if (eaten >= v.goal) return victory();
          else food = spawnFree();
        }

        const ch = cacheAt(hx, hy);
        if (ch) grabCache(ch);

        if (shard && shard.x === hx && shard.y === hy) {
          got++; progress++;
          try { ctx.gain(25); } catch (e) { /* moteur absent */ }
          addE(15);
          const p = at(snake[0]);
          fx.burst(p[0], p[1], '#ffd75e', 24); fx.impact(2);
          try { au.play('merge'); } catch (e) { /* audio non initialisé */ }
          ring(snake[0], '#ffd75e');
          shard = null; shardWait = 8;
          goalUpdate();
          if (got >= PH[2].n) return victory();
        }

        if (enemy) {
          if (tick % 2 === 0) moveEnemy();
          if (!ghost && enemy[0].x === snake[0].x && enemy[0].y === snake[0].y) return die('Le Gardien t’a capturé.');
        }

        if (PH && ph === 1 && pt % 26 === 0 && margin < 3) {
          margin++;
          fx.shake(5, 250);
          try { au.play('deny'); } catch (e) { /* audio non initialisé */ }
          if (!ghost && zone(snake[0].x, snake[0].y)) return die('Les murs se sont refermés sur toi.');
          if (food && zone(food.x, food.y)) food = spawnFree();
        }

        if (PH && ph === 2) {
          if (shard) {
            shard.ttl -= 1;
            if (shard.ttl <= 0) {
              missed++; shard = null; shardWait = 6;
              fx.shake(7, 300); fx.glitch(250);
              try { au.play('deny'); } catch (e) { /* audio non initialisé */ }
              if (missed >= 3) return die('Le Gardien s’est reconstitué.');
              try { ctx.phase('ÉCLAT PERDU · ' + missed + '/3'); } catch (e) { /* moteur absent */ }
            }
          } else if (--shardWait <= 0) {
            const p = spawnFree();
            if (p) shard = { x: p.x, y: p.y, ttl: 48 };
          }
        }
        if (!food && PH && ph < 2) food = spawnFree();
        if (!PH && !food) food = spawnFree();
      }

      /* ---------- rendu ---------- */
      function rect(x, y, p) { g.fillRect(x * cell + p, y * cell + p, cell - 2 * p, cell - 2 * p); }
      function draw() {
        const W = cell * COLS, now = performance.now();
        g.shadowBlur = 0;
        g.fillStyle = '#040111'; g.fillRect(0, 0, W, W);
        g.strokeStyle = 'rgba(120,100,255,' + (0.10 + (fx.pulse || 0) * 0.3).toFixed(2) + ')';
        g.lineWidth = 1; g.beginPath();
        for (let i = 0; i <= COLS; i++) {
          g.moveTo(i * cell + 0.5, 0); g.lineTo(i * cell + 0.5, W);
          g.moveTo(0, i * cell + 0.5); g.lineTo(W, i * cell + 0.5);
        }
        g.stroke();
        if (margin) {
          const m = margin * cell;
          g.fillStyle = 'rgba(255,59,92,.26)';
          g.fillRect(0, 0, W, m); g.fillRect(0, W - m, W, m);
          g.fillRect(0, m, m, W - 2 * m); g.fillRect(W - m, m, m, W - 2 * m);
        }
        const glow = NX.fx.on && !fx.lite() ? 10 : 0;

        /* traînée PHASE */
        if (trail.length) {
          g.shadowBlur = 0;
          for (let i = trail.length - 1; i >= 0; i--) {
            const a = 1 - (now - trail[i].t) / 700;
            if (a <= 0) { trail.splice(i, 1); continue; }
            g.globalAlpha = a * 0.45; g.fillStyle = '#9dff00'; rect(trail[i].x, trail[i].y, 3);
          }
          g.globalAlpha = 1;
        }
        /* anneaux */
        for (let i = rings.length - 1; i >= 0; i--) {
          const k = (now - rings[i].t) / 500;
          if (k >= 1) { rings.splice(i, 1); continue; }
          g.globalAlpha = 1 - k; g.strokeStyle = rings[i].c; g.lineWidth = 2;
          g.beginPath(); g.arc((rings[i].x + 0.5) * cell, (rings[i].y + 0.5) * cell, cell * (0.5 + k * 3), 0, 6.283); g.stroke();
        }
        g.globalAlpha = 1;
        g.shadowBlur = glow;

        /* barrières mobiles */
        g.fillStyle = '#ff2fd6'; g.shadowColor = '#ff2fd6';
        bars.forEach(b => { for (let i = 0; i < BL; i++) rect((b.x + i) % COLS, b.y, 2); });

        /* blocs de données */
        blocks.forEach(b => {
          const x = b.x * cell, y = b.y * cell;
          if (b.state === 'warn') {
            const pulse = 0.35 + 0.45 * Math.abs(Math.sin(now / 90));   /* clignotement d'avertissement */
            g.fillStyle = 'rgba(255,59,92,' + pulse.toFixed(2) + ')';
            g.shadowColor = '#ff3b5c'; g.shadowBlur = glow;
            g.fillRect(x + 2, y + 2, cell - 4, cell - 4);
            g.shadowBlur = 0;
            g.strokeStyle = '#ff3b5c'; g.lineWidth = 1;
            g.strokeRect(x + 2.5, y + 2.5, cell - 5, cell - 5);
          } else {
            g.fillStyle = '#ff3b5c'; g.shadowColor = '#ff3b5c'; g.shadowBlur = glow;
            rect(b.x, b.y, 1);
            g.shadowBlur = 0; g.fillStyle = '#040111';
            g.fillRect(x + cell * 0.35, y + cell * 0.35, cell * 0.3, cell * 0.3);
          }
        });

        /* caches dorés */
        caches.forEach(c => {
          const cx = (c.x + 0.5) * cell, cy = (c.y + 0.5) * cell;
          g.fillStyle = '#ffd75e'; g.shadowColor = '#ffd75e'; g.shadowBlur = glow;
          g.beginPath();
          g.moveTo(cx, cy - cell * 0.32); g.lineTo(cx + cell * 0.32, cy);
          g.lineTo(cx, cy + cell * 0.32); g.lineTo(cx - cell * 0.32, cy);
          g.closePath(); g.fill();
          g.shadowBlur = 0;
          g.strokeStyle = 'rgba(255,215,94,.8)'; g.lineWidth = 2;
          g.beginPath(); g.arc(cx, cy, cell * 0.55, -1.57, -1.57 + 6.283 * (1 - c.age / CACHE_TTL)); g.stroke();
          g.fillStyle = '#040111'; g.font = '700 ' + Math.round(cell * 0.34) + 'px Rajdhani,sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(String(cacheValue(c)), cx, cy);
        });

        /* Gardien */
        if (enemy) {
          g.fillStyle = '#ff6a4d'; g.shadowColor = '#ff6a4d';
          enemy.forEach((s, i) => { g.globalAlpha = i === 0 ? 1 : 0.75; rect(s.x, s.y, i === 0 ? 1 : 2); });
          g.globalAlpha = 1;
        }

        /* paquet de données */
        if (food) {
          const k = 3 + Math.sin(now / 160) * 1.5;
          g.fillStyle = '#00e5ff'; g.shadowColor = '#00e5ff';
          rect(food.x, food.y, k + 1);
        }
        /* éclat (phase 3) */
        if (shard) {
          const cx = (shard.x + 0.5) * cell, cy = (shard.y + 0.5) * cell;
          g.fillStyle = '#ffd75e'; g.shadowColor = '#ffd75e';
          g.beginPath(); g.arc(cx, cy, cell * 0.32, 0, 6.283); g.fill();
          g.strokeStyle = '#ffd75e'; g.lineWidth = 2;
          g.beginPath(); g.arc(cx, cy, cell * 0.5, -1.57, -1.57 + 6.283 * (shard.ttl / 48)); g.stroke();
        }

        /* cible PURGE armée : surbrillance des cibles possibles */
        if (armed === 'PURGE') {
          g.shadowBlur = 0;
          g.strokeStyle = '#ffe36b'; g.lineWidth = 2;
          bars.forEach(b => { for (let i = 0; i < BL; i++) g.strokeRect(((b.x + i) % COLS) * cell + 1.5, b.y * cell + 1.5, cell - 3, cell - 3); });
          blocks.forEach(b => g.strokeRect(b.x * cell + 1.5, b.y * cell + 1.5, cell - 3, cell - 3));
        }

        /* serpent */
        g.shadowColor = '#9dff00';
        if (phaseMs > 0) g.globalAlpha = 0.5;
        for (let i = snake.length - 1; i >= 0; i--) {
          g.fillStyle = i === 0 ? '#eaffd8' : (i % 2 ? '#9dff00' : '#7dff6b');
          rect(snake[i].x, snake[i].y, i === 0 ? 1 : 2);
        }
        g.globalAlpha = 1;

        g.shadowBlur = 0;
        if (!started && !over) {
          g.fillStyle = 'rgba(4,1,17,.65)'; g.fillRect(0, W / 2 - cell * 1.4, W, cell * 2.8);
          g.fillStyle = '#eaf6ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '700 ' + Math.round(cell * 0.75) + 'px Orbitron,Rajdhani,sans-serif';
          g.fillText('BALAYE POUR COMMENCER', W / 2, W / 2);
        }
      }

      /* ---------- boucle à pas fixe ---------- */
      let acc = 0, last = performance.now(), raf = 0, uiLast = 0;
      function frame(t) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(100, t - last); last = t;
        if (started && !over && !ctx.paused && !ctx.ended && !fx.frozen()) {
          if (phaseMs > 0) phaseMs -= dt;
          tickBlocks(dt, phaseMs > 0);
          tickCaches(dt);
          acc += dt;
          let sp = interval();
          while (acc >= sp && !over) { acc -= sp; step(); sp = interval(); }
        }
        if (t - uiLast > 300) { uiLast = t; renderChips(); goalUpdate(); }
        draw();
      }

      /* ---------- contrôles ---------- */
      function setDir(d) {
        if (over || ctx.paused || ctx.ended) return;
        const lastD = q.length ? q[q.length - 1] : dir;
        if (d.x === -lastD.x && d.y === -lastD.y) return;
        if (d.x === lastD.x && d.y === lastD.y) { started = true; return; }
        if (q.length < 2) q.push(d);
        started = true;
      }
      const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
      function onKey(e) {
        if (ctx.paused || ctx.ended) return;
        const k = KEYS[e.key];
        if (k) { e.preventDefault(); setDir({ x: k[0], y: k[1] }); return; }
        if (e.key === 'Escape' && armed === 'PURGE') { armed = null; hintBar.classList.remove('show'); renderChips(); }
      }
      let ts = null;
      function tsStart(e) { const t = e.touches[0]; ts = { x: t.clientX, y: t.clientY }; }
      function tsMove(e) {
        if (e.cancelable) e.preventDefault();
        if (!ts) return;
        const t = e.touches[0], dx = t.clientX - ts.x, dy = t.clientY - ts.y;
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir({ x: Math.sign(dx), y: 0 });
        else setDir({ x: 0, y: Math.sign(dy) });
        ts = { x: t.clientX, y: t.clientY };
      }
      function tsEnd(e) {
        if (!ts) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - ts.x, dy = t.clientY - ts.y;
        ts = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) tapTarget(t.clientX, t.clientY);
      }
      function tapTarget(cx, cy) {
        if (armed !== 'PURGE' || over || ctx.paused || ctx.ended) return;
        const r = board.getBoundingClientRect();
        const x = Math.floor((cx - r.left) / cell), y = Math.floor((cy - r.top) / cell);
        if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
        const blk = blockAt(x, y);
        const bar = barAt(x, y);
        if (!blk && !bar) { try { au.play('deny'); } catch (e) { /* audio non initialisé */ } return; }
        if (!ctx.spend('PURGE')) { armed = null; hintBar.classList.remove('show'); renderChips(); return; }
        if (blk) destroyBlock(blk);
        if (bar) {
          const s = at({ x: x, y: y });
          fx.burst(s[0], s[1], '#ffe36b', 26); fx.impact(2);
          bars.splice(bars.indexOf(bar), 1);
          try { au.play('power'); } catch (e) { /* audio non initialisé */ }
        }
        armed = null;
        hintBar.classList.remove('show');
        try { ctx.phase('PURGE · CIBLE DÉTRUITE'); } catch (e) { /* moteur absent */ }
        renderChips();
      }
      window.addEventListener('keydown', onKey);
      board.addEventListener('touchstart', tsStart, { passive: true });
      stage.addEventListener('touchmove', tsMove, { passive: false });
      board.addEventListener('touchend', tsEnd);

      /* ---------- démarrage ---------- */
      food = spawnFree();
      goalUpdate();
      renderChips();
      if (PH) { try { ctx.phase(PH[0].t); } catch (e) { /* moteur absent */ } }
      raf = requestAnimationFrame(frame);

      return {
        power(id) {
          if (over || ctx.paused || ctx.ended) return;
          if (id === 'PHASE') {
            if (phaseMs > 0) return;
            if (!ctx.spend('PHASE')) return;
            phaseMs = 3000;
            ring(snake[0], '#bd72ff');
            const p = at(snake[0]);
            fx.burst(p[0], p[1], '#bd72ff', 24);
            try { ctx.phase('PHASE · TU TRAVERSES TOUT · 3 s'); } catch (e) { /* moteur absent */ }
            renderChips();
            return;
          }
          if (id === 'PURGE') {
            if (armed === 'PURGE') { armed = null; hintBar.classList.remove('show'); renderChips(); return; }
            if (!ctx.canAfford('PURGE')) { ctx.spend('PURGE'); return; }
            armed = 'PURGE';
            hintBar.textContent = 'Touche un bloc de données ou une barrière à détruire';
            hintBar.classList.add('show');
            try { au.play('click'); } catch (e) { /* audio non initialisé */ }
            renderChips();
          }
        },
        destroy() {
          over = true;
          cancelAnimationFrame(raf);
          window.removeEventListener('keydown', onKey);
          board.removeEventListener('touchstart', tsStart);
          stage.removeEventListener('touchmove', tsMove);
          board.removeEventListener('touchend', tsEnd);
          wrap.remove();
        }
      };
    }
  };
})();
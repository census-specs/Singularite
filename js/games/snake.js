/* SNAKE : variantes via ctx.variant { goal, v0, ramp, vmin, bars, boss }.
   v0 = ms par case au départ, ramp = facteur par paquet (0.965 : 3,5 % plus vite), vmin = plafond de vitesse.
   Pouvoir : PHASE (traverse murs, corps, obstacles ~3 s). */
(function () {
  const NX = window.NX;
  NX.games = NX.games || {};
  const COLS = 16, ROWS = 16;
  const rnd = n => Math.floor(Math.random() * n);

  NX.games.snake = {
    powers: ['PHASE', 'PURGE'],

    start(ctx, stage) {
      const v = ctx.variant, fx = NX.fx, au = NX.audio;
      const cv = document.createElement('canvas');
      cv.className = 'board';
      stage.appendChild(cv);
      const g = cv.getContext('2d');
      let cell = 16;

      function fit() {
        const s = Math.max(160, Math.min(stage.clientWidth, stage.clientHeight));
        const d = Math.min(window.devicePixelRatio || 1, 2);
        cell = Math.max(8, Math.floor(s / COLS));
        const W = cell * COLS;
        cv.style.width = cv.style.height = W + 'px';
        cv.width = cv.height = Math.round(W * d);
        g.setTransform(d, 0, 0, d, 0, 0);
      }
      fit();
      window.addEventListener('resize', fit);

      /* Vitesse : départ lent, accélération douce à chaque paquet, plafond. */
      const V0 = v.v0 || 200, RAMP = v.ramp || 0.965, VMIN = v.vmin || 85;
      let progress = 0;
      const interval = () => Math.max(VMIN, V0 * Math.pow(RAMP, progress));
      let snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
      let dir = { x: 1, y: 0 }, q = [], started = false, over = false;
      let food = null, eaten = 0, tick = 0, phaseMs = 0;
      const rings = [], trail = [], pixels = [], impacts = [];
      let previousSnake = snake.map(p => ({ x: p.x, y: p.y }));
      let core = null, wallBlocks = [], foodsSinceCore = 0, malusClock = 0;
      const ring
      const ring = (p, c) => { if (fx.on) rings.push({ x: p.x, y: p.y, t: performance.now(), c }); if (rings.length > 6) rings.shift(); };

      const bars = v.bars ? [{ y: 3, x: 2, dx: 1 }, { y: 5, x: 10, dx: -1 }, { y: 12, x: 6, dx: 1 }] : [];
      const BL = 3;
      const isBar = (x, y) => bars.some(b => b.y === y && ((x - b.x + COLS) % COLS) < BL);

      /* Boss : 3 phases */
      const PH = v.boss ? [
        { n: 10, t: 'PHASE 1 · LA TRAQUE' },
        { n: 10, t: 'PHASE 2 · LES MURS SE REFERMENT' },
        { n: 3, t: 'PHASE 3 · FRAGMENTATION' }
      ] : null;
      const BOSS_TOTAL = PH ? PH.reduce((s, p) => s + p.n, 0) : 0;
      let ph = 0, margin = 0, pt = 0, enemy = null, shard = null, shardWait = 0, got = 0, missed = 0, done = 0;
      if (PH) {
        enemy = [{ x: 11, y: 2 }, { x: 12, y: 2 }, { x: 13, y: 2 }, { x: 14, y: 2 }, { x: 15, y: 2 }];
      }

      const zone = (x, y) => margin > 0 && (x < margin || y < margin || x >= COLS - margin || y >= ROWS - margin);
      const on = (arr, x, y) => arr && arr.some(s => s.x === x && s.y === y);
      function free(x, y) {
        return !on(snake, x, y) && !on(enemy, x, y) && !isBar(x, y) && !zone(x, y) &&
          !(food && food.x === x && food.y === y) && !(shard && shard.x === x && shard.y === y) && !(core && core.x === x && core.y === y) && !on(wallBlocks, x, y);
      }
      function spawn() {
        for (let i = 0; i < 300; i++) {
          const x = rnd(COLS), y = rnd(ROWS);
          if (free(x, y)) return { x, y };
        }
        return null;
      }

      function pixelBurst(p, color, count, force) {
        if (!fx.on) return;
        const n = fx.lite() ? Math.ceil(count / 2) : count;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.283, speed = (force || 25) + Math.random() * (force || 25);
          pixels.push({ x: (p.x + 0.5) * cell, y: (p.y + 0.5) * cell, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 260 + Math.random() * 520, age: 0, size: 1.5 + Math.random() * Math.max(2, cell * 0.2), color: color || '#2ee6ff' });
        }
        if (pixels.length > 130) pixels.splice(0, pixels.length - 130);
      }
      function impactAt(p, color, scale) {
        impacts.push({ x: (p.x + 0.5) * cell, y: (p.y + 0.5) * cell, t: performance.now(), color, scale: scale || 1 });
        if (impacts.length > 8) impacts.shift();
        pixelBurst(p, color, 18, 65);
      }
      function spawnCore() {
        const p = spawn();
        if (p) core = { x: p.x, y: p.y, ttl: 95, max: 95, value: 60 };
      }
      function spawnWall() {
        const p = spawn();
        if (!p) return;
        const horizontal = Math.random() > 0.5, length = 2 + rnd(3), cluster = [];
        for (let i = 0; i < length; i++) {
          const x = p.x + (horizontal ? i : 0), y = p.y + (horizontal ? 0 : i);
          if (x < 1 || y < 1 || x >= COLS - 1 || y >= ROWS - 1) continue;
          if (free(x, y) && Math.abs(x - snake[0].x) + Math.abs(y - snake[0].y) > 4) cluster.push({ x, y });
        }
        wallBlocks.push(...cluster);
        if (wallBlocks.length > 18) wallBlocks.splice(0, wallBlocks.length - 18);
        if (cluster.length) { ctx.phase('ANOMALIE · BLOC DE DONNÉES MATÉRIALISÉ'); au.play('deny'); pixelBurst(cluster[0], '#ff3f8e', 20, 45); }
      }

      function goalUpdate() {
        const mult = '×' + (V0 / interval()).toFixed(1);
        if (PH) ctx.goal(done + (ph < 2 ? eaten : got), BOSS_TOTAL, 'GARDIEN ' + (ph + 1) + '/3 · ' + mult);
        else if (v.endless) ctx.goal(eaten % 10, 10, eaten + ' paquets · ' + mult);
        else ctx.goal(eaten, v.goal, eaten + ' / ' + v.goal + ' paquets · ' + mult);
      }

      function at(p) {
        const r = cv.getBoundingClientRect();
        return [r.left + (p.x + 0.5) * cell, r.top + (p.y + 0.5) * cell];
      }

      function die(msg) {
        if (over) return;
        over = true;
        const p = at(snake[0]);
        fx.burst(p[0], p[1], '#ff2e88', 26);
        impactAt(snake[0], '#ff2e88', 2.2); pixelBurst(snake[0], '#ff8ab8', 54, 150);
        fx.impact(3); ring(snake[0], '#ff2e88');
        au.play('lose');
        ctx.lose(msg);
      }
      function victory() {
        if (over) return;
        over = true;
        const p = at(snake[0]);
        fx.burst(p[0], p[1], '#7dff6b', 30);
        impactAt(snake[0], '#7dff6b', 2.1); pixelBurst(snake[0], '#caffbd', 50, 130);
        fx.shake(8, 350);
        ctx.win();
      }

      function nextPhase() {
        done += PH[ph].n; ph++; eaten = 0; pt = 0;
        ctx.phase(PH[ph].t);
        fx.impact(2); au.play('boss');
        if (ph === 1) { enemy = null; margin = 0; food = spawn(); }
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

      function step() {
        if (q.length) dir = q.shift();
        tick++; pt++;
        if (bars.length && tick % 3 === 0) bars.forEach(b => { b.x = (b.x + b.dx + COLS) % COLS; });
        const ghost = phaseMs > 0;

        let hx = snake[0].x + dir.x, hy = snake[0].y + dir.y;
        if (hx < 0 || hy < 0 || hx >= COLS || hy >= ROWS) {
          if (ghost) { hx = (hx + COLS) % COLS; hy = (hy + ROWS) % ROWS; }
          else return die('Tu as percuté le mur du serveur.');
        }
        const eat = food && food.x === hx && food.y === hy;
        const body = eat ? snake : snake.slice(0, -1);
        if (!ghost) {
          if (on(body, hx, hy)) return die('Tu t’es mordu la queue.');
          if (on(wallBlocks, hx, hy)) return die('Un bloc de données solide bloque ton passage.');
          if (isBar(hx, hy)) return die('Une barrière mobile t’a coupé.');
          if (on(enemy, hx, hy)) return die('Le Gardien t’a capturé.');
          if (zone(hx, hy)) return die('Les murs se sont refermés sur toi.');
        }
        previousSnake = snake.map(p => ({ x: p.x, y: p.y }));
        if (ghost) { trail.push({ x: hx, y: hy, t: performance.now() }); if (trail.length > 14) trail.shift(); }
        if (tick % 2 === 0) pixelBurst(snake[snake.length - 1], phaseMs > 0 ? '#bd72ff' : '#2ee6ff', 3, 18);
        snake.unshift({ x: hx, y: hy });
        if (!eat) snake.pop();
        au.play('move');

        if (eat) {
          eaten++; progress++; ctx.gain(12);
          const p = at(snake[0]);
          fx.burst(p[0], p[1], '#2ee6ff', 12); fx.vibrate(12); au.play('eat'); ring(snake[0], '#2ee6ff');
          impactAt(snake[0], '#2ee6ff', 0.9); pixelBurst(snake[0], '#a8fbff', 26, 95);
          foodsSinceCore++; malusClock++;
          if (!PH && foodsSinceCore >= 6 && !core) { foodsSinceCore = 0; spawnCore(); }
          if (!PH && malusClock >= 5) { malusClock = 0; if (wallBlocks.length < 12) spawnWall(); }
          food = null;
          goalUpdate();
          if (PH) {
            if (ph < 2 && eaten >= PH[ph].n) nextPhase();
            else if (ph < 2) food = spawn();
          } else if (eaten >= v.goal) { return victory(); }
          else food = spawn();
        }

        if (core && core.x === hx && core.y === hy) {
          const bonus = Math.max(10, Math.round(core.value * core.ttl / core.max));
          ctx.gain(bonus); progress++;
          impactAt(snake[0], '#ffe36b', 1.8); pixelBurst(snake[0], '#fff2a6', 38, 125);
          fx.impact(2); au.play('merge'); ctx.phase('CACHE RÉCUPÉRÉ · +' + bonus + ' POINTS');
          core = null;
        }

        if (shard && shard.x === hx && shard.y === hy) {
          got++; progress++; ctx.gain(25);
          const p = at(snake[0]);
          fx.burst(p[0], p[1], '#ffb53d', 24); fx.impact(2); au.play('merge'); ring(snake[0], '#ffb53d');
          shard = null; shardWait = 8;
          goalUpdate();
          if (got >= PH[2].n) return victory();
        }

        if (enemy) {
          if (tick % 2 === 0) moveEnemy();
          if (!ghost && enemy[0].x === snake[0].x && enemy[0].y === snake[0].y) return die('Le Gardien t’a capturé.');
        }

        if (core) { core.ttl--; if (core.ttl <= 0) { impactAt(core, '#ff5c8a', 1); core = null; } }
        if (PH && ph === 1 && pt % 26 === 0 && margin < 3) {
          margin++;
          fx.shake(5, 250); au.play('deny');
          if (!ghost && zone(snake[0].x, snake[0].y)) return die('Les murs se sont refermés sur toi.');
          if (food && zone(food.x, food.y)) food = spawn();
        }

        if (PH && ph === 2) {
          if (shard) {
            shard.ttl--;
            if (shard.ttl <= 0) {
              missed++; shard = null; shardWait = 6;
              fx.shake(7, 300); fx.glitch(250); au.play('deny');
              if (missed >= 3) return die('Le Gardien s’est reconstitué.');
              ctx.phase('ÉCLAT PERDU · ' + missed + '/3');
            }
          } else if (--shardWait <= 0) {
            const p = spawn();
            if (p) shard = { x: p.x, y: p.y, ttl: 48 };
          }
        }
        if (!food && PH && ph < 2) food = spawn();
        if (!PH && !food) food = spawn();
      }

      /* ----- rendu énergétique : faisceau laser continu ----- */
      function pathSnake(points) {
        if (!points.length) return;
        g.beginPath();
        const first = points[0];
        g.moveTo((first.x + 0.5) * cell, (first.y + 0.5) * cell);
        for (let i = 1; i < points.length; i++) {
          const p = points[i], prev = points[i - 1];
          const mx = (prev.x + p.x + 1) * cell / 2;
          const my = (prev.y + p.y + 1) * cell / 2;
          g.quadraticCurveTo((prev.x + 0.5) * cell, (prev.y + 0.5) * cell, mx, my);
        }
        const last = points[points.length - 1];
        g.lineTo((last.x + 0.5) * cell, (last.y + 0.5) * cell);
      }

      function drawLaser(now, glow) {
        if (!snake.length) return;
        const head = snake[0];
        const cx = (head.x + 0.5) * cell, cy = (head.y + 0.5) * cell;
        const fast = interval() < 112;
        const phase = phaseMs > 0;
        const base = phase ? '#bd72ff' : fast ? '#72cfff' : '#2ee6ff';
        const core = phase ? '#f2d8ff' : '#eaffff';
        const pulse = 0.5 + 0.5 * Math.sin(now / (fast ? 48 : 105));
        const blend = Math.min(1, Math.max(0, acc / interval()));
        const smooth = snake.map((p, i) => {
          const old = previousSnake[i] || previousSnake[previousSnake.length - 1] || p;
          let dx = p.x - old.x, dy = p.y - old.y;
          if (Math.abs(dx) > COLS / 2) dx -= Math.sign(dx) * COLS;
          if (Math.abs(dy) > ROWS / 2) dy -= Math.sign(dy) * ROWS;
          return { x: old.x + dx * blend, y: old.y + dy * blend };
        });
        const points = smooth.slice().reverse();

        g.save();
        g.lineCap = 'round';
        g.lineJoin = 'round';
        pathSnake(points);
        g.strokeStyle = base;
        g.lineWidth = Math.max(5, cell * 0.57);
        g.shadowColor = base;
        g.shadowBlur = glow ? (phase ? 19 : 15) : 0;
        g.globalAlpha = phase ? 0.58 : 0.92;
        g.stroke();

        pathSnake(points);
        g.strokeStyle = core;
        g.lineWidth = Math.max(2, cell * 0.19);
        g.shadowBlur = glow ? 8 : 0;
        g.globalAlpha = phase ? 0.7 : 0.95;
        g.stroke();

        /* Impulsions discrètes réparties dans le faisceau. */
        if (glow && snake.length > 3 && !phase) {
          const idx = Math.floor((now / 95) % snake.length);
          const p = snake[idx];
          g.globalAlpha = 0.45 + pulse * 0.35;
          g.fillStyle = '#ffffff';
          g.shadowColor = base;
          g.shadowBlur = 10;
          g.beginPath();
          g.arc((p.x + 0.5) * cell, (p.y + 0.5) * cell, Math.max(1.5, cell * 0.11), 0, 6.283);
          g.fill();
        }

        /* Tête énergétique : noyau, couronne et deux capteurs orientés. */
        g.globalAlpha = 1;
        g.shadowColor = base;
        g.shadowBlur = glow ? 20 : 0;
        g.fillStyle = base;
        g.beginPath();
        g.arc(cx, cy, cell * (0.34 + pulse * 0.035), 0, 6.283);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = core;
        g.beginPath();
        g.arc(cx, cy, cell * 0.19, 0, 6.283);
        g.fill();

        const px = -dir.y, py = dir.x;
        const fxp = dir.x, fyp = dir.y;
        for (const side of [-1, 1]) {
          const ex = cx + fxp * cell * 0.12 + px * cell * 0.15 * side;
          const ey = cy + fyp * cell * 0.12 + py * cell * 0.15 * side;
          g.fillStyle = '#07101c';
          g.beginPath();
          g.arc(ex, ey, Math.max(1.2, cell * 0.055), 0, 6.283);
          g.fill();
        }
        g.restore();
      }

      function draw() {
        const W = cell * COLS, now = performance.now(), dt = Math.min(50, now - (draw.last || now)); draw.last = now;
        g.shadowBlur = 0;
        g.globalAlpha = 1;
        g.fillStyle = '#070916'; g.fillRect(0, 0, W, W);
        /* Arène serveur : racks, voyants et balayage de diagnostic. */
        g.save();
        const rackW = cell * 2.2;
        for (let x = 0; x < W; x += rackW) {
          g.fillStyle = 'rgba(34,52,91,.12)'; g.fillRect(x + 2, 2, rackW - 4, W - 4);
          for (let y = 0; y < W; y += cell * 2) {
            g.fillStyle = 'rgba(58,105,150,.16)'; g.fillRect(x + 5, y + 5, rackW - 10, 2);
            const blink = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(now / 260 + x * 0.03 + y));
            g.fillStyle = 'rgba(46,230,255,' + blink.toFixed(2) + ')'; g.fillRect(x + 7, y + 10, 2, 2);
            g.fillStyle = 'rgba(255,46,136,' + (blink * 0.55).toFixed(2) + ')'; g.fillRect(x + 12, y + 10, 2, 2);
          }
        }
        const scanY = (now * 0.035) % W;
        g.fillStyle = 'rgba(46,230,255,.055)'; g.fillRect(0, scanY, W, Math.max(2, cell * 0.18));
        g.restore();
        const pulse = fx.pulse || 0;
        g.strokeStyle = 'rgba(120,100,255,' + (0.09 + pulse * 0.24).toFixed(2) + ')';
        g.lineWidth = 1; g.beginPath();
        for (let i = 0; i <= COLS; i++) {
          g.moveTo(i * cell + 0.5, 0); g.lineTo(i * cell + 0.5, W);
          g.moveTo(0, i * cell + 0.5); g.lineTo(W, i * cell + 0.5);
        }
        g.stroke();

        if (margin) {
          const m = margin * cell;
          g.fillStyle = 'rgba(255,46,100,.24)';
          g.fillRect(0, 0, W, m); g.fillRect(0, W - m, W, m);
          g.fillRect(0, m, m, W - 2 * m); g.fillRect(W - m, m, m, W - 2 * m);
          g.strokeStyle = 'rgba(255,70,120,.75)';
          g.lineWidth = 2; g.strokeRect(m, m, W - 2 * m, W - 2 * m);
        }

        const glow = NX.fx.on && !fx.lite();
        if (pixels.length) {
          g.save();
          for (let i = pixels.length - 1; i >= 0; i--) {
            const p = pixels[i]; p.age += dt;
            const k = Math.max(0, 1 - p.age / p.life);
            p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
            p.vx *= 0.985; p.vy *= 0.985;
            if (k <= 0) { pixels.splice(i, 1); continue; }
            g.globalAlpha = k; g.fillStyle = p.color; g.shadowColor = p.color; g.shadowBlur = glow ? 7 : 0;
            g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          }
          g.restore();
        }
        for (let i = impacts.length - 1; i >= 0; i--) {
          const fxp = impacts[i], k = (now - fxp.t) / 420;
          if (k >= 1) { impacts.splice(i, 1); continue; }
          g.save(); g.globalAlpha = 1 - k; g.strokeStyle = fxp.color;
          g.lineWidth = Math.max(1, cell * 0.07); g.shadowColor = fxp.color; g.shadowBlur = glow ? 12 : 0;
          g.beginPath(); g.arc(fxp.x, fxp.y, cell * (0.25 + k * 1.9) * fxp.scale, 0, 6.283); g.stroke();
          g.restore();
        }
        if (trail.length) {
          g.save();
          for (let i = trail.length - 1; i >= 0; i--) {
            const a = 1 - (now - trail[i].t) / 700;
            if (a <= 0) { trail.splice(i, 1); continue; }
            const p = trail[i];
            g.globalAlpha = a * 0.5;
            g.fillStyle = '#bd72ff';
            g.shadowColor = '#bd72ff'; g.shadowBlur = glow ? 9 : 0;
            g.beginPath(); g.arc((p.x + 0.5) * cell, (p.y + 0.5) * cell, cell * (0.12 + a * 0.12), 0, 6.283); g.fill();
          }
          g.restore();
        }

        for (let i = rings.length - 1; i >= 0; i--) {
          const k = (now - rings[i].t) / 500;
          if (k >= 1) { rings.splice(i, 1); continue; }
          g.globalAlpha = 1 - k; g.strokeStyle = rings[i].c; g.lineWidth = 2;
          g.beginPath(); g.arc((rings[i].x + 0.5) * cell, (rings[i].y + 0.5) * cell, cell * (0.35 + k * 3), 0, 6.283); g.stroke();
        }
        g.globalAlpha = 1;

        /* Barrières : segments rouges, avec un cœur lumineux. */
        g.save();
        g.shadowColor = '#ff2e88'; g.shadowBlur = glow ? 10 : 0;
        g.fillStyle = '#ff2e88';
        bars.forEach(b => {
          for (let i = 0; i < BL; i++) {
            const x = (b.x + i) % COLS;
            g.fillRect(x * cell + 2, b.y * cell + cell * 0.34, cell - 4, cell * 0.32);
          }
        });
        g.restore();

        if (enemy) {
          g.save();
          g.lineCap = 'round'; g.lineJoin = 'round';
          const pts = enemy.slice().reverse();
          pathSnake(pts);
          g.strokeStyle = '#ff563f'; g.lineWidth = cell * 0.55;
          g.shadowColor = '#ff2e55'; g.shadowBlur = glow ? 13 : 0; g.stroke();
          pathSnake(pts);
          g.strokeStyle = '#ffd1c8'; g.lineWidth = cell * 0.13; g.shadowBlur = 0; g.stroke();
          const eh = enemy[0];
          g.fillStyle = '#fff0e9';
          g.beginPath(); g.arc((eh.x + 0.5) * cell, (eh.y + 0.5) * cell, cell * 0.24, 0, 6.283); g.fill();
          g.restore();
        }

        if (wallBlocks.length) {
          g.save();
          wallBlocks.forEach(b => {
            const x = b.x * cell, y = b.y * cell;
            g.fillStyle = 'rgba(255,45,118,.42)'; g.shadowColor = '#ff2d76'; g.shadowBlur = glow ? 11 : 0;
            g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            g.strokeStyle = 'rgba(255,180,210,.9)'; g.lineWidth = 1; g.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
            g.fillStyle = 'rgba(255,220,235,.8)'; g.fillRect(x + cell * 0.42, y + cell * 0.42, cell * 0.16, cell * 0.16);
          });
          g.restore();
        }
        if (core) {
          const cx = (core.x + 0.5) * cell, cy = (core.y + 0.5) * cell;
          const k = core.ttl / core.max, size = cell * (0.52 * k + 0.12);
          g.save(); g.translate(cx, cy); g.rotate(now / 500);
          g.fillStyle = '#ffe36b'; g.shadowColor = '#ffe36b'; g.shadowBlur = glow ? 20 : 0;
          g.fillRect(-size / 2, -size / 2, size, size);
          g.strokeStyle = '#fff7c2'; g.lineWidth = 1.5; g.strokeRect(-size * 0.72, -size * 0.72, size * 1.44, size * 1.44);
          g.restore();
        }
        if (food) {
          const cx = (food.x + 0.5) * cell, cy = (food.y + 0.5) * cell;
          const r = cell * (0.18 + 0.035 * (0.5 + 0.5 * Math.sin(now / 145)));
          g.save();
          g.fillStyle = '#2ee6ff'; g.shadowColor = '#2ee6ff'; g.shadowBlur = glow ? 16 : 0;
          g.fillRect(cx - r, cy - r, r * 2, r * 2);
          g.globalAlpha = 0.55; g.fillStyle = '#d9ffff'; g.fillRect(cx - r * 0.35, cy - r * 0.35, r * 0.7, r * 0.7);
          g.strokeStyle = 'rgba(180,250,255,.8)'; g.lineWidth = 1.4;
          g.beginPath(); g.arc(cx, cy, r * 1.65, 0, 6.283); g.stroke();
          g.restore();
        }
        if (shard) {
          const cx = (shard.x + 0.5) * cell, cy = (shard.y + 0.5) * cell;
          const r = cell * 0.28;
          g.save();
          g.translate(cx, cy); g.rotate(now / 360);
          g.fillStyle = '#ffb53d'; g.shadowColor = '#ffb53d'; g.shadowBlur = glow ? 15 : 0;
          g.beginPath(); g.moveTo(0, -r * 1.4); g.lineTo(r, 0); g.lineTo(0, r * 1.4); g.lineTo(-r, 0); g.closePath(); g.fill();
          g.restore();
          g.strokeStyle = '#ffb53d'; g.lineWidth = 2;
          g.beginPath(); g.arc(cx, cy, cell * 0.48, -1.57, -1.57 + 6.283 * (shard.ttl / 48)); g.stroke();
        }

        drawLaser(now, glow);

        if (!started && !over) {
          g.fillStyle = 'rgba(8,6,18,.82)'; g.fillRect(0, W / 2 - cell * 1.35, W, cell * 2.7);
          g.strokeStyle = 'rgba(46,230,255,.65)'; g.lineWidth = 1; g.strokeRect(5, W / 2 - cell * 1.35 + 1, W - 10, cell * 2.7 - 2);
          g.fillStyle = '#effcff'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '700 ' + Math.round(cell * 0.72) + 'px "Chakra Petch",sans-serif';
          g.fillText('BALAYE POUR COMMENCER', W / 2, W / 2);
        }
      }

      /* ----- boucle à pas fixe ----- */
      let acc = 0, last = performance.now(), raf = 0;
      function frame(t) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(100, t - last); last = t;
        if (started && !over && !ctx.paused && !ctx.ended && !fx.frozen()) {
          if (phaseMs > 0) phaseMs -= dt;
          acc += dt;
          let sp = interval();
          while (acc >= sp && !over) { acc -= sp; step(); sp = interval(); }
        }
        draw();
      }
      raf = requestAnimationFrame(frame);

      /* ----- contrôles ----- */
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
        const k = KEYS[e.key];
        if (k) { e.preventDefault(); setDir({ x: k[0], y: k[1] }); }
      }
      window.addEventListener('keydown', onKey);
      let tx = 0, ty = 0;
      function ts(e) { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; }
      function tm(e) {
        if (e.cancelable) e.preventDefault();
        const t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty;
        if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir({ x: Math.sign(dx), y: 0 });
        else setDir({ x: 0, y: Math.sign(dy) });
        tx = t.clientX; ty = t.clientY;
      }
      stage.addEventListener('touchstart', ts, { passive: true });
      stage.addEventListener('touchmove', tm, { passive: false });

      food = PH ? spawn() : spawn();
      goalUpdate();
      if (PH) ctx.phase(PH[0].t);

      return {
        power(id) {
          if (id === 'PHASE') {
            if (phaseMs > 0 || !ctx.spend('PHASE')) return;
            phaseMs = 3000; ring(snake[0], '#bd72ff');
            impactAt(snake[0], '#bd72ff', 1.5); pixelBurst(snake[0], '#d9a5ff', 32, 110);
            fx.impact(1); ctx.phase('PHASE · DÉMATÉRIALISATION');
            return;
          }
          if (id === 'PURGE') {
            if (!wallBlocks.length) { ctx.toast('AUCUN BLOC À PURGER'); return; }
            if (!ctx.spend('PURGE')) return;
            let nearest = 0, best = Infinity;
            wallBlocks.forEach((b, i) => {
              const d = Math.abs(b.x - snake[0].x) + Math.abs(b.y - snake[0].y);
              if (d < best) { best = d; nearest = i; }
            });
            const removed = wallBlocks.splice(nearest, 1)[0];
            impactAt(removed, '#ffe36b', 1.8); pixelBurst(removed, '#ffe36b', 30, 100);
            fx.impact(2); au.play('merge'); ctx.phase('PURGE · BLOC DE DONNÉES DÉTRUIT');
          }
        },
        destroy() {
          cancelAnimationFrame(raf);
          window.removeEventListener('keydown', onKey);
          window.removeEventListener('resize', fit);
          stage.removeEventListener('touchstart', ts);
          stage.removeEventListener('touchmove', tm);
        }
      };
    }
  };
})();

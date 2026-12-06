/* 2048 CYBERPUNK pour SINGULARITÉ
   Mécaniques : Résonance (2×2 identique), Anomalies télégraphiées, Boss, Tuiles mystère.
   Pouvoirs : PURGE (supprime une tuile), PHASE (ignore anomalies 3s), DOUBLE (2 coups). */
(function () {
  const NX = window.NX;
  NX.games = NX.games || {};
  const SIZE = 4;
  
  NX.games.g2048 = {
    powers: ['PURGE', 'PHASE', 'DOUBLE'],
    
    start(ctx, stage) {
      const v = ctx.variant, fx = NX.fx, au = NX.audio;
      const cv = document.createElement('canvas');
      cv.className = 'board';
      stage.appendChild(cv);
      const g = cv.getContext('2d');
      let cell = 16, gap = 4;
      
      function fit() {
        const s = Math.max(200, Math.min(stage.clientWidth, stage.clientHeight));
        const d = Math.min(window.devicePixelRatio || 1, 2);
        cell = Math.max(40, Math.floor((s - gap * 5) / SIZE));
        const W = cell * SIZE + gap * (SIZE + 1);
        cv.style.width = cv.style.height = W + 'px';
        cv.width = cv.height = Math.round(W * d);
        g.setTransform(d, 0, 0, d, 0, 0);
      }
      fit();
      window.addEventListener('resize', fit);
      
      // État du jeu
      let grid = Array(SIZE * SIZE).fill(0);
      let tiles = []; // Tuiles animées {x, y, val, targetX, targetY, scale, alpha, merge}
      let score = 0, moves = 0, over = false, won = false;
      let phaseMs = 0, doubleActive = false;
      let boss = null, bossHp = 0, bossMaxHp = 0;
      let anomalies = []; // Anomalies télégraphiées {x, y, ttl, warned}
      let mysteryTiles = []; // Tuiles mystère {x, y, val}
      let resonanceActive = false, resonanceTimer = 0;
      let particles = [], impacts = [], rings = [];
      let armedPower = null; // Pouvoir armé (PURGE)
      
      const target = v.target || 2048;
      const locked = v.locked || []; // Cases verrouillées
      
      // Initialisation
      function init() {
        grid = Array(SIZE * SIZE).fill(0);
        tiles = [];
        score = 0; moves = 0; over = false; won = false;
        phaseMs = 0; doubleActive = false;
        boss = null; bossHp = 0; bossMaxHp = 0;
        anomalies = []; mysteryTiles = [];
        resonanceActive = false; resonanceTimer = 0;
        particles = []; impacts = []; rings = [];
        armedPower = null;
        
        // Boss (si variante boss)
        if (v.boss) {
          boss = { x: 3, y: 3, phase: 1 };
          bossMaxHp = 100;
          bossHp = bossMaxHp;
          grid[3 * SIZE + 3] = -1; // Marqueur boss
        }
        
        // Cases verrouillées
        locked.forEach(idx => {
          if (idx < SIZE * SIZE) grid[idx] = -2; // -2 = verrouillé
        });
        
        spawnTile();
        spawnTile();
        updateGoal();
      }
      
      function updateGoal() {
        if (v.boss) {
          ctx.goal(Math.round((1 - bossHp / bossMaxHp) * 100), 100, 'BOSS · ' + score + ' pts');
        } else {
          ctx.goal(score, target * 2, 'OBJECTIF · ' + target);
        }
      }
      
      function spawnTile() {
        const empty = [];
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (grid[i] === 0) empty.push(i);
        }
        if (empty.length === 0) return;
        
        const idx = empty[Math.floor(Math.random() * empty.length)];
        const val = Math.random() < 0.9 ? 2 : 4;
        grid[idx] = val;
        
        const x = idx % SIZE, y = Math.floor(idx / SIZE);
        tiles.push({
          x: x, y: y, val: val,
          targetX: x, targetY: y,
          scale: 0, alpha: 1, merge: false,
          spawn: true
        });
      }
      
      function spawnMystery() {
        if (mysteryTiles.length >= 2) return;
        const empty = [];
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (grid[i] === 0 && !anomalies.some(a => a.x === i % SIZE && a.y === Math.floor(i / SIZE))) {
            empty.push(i);
          }
        }
        if (empty.length === 0) return;
        
        const idx = empty[Math.floor(Math.random() * empty.length)];
        const x = idx % SIZE, y = Math.floor(idx / SIZE);
        mysteryTiles.push({ x, y, val: 0 });
      }
      
      function spawnAnomaly() {
        if (anomalies.length >= 3) return;
        const empty = [];
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (grid[i] === 0 && !anomalies.some(a => a.x === i % SIZE && a.y === Math.floor(i / SIZE))) {
            empty.push(i);
          }
        }
        if (empty.length === 0) return;
        
        const idx = empty[Math.floor(Math.random() * empty.length)];
        const x = idx % SIZE, y = Math.floor(idx / SIZE);
        anomalies.push({ x, y, ttl: 3, warned: true }); // Télégraphiée 3 coups
      }
      
      function move(dir) {
        if (over || ctx.paused || ctx.ended) return;
        if (phaseMs > 0) return; // Bloqué pendant PHASE
        
        const dx = dir.x, dy = dir.y;
        let moved = false;
        const newGrid = Array(SIZE * SIZE).fill(0);
        const merged = Array(SIZE * SIZE).fill(false);
        
        // Copier les tuiles fixes (boss, verrouillées)
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (grid[i] < 0) newGrid[i] = grid[i];
        }
        
        // Parcourir dans l'ordre du mouvement
        const order = [];
        for (let y = 0; y < SIZE; y++) {
          for (let x = 0; x < SIZE; x++) {
            if (dx === 1) order.push({ x: SIZE - 1 - x, y });
            else if (dx === -1) order.push({ x, y });
            else if (dy === 1) order.push({ x, y: SIZE - 1 - y });
            else order.push({ x, y });
          }
        }
        
        for (const pos of order) {
          const idx = pos.y * SIZE + pos.x;
          if (grid[idx] <= 0) continue;
          
          let nx = pos.x, ny = pos.y;
          while (true) {
            const tx = nx + dx, ty = ny + dy;
            if (tx < 0 || ty < 0 || tx >= SIZE || ty >= SIZE) break;
            const tidx = ty * SIZE + tx;
            if (newGrid[tidx] !== 0) {
              if (newGrid[tidx] === grid[idx] && !merged[tidx]) {
                // Fusion
                const newVal = grid[idx] * 2;
                newGrid[tidx] = newVal;
                merged[tidx] = true;
                score += newVal;
                ctx.gain(Math.floor(newVal / 10));
                
                // Animation de fusion
                const tile = tiles.find(t => t.x === pos.x && t.y === pos.y && !t.merge);
                if (tile) {
                  tile.targetX = tx;
                  tile.targetY = ty;
                  tile.merge = true;
                  tile.mergeVal = newVal;
                }
                
                // Effets
                const cx = (tx + 0.5) * cell + gap * (tx + 1);
                const cy = (ty + 0.5) * cell + gap * (ty + 1);
                pixelBurst(cx, cy, getColor(newVal), 12, 40);
                impactAt(cx, cy, getColor(newVal), 1.2);
                au.play('merge');
                fx.vibrate(15);
                
                // Résonance ?
                checkResonance(tx, ty, newVal);
                
                moved = true;
              }
              break;
            }
            nx = tx; ny = ty;
          }
          
          if (!moved || newGrid[ny * SIZE + nx] === 0) {
            newGrid[ny * SIZE + nx] = grid[idx];
            const tile = tiles.find(t => t.x === pos.x && t.y === pos.y && !t.merge);
            if (tile) {
              tile.targetX = nx;
              tile.targetY = ny;
            }
            if (nx !== pos.x || ny !== pos.y) moved = true;
          }
        }
        
        if (moved) {
          grid = newGrid;
          moves++;
          
          // Supprimer les tuiles fusionnées
          tiles = tiles.filter(t => !t.merge || t.val !== t.mergeVal);
          
          // Anomalies : décrémenter TTL
          anomalies.forEach(a => {
            a.ttl--;
            if (a.ttl <= 0) {
              grid[a.y * SIZE + a.x] = -3; // -3 = anomalie active
              const cx = (a.x + 0.5) * cell + gap * (a.x + 1);
              const cy = (a.y + 0.5) * cell + gap * (a.y + 1);
              pixelBurst(cx, cy, '#ff2e88', 20, 60);
              fx.impact(2);
              au.play('deny');
            }
          });
          anomalies = anomalies.filter(a => a.ttl > 0);
          
          // Spawn nouvelle tuile
          spawnTile();
          
          // Spawn mystère (10% de chance)
          if (Math.random() < 0.1) spawnMystery();
          
          // Spawn anomalie (15% de chance)
          if (Math.random() < 0.15) spawnAnomaly();
          
          // Boss : dégâts si Résonance
          if (boss && resonanceActive) {
            bossHp -= 20;
            resonanceActive = false;
            const cx = (boss.x + 0.5) * cell + gap * (boss.x + 1);
            const cy = (boss.y + 0.5) * cell + gap * (boss.y + 1);
            pixelBurst(cx, cy, '#ff2e88', 40, 100);
            impactAt(cx, cy, '#ff2e88', 2.5);
            fx.shake(10, 400);
            fx.impact(3);
            au.play('boss');
            ctx.phase('RÉSONANCE · BOSS BLESSÉ');
            
            if (bossHp <= 0) {
              victory();
              return;
            }
          }
          
          // Vérifier victoire
          if (!v.boss && grid.some(v => v >= target)) {
            victory();
            return;
          }
          
          // Vérifier game over
          if (isGameOver()) {
            die('Plus aucun mouvement possible.');
            return;
          }
          
          updateGoal();
          
          // DOUBLE : rejouer
          if (doubleActive) {
            doubleActive = false;
            ctx.phase('DOUBLE COUP · REJOUER');
          }
        }
      }
      
      function checkResonance(x, y, val) {
        // Vérifier si un carré 2×2 de même valeur existe
        for (let dy = -1; dy <= 0; dy++) {
          for (let dx = -1; dx <= 0; dx++) {
            const x1 = x + dx, y1 = y + dy;
            if (x1 < 0 || y1 < 0 || x1 >= SIZE - 1 || y1 >= SIZE - 1) continue;
            const v1 = grid[y1 * SIZE + x1];
            const v2 = grid[y1 * SIZE + x1 + 1];
            const v3 = grid[(y1 + 1) * SIZE + x1];
            const v4 = grid[(y1 + 1) * SIZE + x1 + 1];
            if (v1 === v2 && v2 === v3 && v3 === v4 && v1 === val) {
              resonanceActive = true;
              resonanceTimer = 60; // 1 seconde
              const cx = (x1 + 1) * cell + gap * (x1 + 1.5);
              const cy = (y1 + 1) * cell + gap * (y1 + 1.5);
              pixelBurst(cx, cy, '#bd72ff', 30, 80);
              impactAt(cx, cy, '#bd72ff', 2.0);
              fx.shake(8, 350);
              ctx.phase('RÉSONANCE DÉTECTÉE');
              return;
            }
          }
        }
      }
      
      function isGameOver() {
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (grid[i] === 0) return false;
          const x = i % SIZE, y = Math.floor(i / SIZE);
          if (x < SIZE - 1 && grid[i] === grid[i + 1]) return false;
          if (y < SIZE - 1 && grid[i] === grid[i + SIZE]) return false;
        }
        return true;
      }
      
      function die(msg) {
        if (over) return;
        over = true;
        const cx = (SIZE * cell + gap * (SIZE + 1)) / 2;
        const cy = cx;
        pixelBurst(cx, cy, '#ff2e88', 50, 120);
        fx.impact(3);
        au.play('lose');
        ctx.lose(msg);
      }
      
      function victory() {
        if (over) return;
        over = true;
        won = true;
        const cx = (SIZE * cell + gap * (SIZE + 1)) / 2;
        const cy = cx;
        pixelBurst(cx, cy, '#7dff6b', 60, 150);
        fx.shake(10, 500);
        fx.impact(3);
        au.play('win');
        ctx.win();
      }
      
      function pixelBurst(x, y, color, count, force) {
        if (!fx.on) return;
        const n = fx.lite() ? Math.ceil(count / 2) : count;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.283, speed = force + Math.random() * force;
          particles.push({
            x, y,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            life: 300 + Math.random() * 400,
            age: 0,
            size: 2 + Math.random() * 3,
            color,
            rotation: Math.random() * 6.283,
            rotSpeed: (Math.random() - 0.5) * 0.3
          });
        }
        if (particles.length > 150) particles.splice(0, particles.length - 150);
      }
      
      function impactAt(x, y, color, scale) {
        impacts.push({ x, y, t: performance.now(), color, scale });
        if (impacts.length > 8) impacts.shift();
      }
      
      function getColor(val) {
        const colors = {
          2: '#2ee6ff', 4: '#72cfff', 8: '#bd72ff',
          16: '#ff2e88', 32: '#ff6a4d', 64: '#ffe36b',
          128: '#7dff6b', 256: '#caffbd', 512: '#ffb53d',
          1024: '#ff8ab8', 2048: '#ffffff'
        };
        return colors[val] || '#ffffff';
      }
      
      function draw() {
        const W = cell * SIZE + gap * (SIZE + 1);
        const now = performance.now();
        const dt = Math.min(50, now - (draw.last || now));
        draw.last = now;
        
        g.shadowBlur = 0;
        g.globalAlpha = 1;
        g.fillStyle = '#070916';
        g.fillRect(0, 0, W, W);
        
        // Fond : grille technique
        g.strokeStyle = 'rgba(120, 100, 255, 0.08)';
        g.lineWidth = 1;
        for (let i = 0; i <= SIZE; i++) {
          const pos = i * (cell + gap) + gap;
          g.beginPath();
          g.moveTo(pos, 0);
          g.lineTo(pos, W);
          g.moveTo(0, pos);
          g.lineTo(W, pos);
          g.stroke();
        }
        
        // Cases verrouillées
        for (let i = 0; i < SIZE * SIZE; i++) {
          if (grid[i] === -2) {
            const x = i % SIZE, y = Math.floor(i / SIZE);
            const px = x * (cell + gap) + gap;
            const py = y * (cell + gap) + gap;
            g.fillStyle = 'rgba(255, 46, 136, 0.15)';
            g.fillRect(px, py, cell, cell);
            g.strokeStyle = 'rgba(255, 46, 136, 0.5)';
            g.lineWidth = 2;
            g.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
          }
        }
        
        // Anomalies télégraphiées
        anomalies.forEach(a => {
          const px = a.x * (cell + gap) + gap;
          const py = a.y * (cell + gap) + gap;
          const pulse = 0.5 + 0.5 * Math.sin(now / 150);
          g.fillStyle = 'rgba(255, 46, 136, ' + (0.1 + pulse * 0.2) + ')';
          g.fillRect(px, py, cell, cell);
          g.strokeStyle = 'rgba(255, 46, 136, ' + (0.4 + pulse * 0.6) + ')';
          g.lineWidth = 2;
          g.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
          
          // TTL indicator
          g.fillStyle = '#ff2e88';
          g.font = 'bold ' + Math.round(cell * 0.3) + 'px monospace';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(a.ttl, px + cell / 2, py + cell / 2);
        });
        
        // Tuiles mystère
        mysteryTiles.forEach(m => {
          const px = m.x * (cell + gap) + gap;
          const py = m.y * (cell + gap) + gap;
          const pulse = 0.5 + 0.5 * Math.sin(now / 200);
          g.fillStyle = 'rgba(189, 114, 255, ' + (0.2 + pulse * 0.3) + ')';
          g.fillRect(px, py, cell, cell);
          g.strokeStyle = '#bd72ff';
          g.lineWidth = 2;
          g.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
          g.fillStyle = '#bd72ff';
          g.font = 'bold ' + Math.round(cell * 0.4) + 'px monospace';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('?', px + cell / 2, py + cell / 2);
        });
        
        // Boss
        if (boss) {
          const px = boss.x * (cell + gap) + gap;
          const py = boss.y * (cell + gap) + gap;
          const pulse = 0.5 + 0.5 * Math.sin(now / 180);
          g.fillStyle = 'rgba(255, 46, 136, ' + (0.3 + pulse * 0.4) + ')';
          g.fillRect(px, py, cell, cell);
          g.strokeStyle = '#ff2e88';
          g.lineWidth = 3;
          g.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
          
          // HP bar
          const hpW = cell - 8;
          const hpH = 4;
          const hpX = px + 4;
          const hpY = py + cell - 10;
          g.fillStyle = 'rgba(255, 46, 136, 0.3)';
          g.fillRect(hpX, hpY, hpW, hpH);
          g.fillStyle = '#ff2e88';
          g.fillRect(hpX, hpY, hpW * (bossHp / bossMaxHp), hpH);
        }
        
        // Tuiles
        const glow = NX.fx.on && !fx.lite();
        tiles.forEach(t => {
          // Animation
          if (t.spawn) {
            t.scale = Math.min(1, t.scale + dt / 200);
            if (t.scale >= 1) t.spawn = false;
          }
          if (t.merge) {
            t.x += (t.targetX - t.x) * 0.3;
            t.y += (t.targetY - t.y) * 0.3;
            if (Math.abs(t.x - t.targetX) < 0.1 && Math.abs(t.y - t.targetY) < 0.1) {
              t.x = t.targetX;
              t.y = t.targetY;
              t.val = t.mergeVal;
              t.merge = false;
              t.scale = 1.2;
            }
          }
          if (t.scale > 1) {
            t.scale = Math.max(1, t.scale - dt / 300);
          }
          
          const px = t.x * (cell + gap) + gap;
          const py = t.y * (cell + gap) + gap;
          const size = cell * t.scale;
          const offset = (cell - size) / 2;
          
          const color = getColor(t.val);
          g.fillStyle = color;
          g.shadowColor = color;
          g.shadowBlur = glow ? 15 : 0;
          g.fillRect(px + offset, py + offset, size, size);
          
          g.shadowBlur = 0;
          g.fillStyle = '#070916';
          g.font = 'bold ' + Math.round(size * 0.4) + 'px monospace';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(t.val, px + cell / 2, py + cell / 2);
        });
        
        // Particules
        if (particles.length) {
          g.save();
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.age += dt;
            const k = Math.max(0, 1 - p.age / p.life);
            p.x += p.vx * dt / 1000;
            p.y += p.vy * dt / 1000;
            p.vx *= 0.98;
            p.vy *= 0.98;
            p.rotation += p.rotSpeed;
            if (k <= 0) { particles.splice(i, 1); continue; }
            g.globalAlpha = k;
            g.fillStyle = p.color;
            g.shadowColor = p.color;
            g.shadowBlur = glow ? 8 : 0;
            g.save();
            g.translate(p.x, p.y);
            g.rotate(p.rotation);
            g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            g.restore();
          }
          g.restore();
        }
        
        // Impacts
        for (let i = impacts.length - 1; i >= 0; i--) {
          const imp = impacts[i];
          const k = (now - imp.t) / 400;
          if (k >= 1) { impacts.splice(i, 1); continue; }
          g.save();
          g.globalAlpha = 1 - k;
          g.strokeStyle = imp.color;
          g.lineWidth = 2;
          g.shadowColor = imp.color;
          g.shadowBlur = glow ? 12 : 0;
          g.beginPath();
          g.arc(imp.x, imp.y, cell * (0.3 + k * 1.5) * imp.scale, 0, 6.283);
          g.stroke();
          g.restore();
        }
        
        // Résonance visuelle
        if (resonanceTimer > 0) {
          resonanceTimer--;
          const pulse = 0.5 + 0.5 * Math.sin(now / 100);
          g.strokeStyle = 'rgba(189, 114, 255, ' + (0.3 + pulse * 0.5) + ')';
          g.lineWidth = 3;
          g.strokeRect(0, 0, W, W);
        }
        
        // PHASE actif
        if (phaseMs > 0) {
          g.strokeStyle = 'rgba(189, 114, 255, 0.6)';
          g.lineWidth = 4;
          g.strokeRect(2, 2, W - 4, W - 4);
        }
        
        // Game over / victoire
        if (over) {
          g.fillStyle = 'rgba(7, 9, 22, 0.85)';
          g.fillRect(0, 0, W, W);
          g.fillStyle = won ? '#7dff6b' : '#ff2e88';
          g.font = 'bold ' + Math.round(cell * 0.6) + 'px monospace';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(won ? 'VICTOIRE' : 'PERDU', W / 2, W / 2);
        }
      }
      
      // Boucle de jeu
      let raf = 0;
      function frame(t) {
        raf = requestAnimationFrame(frame);
        if (!over && !ctx.paused && !ctx.ended) {
          if (phaseMs > 0) phaseMs -= 16;
        }
        draw();
      }
      raf = requestAnimationFrame(frame);
      
      // Contrôles
      function setDir(d) {
        if (armedPower === 'PURGE') {
          // PURGE : supprimer une tuile
          // (Logique simplifiée : supprimer la tuile la plus proche du centre)
          const center = SIZE / 2;
          let best = -1, bestDist = Infinity;
          for (let i = 0; i < SIZE * SIZE; i++) {
            if (grid[i] > 0) {
              const x = i % SIZE, y = Math.floor(i / SIZE);
              const dist = Math.abs(x - center) + Math.abs(y - center);
              if (dist < bestDist) { bestDist = dist; best = i; }
            }
          }
          if (best >= 0) {
            grid[best] = 0;
            const x = best % SIZE, y = Math.floor(best / SIZE);
            const cx = (x + 0.5) * cell + gap * (x + 1);
            const cy = (y + 0.5) * cell + gap * (y + 1);
            pixelBurst(cx, cy, '#ffe36b', 25, 80);
            impactAt(cx, cy, '#ffe36b', 1.5);
            fx.impact(2);
            au.play('merge');
            ctx.phase('PURGE · TUILE SUPPRIMÉE');
          }
          armedPower = null;
          return;
        }
        
        move(d);
      }
      
      const KEYS = {
        ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
        w: { x: 0, y: -1 }, s: { x: 0, y: 1 },
        a: { x: -1, y: 0 }, d: { x: 1, y: 0 }
      };
      
      function onKey(e) {
        const k = KEYS[e.key];
        if (k) { e.preventDefault(); setDir(k); }
      }
      window.addEventListener('keydown', onKey);
      
      let tx = 0, ty = 0;
      function ts(e) { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; }
      function tm(e) {
        if (e.cancelable) e.preventDefault();
        const t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty;
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir({ x: Math.sign(dx), y: 0 });
        else setDir({ x: 0, y: Math.sign(dy) });
        tx = t.clientX; ty = t.clientY;
      }
      stage.addEventListener('touchstart', ts, { passive: true });
      stage.addEventListener('touchmove', tm, { passive: false });
      
      init();
      
      return {
        power(id) {
          if (id === 'PURGE') {
            if (!ctx.spend('PURGE')) return;
            armedPower = 'PURGE';
            ctx.phase('PURGE · TOUCHE UNE TUILE À SUPPRIMER');
            return;
          }
          if (id === 'PHASE') {
            if (phaseMs > 0 || !ctx.spend('PHASE')) return;
            phaseMs = 3000;
            fx.impact(2);
            ctx.phase('PHASE · ANOMALIES IGNORÉES');
            return;
          }
          if (id === 'DOUBLE') {
            if (!ctx.spend('DOUBLE')) return;
            doubleActive = true;
            ctx.phase('DOUBLE COUP ACTIVÉ');
            return;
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
/* Mode arcade : « Série » (manches enchaînées, 3 vies, boss toutes les 5 manches, un bonus au choix entre les manches)
   et « Snake infini ». Réutilise les jeux de l'histoire via NX.engine.runGame. Records stockés dans save.arc. */
(function () {
  const NX = window.NX;
  const E = () => NX.engine;
  const rnd = n => Math.floor(Math.random() * n);
  const MAXLIVES = 5;
  const WHERE = { PHASE: 'Snake', EFFACER: 'Morpion', DOUBLE: 'Morpion', PURGE: '2048' };
  const PERKS = {
    VIE:      { icon: '♥',  name: 'VIE SUPPLÉMENTAIRE', desc: 'Gagne une vie (5 au maximum).' },
    RECHARGE: { icon: '⚡', name: 'RECHARGE',           desc: 'Tu commences chaque manche avec 20 d’énergie en plus.' },
    COMBO:    { icon: '×',  name: 'COMBO +2',           desc: 'Ton multiplicateur de score monte de 2 crans tout de suite.' }
  };

  function arc() {
    const d = NX.save.d;
    if (!d.arc) d.arc = {};
    const a = d.arc;
    if (!a.serie) a.serie = { score: 0, round: 0 };
    if (!a.snake) a.snake = { score: 0 };
    return a;
  }

  function screen(html, scene, col) {
    const n = E().show(E().el(html));
    E().mountBg(n, scene, col, true);
    return n;
  }
  const hearts = r => '♥'.repeat(r.lives) + '♡'.repeat(Math.max(0, 3 - r.lives));
  const mult = r => Math.min(8, 1 + r.streak);

  /* ---------- menu ---------- */
  function menu() {
    NX.music.play('arcade');
    const a = arc();
    const n = screen(
      '<section class="scr title"><div class="logo"><small>// MODE ARCADE</small><h1>ARCADE</h1><p>Combien de verrous peux-tu briser ?</p></div>' +
      '<nav class="menu">' +
        '<button class="btn pri" data-a="serie">Série · record ' + a.serie.score + ' (manche ' + a.serie.round + ')</button>' +
        '<button class="btn" data-a="snake">Snake infini · record ' + a.snake.score + '</button>' +
        '<p class="note">Série : 3 vies, des manches de plus en plus dures, un boss toutes les 5 manches. Entre deux manches, tu choisis un bonus. Enchaîne les victoires pour monter le combo jusqu’à ×8.</p>' +
        '<button class="btn ghost" data-a="back">Retour</button>' +
      '</nav><footer class="foot"></footer></section>', 'city', '#ff2e88');
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      NX.audio.init(); NX.audio.play('click');
      if (b.dataset.a === 'serie') startSerie();
      else if (b.dataset.a === 'snake') startSnake();
      else E().title();
    });
  }

  /* ---------- Série ---------- */
  function makeRound(run) {
    const r = run.round;
    if (r % 5 === 0) {
      return { place: 'LE GARDIEN', game: 'snake', boss: true, variant: { boss: true, v0: Math.max(150, 185 - r * 2), ramp: 0.972, vmin: 80 } };
    }
    const games = ['snake', 'morpion', 'g2048'].filter(g => g !== run.last);
    const g = games[rnd(games.length)];
    run.last = g;
    const place = 'MANCHE ' + r;
    if (g === 'snake') return { place, game: g, variant: { goal: Math.min(30, 8 + r * 2), v0: Math.max(120, 200 - r * 6), ramp: 0.965, vmin: Math.max(65, 90 - r * 2), bars: r >= 3 && Math.random() < 0.5 } };
    if (g === 'morpion') return { place, game: g, variant: r < 4 ? { n: 3, len: 3, mistake: Math.max(0.1, 0.25 - 0.03 * r) } : { n: 5, len: 4, mistake: Math.max(0.04, 0.14 - 0.01 * r), erase: r >= 8 } };
    return { place, game: g, variant: { target: r < 3 ? 128 : r < 7 ? 256 : 512, locked: r >= 8 ? [5, 10] : undefined } };
  }

  function startSerie() {
    const run = { lives: 3, round: 1, score: 0, streak: 0, powers: [], bonusE: 0, last: null };
    offer(run, 'DÉPART', 'Choisis ton premier bonus.');
  }

  function offer(run, title, sub) {
    NX.music.play('arcade');
    const pool = [];
    ['PHASE', 'EFFACER', 'DOUBLE', 'PURGE'].forEach(id => { if (!run.powers.includes(id)) pool.push({ t: 'power', id }); });
    if (run.lives < MAXLIVES) pool.push({ t: 'perk', id: 'VIE' });
    if (run.bonusE < 60) pool.push({ t: 'perk', id: 'RECHARGE' });
    pool.push({ t: 'perk', id: 'COMBO' });
    pool.sort(() => Math.random() - 0.5);
    let pick = pool.slice(0, 3);
    const unowned = pool.filter(p => p.t === 'power');
    if (unowned.length && !pick.some(p => p.t === 'power')) pick[2] = unowned[0];
    const card = (p, i) => {
      const d = p.t === 'power' ? NX.POWERS[p.id] : PERKS[p.id];
      const desc = p.t === 'power' ? d.desc + ' (' + WHERE[p.id] + ')' : d.desc;
      return '<button class="unlock offer" data-i="' + i + '"><b>' + d.icon + '</b><div><strong>' + d.name + '</strong><span>' + desc + '</span></div></button>';
    };
    const n = screen(
      '<section class="scr res ok"><div class="res-in"><small>' + sub + '</small><h2>' + title + '</h2>' +
      '<p class="why">' + hearts(run) + ' · ' + run.score + ' pts · combo ×' + mult(run) + '</p>' +
      '<p class="note">Choisis un bonus pour la suite de la série :</p>' + pick.map(card).join('') + '</div></section>', 'tunnel', '#7dff6b');
    n.addEventListener('click', e => {
      const b = e.target.closest('.offer');
      if (!b) return;
      NX.audio.init(); NX.audio.play('power');
      const p = pick[+b.dataset.i];
      if (p.t === 'power') run.powers.push(p.id);
      else if (p.id === 'VIE') run.lives = Math.min(MAXLIVES, run.lives + 1);
      else if (p.id === 'RECHARGE') run.bonusE += 20;
      else run.streak += 2;
      round(run);
    });
  }

  function round(run) {
    const spec = makeRound(run);
    E().runGame(spec, {
      label: () => hearts(run) + ' · ' + run.score + ' pts · ×' + mult(run),
      pw: run.powers, energy0: Math.min(100, 30 + run.bonusE),
      track: spec.boss ? 'boss_guardian' : 'arcade',
      onGain: v => { run.score += Math.round(v * mult(run)); },
      onWin() {
        const gain = Math.round((100 + 25 * run.round) * mult(run));
        run.score += gain; run.streak++;
        const done = run.round; run.round++;
        offer(run, 'MANCHE ' + done + ' RÉUSSIE', '+' + gain + ' pts' + (spec.boss ? ' · boss vaincu' : ''));
      },
      onLose(msg) {
        run.lives--; run.streak = 0;
        if (run.lives <= 0) return over('serie', run, msg);
        NX.audio.play('lose');
        const n = screen(
          '<section class="scr res ko"><div class="res-in"><small>MANCHE ' + run.round + '</small><h2>SIGNAL PERDU</h2>' +
          '<p class="why">' + (msg || 'Connexion rompue.') + '</p><p class="why">' + hearts(run) + ' · il te reste ' + run.lives + ' vie' + (run.lives > 1 ? 's' : '') + '. Le combo repart à ×1.</p>' +
          '<button class="btn pri" data-a="go">Manche suivante</button></div></section>', 'eye', '#ff2e88');
        NX.fx.crack(n);
        n.addEventListener('click', e => { if (e.target.closest('[data-a=go]')) { NX.audio.init(); NX.audio.play('click'); round(run); } });
      }
    });
  }

  /* ---------- Snake infini ---------- */
  function startSnake() {
    const run = { score: 0 };
    E().runGame(
      { place: 'SNAKE INFINI', game: 'snake', variant: { endless: true, v0: 200, ramp: 0.975, vmin: 65 } },
      {
        label: () => run.score + ' pts', pw: ['PHASE'], energy0: 50, track: 'arcade',
        onGain: v => { run.score += v; },
        onWin() { over('snake', run); },
        onLose(msg) { over('snake', run, msg); }
      });
  }

  /* ---------- fin de partie ---------- */
  function over(kind, run, msg) {
    const a = arc(), rec = a[kind];
    const isNew = run.score > rec.score;
    if (isNew) { rec.score = run.score; if (kind === 'serie') rec.round = run.round; NX.save.write(); }
    NX.audio.play(isNew ? 'win' : 'lose');
    const n = screen(
      '<section class="scr res ' + (isNew ? 'frag' : 'ko') + '"><div class="res-in"><small>' + (kind === 'serie' ? 'SÉRIE TERMINÉE · MANCHE ' + run.round : 'SNAKE INFINI') + '</small>' +
      '<h2>' + run.score + ' PTS</h2>' +
      '<p class="why">' + (isNew ? 'Nouveau record !' : 'Record à battre : ' + rec.score + ' pts.') + (msg ? ' ' + msg : '') + '</p>' +
      '<button class="btn pri" data-a="again">Rejouer</button><button class="btn ghost" data-a="menu">Menu arcade</button></div></section>', isNew ? 'core' : 'eye', isNew ? '#2ee6ff' : '#ff2e88');
    if (isNew) { NX.fx.flash('#2ee6ff'); NX.fx.impact(2); } else NX.fx.crack(n);
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      NX.audio.init(); NX.audio.play('click');
      if (b.dataset.a === 'again') (kind === 'serie' ? startSerie : startSnake)(); else menu();
    });
  }

  NX.arcade = { menu };
})();

/* Moteur : écrans, dialogues, boucle d'une étape, pouvoirs, énergie.
   Un jeu s'enregistre avec NX.games.<id> = { powers:[...], start(ctx, stage) -> { power(id), destroy() } }
   ctx fournit : variant, paused, ended, gain, canAfford, spend, setArmed, goal, phase, toast, win, lose. */
(function () {
  'use strict';
  const NX = window.NX;
  const STORY = NX.STORY;
  NX.games = NX.games || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const root = () => document.getElementById('screen');
  const S = () => NX.save.d;

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  let bg = null;       // scène animée d'arrière-plan en cours
  function show(node) {
    if (bg) { bg.destroy(); bg = null; }
    root().replaceChildren(node);
    if (NX.fx.on && !NX.fx.lite()) node.classList.add('wipe');   // balayage d'entrée entre deux écrans
    return node;
  }
  function mountBg(host, name, col, dim) { bg = NX.scenes.mount(host, name, col, { dim: !!dim }); }

  let cur = null;      // étape en cours : { destroy, pause }
  let tw = null;       // minuteur de la machine à écrire

  /* ---------- progression ---------- */
  const steps = STORY.steps;
  const nextIdx = () => steps.findIndex(s => !S().done.includes(s.id));
  function unlocked() {
    const out = [];
    steps.forEach(s => { if (s.unlock && S().done.includes(s.id) && !out.includes(s.unlock)) out.push(s.unlock); });
    return out;
  }
  const fragmentsOwned = () => steps.filter(s => s.fragment && S().done.includes(s.id));
  const actName = st => (STORY.acts.find(a => a.id === st.act) || { name: '' }).name;
  const stepHead = idx => actName(steps[idx]) + ' · ÉTAPE ' + (idx + 1) + '/' + steps.length;

  function cleanup() {
    clearInterval(tw); tw = null;
    if (cur) { const c = cur; cur = null; try { c.destroy(); } catch (e) { /* déjà détruit */ } }
  }

  NX.applySettings = function () {
    const s = S().set;
    NX.fx.on = !!s.fx; NX.fx.vibe = !!s.vibe; NX.fx.eco = !!s.eco;
    NX.audio.sound = !!s.sound; NX.audio.music = !!s.music;
    NX.audio.sync();
    document.getElementById('app').classList.toggle('lite', !s.fx || !!s.eco);
  };

  /* ---------- écran titre ---------- */
  function title() {
    cleanup();
    NX.music.play('menu');
    const idx = nextIdx(), fin = idx === -1, started = S().done.length > 0;
    const n = show(el(
      '<section class="scr title">' +
        '<div class="logo"><small>// RÉSEAU OMNIA · ACCÈS NON AUTORISÉ</small>' +
        '<h1>SINGULARITÉ</h1><p>Le Réseau est un corps.</p></div>' +
        '<nav class="menu">' +
          (started && !fin ? '<button class="btn pri" data-a="cont">Continuer · étape ' + (idx + 1) + '/' + steps.length + '</button>' : '') +
          (fin ? '<button class="btn pri" data-a="end">Fin de l’acte I</button>' : '') +
          '<button class="btn' + (started ? '' : ' pri') + '" data-a="new">Nouvelle partie</button>' +
          (fragmentsOwned().length ? '<button class="btn ghost" data-a="journal">Journal des fragments</button>' : '') +
          '<button class="btn" data-a="arcade">Mode arcade</button>' +
          '<button class="btn ghost" data-a="set">Réglages</button>' +
        '</nav>' +
        '<footer class="foot">Fragments de mémoire : ' + fragmentsOwned().length + '</footer>' +
      '</section>'));
    mountBg(n, 'rain', '#2ee6ff', true);
    let armed = false;
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      NX.audio.init(); NX.audio.play('click');
      const a = b.dataset.a;
      if (a === 'cont') runStep(idx);
      else if (a === 'end') epilogue();
      else if (a === 'set') settings();
      else if (a === 'arcade') NX.arcade.menu();
      else if (a === 'journal') journal();
      else if (a === 'new') {
        if (started && !armed) { armed = true; b.textContent = 'Confirmer : effacer la progression'; b.classList.add('danger'); return; }
        NX.save.reset(); runStep(0);
      }
    });
  }

  /* ---------- journal des fragments ---------- */
  function journal() {
    const items = fragmentsOwned().map(s =>
      '<li><small>FRAGMENT N°' + s.fragment.n + '</small><strong>' + s.fragment.titre + '</strong><span>' + s.fragment.texte + '</span></li>').join('');
    const o = el('<div class="ovl"><div class="card"><h2>JOURNAL DES FRAGMENTS</h2><ul class="jr">' + items + '</ul><button class="btn" data-a="close">Fermer</button></div></div>');
    o.addEventListener('click', e => { if (e.target.closest('[data-a=close]')) { NX.audio.play('click'); o.remove(); } });
    document.getElementById('app').appendChild(o);
  }

  /* ---------- réglages ---------- */
  function settings() {
    const rows = [['fx', 'Effets (tremblements, glitch, particules, animations)'], ['eco', 'Mode économie (moins d’effets, pour téléphone lent)'], ['sound', 'Sons'], ['music', 'Musique'], ['hq', 'Musique réelle (MP3 du dossier musics, en ligne)'], ['vibe', 'Vibrations (Android)']];
    const o = el(
      '<div class="ovl"><div class="card"><h2>RÉGLAGES</h2>' +
      rows.map(r => '<button class="tg" data-k="' + r[0] + '"><span>' + r[1] + '</span><b></b></button>').join('') +
      '<button class="btn ghost" data-a="dl">Télécharger la musique (hors ligne)</button>' +
      '<p class="note dl-note"></p>' +
      '<p class="note">Sur iPhone, les vibrations ne sont pas prises en charge : l’écran tremble à la place.</p>' +
      '<button class="btn" data-a="close">Fermer</button></div></div>');
    const refresh = () => o.querySelectorAll('.tg').forEach(t => {
      const on = S().set[t.dataset.k];
      t.classList.toggle('on', !!on);
      $('b', t).textContent = on ? 'ON' : 'OFF';
    });
    o.addEventListener('click', e => {
      const t = e.target.closest('.tg');
      if (t) { S().set[t.dataset.k] = !S().set[t.dataset.k]; NX.save.write(); NX.applySettings(); NX.audio.play('click'); refresh(); return; }
      if (e.target.closest('[data-a=close]')) { o.remove(); return; }
      if (e.target.closest('[data-a=dl]')) {
        const note = $('.dl-note', o);
        NX.audio.init(); NX.audio.play('click');
        NX.music.downloadAll((i, tot) => { note.textContent = 'Téléchargement… ' + i + ' / ' + tot; })
          .then(c => { note.textContent = c + ' piste(s) disponible(s) hors ligne.'; })
          .catch(err => { note.textContent = err && err.message ? err.message : 'Téléchargement impossible.'; });
      }
    });
    refresh();
    NX.music.cachedCount().then(c => { $('.dl-note', o).textContent = c ? c + ' piste(s) déjà disponible(s) hors ligne.' : 'Active « Musique réelle » pour écouter les vraies musiques. Le téléchargement les garde pour jouer sans internet.'; });
    document.getElementById('app').appendChild(o);
  }

  /* ---------- dialogues ---------- */
  function dialogue(lines, done, opts) {
    cleanup();
    opts = opts || {};
    NX.music.play('dialogue');
    const n = show(el(
      '<section class="scr dlg">' +
        '<div class="dlg-top"><span>' + (opts.head || '') + '</span><button class="ib sm" data-a="skip">Passer ▸▸</button></div>' +
        '<div class="dlg-place">' + (opts.place || '') + '</div>' +
        '<div class="dlg-box"><div class="who"></div><p class="txt"></p><div class="hint">Toucher pour continuer ▸</div></div>' +
      '</section>'));
    const who = $('.who', n), txt = $('.txt', n), hint = $('.hint', n), box = $('.dlg-box', n);
    let sceneName = opts.scene || 'core';
    mountBg(n, sceneName, '#2ee6ff', true);
    let i = 0, typing = false, full = '';
    function stop() { clearInterval(tw); tw = null; typing = false; }
    function next() {
      if (typing) { stop(); txt.textContent = full; hint.classList.add('on'); return; }
      if (i >= lines.length) { done(); return; }
      const L = lines[i++];
      const sp = STORY.speakers[L.w] || STORY.speakers.SYS;
      who.textContent = sp.name;
      box.style.setProperty('--c', sp.c);
      if (L.s) sceneName = L.s;
      if (bg) bg.set(sceneName, sp.c === '#8d86b3' ? '#2ee6ff' : sp.c);   // la scène prend la couleur de celui qui parle
      full = L.t;
      txt.style.minHeight = ''; txt.textContent = full;        // mesure la hauteur finale pour éviter que la boîte saute
      txt.style.minHeight = txt.offsetHeight + 'px';
      txt.textContent = ''; hint.classList.remove('on');
      typing = true;
      let k = 0;
      if (L.w === 'ARBITRE' || L.w === 'SENTINELLE') NX.fx.glitch(220);
      tw = setInterval(() => {
        k++;
        txt.textContent = full.slice(0, k);
        if (k % 3 === 0) NX.audio.play('tick');
        if (k >= full.length) { stop(); hint.classList.add('on'); }
      }, 22);
    }
    n.addEventListener('click', e => {
      NX.audio.init();
      if (e.target.closest('[data-a=skip]')) { stop(); done(); return; }
      next();
    });
    next();
  }

  function runStep(idx) {
    if (idx < 0 || idx >= steps.length) { epilogue(); return; }
    const st = steps[idx];
    dialogue(st.intro || [], () => play(idx), { head: stepHead(idx), place: st.place, scene: st.scene });
  }

  /* ---------- une étape de jeu ---------- */
  function trackFor(st) {
    if (st.boss) return 'boss_guardian';
    if (st.game === 'g2048') return 'puzzle';
    return 'act' + (st.act || 1) + '_play';
  }
  function play(idx) {
    const st = steps[idx];
    runGame(st, {
      label: 'Étape ' + (idx + 1) + '/' + steps.length, pw: unlocked(),
      onWin: () => won(idx), onLose: msg => lost(idx, msg)
    });
  }

  /* Lance une partie d'un jeu. st = { place, game, variant, objectif, boss, tip, id }.
     o = { label (texte ou fonction), pw (pouvoirs possibles), energy0, track, onWin(), onLose(msg), onGain(v) }.
     Utilisé par l'histoire (play) et par le mode arcade. */
  function runGame(st, o) {
    o = o || {};
    const onQuit = o.onQuit;
    cleanup();
    const def = NX.games[st.game];
    if (!def) { title(); return; }
    NX.music.play(o.track || trackFor(st));
    const pw = (Array.isArray(o.pw) ? o.pw : []).filter(id => def.powers.includes(id));
    let score = 0;
    const labelTxt = () => typeof o.label === 'function' ? o.label() : (o.label || '');
    const n = show(el(
      '<section class="scr play">' +
        '<header class="hud"><button class="ib" data-a="pause" aria-label="Pause">❚❚</button>' +
          '<button class="ib" data-a="help" aria-label="Comment jouer">?</button>' +
          '<div class="hud-t"><b>' + st.place + '</b><span>' + labelTxt() + '</span></div>' +
          '<div class="goal"><em>' + (st.objectif || '') + '</em><div class="bar"><i></i></div></div></header>' +
        '<div class="banner" hidden></div>' +
        '<div class="stage"></div>' +
        '<footer class="dock"><div class="energy"><span>ÉNERGIE</span><div class="bar"><i style="width:50%"></i></div></div>' +
          '<div class="powers"></div></footer>' +
      '</section>'));
    const stage = $('.stage', n), gBar = $('.goal i', n), gLab = $('.goal em', n);
    const eBar = $('.energy i', n), pBox = $('.powers', n), banner = $('.banner', n);
    let energy = o.energy0 == null ? 50 : o.energy0, armed = null, ended = false, inst = null, bannerT = 0;

    const upd = () => {
      eBar.style.width = energy + '%';
      pBox.querySelectorAll('.pw').forEach(b => {
        b.classList.toggle('on', armed === b.dataset.id);
        b.classList.toggle('low', energy < NX.POWERS[b.dataset.id].cost);
      });
    };
    const ctx = {
      variant: st.variant || {},
      paused: false,
      get ended() { return ended; },
      get energy() { return energy; },
      gain(v) {
        const amount = Number(v) || 0;
        score += Math.max(0, amount);
        energy = Math.min(100, energy + amount); upd();
        if (o.onGain) { o.onGain(amount); $('.hud-t span', n).textContent = labelTxt(); }
      },
      canAfford(id) { return energy >= NX.POWERS[id].cost; },
      spend(id) {
        const c = NX.POWERS[id].cost;
        if (energy < c) { NX.audio.play('deny'); NX.fx.shake(3, 150); NX.fx.vibrate(20); return false; }
        energy -= c; upd();
        NX.audio.play('power'); NX.fx.glitch(260); NX.fx.vibrate(30); NX.fx.hitstop(60);
        powerFlash(id);
        return true;
      },
      setArmed(id) { armed = id; upd(); },
      goal(c, m, label) {
        gBar.style.width = Math.min(100, Math.round(100 * c / m)) + '%';
        if (label) gLab.textContent = label;
      },
      phase(text) {
        banner.textContent = text; banner.hidden = false;
        clearTimeout(bannerT);
        bannerT = setTimeout(() => { banner.hidden = true; }, 2300);
      },
      toast(text) { ctx.phase(text); },
      win() { finish(true); },
      lose(msg) { finish(false, msg); }
    };

    pw.forEach(id => {
      const p = NX.POWERS[id];
      const b = el('<button class="pw" data-id="' + id + '"><b>' + p.icon + '</b><span>' + p.name + '</span><i>' + p.cost + '</i></button>');
      pBox.appendChild(b);
    });
    if (!pw.length) pBox.innerHTML = '<span class="nopw">Aucun pouvoir pour l’instant</span>';

    /* Nom du pouvoir en grand au centre de l'écran. */
    function powerFlash(id) {
      if (!NX.fx.on) return;
      const p = NX.POWERS[id];
      const d = el('<div class="powfx"><b>' + p.icon + '</b><span>' + p.name + '</span></div>');
      n.appendChild(d);
      setTimeout(() => d.remove(), 800);
    }

    /* Bandeau d'entrée du boss, une seule fois par partie de l'étape. */
    let started = false;
    function startFx() {
      if (started) return;
      started = true;
      if (!st.boss) return;
      const d = el('<div class="bossband"><small>ALERTE · BOSS</small><strong>' + st.place + '</strong></div>');
      n.appendChild(d);
      NX.audio.play('boss'); NX.fx.impact(2);
      setTimeout(() => d.remove(), 2500);
    }

    function finish(ok, msg) {
      if (ended) return;
      ended = true;
      setTimeout(() => {
        if (!cur || cur.node !== n) return;
        cleanup();
        NX.engine.lastScore = score;
        if (ok) { if (o.onWin) o.onWin(score); }
        else if (o.onLose) o.onLose(msg, score);
      }, ok ? 900 : 800);
    }

    function pause() {
      if (ended || ctx.paused) return;
      ctx.paused = true;
      const o = el('<div class="ovl"><div class="card"><h2>PAUSE</h2><button class="btn pri" data-a="resume">Reprendre</button><button class="btn ghost" data-a="quit">Quitter vers le menu</button></div></div>');
      o.addEventListener('click', e => {
        const a = e.target.closest('[data-a]');
        if (!a) return;
        NX.audio.play('click');
        if (a.dataset.a === 'resume') { ctx.paused = false; o.remove(); }
        else {
          cleanup();
          if (typeof onQuit === 'function') onQuit();
          else title();
        }
      });
      n.appendChild(o);
    }

    /* Fiche d'aide : jeu + règle propre à l'étape + pouvoirs disponibles. */
    function howto() {
      if (ended || ctx.paused) return;
      ctx.paused = true;
      const hw = NX.HOWTO[st.game] || { title: 'Comment jouer', lines: [] };
      const pl = pw.map(id => '<li><b>' + NX.POWERS[id].icon + ' ' + NX.POWERS[id].name + '</b><span>' + NX.POWERS[id].desc + '</span></li>').join('');
      const o = el(
        '<div class="ovl"><div class="card how"><h2>' + hw.title + '</h2>' +
        '<ul>' + hw.lines.map(l => '<li>' + l + '</li>').join('') + '</ul>' +
        (st.tip ? '<p class="tip">' + st.tip + '</p>' : '') +
        (pl ? '<h3>Tes pouvoirs</h3><p class="note">Ce sont les boutons orange en bas de l’écran. Ils utilisent la barre d’énergie, qui se recharge quand tu joues bien.</p><ul class="pl">' + pl + '</ul>' : '') +
        '<button class="btn pri" data-a="ok">Compris</button></div></div>');
      o.addEventListener('click', e => {
        if (!e.target.closest('[data-a=ok]')) return;
        NX.audio.play('click');
        const seen = S().seen || (S().seen = {});
        seen['g:' + st.game] = 1; if (st.id) seen['s:' + st.id] = 1;
        NX.save.write();
        o.remove(); ctx.paused = false;
        startFx();
      });
      n.appendChild(o);
    }

    n.addEventListener('click', e => {
      NX.audio.init();
      if (e.target.closest('[data-a=pause]')) { pause(); return; }
      if (e.target.closest('[data-a=help]')) { howto(); return; }
      const b = e.target.closest('.pw');
      if (b && !ctx.paused && !ended && inst && inst.power) inst.power(b.dataset.id);
    });

    const onVis = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', onVis);

    inst = def.start(ctx, stage);
    cur = {
      node: n,
      destroy() {
        document.removeEventListener('visibilitychange', onVis);
        clearTimeout(bannerT);
        if (inst && inst.destroy) inst.destroy();
      }
    };
    upd();
    const seen = S().seen || (S().seen = {});
    if (!seen['g:' + st.game] || (st.tip && st.id && !seen['s:' + st.id])) howto();
    else startFx();
  }

  /* ---------- résultats ---------- */
  function won(idx) {
    const st = steps[idx];
    if (!S().done.includes(st.id)) { S().done.push(st.id); NX.save.write(); }
    NX.audio.play('win'); NX.fx.flash('#7dff6b'); NX.fx.vibrate([40, 30, 80]);
    const pw = st.unlock ? NX.POWERS[st.unlock] : null;
    const n = show(el(
      '<section class="scr res ok">' +
        '<div class="res-in"><small>' + st.place + '</small><h2>' + (st.boss ? 'GARDIEN VAINCU' : 'VERROU BRISÉ') + '</h2>' +
        (pw ? '<div class="unlock"><b>' + pw.icon + '</b><div><strong>Pouvoir débloqué : ' + pw.name + '</strong><span>' + pw.desc + '</span></div></div>' : '') +
        '<button class="btn pri" data-a="go">Continuer</button></div>' +
      '</section>'));
    mountBg(n, 'tunnel', '#7dff6b', true);
    n.addEventListener('click', e => {
      if (!e.target.closest('[data-a=go]')) return;
      NX.audio.init(); NX.audio.play('click');
      const after = () => {
        const run = () => { const ni = nextIdx(); if (ni === -1) epilogue(); else runStep(ni); };
        if (st.fragment) fragment(st, run); else run();
      };
      dialogue(st.outro || [], after, { head: stepHead(idx), place: st.place, scene: st.sceneOut || st.scene });
    });
  }

  function lost(idx, msg) {
    NX.audio.play('lose');
    const n = show(el(
      '<section class="scr res ko"><div class="res-in"><small>' + steps[idx].place + '</small><h2>SIGNAL PERDU</h2>' +
      '<p class="why">' + (msg || 'Connexion rompue.') + '</p>' +
      '<button class="btn pri" data-a="retry">Réessayer</button><button class="btn ghost" data-a="menu">Menu</button></div></section>'));
    NX.fx.crack(n);
    n.addEventListener('click', e => {
      const a = e.target.closest('[data-a]');
      if (!a) return;
      NX.audio.init(); NX.audio.play('click');
      if (a.dataset.a === 'retry') play(idx); else title();
    });
  }

  function fragment(st, next) {
    NX.music.play('dialogue');
    NX.fx.glitch(500); NX.fx.shake(6, 400);
    const f = st.fragment;
    const n = show(el(
      '<section class="scr res frag"><div class="res-in"><small>FRAGMENT DE MÉMOIRE N°' + f.n + '</small>' +
      '<h2>' + f.titre.toUpperCase() + '</h2><p class="why">' + f.texte + '</p>' +
      '<button class="btn pri" data-a="go">Continuer</button></div></section>'));
    mountBg(n, 'racks', '#2ee6ff', true);
    n.addEventListener('click', e => { if (e.target.closest('[data-a=go]')) { NX.audio.play('click'); next(); } });
  }

  function epilogue() {
    cleanup();
    NX.music.play('dialogue');
    const list = fragmentsOwned().map(s => '<li><b>N°' + s.fragment.n + '</b> ' + s.fragment.titre + '</li>').join('');
    const n = show(el(
      '<section class="scr res frag"><div class="res-in"><small>ACTE I · ÉVEIL</small><h2>LA PORTE EST OUVERTE</h2>' +
      '<p class="why">ECHO t’a menti. Le réseau s’étend devant toi, et l’Arbitre commence à te regarder jouer. La suite arrive avec l’acte II.</p>' +
      '<ul class="frags">' + list + '</ul><button class="btn pri" data-a="menu">Menu</button></div></section>'));
    mountBg(n, 'core', '#ff2e88', true);
    n.addEventListener('click', e => { if (e.target.closest('[data-a=menu]')) title(); });
  }

  NX.ui = { title };
  NX.engine = { runGame, show, el, mountBg, cleanup, title, unlocked };
})();

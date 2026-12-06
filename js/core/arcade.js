/* ARCADE SIMPLE — choisir un jeu, jouer, revenir au choix. */
(function () {
  'use strict';
  const NX = window.NX;
  NX.arcade = NX.arcade || {};

  const GAMES = [
    { id: 'snake', name: 'SNAKE', desc: 'Dirige le serpent et évite les collisions.', icon: '◈', color: '#2ee6ff' },
    { id: 'g2048', name: '2048', desc: 'Fusionne les fragments pour reconstruire la mémoire.', icon: '◫', color: '#bd72ff' },
    { id: 'morpion', name: 'MORPION', desc: 'Aligne tes pions avant la Sentinelle.', icon: '✕', color: '#ff2e88' }
  ];

  const VARIANTS = {
    snake: { goal: 30, v0: 190, ramp: 0.965, vmin: 85 },
    g2048: { target: 512 },
    morpion: { n: 3, len: 3, mistake: 0.25 }
  };

  function getRecord(id) {
    const arc = NX.save && NX.save.d && NX.save.d.arc;
    return arc && Number(arc[id]) || 0;
  }

  function saveRecord(id, score) {
    if (!NX.save || !NX.save.d || !Number.isFinite(Number(score))) return;
    const arc = NX.save.d.arc || (NX.save.d.arc = {});
    const value = Math.max(0, Math.round(Number(score)));
    if (value > (Number(arc[id]) || 0)) {
      arc[id] = value;
      NX.save.write();
    }
  }

  function menu() {
    if (!NX.engine || !NX.engine.el || !NX.engine.show) return;
    NX.engine.cleanup();
    NX.music.play('arcade');

    const node = NX.engine.el(
      '<section class="scr arcade-screen">' +
        '<header class="arcade-head">' +
          '<small>// RÉSEAU OMNIA · MODULE INDÉPENDANT</small>' +
          '<h1>MODE ARCADE</h1>' +
          '<p>Choisis un jeu et lance-toi.</p>' +
        '</header>' +
        '<div class="arcade-games"></div>' +
        '<button class="arcade-back" type="button">← RETOUR AU MENU</button>' +
      '</section>'
    );

    const list = node.querySelector('.arcade-games');
    GAMES.forEach(game => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'arcade-game-card';
      card.style.setProperty('--game-color', game.color);
      card.innerHTML =
        '<span class="arcade-game-icon" aria-hidden="true">' + game.icon + '</span>' +
        '<span class="arcade-game-info"><strong>' + game.name + '</strong>' +
        '<span>' + game.desc + '</span>' +
        '<small class="arcade-record"></small></span>' +
        '<span class="arcade-play" aria-hidden="true">JOUER ↗</span>';
      const record = getRecord(game.id);
      card.querySelector('.arcade-record').textContent = record ? 'RECORD : ' + record : 'AUCUN RECORD';
      card.addEventListener('click', () => startGame(game));
      list.appendChild(card);
    });

    node.querySelector('.arcade-back').addEventListener('click', () => {
      NX.audio.play('click');
      NX.engine.title();
    });

    NX.engine.show(node);
    NX.engine.mountBg(node, 'core', '#2ee6ff', true);
  }

  function startGame(game) {
    if (!NX.games[game.id]) {
      console.error('[Arcade] Jeu indisponible :', game.id);
      menu();
      return;
    }

    NX.audio.init();
    NX.audio.play('click');

    const spec = {
      game: game.id,
      place: game.name,
      variant: Object.assign({}, VARIANTS[game.id] || {}),
      objectif: 'PARTIE LIBRE · MODE ARCADE'
    };

    NX.engine.runGame(spec, {
      label: 'ARCADE · PARTIE LIBRE',
      track: 'arcade',
      pw: [],
      onWin: score => showResult(game, score, true),
      onLose: (message, score) => showResult(game, score, false, message),
      onQuit: menu
    });
  }

  function showResult(game, score, won, message) {
    const value = Math.max(0, Math.round(Number(score) || 0));
    const previous = getRecord(game.id);
    saveRecord(game.id, value);
    const record = getRecord(game.id);
    const isRecord = value > previous;

    const node = NX.engine.el(
      '<section class="scr arcade-screen arcade-result">' +
        '<div class="arcade-result-panel">' +
          '<small>// SESSION TERMINÉE · ' + game.name + '</small>' +
          '<h1>' + (won ? 'BIEN JOUÉ' : 'PARTIE TERMINÉE') + '</h1>' +
          '<p class="arcade-result-score">SCORE <strong>' + value + '</strong></p>' +
          (isRecord ? '<p class="arcade-new-record">NOUVEAU RECORD</p>' : '<p class="arcade-record-line">RECORD PERSONNEL : ' + record + '</p>') +
          (message ? '<p class="arcade-result-message"></p>' : '') +
          '<button class="arcade-replay" type="button">REJOUER</button>' +
          '<button class="arcade-back" type="button">CHOISIR UN AUTRE JEU</button>' +
        '</div>' +
      '</section>'
    );

    if (message) node.querySelector('.arcade-result-message').textContent = message;
    node.querySelector('.arcade-replay').addEventListener('click', () => startGame(game));
    node.querySelector('.arcade-back').addEventListener('click', menu);

    NX.engine.show(node);
    NX.engine.mountBg(node, won ? 'tunnel' : 'core', won ? '#7dff6b' : '#ff2e88', true);
    NX.music.play('arcade');
  }

  function injectStyles() {
    if (document.getElementById('arcade-styles')) return;
    const style = document.createElement('style');
    style.id = 'arcade-styles';
    style.textContent = `
      .arcade-screen {
        height: 100%; min-height: 0; overflow-y: auto;
        display: flex; flex-direction: column; align-items: center;
        justify-content: center; gap: 22px; padding: 24px 18px;
      }
      .arcade-head, .arcade-result-panel { width: 100%; max-width: 520px; text-align: center; }
      .arcade-head small, .arcade-result-panel > small {
        color: var(--dim); font-size: .68rem; letter-spacing: .14em;
      }
      .arcade-head h1, .arcade-result-panel h1 {
        margin: 12px 0 6px; color: var(--fg); font: 700 clamp(2rem, 9vw, 3rem)/1 var(--f-disp);
        letter-spacing: .08em; text-shadow: 2px 0 var(--mag), -2px 0 var(--cyan);
      }
      .arcade-head p { margin: 0; color: var(--dim); font-size: .85rem; }
      .arcade-games { width: 100%; max-width: 520px; display: grid; gap: 12px; }
      .arcade-game-card {
        width: 100%; min-height: 94px; display: flex; align-items: center; gap: 14px;
        padding: 14px; text-align: left; color: var(--fg);
        background: rgba(18,14,36,.88); border: 1px solid var(--game-color);
        border-left: 4px solid var(--game-color); border-radius: 7px;
        box-shadow: 0 0 16px color-mix(in srgb, var(--game-color) 12%, transparent);
        transition: transform .16s ease, background .16s ease;
      }
      .arcade-game-card:active { transform: scale(.985); background: rgba(35,29,60,.96); }
      .arcade-game-icon { flex: 0 0 48px; color: var(--game-color); font: 700 2.5rem var(--f-disp); text-align: center; text-shadow: 0 0 14px var(--game-color); }
      .arcade-game-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
      .arcade-game-info strong { color: #fff; font: 700 1.05rem var(--f-disp); letter-spacing: .1em; }
      .arcade-game-info > span { color: var(--dim); font-size: .72rem; line-height: 1.35; }
      .arcade-game-info small { color: var(--amber); font-size: .62rem; letter-spacing: .08em; }
      .arcade-play { color: var(--game-color); font-size: .65rem; font-weight: 700; letter-spacing: .08em; white-space: nowrap; }
      .arcade-back, .arcade-replay {
        width: 100%; max-width: 520px; min-height: 48px; padding: 12px 16px;
        color: var(--cyan); background: rgba(46,230,255,.06); border: 1px solid var(--cyan);
        border-radius: 4px; font: 700 .8rem var(--f-disp); letter-spacing: .12em;
      }
      .arcade-replay { color: #14040c; background: var(--mag); border-color: var(--mag); }
      .arcade-result-panel { display: flex; flex-direction: column; align-items: center; gap: 14px; }
      .arcade-result-score { margin: 4px 0; color: var(--dim); letter-spacing: .14em; }
      .arcade-result-score strong { display: block; margin-top: 6px; color: var(--lime); font: 700 2.8rem var(--f-disp); }
      .arcade-new-record { margin: 0; color: var(--amber); font-weight: 700; letter-spacing: .16em; }
      .arcade-record-line, .arcade-result-message { margin: 0; color: var(--dim); font-size: .8rem; text-align: center; }
      .arcade-result-panel .arcade-replay, .arcade-result-panel .arcade-back { max-width: 420px; }
      @media (max-height: 620px) {
        .arcade-screen { justify-content: flex-start; gap: 14px; padding-block: 16px; }
        .arcade-game-card { min-height: 78px; }
      }
      @media (prefers-reduced-motion: reduce) { .arcade-game-card { transition: none; } }
    `;
    document.head.appendChild(style);
  }

  injectStyles();
  NX.arcade.menu = menu;
  NX.arcade.show = menu;
  NX.arcade.getRecord = getRecord;
  NX.arcade.saveRecord = saveRecord;
})();

/* ARCADE MODE SIMPLIFIÉ pour SINGULARITÉ
   Menu simple : liste des jeux → lancement direct.
   Pas de sous-modes compliqués. */
(function () {
  const NX = window.NX;
  NX.arcade = NX.arcade || {};

  // Liste des jeux disponibles en arcade
  const GAMES = [
    { id: 'snake', name: 'SNAKE', desc: 'Dirige le faisceau de données', icon: '◈', color: '#2ee6ff' },
    { id: 'g2048', name: '2048', desc: 'Fusionne les tuiles néon', icon: '◫', color: '#bd72ff' },
    { id: 'morpion', name: 'MORPION', desc: 'Aligne tes pions', icon: '✕', color: '#ff2e88' }
  ];

  // Variantes par défaut pour chaque jeu
  const VARIANTS = {
    snake: { goal: 30, v0: 190, ramp: 0.965, vmin: 85 },
    g2048: { target: 512 },
    morpion: { n: 3, len: 3, mistake: 0.25 }
  };

  let currentScreen = 'menu';
  let selectedGame = null;

  function show() {
    const stage = document.getElementById('stage');
    if (!stage) return;
    
    stage.innerHTML = '';
    stage.className = 'arcade-screen';
    
    if (currentScreen === 'menu') {
      showMenu(stage);
    } else if (currentScreen === 'game') {
      startGame(stage);
    }
  }

  function showMenu(stage) {
    // Titre
    const title = document.createElement('div');
    title.className = 'arcade-title';
    title.innerHTML = '<h1>MODE ARCADE</h1><p>Choisis un jeu et lance-toi</p>';
    stage.appendChild(title);

    // Liste des jeux
    const list = document.createElement('div');
    list.className = 'arcade-games';
    
    GAMES.forEach(game => {
      const card = document.createElement('div');
      card.className = 'arcade-game-card';
      card.style.borderColor = game.color;
      
      const icon = document.createElement('div');
      icon.className = 'arcade-game-icon';
      icon.style.color = game.color;
      icon.textContent = game.icon;
      
      const info = document.createElement('div');
      info.className = 'arcade-game-info';
      info.innerHTML = '<h2>' + game.name + '</h2><p>' + game.desc + '</p>';
      
      const record = getRecord(game.id);
      if (record > 0) {
        const recordEl = document.createElement('div');
        recordEl.className = 'arcade-game-record';
        recordEl.textContent = 'RECORD : ' + record;
        info.appendChild(recordEl);
      }
      
      card.appendChild(icon);
      card.appendChild(info);
      
      card.addEventListener('click', () => {
        selectedGame = game.id;
        currentScreen = 'game';
        show();
      });
      
      list.appendChild(card);
    });
    
    stage.appendChild(list);

    // Bouton retour
    const back = document.createElement('button');
    back.className = 'arcade-back';
    back.textContent = '← RETOUR';
    back.addEventListener('click', () => {
      NX.engine.showMainMenu();
    });
    stage.appendChild(back);
  }

  function startGame(stage) {
    if (!selectedGame || !NX.games[selectedGame]) {
      console.error('Jeu non trouvé :', selectedGame);
      currentScreen = 'menu';
      show();
      return;
    }

    const variant = VARIANTS[selectedGame] || {};
    const spec = {
      game: selectedGame,
      variant: variant,
      objectif: 'Mode arcade'
    };

    // Callback quand le jeu se termine
    const opts = {
      onWin: () => {
        const score = NX.engine.lastScore || 0;
        saveRecord(selectedGame, score);
        setTimeout(() => {
          currentScreen = 'menu';
          show();
        }, 2000);
      },
      onLose: () => {
        const score = NX.engine.lastScore || 0;
        saveRecord(selectedGame, score);
        setTimeout(() => {
          currentScreen = 'menu';
          show();
        }, 2000);
      }
    };

    NX.engine.runGame(spec, opts);
  }

  function getRecord(gameId) {
    try {
      const save = JSON.parse(localStorage.getItem('singularite') || '{}');
      return save.arcade && save.arcade[gameId] ? save.arcade[gameId] : 0;
    } catch (e) {
      return 0;
    }
  }

  function saveRecord(gameId, score) {
    try {
      const save = JSON.parse(localStorage.getItem('singularite') || '{}');
      if (!save.arcade) save.arcade = {};
      if (!save.arcade[gameId] || score > save.arcade[gameId]) {
        save.arcade[gameId] = score;
        localStorage.setItem('singularite', JSON.stringify(save));
      }
    } catch (e) {
      console.error('Erreur sauvegarde record :', e);
    }
  }

  // Styles CSS pour le mode arcade
  function injectStyles() {
    if (document.getElementById('arcade-styles')) return;
    const style = document.createElement('style');
    style.id = 'arcade-styles';
    style.textContent = `
      .arcade-screen {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 20px;
        min-height: 100vh;
        background: #070916;
        color: #2ee6ff;
      }
      .arcade-title {
        text-align: center;
        margin-bottom: 30px;
      }
      .arcade-title h1 {
        font-size: 2em;
        color: #ff2e88;
        margin: 0 0 10px 0;
        text-shadow: 0 0 20px rgba(255, 46, 136, 0.5);
      }
      .arcade-title p {
        font-size: 1em;
        color: #8d86b3;
        margin: 0;
      }
      .arcade-games {
        display: flex;
        flex-direction: column;
        gap: 15px;
        width: 100%;
        max-width: 400px;
        margin-bottom: 30px;
      }
      .arcade-game-card {
        display: flex;
        align-items: center;
        padding: 20px;
        background: rgba(26, 29, 46, 0.8);
        border: 2px solid;
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.2s;
      }
      .arcade-game-card:active {
        transform: scale(0.98);
        background: rgba(26, 29, 46, 1);
      }
      .arcade-game-icon {
        font-size: 3em;
        margin-right: 20px;
        text-shadow: 0 0 15px currentColor;
      }
      .arcade-game-info {
        flex: 1;
      }
      .arcade-game-info h2 {
        font-size: 1.5em;
        margin: 0 0 5px 0;
        color: #fff;
      }
      .arcade-game-info p {
        font-size: 0.9em;
        color: #8d86b3;
        margin: 0;
      }
      .arcade-game-record {
        font-size: 0.85em;
        color: #ffe36b;
        margin-top: 5px;
        font-weight: bold;
      }
      .arcade-back {
        padding: 15px 30px;
        background: transparent;
        color: #2ee6ff;
        border: 2px solid #2ee6ff;
        border-radius: 8px;
        font-size: 1em;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.2s;
      }
      .arcade-back:active {
        background: #2ee6ff;
        color: #070916;
      }
    `;
    document.head.appendChild(style);
  }

  // Initialisation
  injectStyles();

  // Exposer l'API publique
  NX.arcade.show = show;
  NX.arcade.getRecord = getRecord;
  NX.arcade.saveRecord = saveRecord;
})();
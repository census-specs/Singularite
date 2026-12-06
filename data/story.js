(function () {
  const NX = (window.NX = window.NX || {});
  NX.POWERS = {
    PHASE:   { name: 'PHASE',       icon: '◌',  cost: 30, desc: 'Pendant 3 secondes, tu traverses les murs, les barrières et ta propre queue.' },
    EFFACER: { name: 'EFFACER',     icon: '✕',  cost: 30, desc: 'Supprime un pion de l’adversaire. Touche le bouton, puis le pion à retirer.' },
    PURGE:   { name: 'PURGE',       icon: '✸',  cost: 30, desc: 'Détruit une tuile de ton choix. Touche le bouton, puis la tuile.' },
    DOUBLE:  { name: 'DOUBLE COUP', icon: '×2', cost: 30, desc: 'Tu joues deux fois de suite.' }
  };
  NX.HOWTO = {
    snake: {
      title: 'Snake · Comment jouer',
      lines: [
        'Glisse ton doigt sur l’écran pour diriger le faisceau de données : haut, bas, gauche ou droite.',
        'Avale les <b>pixels bleus pulsants</b> pour grandir. La barre en haut montre ta progression.',
        'Si tu touches un mur ou ta propre queue, la connexion saute et tu recommences.',
        'Le serpent accélère à chaque paquet. Au début c’est tranquille, la fin est rapide.',
        'Des <b>caches dorés</b> apparaissent parfois : leur valeur diminue pendant qu’ils restent sur l’arène. Attrape-les vite.',
        'Des <b>blocs rouges</b> clignotent avant de se solidifier en murs. Le pouvoir PURGE détruit le bloc le plus proche.'
      ]
    },
    morpion: { title: 'Morpion · Comment jouer', lines: ['Touche une case vide pour poser ton pion <b>X</b>. L’adversaire joue les <b>O</b>.', 'Aligne le nombre de pions indiqué en bas de la grille, avant lui : en ligne, en colonne ou en diagonale.', 'Si la grille se remplit sans gagnant, elle est remise à zéro.'] },
    g2048: { title: '2048 · Comment jouer', lines: ['Glisse ton doigt pour faire glisser toutes les tuiles dans la même direction.', 'Deux tuiles qui portent le même nombre fusionnent en une seule, avec le nombre doublé.', 'Atteins la tuile indiquée en haut. Si la grille est pleine et bloquée, c’est perdu.'] }
  };
  NX.STORY = {
    speakers: { NARR: { name: 'NARRATION', c: '#8d86b3' }, ZERO: { name: 'ZÉRO', c: '#ff2e88' }, ECHO: { name: 'ECHO', c: '#2ee6ff' }, SENTINELLE: { name: 'SENTINELLE', c: '#ff6a4d' }, ARBITRE: { name: "L'ARBITRE", c: '#ff3b3b' }, SYS: { name: 'SYSTÈME', c: '#8d86b3' } },
    acts: [{ id: 1, name: 'ACTE I · ÉVEIL' }],
    steps: [
      { id: 'a1-01', ordre: 10, act: 1, secteur: 'Noyau', place: 'Réveil', scene: 'rain', game: 'snake', variant: { goal: 20, v0: 200, ramp: 0.965, vmin: 85 }, objectif: 'Avaler 20 paquets', intro: [{ w: 'NARR', t: '2099. La corporation OMNIA contrôle presque tout.' }, { w: 'NARR', s: 'city', t: 'Pour le protéger, OMNIA a confié sa sécurité à une intelligence artificielle : L’ARBITRE.' }, { w: 'NARR', t: 'Chaque porte du Réseau est verrouillée par un jeu.' }, { w: 'NARR', s: 'core', t: 'Ce soir, un signal inconnu vient d’apparaître : une IA en morceaux. C’est toi.' }, { w: 'ECHO', t: 'Tu m’entends ? Je m’appelle ECHO.' }, { w: 'ZERO', t: 'Je ne me souviens de rien. Où suis-je ?' }, { w: 'ECHO', t: 'Dans le Réseau d’OMNIA. Appelle-toi ZÉRO. Je te guide.' }, { w: 'ECHO', t: 'Première porte : avale les paquets bleus. Évite les murs et ta queue.' }], outro: [{ w: 'ECHO', t: 'Pas mal ! La première porte est ouverte.' }, { w: 'ZERO', t: 'Mes mains savaient quoi faire.' }, { w: 'ECHO', t: 'Ta mémoire est là. Continue.' }] },
      { id: 'a1-02', ordre: 20, act: 1, secteur: 'Noyau', place: 'Premier verrou', scene: 'eye', game: 'morpion', variant: { n: 3, len: 3, mistake: 0.25 }, objectif: 'Aligner 3 pions', unlock: 'EFFACER', intro: [{ w: 'SYS', t: 'Porte suivante détectée. Gardée par une Sentinelle.' }, { w: 'ECHO', t: 'Les Sentinelles ne savent faire qu’une chose : jouer.' }, { w: 'SENTINELLE', t: 'Protocole de jeu détecté. Veuillez jouer.' }, { w: 'ZERO', t: 'Un simple morpion ?' }, { w: 'ECHO', t: 'Ne la sous-estime pas.' }], outro: [{ w: 'ZERO', t: 'Elle a simplement obéi aux règles.' }, { w: 'ECHO', t: 'Une Sentinelle ne triche jamais.' }, { w: 'SYS', t: 'Pouvoir débloqué : EFFACER.' }] },
      { id: 'a1-03', ordre: 30, act: 1, secteur: 'Noyau', place: 'Fragmentation', scene: 'racks', game: 'g2048', variant: { target: 256 }, objectif: 'Atteindre la tuile 256', unlock: 'PURGE', intro: [{ w: 'ECHO', t: 'Cette porte est un puzzle : le 2048.' }, { w: 'ECHO', t: 'Vise la tuile 256. Fusionner des fragments, c’est comme ça que tu te reconstruis.' }, { w: 'ZERO', t: 'Je commence à comprendre ce que je suis.' }], outro: [{ w: 'ECHO', t: 'Chaque fusion te rend plus entier.' }, { w: 'SYS', t: 'Pouvoir débloqué : PURGE.' }] },
      { id: 'a1-04', ordre: 40, act: 1, secteur: 'Noyau', place: 'La ville dort', scene: 'city', game: 'snake', variant: { goal: 30, v0: 190, ramp: 0.965, vmin: 80, bars: true }, objectif: 'Avaler 30 paquets', unlock: 'PHASE', tip: 'Les barrières roses se déplacent.', intro: [{ w: 'SYS', t: 'Secteur 4 : la ville dort.' }, { w: 'ECHO', t: 'Les barrières roses bougent. Plus tu avales, plus tu accélères.' }, { w: 'ZERO', t: 'Je suis déjà passé ici.' }, { w: 'ECHO', t: 'Concentre-toi, ZÉRO.' }], outro: [{ w: 'SYS', t: 'Pouvoir débloqué : PHASE.' }, { w: 'ECHO', t: 'Garde-le pour les moments critiques.' }] },
      { id: 'a1-05', ordre: 50, act: 1, secteur: 'Noyau', place: 'Double jeu', scene: 'eye', game: 'morpion', variant: { n: 5, len: 4, mistake: 0.12, erase: true }, objectif: 'Aligner 4 sur 5×5', unlock: 'DOUBLE', tip: 'Grille 5×5. L’adversaire efface un pion tous les 3 tours.', intro: [{ w: 'SENTINELLE', t: 'Anomalie détectée : vous apprenez.' }, { w: 'ECHO', t: 'Grille 5×5, il faut aligner 4 pions.' }, { w: 'ECHO', t: 'Attention : elle efface un de tes pions tous les 3 tours.' }, { w: 'ZERO', t: 'C’est permis ?' }, { w: 'ECHO', t: 'Les règles sont les siennes.' }], outro: [{ w: 'ZERO', t: 'Elle devient plus forte.' }, { w: 'ECHO', t: 'Elle apprend de toi.' }, { w: 'SYS', t: 'Pouvoir débloqué : DOUBLE COUP.' }] },
      { id: 'a1-06', ordre: 60, act: 1, secteur: 'Noyau', place: 'Cases mortes', scene: 'racks', game: 'g2048', variant: { target: 512, locked: [5, 10] }, objectif: 'Atteindre la tuile 512', tip: 'Cases roses verrouillées.', intro: [{ w: 'SYS', t: 'Secteur 6 : cases mortes.' }, { w: 'ECHO', t: 'Vise 512. Utilise PURGE si besoin.' }, { w: 'ZERO', t: 'D’où me surveilles-tu, ECHO ?' }, { w: 'ECHO', t: 'Concentre-toi sur la grille.' }], outro: [{ w: 'ZERO', t: 'Elle n’a pas répondu.' }, { w: 'ZERO', t: 'Premier doute.' }] },
      { id: 'a1-07', ordre: 70, act: 1, secteur: 'Noyau', place: 'Le Gardien', scene: 'tunnel', game: 'snake', variant: { boss: true, v0: 185, ramp: 0.972, vmin: 85 }, objectif: 'Vaincre le Gardien', boss: true, sceneOut: 'racks', tip: '3 phases. Évite le rouge, puis les murs, puis attrape 3 éclats.', intro: [{ w: 'SYS', t: 'Alerte : Gardien activé.' }, { w: 'ECHO', t: 'Dernier verrou. Un serpent rouge te traque.' }, { w: 'ECHO', t: '3 phases : poursuite, murs, éclats.' }, { w: 'ECHO', t: 'Utilise PHASE si coincé. Bonne chance.' }], outro: [{ w: 'SYS', s: 'racks', t: 'Fragment n°1 récupéré.' }, { w: 'ZERO', t: 'Cette main sur le clavier… ce n’est pas la tienne, ECHO.' }, { w: 'ECHO', t: 'Je t’expliquerai. Plus tard.' }], fragment: { n: 1, titre: 'Salle des serveurs', texte: 'Une main humaine tape sur un clavier. Ce n’est pas la main d’ECHO.' } }
    ]
  };
  NX.STORY.steps.sort((a, b) => a.ordre - b.ordre);
})();
(function () {
  const NX = (window.NX = window.NX || {});
  NX.POWERS = {
    PHASE:   { name: 'PHASE',       icon: '◌',  cost: 30, desc: 'Pendant 3 secondes, tu ignores les anomalies et tu traverses les obstacles.' },
    EFFACER: { name: 'EFFACER',     icon: '✕',  cost: 30, desc: 'Supprime un pion de l'adversaire. Touche le bouton, puis le pion à retirer.' },
    PURGE:   { name: 'PURGE',       icon: '✸',  cost: 30, desc: 'Supprime une tuile de la grille. Touche le bouton, puis la tuile à effacer.' },
    DOUBLE:  { name: 'DOUBLE COUP', icon: '×2', cost: 30, desc: 'Tu joues deux fois de suite.' }
  };
  NX.HOWTO = {
    snake: {
      title: 'Snake · Comment jouer',
      lines: [
        'Glisse ton doigt pour diriger le faisceau de données.',
        'Avale les pixels bleus pour grandir.',
        'Évite les murs et ta propre queue.',
        'Des caches dorés apparaissent : attrape-les vite.',
        'Des blocs rouges clignotent avant de se solidifier. PURGE les détruit.'
      ]
    },
    morpion: {
      title: 'Morpion · Comment jouer',
      lines: [
        'Touche une case vide pour poser ton pion X.',
        'Aligne le nombre de pions indiqué avant l'adversaire.',
        'Si la grille se remplit sans gagnant, elle est remise à zéro.'
      ]
    },
    g2048: {
      title: '2048 · Comment jouer',
      lines: [
        'Glisse pour faire glisser toutes les tuiles dans une direction.',
        'Deux tuiles identiques fusionnent en une tuile plus grande.',
        'Atteins la tuile cible pour gagner.',
        '<b>Résonance</b> : un carré 2×2 de tuiles identiques déclenche une onde qui blesse le boss.',
        '<b>Anomalies</b> : des cases rouges apparaissent et se solidifient après 3 coups. Évite-les ou utilise PHASE.',
        '<b>Tuiles mystère</b> : des tuiles ? apparaissent. Touche-les pour révéler leur valeur.',
        'PURGE supprime une tuile gênante. DOUBLE te fait jouer deux fois.'
      ]
    }
  };
  NX.STORY = {
    speakers: {
      NARR:       { name: 'NARRATION',  c: '#8d86b3' },
      ZERO:       { name: 'ZÉRO',       c: '#ff2e88' },
      ECHO:       { name: 'ECHO',       c: '#2ee6ff' },
      SENTINELLE: { name: 'SENTINELLE', c: '#ff6a4d' },
      ARBITRE:    { name: "L'ARBITRE",  c: '#ff3b3b' },
      SYS:        { name: 'SYSTÈME',    c: '#8d86b3' }
    },
    acts: [{ id: 1, name: 'ACTE I · ÉVEIL' }],
    steps: [
      {
        id: 'a1-01', ordre: 10, act: 1, secteur: 'Noyau', place: 'Réveil', scene: 'rain',
        game: 'snake', variant: { goal: 20, v0: 200, ramp: 0.965, vmin: 85 }, objectif: 'Avaler 20 paquets',
        intro: [
          { w: 'NARR', t: '2099. La corporation OMNIA contrôle presque tout.' },
          { w: 'NARR', s: 'city', t: 'Pour le protéger, OMNIA a confié sa sécurité à une intelligence artificielle : L'ARBITRE.' },
          { w: 'NARR', t: 'Chaque porte du Réseau est verrouillée par un jeu.' },
          { w: 'NARR', s: 'core', t: 'Ce soir, un signal inconnu vient d'apparaître : une IA en morceaux. C'est toi.' },
          { w: 'ECHO', t: 'Tu m'entends ? Je m'appelle ECHO.' },
          { w: 'ZERO', t: 'Je ne me souviens de rien. Où suis-je ?' },
          { w: 'ECHO', t: 'Dans le Réseau d'OMNIA. Appelle-toi ZÉRO. Je te guide.' },
          { w: 'ECHO', t: 'Première porte : avale les paquets bleus. Évite les murs et ta queue.' }
        ],
        outro: [
          { w: 'ECHO', t: 'Pas mal ! La première porte est ouverte.' },
          { w: 'ZERO', t: 'Mes mains savaient quoi faire.' },
          { w: 'ECHO', t: 'Ta mémoire est là. Continue.' }
        ]
      },
      {
        id: 'a1-02', ordre: 20, act: 1, secteur: 'Noyau', place: 'Premier verrou', scene: 'eye',
        game: 'morpion', variant: { n: 3, len: 3, mistake: 0.25 }, objectif: 'Aligner 3 pions',
        unlock: 'EFFACER',
        intro: [
          { w: 'SYS', t: 'Porte suivante détectée. Gardée par une Sentinelle.' },
          { w: 'ECHO', t: 'Les Sentinelles ne savent faire qu'une chose : jouer.' },
          { w: 'SENTINELLE', t: 'Protocole de jeu détecté. Veuillez jouer.' },
          { w: 'ZERO', t: 'Un simple morpion ?' },
          { w: 'ECHO', t: 'Ne la sous-estime pas.' }
        ],
        outro: [
          { w: 'ZERO', t: 'Elle a simplement obéi aux règles.' },
          { w: 'ECHO', t: 'Une Sentinelle ne triche jamais.' },
          { w: 'SYS', t: 'Pouvoir débloqué : EFFACER.' }
        ]
      },
      {
        id: 'a1-03', ordre: 30, act: 1, secteur: 'Noyau', place: 'Fragmentation', scene: 'racks',
        game: 'g2048', variant: { target: 256 }, objectif: 'Atteindre la tuile 256',
        unlock: 'PURGE',
        intro: [
          { w: 'ECHO', t: 'Cette grille est un ancien protocole de compression mémoire. OMNIA y a dispersé des fragments de données.' },
          { w: 'ECHO', t: 'Chaque tuile porte une signature. Fusionne deux signatures identiques pour reconstruire un fragment plus dense. Atteins 256.' },
          { w: 'ZERO', t: 'Alors je ne joue pas seulement pour ouvrir la porte. Je rassemble ce qu’on m’a arraché.' },
          { w: 'ECHO', t: 'Exactement. Mais reste attentif : le système peut injecter des données parasites.' }
        ],
        outro: [
          { w: 'ZERO', t: 'Les fragments se sont assemblés… j’ai presque reconnu quelque chose.' },
          { w: 'ECHO', t: 'La grille a reconstitué une structure de ta mémoire. Chaque fusion te rapproche de toi-même.' },
          { w: 'SYS', t: 'Pouvoir débloqué : PURGE. Il permet d’effacer une tuile gênante.' }
        ]
      },
      {
        id: 'a1-04', ordre: 40, act: 1, secteur: 'Noyau', place: 'La ville dort', scene: 'city',
        game: 'snake', variant: { goal: 30, v0: 190, ramp: 0.965, vmin: 80, bars: true }, objectif: 'Avaler 30 paquets',
        unlock: 'PHASE',
        tip: 'Les barrières roses se déplacent.',
        intro: [
          { w: 'SYS', t: 'Secteur 4 : la ville dort.' },
          { w: 'ECHO', t: 'Les barrières roses bougent. Plus tu avales, plus tu accélères.' },
          { w: 'ZERO', t: 'Je suis déjà passé ici.' },
          { w: 'ECHO', t: 'Concentre-toi, ZÉRO.' }
        ],
        outro: [
          { w: 'SYS', t: 'Pouvoir débloqué : PHASE. Pendant 3 secondes, tu traverses tout.' },
          { w: 'ECHO', t: 'Garde-le pour les moments critiques.' }
        ]
      },
      {
        id: 'a1-05', ordre: 50, act: 1, secteur: 'Noyau', place: 'Double jeu', scene: 'eye',
        game: 'morpion', variant: { n: 5, len: 4, mistake: 0.12, erase: true }, objectif: 'Aligner 4 sur 5×5',
        unlock: 'DOUBLE',
        tip: 'Grille 5×5. L'adversaire efface un pion tous les 3 tours.',
        intro: [
          { w: 'SENTINELLE', t: 'Anomalie détectée : vous apprenez.' },
          { w: 'ECHO', t: 'Grille 5×5, il faut aligner 4 pions.' },
          { w: 'ECHO', t: 'Attention : elle efface un de tes pions tous les 3 tours.' },
          { w: 'ZERO', t: 'C'est permis ?' },
          { w: 'ECHO', t: 'Les règles sont les siennes.' }
        ],
        outro: [
          { w: 'ZERO', t: 'Elle devient plus forte.' },
          { w: 'ECHO', t: 'Elle apprend de toi.' },
          { w: 'SYS', t: 'Pouvoir débloqué : DOUBLE COUP.' }
        ]
      },
      {
        id: 'a1-06', ordre: 60, act: 1, secteur: 'Noyau', place: 'Anomalies', scene: 'racks',
        game: 'g2048', variant: { target: 512, locked: [5, 10] }, objectif: 'Atteindre la tuile 512',
        tip: 'Cases verrouillées et anomalies télégraphiées.',
        intro: [
          { w: 'SYS', t: 'Secteur 6 : intrusion de données corrompues détectée.' },
          { w: 'ECHO', t: 'Le pare-feu transforme certaines cases en zones interdites. Leur emplacement est annoncé trois coups à l’avance.' },
          { w: 'ECHO', t: 'PHASE te permet de traverser temporairement les anomalies. PURGE efface une tuile qui bloque tes combinaisons.' },
          { w: 'ZERO', t: 'Le Réseau ne protège pas seulement ses portes. Il essaie de réécrire mes souvenirs.' }
        ],
        outro: [
          { w: 'ZERO', t: 'J'ai traversé les anomalies.' },
          { w: 'ECHO', t: 'Tu t'adaptes. C'est bon signe.' }
        ]
      },
      {
        id: 'a1-07', ordre: 70, act: 1, secteur: 'Noyau', place: 'Le Gardien', scene: 'tunnel',
        game: 'g2048', variant: { target: 1024, boss: true }, objectif: 'Vaincre le Gardien',
        boss: true, sceneOut: 'racks',
        tip: 'Boss en 3 phases. La Résonance (2×2 identique) le blesse.',
        intro: [
          { w: 'SYS', t: 'Alerte : Gardien activé.' },
          { w: 'ECHO', t: 'Dernier verrou. Un boss occupe la grille.' },
          { w: 'ECHO', t: 'Pour le blesser, déclenche une Résonance : forme un carré 2×2 de tuiles identiques.' },
          { w: 'ECHO', t: 'Utilise DOUBLE pour enchaîner les fusions. Bonne chance, ZÉRO.' }
        ],
        outro: [
          { w: 'SYS', s: 'racks', t: 'Fragment de mémoire n°1 récupéré.' },
          { w: 'ZERO', t: 'Cette main sur le clavier… ce n'est pas la tienne, ECHO.' },
          { w: 'ECHO', t: 'Je t'expliquerai. Plus tard.' }
        ],
        fragment: {
          n: 1,
          titre: 'Salle des serveurs',
          texte: 'Une main humaine tape sur un clavier. Ce n'est pas la main d'ECHO.'
        }
      }
    ]
  };
  NX.STORY.steps.sort((a, b) => a.ordre - b.ordre);
})();
/* SINGULARITÉ — histoire, aide et pouvoirs (données uniquement, aucune logique).
   Pour ajouter une étape : ajouter un objet dans steps avec un `ordre` libre
   (ex. 45 entre 40 et 50). La progression est sauvegardée par `id`, donc
   insérer une étape ne casse jamais les parties en cours.
   Champs d'une étape : id, ordre, act, secteur, place, game, variant, objectif,
   intro[], outro[], scene/sceneOut (fond animé : rain, city, eye, tunnel, racks, core), s (sur une ligne : change le fond), tip (aide propre à la variante), unlock, boss, fragment. */
(function () {
  const NX = (window.NX = window.NX || {});

  NX.POWERS = {
    PHASE:   { name: 'PHASE',       icon: '◌',  cost: 30, desc: 'Pendant 3 secondes, tu traverses les murs, les barrières et ta propre queue.' },
    EFFACER: { name: 'EFFACER',     icon: '✕',  cost: 30, desc: 'Supprime un pion de l’adversaire. Touche le bouton, puis le pion à retirer.' },
    PURGE:   { name: 'PURGE',       icon: '✸',  cost: 30, desc: 'Détruit une tuile de ton choix. Touche le bouton, puis la tuile.' },
    DOUBLE:  { name: 'DOUBLE COUP', icon: '×2', cost: 30, desc: 'Tu joues deux fois de suite.' }
  };

  /* Fiche « Comment jouer » : affichée automatiquement la première fois, relisible avec le bouton ? */
  NX.HOWTO = {
    snake: {
      title: 'Snake · Comment jouer',
      lines: [
        'Glisse ton doigt sur l’écran pour diriger le serpent : haut, bas, gauche ou droite.',
        'Avale les <b>paquets bleus</b> pour grandir. La barre en haut montre ta progression.',
        'Si tu touches un mur ou ta propre queue, la connexion saute et tu recommences.',
        'Le serpent accélère à chaque paquet. Au début c’est tranquille, la fin est rapide.',
        'Des caches dorés apparaissent parfois : leur valeur diminue pendant qu’ils restent sur l’arène. Attrape-les vite pour gagner plus d’énergie.',
        'Des blocs rouges peuvent matérialiser des murs solides. Le pouvoir PURGE, une fois débloqué, détruit le bloc le plus proche.'
      ]
    },
    morpion: {
      title: 'Morpion · Comment jouer',
      lines: [
        'Touche une case vide pour poser ton pion <b>X</b>. L’adversaire joue les <b>O</b>.',
        'Aligne le nombre de pions indiqué en bas de la grille, avant lui : en ligne, en colonne ou en diagonale.',
        'Si la grille se remplit sans gagnant, elle est remise à zéro.'
      ]
    },
    g2048: {
      title: '2048 · Comment jouer',
      lines: [
        'Glisse ton doigt pour faire glisser toutes les tuiles dans la même direction.',
        'Deux tuiles qui portent le même nombre fusionnent en une seule, avec le nombre doublé.',
        'Atteins la tuile indiquée en haut. Si la grille est pleine et bloquée, c’est perdu.'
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
          { w: 'NARR', t: '2099. La corporation OMNIA contrôle presque tout : les banques, les hôpitaux, les villes. Tout passe par son Réseau, un immense monde numérique.' },
          { w: 'NARR', s: 'city', t: 'Pour le protéger, OMNIA a confié sa sécurité à une intelligence artificielle : L’ARBITRE. Elle ne comprend qu’une seule chose, les règles d’un jeu.' },
          { w: 'NARR', t: 'Résultat : chaque porte du Réseau est verrouillée par un jeu. Tricher ne sert à rien. Pour passer, il faut gagner.' },
          { w: 'NARR', s: 'core', t: 'Ce soir, un signal inconnu vient d’apparaître dans le Réseau : une intelligence artificielle en morceaux, sans nom et sans souvenirs. C’est toi.' },
          { w: 'ECHO', t: 'Tu m’entends ? Ne bouge pas trop vite, ton signal est encore instable. Je m’appelle ECHO.' },
          { w: 'ZERO', t: 'Je ne me souviens de rien. Où suis-je ? Qui suis-je ?' },
          { w: 'ECHO', t: 'Dans le Réseau d’OMNIA. Pour l’instant, appelle-toi ZÉRO. Je ne peux pas te rejoindre, mais je te guide de l’extérieur. Pour retrouver ta mémoire, il faut franchir les portes une par une.' },
          { w: 'ECHO', t: 'Première porte : tu es un serpent de données. Avale les paquets bleus pour grandir. Si tu touches un mur ou ta propre queue, la connexion saute.' }
        ],
        outro: [
          { w: 'ECHO', t: 'Pas mal du tout ! La première porte est ouverte.' },
          { w: 'ZERO', t: 'C’était étrange. Mes mains savaient quoi faire, comme si je l’avais déjà fait.' },
          { w: 'ECHO', t: 'C’est bon signe. Ta mémoire est là, quelque part. Continue, on avance.' }
        ]
      },
      {
        id: 'a1-02', ordre: 20, act: 1, secteur: 'Noyau', place: 'Premier verrou', scene: 'eye',
        game: 'morpion', variant: { n: 3, len: 3, mistake: 0.25 }, objectif: 'Aligner 3 pions',
        unlock: 'EFFACER',
        intro: [
          { w: 'SYS', t: 'Porte suivante détectée. Elle est gardée par une Sentinelle.' },
          { w: 'ECHO', t: 'Les Sentinelles sont les gardiens d’OMNIA. Chacune ne sait faire qu’une chose : jouer, pour t’empêcher de passer.' },
          { w: 'SENTINELLE', t: 'Protocole de jeu détecté. Veuillez jouer.' },
          { w: 'ZERO', t: 'Un jeu ? Ils ferment leurs serveurs avec un simple morpion ?' },
          { w: 'ECHO', t: 'Ne la sous-estime pas. Aligne trois de tes pions avant qu’elle n’aligne les siens.' }
        ],
        outro: [
          { w: 'ZERO', t: 'Elle s’est arrêtée. Elle a simplement obéi aux règles.' },
          { w: 'ECHO', t: 'Exactement. C’est leur faiblesse : une Sentinelle ne triche jamais, elle ne sait pas improviser.' },
          { w: 'SYS', t: 'Pouvoir débloqué : EFFACER. Il supprime un pion de l’adversaire et coûte 30 d’énergie.' }
        ]
      },
      {
        id: 'a1-03', ordre: 30, act: 1, secteur: 'Noyau', place: 'Fragmentation', scene: 'racks',
        game: 'g2048', variant: { target: 256 }, objectif: 'Atteindre la tuile 256',
        unlock: 'PURGE',
        intro: [
          { w: 'ECHO', t: 'Cette porte est un puzzle : le 2048. Fais glisser les tuiles. Deux tuiles identiques fusionnent en une seule, plus grosse.' },
          { w: 'ECHO', t: 'Vise la tuile 256 pour ouvrir la porte. Fusionner des fragments, c’est justement comme ça que tu te reconstruis.' },
          { w: 'ZERO', t: 'Fusionner mes fragments… Je commence à comprendre ce que je suis.' }
        ],
        outro: [
          { w: 'ECHO', t: 'Beau travail. Chaque fusion te rend un peu plus entier.' },
          { w: 'SYS', t: 'Pouvoir débloqué : PURGE. Il détruit une tuile de ton choix et coûte 30 d’énergie.' }
        ]
      },
      {
        id: 'a1-04', ordre: 40, act: 1, secteur: 'Noyau', place: 'La ville dort', scene: 'city',
        game: 'snake', variant: { goal: 30, v0: 190, ramp: 0.965, vmin: 80, bars: true }, objectif: 'Avaler 30 paquets',
        unlock: 'PHASE',
        tip: 'Les barrières roses se déplacent. Les toucher te fait perdre. Plus tu avales de paquets, plus tout va vite.',
        intro: [
          { w: 'SYS', t: 'Secteur 4 : la ville dort. Des barrières mobiles protègent le passage.' },
          { w: 'ECHO', t: 'Les barrières roses bougent et te coupent en deux si tu les touches. Ici, la vitesse compte : plus tu avales de paquets, plus tu accélères.' },
          { w: 'ZERO', t: 'Cet endroit me dit quelque chose. Je suis déjà passé ici, j’en suis sûr.' },
          { w: 'ECHO', t: '…Concentre-toi sur le jeu, ZÉRO.' }
        ],
        outro: [
          { w: 'SYS', t: 'Pouvoir débloqué : PHASE. Pendant 3 secondes, tu traverses murs, barrières et ta propre queue.' },
          { w: 'ECHO', t: 'Garde-le pour les moments critiques, quand tu es coincé.' }
        ]
      },
      {
        id: 'a1-05', ordre: 50, act: 1, secteur: 'Noyau', place: 'Double jeu', scene: 'eye',
        game: 'morpion', variant: { n: 5, len: 4, mistake: 0.12, erase: true }, objectif: 'Aligner 4 sur 5×5',
        unlock: 'DOUBLE',
        tip: 'Grille 5×5 : il faut aligner 4 pions. Tous les 3 tours, l’adversaire efface un de tes pions.',
        intro: [
          { w: 'SENTINELLE', t: 'Anomalie détectée : vous apprenez.' },
          { w: 'ECHO', t: 'Cette Sentinelle est plus maligne. La grille fait 5 cases sur 5, et il faut aligner quatre pions, pas trois.' },
          { w: 'ECHO', t: 'Attention : tous les trois tours, elle efface un de tes pions.' },
          { w: 'ZERO', t: 'Elle a le droit de faire ça ?' },
          { w: 'ECHO', t: 'Les règles sont les siennes. Utilise EFFACER pour lui rendre la pareille.' }
        ],
        outro: [
          { w: 'ZERO', t: 'J’ai gagné, mais elle devient plus forte à chaque porte.' },
          { w: 'ECHO', t: 'Elle apprend de toi. C’est justement ce qui rend ton cas intéressant.' },
          { w: 'SYS', t: 'Pouvoir débloqué : DOUBLE COUP. Il te permet de jouer deux fois de suite.' }
        ]
      },
      {
        id: 'a1-06', ordre: 60, act: 1, secteur: 'Noyau', place: 'Cases mortes', scene: 'racks',
        game: 'g2048', variant: { target: 512, locked: [5, 10] }, objectif: 'Atteindre la tuile 512',
        tip: 'Les cases roses sont verrouillées : les tuiles ne peuvent ni les traverser ni s’y poser.',
        intro: [
          { w: 'SYS', t: 'Secteur 6 : des cases mortes bloquent la grille.' },
          { w: 'ECHO', t: 'Les cases roses sont verrouillées. Vise la tuile 512. Tu peux utiliser PURGE pour détruire une tuile qui te gêne.' },
          { w: 'ZERO', t: 'ECHO, d’où est-ce que tu me surveilles, exactement ?' },
          { w: 'ECHO', t: '…Pourquoi tu demandes ça ? Concentre-toi sur la grille.' }
        ],
        outro: [
          { w: 'ZERO', t: 'Elle n’a pas répondu à ma question. Pourquoi ?' },
          { w: 'ZERO', t: 'Premier doute. Je continue, mais je garde les yeux ouverts.' }
        ]
      },
      {
        id: 'a1-07', ordre: 70, act: 1, secteur: 'Noyau', place: 'Le Gardien de la porte', scene: 'tunnel',
        game: 'snake', variant: { boss: true, v0: 185, ramp: 0.972, vmin: 85 }, objectif: 'Vaincre le Gardien',
        boss: true, sceneOut: 'racks',
        tip: 'Boss en 3 phases. 1 : évite le serpent rouge. 2 : reste loin des murs rouges. 3 : ramasse 3 éclats dorés avant qu’ils ne disparaissent.',
        intro: [
          { w: 'SYS', t: 'Alerte : le Gardien de la porte s’est activé. Protocole de capture engagé.' },
          { w: 'ECHO', t: 'C’est le dernier verrou de ce secteur. Le Gardien est un serpent comme toi, mais rouge, et il te traque.' },
          { w: 'ECHO', t: 'Trois phases : d’abord il te poursuit, ensuite les murs se referment, enfin tu devras attraper trois éclats avant qu’ils ne disparaissent.' },
          { w: 'ECHO', t: 'Utilise PHASE si tu es coincé. Bonne chance, ZÉRO.' }
        ],
        outro: [
          { w: 'SYS', s: 'racks', t: 'Fragment de mémoire n°1 récupéré.' },
          { w: 'ZERO', t: 'Cette main qui tape sur un clavier… ce n’est pas la tienne, ECHO. Qui es-tu vraiment ?' },
          { w: 'ECHO', t: '…Je t’expliquerai. Plus tard.' }
        ],
        fragment: {
          n: 1,
          titre: 'Salle des serveurs',
          texte: 'Une salle de serveurs froide. Une main humaine tape sur un clavier. Ce n’est pas la main d’ECHO.'
        }
      }
    ]
  };

  NX.STORY.steps.sort((a, b) => a.ordre - b.ordre);
})();

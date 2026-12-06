# SINGULARITÉ

Jeu d'arcade cyberpunk mobile (HTML/JS, sans dépendance). Ouvrir `index.html` suffit, ou héberger le dossier tel quel (GitHub Pages, etc.).

## Structure

```
index.html            page et ordre de chargement des scripts
css/style.css         thème néon, écrans, jeux
data/story.js         histoire, étapes, pouvoirs (données seulement)
js/core/save.js       sauvegarde locale (étapes terminées, réglages)
js/core/fx.js         tremblement, glitch, flash, vibration, particules
js/core/audio.js      sons et musique synthétisés (WebAudio)
js/core/engine.js     écrans, dialogues, énergie, pouvoirs, résultats
js/games/*.js         un fichier par jeu : snake, morpion, g2048
js/main.js            démarrage
```

## Ajouter une étape

Dans `data/story.js`, ajouter un objet à `steps` avec un `ordre` libre (par exemple 45 entre 40 et 50), un `id` unique, un `game`, un `variant`, des dialogues `intro` / `outro`, et éventuellement `unlock` (un pouvoir) ou `fragment`. La progression est enregistrée par `id` : insérer une étape ne casse pas les parties en cours.

## Aide et dialogues

- `NX.HOWTO` (dans `story.js`) contient la fiche « Comment jouer » de chaque jeu. Elle s'affiche automatiquement la première fois, puis avec le bouton `?`.
- Le champ `tip` d'une étape ajoute une règle propre à cette variante (barrières, grille 5×5, boss…).
- Réglages Snake : `v0` (ms par case au départ), `ramp` (0.965 = 3,5 % plus vite par paquet), `vmin` (plafond de vitesse), `goal` (nombre de paquets).
- Réglages Morpion : `n` (taille de la grille), `len` (pions à aligner), `mistake` (part de coups au hasard de l'IA), `erase` (l'adversaire efface un pion tous les 3 tours).

## Ajouter un jeu

1. Créer `js/games/mon_jeu.js` et l'enregistrer : `NX.games.mon_jeu = { powers: ['…'], start(ctx, stage) { … return { power(id){}, destroy(){} }; } }`.
2. Ajouter la balise `<script>` dans `index.html`.
3. Utiliser l'étape avec `game: 'mon_jeu'` dans `story.js`.

`ctx` fournit : `variant`, `paused`, `ended`, `gain(n)`, `canAfford(id)`, `spend(id)`, `setArmed(id)`, `goal(cur, max, label)`, `phase(texte)`, `toast(texte)`, `win()`, `lose(message)`. Les effets partagés sont dans `NX.fx` et `NX.audio`.

## Ajouter un pouvoir

Déclarer le pouvoir dans `NX.POWERS` (`story.js`), l'ajouter à la liste `powers` du jeu concerné, puis le gérer dans la méthode `power(id)` du jeu.

## Contrôles

Snake et 2048 : glisser le doigt (ou flèches du clavier). Morpion : toucher une case. Les pouvoirs sont les boutons en bas de l'écran.

## Lot 2 : fonds animés et effets

- `js/core/scenes.js` : fonds animés procéduraux (canvas, aucun fichier) : `rain`, `city`, `eye`, `tunnel`, `racks`, `core`. Dans `story.js`, `scene` / `sceneOut` sur une étape choisit le fond du dialogue d'entrée / de sortie ; `s: 'nom'` sur une ligne change le fond à cet instant.
- `NX.fx` : `impact(1..3)`, `hitstop(ms)`, `crack(hôte)`, pulsation de la grille sur la basse (`--pulse`).
- Option **Économie** (Réglages) : réduit particules, glitch, pulsation. Activée par défaut sur téléphone ≤2 Go, et allègement automatique si l'écran rame.

## Lot 4 : mode arcade et musiques

- `js/core/arcade.js` : menu arcade, « Série » (3 vies, boss toutes les 5 manches, bonus au choix entre les manches, combo jusqu'à ×8) et « Snake infini ». Les records sont dans `save.arc` (conservés quand on recommence l'histoire). Les manches sont générées dans `makeRound` : c'est là qu'on règle la difficulté.
- `NX.engine.runGame(spec, opts)` lance n'importe quel jeu hors histoire (utilisé par l'arcade).
- `js/core/music.js` : lit les MP3 du dossier `musics/` (chemin changeable avec `NX.MUSIC_BASE`). Option Réglages « Musique réelle » (désactivée par défaut, pour ne pas consommer de données sans accord) et bouton de téléchargement hors ligne (Cache API). Si un fichier manque, la basse synthétisée prend le relais. Pistes utilisées : menu, dialogue, act1_play, puzzle, boss_guardian, arcade (act2_play dès que l'acte II existe).

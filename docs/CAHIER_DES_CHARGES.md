# SINGULARITÉ — Cahier des charges évolutif

> Document de référence du projet. À mettre à jour à chaque modification du code, dans le même cycle de travail.
> Dépôt : https://github.com/census-specs/Singularite
> Branche de référence : main
> Dernière mise à jour : 6 décembre 2026
> Version : 1.1 — Snake : effets dynamiques et arène serveur

## 1. Vision du jeu

Singularité est un jeu d'arcade narratif cyberpunk se déroulant dans le réseau OMNIA. Le joueur accompagne ZÉRO, une intelligence artificielle enfermée dans un système, dans sa recherche de fragments de mémoire. Les mini-jeux constituent les épreuves imaginées par les humains et les systèmes de sécurité.

L'expérience doit associer une narration mystérieuse et cohérente, une direction artistique cyberpunk néon (violet nuit, cyan et magenta), des mini-jeux accessibles, des effets spectaculaires mais lisibles, une progression gratifiante et une exécution mobile-first (Android et ordinateur), sans dépendance obligatoire à Internet.

## 2. Principes non négociables

1. Préserver l'existant : ne pas réécrire un module entier lorsqu'une évolution ciblée suffit.
2. Protéger les règles des jeux : une refonte graphique ne doit pas modifier les règles, collisions, objectifs, variantes, boss et pouvoirs.
3. Protéger les sauvegardes : ne pas modifier les identifiants d'étapes, les structures persistées ou les clés existantes sans migration compatible.
4. Respecter les interfaces communes : le contrat NX.games, start(ctx, stage), power(id), destroy() et les méthodes du moteur doivent rester compatibles.
5. Mobile d'abord : contrôles tactiles, tailles lisibles, zones interactives adaptées et performances raisonnables sur Android moyen de gamme.
6. Avancer progressivement : une modification importante à la fois, avec vérification des effets de bord.
7. Ne jamais prétendre qu'un test a été exécuté s'il ne l'a pas été. Distinguer tests réels, lecture de code et vérifications manuelles à effectuer.
8. Cahier synchronisé : chaque intervention sur le code doit être accompagnée d'une mise à jour de ce document : date, objectif, fichiers modifiés, comportement préservé, vérifications et limites connues.

## 3. État initial du dépôt observé

Architecture repérée :
- index.html : page et ordre de chargement des scripts.
- css/style.css : thème, écrans, dialogues et styles des jeux.
- data/story.js : histoire, étapes, pouvoirs et fiches d'aide.
- js/core/save.js : sauvegarde locale.
- js/core/fx.js : effets visuels.
- js/core/audio.js et js/core/music.js : sons et musiques.
- js/core/scenes.js : fonds animés procéduraux.
- js/core/engine.js : écrans, dialogues, énergie, pouvoirs et lancement des jeux.
- js/core/arcade.js : menu et modes arcade.
- js/games/snake.js, morpion.js, g2048.js : mini-jeux.
- js/main.js : démarrage.

Constats initiaux vérifiés dans le code :
- Application HTML/CSS/JavaScript sans dépendance de compilation obligatoire.
- Les jeux sont enregistrés via NX.games et lancés hors histoire avec NX.engine.runGame.
- Le Snake utilise une grille logique 16 × 16, des déplacements par cases, un rendu Canvas et des contrôles clavier/tactiles.
- Le Snake comprend déjà le pouvoir PHASE, des variantes, des obstacles mobiles et un boss à trois phases.
- Le mode Arcade actuel propose une « Série » avec vies, manches, bonus entre les manches et boss périodique, ainsi qu'un mode « Snake infini ».
- Les scènes procédurales existantes sont rain, city, eye, tunnel, racks et core.
- Les dialogues utilisent notamment .dlg-box. Son fond doit être assez opaque pour garantir la lisibilité devant les scènes animées.
- Les pouvoirs déclarés dans les données narratives comprennent PHASE, EFFACER, PURGE et DOUBLE.

## 4. Objectifs fonctionnels et artistiques

### 4.1 Snake — refonte visuelle laser (priorité 1)

Objectif : remplacer l'apparence composée de carrés par un serpent énergétique continu et lumineux, sans modifier la logique de déplacement.

Direction artistique :
- corps représenté par un faisceau fluide, avec épaisseur et halo maîtrisés ;
- tête identifiable et plus intense que le corps ;
- transitions arrondies entre les segments et traînée lumineuse qui s'atténue ;
- ondulation visuelle subtile, sans déplacer la position logique des segments ;
- impulsion ou expansion visuelle lors de la collecte d'un paquet ;
- particules légères et réactions visuelles aux événements ;
- nourriture, fragments et dangers plus expressifs et faciles à distinguer.

États visuels indicatifs :
- normal : cyan électrique ;
- PHASE : violet translucide ;
- vitesse élevée : bleu électrique et blanc ;
- bonus de protection éventuel : or ;
- danger : rouge/magenta ;
- collecte d'un fragment : bref éclat multicolore.

Contraintes :
- conserver grille logique, collisions, croissance, score, objectifs et vitesse ;
- conserver les variantes goal, endless, bars et boss ;
- conserver les trois phases du Gardien ;
- conserver PHASE et son coût/durée actuels ;
- conserver commandes tactiles et clavier ;
- limiter les ombres coûteuses, allocations répétées et effets lourds sur mobile ;
- prévoir un rendu allégé cohérent avec les réglages d'économie/effets existants.

Critères d'acceptation :
- le serpent ne doit plus être perçu comme une succession de carrés ;
- tête, corps et direction restent immédiatement lisibles ;
- aucune modification de règle ou de collision ;
- pas de fuite de boucle d'animation ou d'écouteur après destruction du jeu ;
- rendu utilisable en portrait sur téléphone.

### 4.2 Narration — lisibilité et présentation

Objectif : faire de la boîte de dialogue un panneau narratif premium, lisible sur toutes les scènes.

Exigences :
- fond violet nuit presque opaque ;
- contraste texte/fond élevé ;
- bordure lumineuse discrète pilotée par la couleur du personnage si le système le permet ;
- texture technologique très subtile, sans bruit visuel derrière les lettres ;
- animations d'entrée et apparition du texte élégantes ;
- scènes visibles autour de la fenêtre, sans gêner la lecture.

Critères d'acceptation :
- texte lisible même sur les scènes les plus lumineuses ;
- boîte adaptée aux petits écrans ;
- dialogues, changements de locuteur et transitions fonctionnels.

### 4.3 Scènes animées — composition et profondeur

Objectif : donner à chaque scène une identité visuelle et une composition cinématographique, plutôt que d'empiler des particules décoratives.

Pistes :
- ville d'OMNIA : plans de bâtiments différenciés, pluie, circulation aérienne, enseignes et profondeur ;
- œil de l'Arbitre : iris mécanique, balayage de scanner, lumière et réactions aux dialogues ;
- couloir de serveurs : perspective, rangées de serveurs, lumières pulsantes et circulation de données ;
- noyau de ZÉRO : fragments en orbite, interfaces holographiques, anomalies et distorsions.

Contraintes :
- conserver l'API NX.scenes.mount, set et destroy ;
- conserver les noms de scènes référencés par l'histoire ;
- gérer redimensionnement, nettoyage et mode économie ;
- ne pas masquer dialogues ni contrôles.

### 4.4 Arcade — expérience infinie à choix direct

Objectif souhaité :
- à l'entrée dans Arcade, choisir directement le mini-jeu ;
- jouer à ce jeu en continu, sans série imposée ni changement aléatoire de jeu ;
- difficulté progressive adaptée au jeu choisi ;
- événements, cadeaux, pouvoirs et boss pouvant apparaître périodiquement ou aléatoirement ;
- éléments dynamiques adaptés aux règles du mini-jeu : bonus, dangers, mines, bombes, obstacles ou événements lorsque cela a du sens ;
- continuer jusqu'à la défaite, puis afficher score et record ;
- conserver des règles spécifiques et cohérentes pour Snake, Morpion et 2048.

Important : ne pas plaquer artificiellement les mêmes événements sur les trois jeux. Définir un système commun de progression/récompenses, puis des événements propres à chaque gameplay.

Avant cette refonte, analyser précisément le contrat de NX.engine.runGame, les conditions de victoire/défaite de chaque jeu et le stockage des records. Ne pas supprimer les records existants sans migration.

## 5. Ordre de réalisation prévu

| Ordre | Lot | Priorité | État |
|---|---|---|---|
| 0 | Cahier des charges et état initial | Critique | Enregistré |
| 1 | Refonte visuelle laser et effets dynamiques du Snake | Haute | En cours — validation à faire |
| 2 | Lisibilité et design des dialogues | Haute | À faire |
| 3 | Recomposition des scènes animées | Haute | À faire |
| 4 | Refonte du mode Arcade à choix direct et infini | Haute | À faire |
| 5 | Équilibrage, tests de compatibilité et finition | Haute | À faire |

Un lot peut être découpé en petites modifications indépendantes. L'ordre peut être ajusté si une dépendance technique est découverte, en documentant la raison.

## 6. Procédure obligatoire à chaque modification

1. Relire la version actuelle des fichiers concernés sur la branche cible.
2. Identifier les fonctions, événements et contrats utilisés.
3. Limiter les changements au périmètre prévu.
4. Vérifier les erreurs de syntaxe et les références évidentes.
5. Examiner les effets sur mobile, pause, reprise et destruction du jeu.
6. Mettre à jour le présent cahier dans le même cycle de travail.
7. Enregistrer les modifications avec un message de commit explicite.
8. Communiquer un compte rendu : fichiers touchés, résultat, tests réellement effectués, limites et prochaine étape.

Si un test réel dans un navigateur ou sur téléphone n'est pas disponible, le signaler clairement et fournir les vérifications manuelles nécessaires.

## 7. Journal des modifications

### 6 décembre 2026 — Cahier initial (v1.0)
- Création de ce document de référence.
- Lecture des fichiers structurants du dépôt et établissement de l'état initial.
- Aucun changement de comportement du jeu à cette étape.
- Aucun test de gameplay exécuté à cette étape.
- Prochaine intervention prévue : lot 1, refonte du rendu du Snake en faisceau laser, en préservant strictement sa logique.


### 6 décembre 2026 — Lot 1, première passe du rendu laser Snake
- Fichier modifié : js/games/snake.js.
- Remplacement du rendu du serpent en rectangles par un faisceau continu construit avec des courbes quadratiques, un halo et un noyau lumineux.
- Ajout d'une tête énergétique distincte avec capteurs orientés selon la direction.
- Palette visuelle adaptée à l'état PHASE et à la vitesse ; la logique de déplacement et les positions de grille restent inchangées.
- Nourriture et fragment du boss rendus comme des objets lumineux ; barrières et ennemi disposent d'un rendu plus cohérent avec la direction laser.
- Préservés dans cette intervention : grille 16 × 16, déplacements, collisions, croissance, vitesse, score, objectifs, PHASE, variantes, trois phases du boss, contrôles clavier/tactiles et API du moteur.
- Vérification effectuée : relecture de la fonction de rendu et contrôle des points d'insertion dans le fichier source avant mise à jour.
- Tests non exécutés : pas de lancement navigateur/Android ni de test automatisé dans cette session. Le rendu et les performances restent à valider en jeu, notamment sur téléphone.
- Statut du lot 1 : première passe de code réalisée ; validation visuelle et fonctionnelle encore nécessaire.


### 6 décembre 2026 — Lot 1, deuxième passe : animation et arène vivante
- Fichiers modifiés : js/games/snake.js et data/story.js.
- Mouvement visuel : interpolation entre les positions de grille pour rendre le faisceau plus fluide entre deux déplacements logiques.
- Queue : émission de petits pixels carrés qui se dispersent et s'éteignent progressivement ; effets de dispersion renforcés lors des impacts.
- Collecte : particules carrées lumineuses, onde d'impact et éclatement de pixels à chaque paquet.
- Cache bonus : apparition périodique d'un gros fragment doré qui rétrécit au fil du temps ; son bonus d'énergie est calculé selon le temps restant, donc la collecte rapide rapporte davantage.
- Malus : apparition périodique de blocs rouges de données formant des obstacles solides ; collision fatale en cas de contact.
- Pouvoir : ajout de PURGE à la liste des pouvoirs compatibles du Snake. Lorsqu'il est débloqué, il détruit le bloc de données le plus proche contre le coût d'énergie défini dans NX.POWERS.
- Arène : décor de racks/serveurs, voyants cyan et magenta, lignes de diagnostic animées.
- Impacts : effets dédiés à la collecte, à la mort, à la victoire, à PHASE, à PURGE et à la collecte du cache bonus.
- Aide de jeu : ajout d'explications sur les caches bonus, les blocs solides et PURGE.
- Préservés : déplacements et collisions de base, croissance, vitesse, objectifs, PHASE, boss et variantes existantes. Les nouveaux blocs sont une mécanique additionnelle réservée aux parties hors boss.
- Nettoyage : retrait explicite des écouteurs tactiles dans destroy().
- Vérification effectuée : inspection du code après les commits et contrôle de présence des nouveaux mécanismes. Une déclaration locale du rendu a été corrigée immédiatement après inspection.
- Tests non exécutés : aucun lancement de navigateur, test automatisé ou essai Android n'a été réalisé. Il reste à contrôler le mouvement en jeu, l'apparition des bonus/malus, l'accès réel à PURGE après déblocage et les performances.
- Statut : seconde passe de code intégrée ; le lot reste en cours jusqu'à validation visuelle et fonctionnelle.

## 8. Registre de validation

| Domaine | État initial | Validation attendue |
|---|---|---|
| Chargement général | Architecture HTML/JS repérée | Démarrage sans erreur |
| Histoire et progression | Identifiants et structure à préserver | Parcours narratif et sauvegarde inchangés |
| Snake | Logique 16 × 16 et rendu Canvas repérés | Contrôles, collisions, croissance, PHASE, boss |
| Morpion | Fichier existant, à préserver | Coups, IA, variantes, pouvoirs |
| 2048 | Fichier existant, à préserver | Glissements, fusions, score, pouvoirs |
| Arcade | Série et Snake infini existants | Choix direct, infini, records et défaite |
| Mobile | Contrôles tactiles présents | Test réel sur Android recommandé |
| Mode économie | Réglage présent dans le projet | Effets réduits sans perte de lisibilité |

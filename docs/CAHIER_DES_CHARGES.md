# Cahier des Charges : Mode Arcade Simplifié

## 1. Améliorations Réalisées

### Mode Arcade Ultra-Simple
- **Menu principal** : Liste des 3 jeux disponibles (Snake, 2048, Morpion).
- **Lancement direct** : Clic sur un jeu → lancement immédiat sans sous-menus.
- **Système de records** : Sauvegarde du meilleur score par jeu dans localStorage.
- **Retour automatique** : Après victoire/défaite, retour au menu après 2 secondes.

### Suppression des Modes Complexes
- ❌ Run Surcharge (roguelite avec mutations)
- ❌ Daily (seed partagée)
- ❌ Épure (puzzles sans spawn)
- ❌ Sous-menus de configuration

### Design Cyberpunk Préservé
- Cartes de jeux avec bordures colorées et icônes néon.
- Effets visuels : text-shadow, transitions, hover states.
- Cohérence avec le reste de l'univers Singularité.

## 2. Fichiers Modifiés
- `js/core/arcade.js` : Version simplifiée complète.
- `docs/CAHIER_DES_CHARGES.md` : Ce document.

## 3. Fonctionnalités Préservées
- ✅ Liste des jeux disponibles (Snake, 2048, Morpion).
- ✅ Système de records par jeu.
- ✅ Intégration avec `NX.engine.runGame()`.
- ✅ Bouton retour vers le menu principal.
- ✅ Styles CSS injectés dynamiquement.

## 4. Architecture
```
Menu Arcade
├── SNAKE (◈) → Lancement direct
├── 2048 (◫) → Lancement direct
├── MORPION (✕) → Lancement direct
└── ← RETOUR → Menu principal
```

## 5. Sauvegarde des Records
- Stockés dans `localStorage` sous la clé `singularite`.
- Structure : `{ arcade: { snake: 1250, g2048: 2048, morpion: 100 } }`.
- Mise à jour automatique si le nouveau score est supérieur.

## 6. Checklist de Validation
- [ ] Menu arcade s'affiche correctement.
- [ ] Les 3 jeux sont listés avec icônes et descriptions.
- [ ] Clic sur un jeu → lancement direct.
- [ ] Records affichés sur les cartes de jeux.
- [ ] Sauvegarde des records après victoire/défaite.
- [ ] Bouton retour fonctionne.
- [ ] Styles CSS cohérents avec le thème cyberpunk.

## 7. Prochaines Étapes
- Ajouter d'autres jeux au fur et à mesure de leur développement.
- Possibilité d'ajouter des variantes de difficulté (facile/normal/difficile).
- Intégration avec le système de succès global.

---

## 8. Mise en fonctionnement du mode Arcade — 6 décembre 2026

### Objectif retenu
Le mode Arcade reste volontairement simple : afficher les jeux disponibles, lancer directement le jeu choisi, puis proposer de rejouer ou de sélectionner un autre jeu.

Jeux disponibles :
- Snake — version d'origine conservée volontairement.
- 2048 — puzzle de reconstruction de fragments mémoire.
- Morpion — affrontement contre la Sentinelle.

### Corrections d'intégration
Fichiers modifiés :
- `js/core/arcade.js`
- `js/core/engine.js`
- `data/story.js`
- `docs/CAHIER_DES_CHARGES.md`

Le menu Arcade est maintenant monté dans `#screen`, le conteneur réellement utilisé par l'application. L'API publique `NX.arcade.menu()` est exposée et reste compatible avec l'appel du menu principal.

Le lancement des mini-jeux passe par `NX.engine.runGame()` avec une liste de pouvoirs vide en Arcade, sans modifier les définitions des jeux. Le moteur accepte désormais l'absence de cette option, transmet le score aux callbacks de fin et permet au bouton de sortie de revenir au menu Arcade.

### Résultats et records
Après une partie, l'écran Arcade présente le score, le record, puis les actions « Rejouer » et « Choisir un autre jeu ».

Les records sont conservés dans la sauvegarde existante `singularite.v1`, sous `arc`. Cela évite d'écraser la progression narrative et les réglages.

Le score Arcade est calculé à partir des gains signalés par les jeux au moteur. Il s'agit d'un score commun de session ; les mini-jeux ne sont pas réécrits pour cette intégration.

### Cohérence narrative de 2048
Le 2048 est présenté comme un protocole de compression mémoire : les tuiles sont des fragments de données dispersés par OMNIA, et leurs fusions reconstruisent progressivement la mémoire de ZÉRO. Les anomalies sont reliées aux défenses du Réseau.

### Éléments préservés
- Aucun changement dans `js/games/snake.js`.
- Aucun changement dans les fichiers de Morpion ou de 2048.
- Les variantes narratives, les pouvoirs et les règles propres aux mini-jeux restent gérés par le moteur et les fichiers de jeu.
- Le menu Arcade ne lance pas de partie narrative et ne modifie pas la progression de l'histoire.

### Validation à effectuer dans le navigateur
- [ ] Ouvrir le menu Arcade depuis l'écran titre.
- [ ] Vérifier l'affichage des trois jeux.
- [ ] Lancer Snake, 2048 et Morpion.
- [ ] Vérifier le bouton pause puis « Quitter vers le menu ».
- [ ] Vérifier le retour au menu Arcade après victoire ou défaite.
- [ ] Vérifier « Rejouer » et « Choisir un autre jeu ».
- [ ] Vérifier la conservation des records après rechargement.
- [ ] Vérifier que la progression narrative et les réglages restent intacts.
- [ ] Vérifier les contrôles tactiles sur Android et les contrôles clavier sur ordinateur.

Les vérifications de code ne remplacent pas un essai réel sur navigateur et téléphone. Tout test non exécuté reste à cocher.



## Correctif de démarrage — décembre 2026

- **Fichier corrigé :** `data/story.js`.
- **Problème :** plusieurs apostrophes ASCII étaient placées à l'intérieur de chaînes JavaScript délimitées par des apostrophes simples. Le navigateur interrompait l'exécution du fichier avec une erreur de syntaxe ; les scripts suivants, dont `js/main.js`, ne pouvaient donc pas lancer l'écran titre.
- **Correction :** remplacement ciblé des apostrophes internes par des apostrophes typographiques ou utilisation de guillemets doubles, sans modifier le contenu narratif.
- **Vérification :** compilation syntaxique de `data/story.js` réussie après correction. Les autres fichiers JavaScript du point d'entrée ont également passé le contrôle syntaxique.
- **À tester après déploiement :** ouverture de l'écran titre, accès au mode Arcade, lancement de Snake, 2048 et Morpion, puis retour au menu.

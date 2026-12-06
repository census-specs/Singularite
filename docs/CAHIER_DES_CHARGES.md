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
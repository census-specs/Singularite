# Cahier des Charges : Refonte Visuelle et Gameplay du Snake

## 1. Améliorations Réalisées
### Direction Artistique Cyberpunk
- **Serpent** : Faisceau laser continu avec interpolation fluide. Tête énergétique distincte. Queue se désintégrant en pixels carrés lumineux.
- **Arène** : Racks de serveurs, voyants clignotants (cyan, violet, magenta), lignes de circuits subtiles.
- **Nourriture** : Pixels carrés lumineux pulsants. Explosion de particules carrées et onde d'impact à la consommation.
- **Particules** : Système optimisé (carrés avec rotation), limité à 150 simultanées pour les performances mobile.

### Gameplay Enrichi
- **Murs de Données** : Phase d'avertissement visuelle (clignotement rouge 800ms) avant solidification mortelle.
- **Fragments Énergétiques** : Amélioration visuelle du cache doré (rotation, halo, réduction de taille). Explosion massive à la collecte.
- **Pouvoirs** : Effets visuels renforcés pour PHASE (vague violette) et PURGE (explosion dorée/rouge ciblée).

## 2. Fichiers Modifiés
- `js/games/snake.js` : Rendu, particules, logique d'avertissement des murs, polish des pouvoirs.
- `data/story.js` : Mise à jour du texte d'aide `NX.HOWTO.snake`.
- `docs/CAHIER_DES_CHARGES.md` : Ce document.

## 3. Fonctionnalités Préservées
- Déplacements grille, contrôles clavier/tactiles, règles de collision.
- Variantes (`v0`, `ramp`, `vmin`, `bars`, `boss`).
- Progression, score, énergie, gestion des 3 phases du Boss.
- Interface des pouvoirs (`ctx.spend`, `ctx.phase`).
- Nettoyage propre dans `destroy()`.

## 4. Optimisations Mobile
- Plafond de 150 particules.
- Mode "effets réduits" (`fx.lite()`) respecté (désactive les halos coûteux).
- Logique de jeu (`step`) strictement découplée du rendu (`draw`).

## 5. Checklist de Validation
- [ ] Chargement sans erreur console.
- [ ] Contrôles tactiles/clavier réactifs.
- [ ] Avertissement clignotant des murs de données (~0.8s).
- [ ] Pouvoir PURGE fonctionnel sur les murs.
- [ ] Pouvoir PHASE permettant la traversée.
- [ ] Collecte des caches dorés (taille décroissante, bonus élevé si rapide).
- [ ] Déroulement des 3 phases du Boss.
- [ ] Fluidité 60 FPS sur mobile.
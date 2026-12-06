/* 2048 SINGULARITÉ — port quasi intégral de « NEON 2048 » (jeu de référence).
   Systèmes portés : déplacements/fusions, Résonance 2×2, tuiles mystère, malus
   télégraphiés (verrou, rouille, essaim, taxe, entrave, bombe, mur, silence,
   famine), événements FLUX, NOVA, boss 2×2, murs, portails, convoyeur, marée,
   plateau torique, surchauffe, contrats, snapshots/undo, séries de coups.
   Bonus internes à charges (référence) séparés du dock de pouvoirs (énergie).
   Pouvoirs narratifs : PURGE = mécanique Marteau (ciblage réel), PHASE =
   traverse murs/anomalies 3 s (adaptation), DOUBLE = 2 déplacements consécutifs
   (adaptation identifiée, absente de la référence).
   Modes : histoire (ctx.variant) et arcade (ctx.variant.ref = niveau de référence).
   Intégration moteur : ctx.gain(v) = score · ctx.addEnergy(e) = énergie (repli
   sûr si absent) · ctx.setScore(v) = resynchronisation après undo (si absent,
   le bonus Retour est désactivé proprement). */
(function () {
  'use strict';
  const NX = window.NX;
  NX.games = NX.games || {};

  /* ---------- styles injectés (design de référence) ---------- */
  (function injectStyles() {
    if (document.getElementById('n2-styles')) return;
    const s = document.createElement('style');
    s.id = 'n2-styles';
    s.textContent = [
      '.n2-wrap{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;}',
      '.n2-chips{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;min-height:0;}',
      '.n2-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font:700 .6rem Rajdhani,sans-serif;letter-spacing:.06em;color:#eaf6ff;border:1px solid var(--bc,#2ee6ff);background:rgba(4,1,17,.7);}',
      '.n2-boardwrap{position:relative;width:min(100%,440px);}',
      '.n2-board{position:relative;background:rgba(19,10,54,.75);border:1px solid #2c1b66;border-radius:10px;padding:10px;box-shadow:0 0 24px rgba(0,229,255,.08), inset 0 0 18px rgba(0,0,0,.5);}',
      '.n2-cells{display:grid;gap:8px;position:relative;}',
      '.n2-cell{background:rgba(11,5,36,.9);border-radius:6px;box-shadow:inset 0 0 8px rgba(0,0,0,.55);aspect-ratio:1;}',
      '.n2-cell.wall{background:linear-gradient(135deg,rgba(143,91,255,.4),rgba(76,44,150,.55));border:1px solid #8f5bff;box-shadow:0 0 10px rgba(143,91,255,.5);animation:n2wall .5s ease-out;}',
      '.n2-cell.portal{border:1px dashed #7fffd4;box-shadow:0 0 10px rgba(127,255,212,.35) inset;}',
      '.n2-cell.conv{background:rgba(255,176,32,.12);}',
      '@keyframes n2wall{from{transform:scale(.6);opacity:0;}to{transform:none;opacity:1;}}',
      '.n2-tiles{position:absolute;inset:10px;pointer-events:none;}',
      '.n2-tile{position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;border-radius:6px;font:900 1rem Orbitron,Rajdhani,sans-serif;color:#040111;transition:transform .13s ease;will-change:transform;}',
      '.n2-tile.new{animation:n2new .22s ease-out;}',
      '@keyframes n2new{from{transform:scale(.3);opacity:0;}to{opacity:1;}}',
      '.n2-tile.merged{animation:n2merged .3s ease;}',
      '@keyframes n2merged{0%{filter:brightness(2.2);}50%{transform:scale(1.12);}100%{filter:none;}}',
      '.n2-tile.reveal{animation:n2reveal .5s ease;}',
      '@keyframes n2reveal{0%{filter:brightness(3);}100%{filter:none;}}',
      '.n2-badge{position:absolute;bottom:3px;left:0;right:0;display:flex;justify-content:center;gap:2px;font:700 .55rem Rajdhani,sans-serif;}',
      '.n2-badge span{padding:0 4px;border-radius:4px;background:rgba(4,1,17,.75);}',
      '.n2-boss{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:8px;background:rgba(255,59,92,.16);border:2px solid #ff3b5c;box-shadow:0 0 18px rgba(255,59,92,.45);color:#ffd7de;font:700 .58rem Rajdhani,sans-serif;pointer-events:none;}',
      '.n2-boss .bhp{display:flex;gap:3px;margin-top:2px;}',
      '.n2-boss .bhp i{width:9px;height:4px;background:#ff3b5c;border-radius:2px;}',
      '.n2-boss .bhp i.off{background:rgba(255,255,255,.2);}',
      '.n2-boss.hit{animation:n2hit .3s ease;}',
      '@keyframes n2hit{50%{transform:scale(.94);filter:brightness(2);}}',
      '.n2-boss.pulse{animation:n2pulse .5s ease;}',
      '@keyframes n2pulse{50%{transform:scale(1.05);box-shadow:0 0 30px rgba(255,59,92,.8);}}',
      '.n2-fx{position:absolute;inset:10px;pointer-events:none;z-index:5;}',
      '.n2-bonus{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;}',
      '.n2-bonus button{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:52px;padding:6px 8px;border-radius:8px;border:1px solid var(--bc,#2ee6ff);background:rgba(4,1,17,.7);color:var(--bc,#2ee6ff);font:700 .58rem Rajdhani,sans-serif;letter-spacing:.05em;}',
      '.n2-bonus button b{font:900 1rem Orbitron,sans-serif;}',
      '.n2-bonus button .cnt{position:absolute;top:-6px;right:-6px;background:var(--bc);color:#040111;border-radius:999px;font:700 .6rem Rajdhani,sans-serif;padding:1px 5px;}',
      '.n2-bonus button.empty{opacity:.35;}',
      '.n2-bonus button.active{background:var(--bc);color:#040111;box-shadow:0 0 14px var(--bc);}',
      '.n2-bonus button.silenced{filter:grayscale(1);opacity:.4;}',
      '.n2-bonus button.pulse{animation:n2pulse-b .4s ease;}',
      '@keyframes n2pulse-b{50%{transform:scale(1.12);}}',
      '.n2-hint{display:none;padding:6px 10px;border-radius:8px;border:1px dashed #ffd75e;color:#ffd75e;background:rgba(4,1,17,.8);font:700 .68rem Rajdhani,sans-serif;letter-spacing:.06em;}',
      '.n2-hint.show{display:block;}',
      '.n2-nova{display:flex;align-items:center;gap:8px;width:min(100%,440px);}',
      '.n2-nova .bar{flex:1;height:10px;border-radius:6px;background:rgba(4,1,17,.8);border:1px solid #3d2a8a;overflow:hidden;}',
      '.n2-nova .bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd75e,#ffb020);transition:width .2s;}',
      '.n2-nova button{padding:6px 12px;border-radius:8px;border:1px solid #ffd75e;color:#ffd75e;background:rgba(4,1,17,.7);font:700 .65rem Rajdhani,sans-serif;letter-spacing:.1em;}',
      '.n2-nova button.ready{background:#ffd75e;color:#040111;box-shadow:0 0 16px #ffd75e;animation:n2glow 1.2s infinite alternate;}',
      '@keyframes n2glow{to{box-shadow:0 0 26px #ffd75e;}}',
      '.n2-cell.hint{outline:2px dashed #ffd75e;outline-offset:-3px;}',
      '.n2-tile.active{filter:brightness(1.5);outline:2px solid #ffd75e;}',
      '.n2-float{position:absolute;pointer-events:none;font:900 .85rem Orbitron,sans-serif;text-shadow:0 0 8px currentColor;animation:n2float .85s ease-out forwards;z-index:6;}',
      '@keyframes n2float{to{transform:translateY(-34px);opacity:0;}}',
      '.n2-shake{animation:n2shake .5s ease;}',
      '@keyframes n2shake{0%,100%{transform:none;}20%{transform:translate(-5px,2px);}40%{transform:translate(5px,-2px);}60%{transform:translate(-4px,-2px);}80%{transform:translate(4px,2px);}}',
      '.n2-bigshake{animation:n2bigshake .5s ease;}',
      '@keyframes n2bigshake{0%,100%{transform:none;}15%{transform:translate(-9px,4px);}30%{transform:translate(9px,-4px);}45%{transform:translate(-8px,-3px);}60%{transform:translate(8px,3px);}75%{transform:translate(-5px,2px);}}',
      '@media (prefers-reduced-motion: reduce){.n2-tile,.n2-boss,.n2-bonus button{animation:none!important;transition:none!important;}}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  /* ---------- données de référence ---------- */
  const BONUSES = {
    spawn:   { name: 'Invocation',    icon: '✦', color: '#00e5ff', desc: 'Crée une tuile 8 sur une case vide.', target: 'empty' },
    hammer:  { name: 'Marteau',       icon: '⚒', color: '#ff3b5c', desc: 'Détruit une tuile, même verrouillée.', target: 'tile' },
    shuffle: { name: 'Brassage',      icon: '⇄', color: '#ff2fd6', desc: 'Redistribue toutes les tuiles.', target: null },
    upgrade: { name: 'Surcharge',     icon: '↑', color: '#ffb020', desc: 'Double une tuile ciblée.', target: 'tile' },
    undo:    { name: 'Retour',        icon: '↶', color: '#9dff00', desc: 'Annule le dernier coup.', target: null },
    purge:   { name: 'Purification',  icon: '❖', color: '#7fffd4', desc: 'Dissipe verrous, bombes, murs et anomalies.', target: null }
  };
  const BORDER = ['spawn', 'hammer', 'shuffle', 'upgrade', 'undo', 'purge'];
  const MALUS = {
    verrou:  { name: 'Verrou',   icon: '🔒', color: '#7f9cff', desc: 'Deux tuiles ne fusionnent plus pendant 4 coups.' },
    rouille: { name: 'Rouille',  icon: '⚙', color: '#ff8a3d', desc: 'Ta plus haute tuile est divisée par deux.' },
    essaim:  { name: 'Essaim',   icon: '⁂', color: '#ff3b5c', desc: 'Deux tuiles par coup pendant 3 coups.' },
    taxe:    { name: 'Taxe',     icon: '⊗', color: '#ffd75e', desc: '−20% score, −30 énergie.' },
    entrave: { name: 'Entrave',  icon: '⊘', color: '#ff2fd6', desc: 'Une direction interdite 3 coups.' },
    bombe:   { name: 'Bombe',    icon: '◉', color: '#ff5a3d', desc: 'Mèche de 6 coups. Fusionne-la ou elle explose.' },
    mur:     { name: 'Mur',      icon: '▩', color: '#8f5bff', desc: 'Une case condamnée 8 coups.' },
    silence: { name: 'Silence',  icon: '∅', color: '#8fa3c8', desc: 'Pouvoirs désactivés 3 coups.' },
    famine:  { name: 'Famine',   icon: '▽', color: '#ff8a3d', desc: 'Gain d’énergie divisé par deux, 4 coups.' }
  };
  const MKEYS = Object.keys(MALUS);
  const FLUX = [
    { k: 'surge',   name: 'SURGE',   color: '#00e5ff', desc: 'Énergie ×2 pendant 3 coups' },
    { k: 'eclipse', name: 'ÉCLIPSE', color: '#8f5bff', desc: 'Prochain mystère : cadeau garanti' },
    { k: 'calm',    name: 'CALME',   color: '#7fffd4', desc: 'Aucune apparition pendant 2 coups' },
    { k: 'grace',   name: 'GRÂCE',   color: '#ffd75e', desc: 'La prochaine anomalie est annulée' }
  ];

  /* 32 niveaux d'aventure de la référence (mode arcade du 2048). */
  const LEVELS = [
    { id:1, ch:0, name:'ÉVEIL', desc:'Les bases. Fusionne, charge l’énergie, récupère tes pouvoirs.', obj:{type:'reach',value:8}, par:6, layout:[[0,0,0,0],[0,2,0,0],[0,0,2,0],[0,0,0,0]], bonus:{spawn:1}, hz:{}, seed:101 },
    { id:2, ch:0, name:'PULSE', desc:'Une tuile mystère peut surgir. Touche-la pour tenter ta chance.', obj:{type:'reach',value:16,maxMoves:12}, par:12, layout:[[0,0,0,0],[0,2,2,0],[0,4,4,0],[0,0,0,0]], bonus:{spawn:1}, hz:{mystery:.18}, seed:202 },
    { id:3, ch:0, name:'RÉSONANCE', desc:'Quatre tuiles identiques en carré 2×2 : la Résonance les fond en une tuile ×4.', obj:{type:'resonance',value:1}, par:12, layout:[[2,2,0,0],[2,0,0,0],[0,0,0,0],[0,0,2,0]], bonus:{shuffle:1,hammer:1}, hz:{mystery:.1}, seed:303 },
    { id:4, ch:0, name:'MONTAGNE', desc:'Première bombe. Fusionne-la avant la fin de sa mèche.', obj:{type:'reach',value:64,maxMoves:20}, par:20, layout:[[0,0,0,0],[0,8,8,0],[0,16,16,0],[0,0,0,0]], bonus:{spawn:1,hammer:1}, hz:{bombs:1,mystery:.1} },
    { id:5, ch:1, name:'ASCENSION', desc:'Des murs condamnent des cases. Les anomalies sont annoncées un coup à l’avance.', obj:{type:'reach',value:128,maxMoves:22}, par:22, layout:[[0,0,0,0],[0,16,16,0],[0,32,32,0],[0,0,0,0]], bonus:{spawn:1,hammer:1,upgrade:1}, hz:{walls:[[0,3],[3,0]],mystery:.12,malus:.03} },
    { id:6, ch:1, name:'BRASIER', desc:'Marque des points pendant que le réseau se dégrade.', obj:{type:'score',value:1200}, par:22, layout:[[0,0,0,0],[0,8,8,0],[0,16,16,0],[32,32,0,0]], bonus:{shuffle:1,spawn:1,purge:1}, hz:{walls:[[0,0]],mystery:.14,malus:.03}, contract:{type:'noBonus',desc:'Sans utiliser de pouvoir',frag:6} },
    { id:7, ch:1, name:'CASCADE', desc:'Quatorze fusions. Les mystères sont fréquents.', obj:{type:'merges',value:14,maxMoves:24}, par:24, layout:[[2,2,4,4],[8,8,16,16],[2,2,4,4],[0,0,0,0]], bonus:{hammer:1,spawn:1}, hz:{mystery:.2,malus:.02} },
    { id:8, ch:1, name:'FORTERESSE', desc:'Trois murs, une bombe. Perce la forteresse.', obj:{type:'reach',value:256,maxMoves:24}, par:24, layout:[[0,0,0,0],[0,32,32,0],[0,64,64,0],[128,0,0,0]], bonus:{spawn:1,upgrade:1,hammer:1,purge:1}, hz:{walls:[[0,0],[0,3],[3,3]],bombs:1,mystery:.12,malus:.03} },
    { id:9, ch:2, name:'TEMPÊTE', desc:'Enchaîne les coups qui fusionnent : la série multiplie le score.', obj:{type:'combos',value:3}, par:16, layout:[[0,2,2,0],[0,4,4,0],[0,8,8,0],[0,16,16,0]], bonus:{shuffle:1,spawn:1,purge:1}, hz:{mystery:.14,malus:.05} },
    { id:10, ch:2, name:'OURAGAN', desc:'512 en 26 coups, murs et anomalies.', obj:{type:'reach',value:512,maxMoves:26}, par:26, layout:[[0,0,0,0],[0,64,64,0],[0,128,128,0],[256,0,0,0]], bonus:{spawn:1,upgrade:1,shuffle:1,hammer:1}, hz:{walls:[[0,0],[3,3]],mystery:.15,malus:.04,bombs:1} },
    { id:11, ch:2, name:'DÉLUGE', desc:'4000 points. Vise les Résonances, accepte le contrecoup différé.', obj:{type:'score',value:4000,maxMoves:30}, par:30, layout:[[4,4,8,8],[16,16,32,32],[0,0,0,0],[0,0,0,0]], bonus:{upgrade:2,spawn:1,hammer:1,purge:1}, hz:{mystery:.16,malus:.05}, contract:{type:'resonance',value:2,desc:'2 Résonances',frag:8} },
    { id:12, ch:2, name:'FOUDRE', desc:'1024. Le sommet approche.', obj:{type:'reach',value:1024}, par:26, layout:[[0,0,0,0],[0,128,128,0],[0,256,256,0],[512,0,0,0]], bonus:{spawn:2,upgrade:1,shuffle:1,hammer:1,purge:1}, hz:{walls:[[0,0],[3,3]],mystery:.15,malus:.04} },
    { id:13, ch:3, name:'PRÉCISION', desc:'1024 en 18 coups. Chaque entrave coûte cher.', obj:{type:'reach',value:1024,maxMoves:18}, par:18, layout:[[0,0,0,0],[0,128,128,0],[0,256,256,0],[512,0,0,0]], bonus:{upgrade:2,spawn:1,shuffle:1,purge:1}, hz:{walls:[[0,3],[3,0]],mystery:.14,malus:.05} },
    { id:14, ch:3, name:'LÉGENDE', desc:'Construis 2048 au milieu du chaos.', obj:{type:'reach',value:2048}, par:30, layout:[[0,0,0,0],[0,256,256,0],[0,512,512,0],[1024,0,0,0]], bonus:{spawn:2,upgrade:2,shuffle:1,hammer:2,purge:1}, hz:{walls:[[0,0],[0,3]],bombs:1,mystery:.18,malus:.05} },
    { id:15, ch:3, name:'APOCALYPSE', desc:'8000 points en 32 coups. Tout est déchaîné.', obj:{type:'score',value:8000,maxMoves:32}, par:32, layout:[[8,8,16,16],[32,32,64,64],[128,128,0,0],[0,0,0,0]], bonus:{upgrade:2,spawn:2,hammer:2,shuffle:1,purge:2}, hz:{walls:[[0,0],[0,3],[3,0]],bombs:1,mystery:.2,malus:.07} },
    { id:16, ch:3, name:'INFINI', desc:'Au-delà du légendaire : 4096.', obj:{type:'reach',value:4096}, par:34, layout:[[0,0,0,0],[0,512,512,0],[0,1024,1024,0],[2048,0,0,0]], bonus:{spawn:2,upgrade:2,shuffle:2,hammer:2,purge:2}, hz:{walls:[[0,0],[0,3]],bombs:1,mystery:.2,malus:.06} },
    { id:17, ch:4, name:'SAS', desc:'Deux portails reliés : une tuile qui entre ressort de l’autre côté.', obj:{type:'reach',value:128,maxMoves:20}, par:20, layout:[[0,0,0,0],[0,16,16,0],[0,32,32,0],[0,0,0,0]], bonus:{spawn:1,upgrade:1,hammer:1}, hz:{portals:[[[0,0],[3,3]]],mystery:.12,malus:.02} },
    { id:18, ch:4, name:'TRANSIT', desc:'Un convoyeur pousse la ligne 2 vers la droite à chaque coup.', obj:{type:'merges',value:12,maxMoves:22}, par:22, layout:[[2,2,0,0],[0,0,0,0],[4,4,8,8],[0,0,0,0]], bonus:{shuffle:1,spawn:1,hammer:1}, hz:{conveyor:{idx:1,dir:1},mystery:.14,malus:.03} },
    { id:19, ch:4, name:'BOUCLE', desc:'Plateau torique : les bords bouclent. Plus de cul-de-sac.', obj:{type:'score',value:2500,maxMoves:26}, par:26, layout:[[8,8,0,0],[0,0,0,0],[0,0,16,16],[0,0,0,0]], bonus:{spawn:1,upgrade:1,purge:1}, hz:{toroidal:true,portals:[[[0,3],[3,0]]],mystery:.14,malus:.03} },
    { id:20, ch:4, name:'FRACTURE', desc:'Marée : un mur se déplace tous les 4 coups.', obj:{type:'reach',value:512,maxMoves:28}, par:28, layout:[[0,0,0,0],[0,64,64,0],[0,128,128,0],[0,0,0,0]], bonus:{spawn:1,upgrade:1,hammer:1,purge:1}, hz:{tide:[{r:0,c:1,dir:1}],mystery:.15,malus:.04} },
    { id:21, ch:5, name:'SENTINELLE', desc:'Un boss 2×2 bloque le plateau. Chaque Résonance adjacente lui inflige 1 dégât.', obj:{type:'boss'}, par:30, layout:[[0,0,0,0],[0,0,0,0],[0,0,8,8],[0,0,16,16]], bonus:{spawn:2,upgrade:1,hammer:1,purge:1}, hz:{bosses:[{r:0,c:0,hp:3,every:4,name:'SENTINELLE'}],mystery:.14,malus:.02} },
    { id:22, ch:5, name:'REMPART', desc:'Le boss est retranché derrière des murs. Approche la Résonance.', obj:{type:'boss'}, par:32, layout:[[0,0,0,0],[0,0,0,0],[0,0,16,16],[0,0,32,32]], bonus:{spawn:2,upgrade:1,shuffle:1,purge:1}, hz:{bosses:[{r:0,c:0,hp:3,every:4,name:'REMPART'}],walls:[[0,2],[1,2]],mystery:.14,malus:.03} },
    { id:23, ch:5, name:'DOUBLE FEU', desc:'Deux sentinelles. Choisis l’ordre d’assaut.', obj:{type:'boss'}, par:36, layout:[[0,0,0,0],[0,0,0,0],[0,8,8,0],[0,16,16,0]], bonus:{spawn:2,upgrade:2,hammer:1,purge:2}, hz:{bosses:[{r:0,c:0,hp:2,every:5,name:'ALPHA'},{r:0,c:2,hp:2,every:5,name:'OMEGA'}],mystery:.16,malus:.03} },
    { id:24, ch:5, name:'LE GARDIEN', desc:'5 PV, pulse toutes les 3 tours, bombes en renfort.', obj:{type:'boss'}, par:40, layout:[[0,0,0,0],[0,0,0,0],[0,0,32,32],[0,0,64,64]], bonus:{spawn:2,upgrade:2,shuffle:1,hammer:2,purge:2}, hz:{bosses:[{r:0,c:0,hp:5,every:3,name:'LE GARDIEN'}],bombs:1,mystery:.16,malus:.04} },
    { id:25, ch:6, name:'REFLET', desc:'Objectif de symétrie : deux tuiles 256 dans les cases miroir.', obj:{type:'symmetry',value:256,cells:[[0,0],[0,3]]}, par:26, layout:[[0,0,0,0],[0,32,32,0],[0,64,64,0],[0,0,0,0]], bonus:{spawn:2,upgrade:2,shuffle:1,purge:1}, hz:{mystery:.14,malus:.03} },
    { id:26, ch:6, name:'CONTRESENS', desc:'Entrave permanente : la direction interdite tourne à chaque coup.', obj:{type:'reach',value:512,maxMoves:30}, par:30, layout:[[0,0,0,0],[0,64,64,0],[0,128,128,0],[0,0,0,0]], bonus:{spawn:2,upgrade:1,shuffle:1,purge:1}, hz:{rotateEntrave:true,mystery:.14,malus:.02} },
    { id:27, ch:6, name:'SILENCE', desc:'Aucun pouvoir. Seulement toi et le plateau.', obj:{type:'reach',value:256,maxMoves:34}, par:34, layout:[[0,0,0,0],[0,16,16,0],[0,32,32,0],[0,0,0,0]], bonus:{}, hz:{silence:true,mystery:.1,malus:.02} },
    { id:28, ch:6, name:'ÉPURE', desc:'Aucune apparition. Réduis le plateau à 4 tuiles ou moins.', obj:{type:'clear',value:4,maxMoves:16}, par:16, layout:[[2,2,4,4],[8,8,16,16],[2,2,4,4],[8,8,16,16]], bonus:{shuffle:1}, hz:{noSpawn:true} },
    { id:29, ch:7, name:'GRAND PLATEAU', desc:'Grille 5×5. Plus d’espace, plus de possibilités.', obj:{type:'reach',value:2048}, par:44, N:5, layout:[[0,0,0,0,0],[0,128,128,0,0],[0,256,256,0,0],[0,512,0,0,0],[0,0,0,0,0]], bonus:{spawn:2,upgrade:2,shuffle:2,hammer:2,purge:2}, hz:{mystery:.16,malus:.04} },
    { id:30, ch:7, name:'MARÉE', desc:'5×5, murs mobiles et essaim. 6000 points.', obj:{type:'score',value:6000,maxMoves:36}, par:36, N:5, layout:[[0,0,0,0,0],[0,16,16,0,0],[0,32,32,0,0],[0,64,64,0,0],[0,0,0,0,0]], bonus:{spawn:2,upgrade:2,hammer:2,purge:2}, hz:{tide:[{r:0,c:2,dir:1},{r:4,c:2,dir:3}],mystery:.16,malus:.05} },
    { id:31, ch:7, name:'SURCHAUFFE', desc:'Chaque fusion chauffe le noyau. À 100%, il explose.', obj:{type:'reach',value:4096,maxMoves:40}, par:40, layout:[[0,0,0,0],[0,512,512,0],[0,1024,1024,0],[0,0,0,0]], bonus:{spawn:2,upgrade:2,shuffle:1,purge:2}, hz:{heat:true,mystery:.16,malus:.03} },
    { id:32, ch:7, name:'SINGULARITÉ', desc:'5×5, un Gardien à 6 PV, tout le reste. Le sommet.', obj:{type:'boss'}, par:50, N:5, layout:[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,64,64],[0,0,0,128,128]], bonus:{spawn:3,upgrade:3,shuffle:2,hammer:2,purge:3}, hz:{bosses:[{r:0,c:0,hp:6,every:3,name:'SINGULARITÉ'}],bombs:1,mystery:.18,malus:.05,heat:true} }
  ];

  /* 6 puzzles « Pureté » de la référence (mode arcade du 2048). */
  const PUZZLES = [
    { id:'p1', name:'ÉCHO', desc:'Aucune apparition. Atteins 64.', obj:{type:'reach',value:64,maxMoves:8}, par:8, layout:[[2,2,4,4],[8,8,16,16],[0,0,0,0],[0,0,0,0]], bonus:{}, hz:{noSpawn:true}, puzzle:true },
    { id:'p2', name:'SPIRALE', desc:'Atteins 128 en 10 coups.', obj:{type:'reach',value:128,maxMoves:10}, par:10, layout:[[4,4,8,8],[16,16,32,32],[0,0,0,0],[0,0,0,0]], bonus:{}, hz:{noSpawn:true}, puzzle:true },
    { id:'p3', name:'CARRÉ PARFAIT', desc:'Déclenche une Résonance.', obj:{type:'resonance',value:1,maxMoves:6}, par:6, layout:[[8,8,0,0],[8,0,0,0],[0,0,0,8],[0,0,0,0]], bonus:{}, hz:{noSpawn:true}, puzzle:true },
    { id:'p4', name:'NETTOYAGE', desc:'Réduis à 3 tuiles en 12 coups.', obj:{type:'clear',value:3,maxMoves:12}, par:12, layout:[[2,2,4,4],[8,8,16,16],[32,32,64,64],[0,0,0,0]], bonus:{}, hz:{noSpawn:true}, puzzle:true },
    { id:'p5', name:'MIROIR', desc:'Deux tuiles 64 en cases miroir.', obj:{type:'symmetry',value:64,cells:[[3,0],[3,3]],maxMoves:12}, par:12, layout:[[8,8,0,0],[16,16,0,0],[0,0,0,0],[0,0,0,0]], bonus:{}, hz:{noSpawn:true}, puzzle:true },
    { id:'p6', name:'SINGULIER', desc:'Atteins 512 en 14 coups.', obj:{type:'reach',value:512,maxMoves:14}, par:14, layout:[[16,16,32,32],[64,64,128,128],[0,0,0,0],[0,0,0,0]], bonus:{}, hz:{noSpawn:true}, puzzle:true }
  ];

  function defFromVariant(v) {
    v = v || {};
    if (v.ref) return v.ref;
    const hz = {};
    let walls = v.walls ? v.walls.slice() : [];
    if (v.locked) {   /* ancien format du scénario : indices plats de cases verrouillées */
      v.locked.forEach(function (idx) { walls.push([Math.floor(idx / 4), idx % 4]); });
    }
    if (walls.length) hz.walls = walls;
    if (v.bombs) hz.bombs = v.bombs;
    if (v.bosses) hz.bosses = v.bosses.slice();
    if (v.heat) hz.heat = true;
    hz.mystery = v.mystery != null ? v.mystery : (v.boss ? 0.14 : 0.1);
    hz.malus = v.malus != null ? v.malus : 0.02;
    return {
      id: 0, name: v.name || 'PROTOCOLE', par: v.par || 40, N: 4,
      layout: v.layout || [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],
      bonus: v.bonus || { spawn: 1, hammer: 1 },
      hz: hz,
      obj: { type: v.objType || 'reach', value: v.target || 256, maxMoves: v.maxMoves || 0 }
    };
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function colorFor(v) {
    if (v <= 4) return '#00e5ff';
    if (v <= 16) return '#ff2fd6';
    if (v <= 64) return '#ffb020';
    if (v <= 256) return '#ffe93d';
    if (v <= 1024) return '#37b6ff';
    return '#ffffff';
  }

  NX.games.g2048 = {
    powers: ['PURGE', 'PHASE', 'DOUBLE'],
    levels: LEVELS,
    puzzles: PUZZLES,
    lastResult: null,

    start(ctx, stage) {
      const fx = NX.fx, au = NX.audio;
      const addE = typeof ctx.addEnergy === 'function' ? ctx.addEnergy : function () {};
      const setScore = typeof ctx.setScore === 'function' ? ctx.setScore : null;
      const def = defFromVariant(ctx.variant);
      const G = {
        N: def.N || 4, grid: [], walls: [], portals: [], conveyor: null, tide: [], toroidal: false,
        bosses: [], bossCells: new Set(), tileId: 0, score: 0, moves: 0, merges: 0, streak: 0,
        combos: 0, resonances: 0, heat: 0, nova: 0, bonuses: {}, activeBonus: null, snapshot: null,
        busy: false, over: false, seq: 0, milestone: 0, sinceMystery: 0, sinceFlux: 0, usedBonus: 0,
        effects: { swarm: 0, entrave: { dir: -1, n: 0 }, silence: 0, famine: 0, surge: 0, calm: 0, eclipse: false, grace: false },
        pending: null, backlash: null, mods: null, phaseMs: 0, extraMove: 0, doubleQueued: false,
        noSpawn: false, heatOn: false, rotateEntrave: false, contract: def.contract || null, rng: Math.random
      };
      function defaultMods() { return { scoreMul: 1, fusePlus: 0, lockMinus: 0, cap: 3, telegraph: 1, fluxEvery: 10, noUndo: false }; }
      G.mods = defaultMods();

      /* ---------- DOM ---------- */
      const wrap = document.createElement('div'); wrap.className = 'n2-wrap';
      const chipsEl = document.createElement('div'); chipsEl.className = 'n2-chips';
      const boardWrap = document.createElement('div'); boardWrap.className = 'n2-boardwrap';
      const boardEl = document.createElement('div'); boardEl.className = 'n2-board';
      const cellsEl = document.createElement('div'); cellsEl.className = 'n2-cells';
      const tilesEl = document.createElement('div'); tilesEl.className = 'n2-tiles';
      const fxCv = document.createElement('canvas'); fxCv.className = 'n2-fx';
      const fctx = fxCv.getContext('2d');
      const bonusBar = document.createElement('div'); bonusBar.className = 'n2-bonus';
      const hintBar = document.createElement('div'); hintBar.className = 'n2-hint';
      const novaRow = document.createElement('div'); novaRow.className = 'n2-nova';
      novaRow.innerHTML = '<button type="button">NOVA</button><div class="bar"><i></i></div>';
      boardWrap.appendChild(boardEl); boardEl.appendChild(cellsEl); boardEl.appendChild(tilesEl); boardEl.appendChild(fxCv);
      wrap.appendChild(chipsEl); wrap.appendChild(boardWrap); wrap.appendChild(novaRow); wrap.appendChild(bonusBar); wrap.appendChild(hintBar);
      stage.appendChild(wrap);

      let cellEls = [];
      function buildCells() {
        cellsEl.innerHTML = ''; cellEls = [];
        cellsEl.style.gridTemplateColumns = 'repeat(' + G.N + ',1fr)';
        cellsEl.style.gridTemplateRows = 'repeat(' + G.N + ',1fr)';
        for (let i = 0; i < G.N * G.N; i++) {
          const c = document.createElement('div'); c.className = 'n2-cell'; cellsEl.appendChild(c); cellEls.push(c);
        }
      }

      /* ---------- métriques ---------- */
      const PAD = 10, GAP = 8;
      function metrics() { return { size: (tilesEl.getBoundingClientRect().width - GAP * (G.N - 1)) / G.N }; }
      function tpos(r, c) { const m = metrics(); return { x: c * (m.size + GAP), y: r * (m.size + GAP), size: m.size }; }
      function center(r, c) { const p = tpos(r, c); return { x: p.x + p.size / 2 + PAD, y: p.y + p.size / 2 + PAD }; }
      function client(r, c) {
        const rect = boardEl.getBoundingClientRect(), p = center(r, c);
        return [rect.left + p.x, rect.top + p.y];
      }

      /* ---------- annonces (file, vers le bandeau du moteur) ---------- */
      const bq = []; let bBusy = false;
      function announce(title, sub) { bq.push({ title: title, sub: sub }); if (bq.length > 3) bq.shift(); pump(); }
      function pump() {
        if (bBusy || !bq.length) return;
        bBusy = true; const b = bq.shift();
        try { ctx.phase(b.title ? b.title + ' · ' + b.sub : b.sub); } catch (e) { /* moteur absent */ }
        bT = setTimeout(function () { bBusy = false; pump(); }, 1300);
      }
      let bT = 0;

      /* ---------- effets locaux : anneaux, éclairs, secousse ---------- */
      const FXp = [], FXb = []; let fxRaf = 0, fxDpr = 1;
      function resizeFx() {
        const r = tilesEl.getBoundingClientRect();
        fxDpr = Math.min(window.devicePixelRatio || 1, 2);
        fxCv.width = Math.max(1, r.width * fxDpr); fxCv.height = Math.max(1, r.height * fxDpr);
        fctx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
      }
      function ring(x, y, c, maxR) {
        if (!fx.on) return;
        FXp.push({ ring: true, x: x, y: y, r: 5, maxR: maxR || 80, life: 1, decay: .04, color: c });
        startFxLoop();
      }
      function bolt(x1, y1, x2, y2, c) {
        if (!fx.on) return;
        FXb.push({ x1: x1, y1: y1, x2: x2, y2: y2, color: c, life: 1, decay: .085, age: 0 });
        startFxLoop();
      }
      function bpath(x1, y1, x2, y2, d, o) {
        if (d < 4) { o.push({ x: x2, y: y2 }); return o; }
        const mx = (x1 + x2) / 2 + (Math.random() - .5) * d, my = (y1 + y2) / 2 + (Math.random() - .5) * d;
        bpath(x1, y1, mx, my, d / 2, o); bpath(mx, my, x2, y2, d / 2, o); return o;
      }
      function fxLoop() {
        fctx.clearRect(0, 0, fxCv.width, fxCv.height);
        fctx.globalCompositeOperation = 'lighter';
        for (let i = FXp.length - 1; i >= 0; i--) {
          const p = FXp[i];
          if (p.ring) {
            p.r += (p.maxR - p.r) * .16; p.life -= p.decay;
            fctx.globalAlpha = Math.max(0, p.life); fctx.strokeStyle = p.color; fctx.lineWidth = 3 * p.life;
            fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); fctx.stroke();
          } else { FXp.splice(i, 1); }
          if (p.life <= 0) FXp.splice(i, 1);
        }
        for (let i = FXb.length - 1; i >= 0; i--) {
          const b = FXb[i]; b.life -= b.decay; b.age++;
          fctx.globalAlpha = Math.max(0, b.life); fctx.strokeStyle = b.color; fctx.lineWidth = 1.5 + b.life * 2;
          const pts = bpath(b.x1, b.y1, b.x2, b.y2, 28, [{ x: b.x1, y: b.y1 }]);
          fctx.beginPath(); fctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) fctx.lineTo(pts[k].x, pts[k].y);
          fctx.stroke();
          if (b.life <= 0) FXb.splice(i, 1);
        }
        fctx.globalAlpha = 1; fctx.globalCompositeOperation = 'source-over';
        if (FXp.length || FXb.length) fxRaf = requestAnimationFrame(fxLoop);
        else { fxRaf = 0; fctx.clearRect(0, 0, fxCv.width, fxCv.height); }
      }
      function startFxLoop() { if (!fxRaf) fxRaf = requestAnimationFrame(fxLoop); }
      function shake(big) {
        if (!fx.on) return;
        boardWrap.classList.remove('n2-shake', 'n2-bigshake'); void boardWrap.offsetWidth;
        boardWrap.classList.add(big ? 'n2-bigshake' : 'n2-shake');
        setTimeout(function () { boardWrap.classList.remove('n2-shake', 'n2-bigshake'); }, 520);
      }
      function floatText(pos, t, c) {
        const el = document.createElement('div'); el.className = 'n2-float';
        el.textContent = t; el.style.left = (pos.x - 14) + 'px'; el.style.top = (pos.y - 10) + 'px'; el.style.color = c;
        tilesEl.appendChild(el); setTimeout(function () { el.remove(); }, 900);
      }
      function burstAt(r, c, color, n) { const p = client(r, c); fx.burst(p[0], p[1], color, n); ring(center(r, c).x, center(r, c).y, color); }
      function vib(p) { fx.vibrate(p); }
      function sfx(name) { try { au.play(name); } catch (e) { /* audio non initialisé */ } }

      /* ---------- tuiles ---------- */
      function blocked(r, c) { return (G.walls[r] && G.walls[r][c] > 0) || G.bossCells.has(r * G.N + c); }
      function portalPair(r, c) {
        for (const pr of G.portals) {
          if (pr[0][0] === r && pr[0][1] === c) return pr[1];
          if (pr[1][0] === r && pr[1][1] === c) return pr[0];
        }
        return null;
      }
      function phaseActive() { return G.phaseMs > 0; }
      function each(fn) { for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) if (G.grid[r][c]) fn(G.grid[r][c], r, c); }
      function maxTile() { let m = 0; each(function (t) { if (t.kind !== 'mystery') m = Math.max(m, t.value); }); return m; }
      function tileCount() { let n = 0; each(function () { n++; }); return n; }
      function empties() {
        const e = [];
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) if (!G.grid[r][c] && !blocked(r, c)) e.push([r, c]);
        return e;
      }
      function pick(a) { return a[Math.floor(G.rng() * a.length)]; }
      function pairOK(a, b) {
        if (!a || !b || a.lock > 0 || b.lock > 0) return false;
        if (a.kind === 'mystery' || b.kind === 'mystery') return true;
        return a.value === b.value;
      }
      function odds() { return clamp(58 + G.streak * 6, 58, 90); }

      function setVis(t) {
        const p = tpos(t.r, t.c), el = t.el, label = t.kind === 'mystery' ? '?' : String(t.value), d = label.length;
        el.style.width = p.size + 'px'; el.style.height = p.size + 'px';
        el.style.fontSize = (p.size * (d <= 2 ? .42 : d === 3 ? .34 : d === 4 ? .28 : .23)) + 'px';
        const tr = 'translate(' + p.x + 'px,' + p.y + 'px)';
        el.style.transform = tr;
        const col = t.kind === 'mystery' ? '#8f5bff' : t.kind === 'bomb' ? '#ff5a3d' : colorFor(t.value);
        el.style.background = col; el.style.boxShadow = '0 0 14px ' + col;
        el.classList.toggle('urgent', t.kind === 'bomb' && t.fuse <= 2);
        let h = '<span>' + label + '</span>';
        if (t.kind === 'bomb') h += '<div class="n2-badge"><span>⏱' + t.fuse + '</span></div>';
        if (t.kind === 'mystery') h += '<div class="n2-badge"><span>' + odds() + '%</span></div>';
        if (t.lock > 0) h += '<div class="n2-badge"><span>🔒' + t.lock + '</span></div>';
        el.innerHTML = h;
      }
      function addTile(r, c, v, isNew, kind, lock, fuse) {
        const t = { id: ++G.tileId, value: v, r: r, c: c, kind: kind || 'normal', lock: lock || 0, fuse: fuse || 0, merged: false };
        const el = document.createElement('div'); el.className = 'n2-tile' + (isNew ? ' new' : '');
        t.el = el; tilesEl.appendChild(el); setVis(t);
        if (isNew) setTimeout(function () { el.classList.remove('new'); }, 240);
        G.grid[r][c] = t; return t;
      }
      function rmTile(t) { if (t.el && t.el.parentNode) t.el.parentNode.removeChild(t.el); }
      function popAnim(t) {
        t.el.classList.remove('merged'); void t.el.offsetWidth; t.el.classList.add('merged');
        setTimeout(function () { t.el.classList.remove('merged'); }, 320);
      }
      function updateCells() {
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) {
          const el = cellEls[r * G.N + c]; el.className = 'n2-cell';
          if (G.walls[r][c] > 0) el.classList.add('wall');
          if (portalPair(r, c)) el.classList.add('portal');
          if (G.conveyor && G.conveyor.idx === r) el.classList.add('conv');
        }
      }
      function renderBosses() {
        tilesEl.querySelectorAll('.n2-boss').forEach(function (e) { e.remove(); });
        const m = metrics();
        G.bosses.forEach(function (b) {
          if (b.hp <= 0) return;
          const el = document.createElement('div'); el.className = 'n2-boss'; b.el = el;
          el.style.left = (b.c * (m.size + GAP)) + 'px'; el.style.top = (b.r * (m.size + GAP)) + 'px';
          el.style.width = (m.size * 2 + GAP) + 'px'; el.style.height = (m.size * 2 + GAP) + 'px';
          let hp = '';
          for (let i = 0; i < b.maxHp; i++) hp += '<i class="' + (i < b.hp ? '' : 'off') + '"></i>';
          el.innerHTML = '<span>' + b.name + '</span><span class="bhp">' + hp + '</span>';
          tilesEl.appendChild(el);
        });
      }
      function rebuildBossCells() {
        G.bossCells.clear();
        G.bosses.forEach(function (b) {
          if (b.hp <= 0) return;
          for (let r = b.r; r < b.r + 2; r++) for (let c = b.c; c < b.c + 2; c++) G.bossCells.add(r * G.N + c);
        });
      }
      function layoutAll() { each(setVis); updateCells(); renderBosses(); }

      /* ---------- accessibilité des coups ---------- */
      function movesAvailable() {
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) if (!blocked(r, c) && !G.grid[r][c]) return true;
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) {
          const t = G.grid[r][c]; if (!t) continue;
          const dr = (r + 1) % G.N, dc = (c + 1) % G.N;
          if ((G.toroidal || r < G.N - 1) && !blocked(dr, c) && pairOK(t, G.grid[dr][c])) return true;
          if ((G.toroidal || c < G.N - 1) && !blocked(r, dc) && pairOK(t, G.grid[r][dc])) return true;
        }
        return false;
      }

      /* ---------- HUD ---------- */
      function objMeta(o) {
        if (o.type === 'reach') return 'Atteindre la tuile ' + o.value;
        if (o.type === 'score') return 'Marquer ' + o.value + ' points';
        if (o.type === 'merges') return 'Réaliser ' + o.value + ' fusions';
        if (o.type === 'resonance') return 'Déclencher ' + o.value + ' Résonance';
        if (o.type === 'boss') return 'Détruire tous les boss';
        if (o.type === 'clear') return 'Finir avec ≤ ' + o.value + ' tuiles';
        if (o.type === 'symmetry') return 'Deux tuiles ' + o.value + ' en miroir';
        return 'Enchaîner ' + o.value + ' séries';
      }
      function objCur(o) {
        if (o.type === 'reach') return maxTile();
        if (o.type === 'score') return Math.floor(G.score);
        if (o.type === 'merges') return G.merges;
        if (o.type === 'resonance') return G.resonances;
        if (o.type === 'combos') return G.combos;
        if (o.type === 'clear') return tileCount();
        if (o.type === 'symmetry') return o.cells.filter(function (cc) { return G.grid[cc[0]] && G.grid[cc[0]][cc[1]] && G.grid[cc[0]][cc[1]].value === o.value; }).length;
        if (o.type === 'boss') return G.bosses.filter(function (b) { return b.hp <= 0; }).length;
        return 0;
      }
      function rates() {
        const hz = def.hz || {};
        return { mystery: hz.mystery || 0, malus: hz.malus || 0 };
      }
      function updateHUD() {
        const o = def.obj;
        let cur = objCur(o), tgt = o.type === 'symmetry' ? 2 : (o.type === 'boss' ? Math.max(1, G.bosses.length) : (o.value || 1));
        if (o.type === 'clear') { cur = Math.max(0, 2 * o.value - tileCount()); tgt = 2 * o.value; }
        let label = objMeta(o) + ' · ' + Math.floor(G.score) + ' pts';
        if (o.maxMoves) label += ' · ' + Math.max(0, o.maxMoves - G.moves) + ' coups';
        ctx.goal(cur, tgt, label);
        const nr = novaRow;
        nr.style.display = (def.hz && def.hz.bosses) ? 'flex' : 'none';
        nr.querySelector('.bar i').style.width = clamp(G.nova, 0, 100) + '%';
        const nb = nr.querySelector('button');
        nb.disabled = G.nova < 100 || G.busy || G.over;
        nb.classList.toggle('ready', G.nova >= 100 && !G.over);
        renderChips(); renderBonuses();
        const cells = G.N * G.N - G.walls.flat().filter(function (v) { return v > 0; }).length - G.bossCells.size;
        const danger = cells > 0 && tileCount() / cells >= .78 && !G.over;
        if (danger) sfx('tick');
      }
      function renderChips() {
        const box = chipsEl; box.innerHTML = '';
        function add(l, c) { const e = document.createElement('span'); e.className = 'n2-chip'; e.style.setProperty('--bc', c); e.textContent = l; box.appendChild(e); }
        if (G.streak >= 2) add('SÉRIE ×' + (1 + .25 * Math.min(4, Math.max(0, G.streak - 1))).toFixed(2).replace(/\.?0+$/, ''), '#ffd75e');
        if (G.pending) add(MALUS[G.pending.type].name.toUpperCase() + ' DANS ' + G.pending.in, '#ff3b5c');
        if (G.backlash) add('CONTRECOUP ' + G.backlash.in, '#ffd75e');
        if (G.effects.swarm > 0 && G.effects.swarm < 9999) add('ESSAIM ' + G.effects.swarm, '#ff3b5c');
        if (G.effects.entrave.n > 0 && G.effects.entrave.n < 9999) add(['HAUT', 'DROITE', 'BAS', 'GAUCHE'][G.effects.entrave.dir] + ' ' + G.effects.entrave.n, '#ff2fd6');
        if (G.rotateEntrave) add(['HAUT', 'DROITE', 'BAS', 'GAUCHE'][G.effects.entrave.dir] + ' INTERDIT', '#ff2fd6');
        if (G.effects.silence > 0) add(G.effects.silence > 999 ? 'SILENCE' : 'SILENCE ' + G.effects.silence, '#8fa3c8');
        if (G.effects.famine > 0) add('FAMINE ' + G.effects.famine, '#ff8a3d');
        if (G.effects.surge > 0) add('SURGE ' + G.effects.surge, '#00e5ff');
        if (G.effects.calm > 0) add('CALME ' + G.effects.calm, '#7fffd4');
        if (G.effects.eclipse) add('ÉCLIPSE', '#8f5bff');
        if (G.effects.grace) add('GRÂCE', '#ffd75e');
        if (phaseActive()) add('PHASE', '#bd72ff');
        if (G.extraMove > 0) add('DOUBLE COUP', '#9dff00');
        let locks = 0, bombs = 0, my = 0;
        each(function (t) { if (t.lock > 0) locks++; if (t.kind === 'bomb') bombs++; if (t.kind === 'mystery') my++; });
        if (locks) add('VERROU ×' + locks, '#7f9cff');
        if (bombs) add('BOMBE ×' + bombs, '#ff5a3d');
        if (my) add('MYSTÈRE ×' + my, '#8f5bff');
        G.bosses.forEach(function (b) { if (b.hp > 0) add(b.name + ' ' + b.hp + 'PV', '#ff3b5c'); });
        if (G.contract) add(G.contract.desc, '#7fffd4');
      }

      /* ---------- bonus internes (référence) ---------- */
      function renderBonuses() {
        bonusBar.innerHTML = '';
        const silenced = G.effects.silence > 0;
        BORDER.forEach(function (k, i) {
          const b = BONUSES[k], n = G.bonuses[k] || 0;
          const e = document.createElement('button');
          e.type = 'button';
          e.className = (G.activeBonus === k ? 'active' : '') + (n <= 0 ? ' empty' : '') + (silenced ? ' silenced' : '');
          e.style.setProperty('--bc', b.color);
          e.setAttribute('aria-label', b.name + ' : ' + b.desc);
          e.innerHTML = '<b>' + b.icon + '</b><span>' + b.name + '</span>' + (n > 0 ? '<span class="cnt">' + n + '</span>' : '') + '<span class="cnt" style="top:auto;bottom:-6px;background:rgba(255,255,255,.15);color:#eaf6ff">' + (i + 1) + '</span>';
          e.dataset.key = k;
          e.addEventListener('click', function () { activate(k); });
          bonusBar.appendChild(e);
        });
      }
      function showHint(k) {
        const b = BONUSES[k];
        hintBar.textContent = b.target === 'empty' ? 'Choisis une case vide' : 'Choisis une tuile';
        hintBar.classList.add('show');
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) {
          const t = G.grid[r][c];
          if (b.target === 'empty') cellEls[r * G.N + c].classList.toggle('hint', !t && !blocked(r, c));
          else if (t) t.el.classList.add('active');
        }
      }
      function hideHint() {
        hintBar.classList.remove('show');
        cellEls.forEach(function (c) { c.classList.remove('hint'); });
        tilesEl.querySelectorAll('.n2-tile.active').forEach(function (t) { t.classList.remove('active'); });
      }
      function cancelTarget() { G.activeBonus = null; hideHint(); renderBonuses(); }
      function consume(k) { G.bonuses[k]--; G.usedBonus++; G.activeBonus = null; hideHint(); renderBonuses(); }
      function activate(k) {
        if (G.busy || G.over) return;
        if (G.effects.silence > 0 || (k === 'undo' && G.mods.noUndo) || (k === 'undo' && !setScore)) { sfx('deny'); if (k === 'undo' && !setScore) announce('RETOUR', 'indisponible dans ce mode'); return; }
        if ((G.bonuses[k] || 0) <= 0) { sfx('deny'); return; }
        sfx('click');
        if (k === 'shuffle') { doShuffle(); consume('shuffle'); after(); return; }
        if (k === 'undo') { doUndo(); return; }
        if (k === 'purge') { doPurification(); consume('purge'); after(); return; }
        if (G.activeBonus === k) { cancelTarget(); return; }
        G.activeBonus = k; hideHint(); showHint(k); renderBonuses();
      }
      function doShuffle() {
        const list = []; each(function (t) { list.push(t); });
        const vals = list.map(function (t) { return t.value; });
        for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(G.rng() * (i + 1)); const tmp = vals[i]; vals[i] = vals[j]; vals[j] = tmp; }
        list.forEach(function (t, i) { t.value = vals[i]; setVis(t); popAnim(t); });
        const r = boardWrap.getBoundingClientRect();
        fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#ff2fd6', 36);
        ring(r.width / 2, r.height / 2, '#ff2fd6', 120);
        sfx('power'); vib([20, 30, 20]); shake(false);
        announce('BRASSAGE', 'Plateau redistribué');
      }
      function doPurification() {
        let n = 0;
        each(function (t) {
          if (t.lock > 0) { t.lock = 0; n++; }
          if (t.kind === 'bomb') { t.kind = 'normal'; t.fuse = 0; n++; }
          setVis(t);
        });
        if (G.effects.swarm < 9999) G.effects.swarm = 0;
        if (G.effects.entrave.n < 9999) G.effects.entrave = { dir: -1, n: 0 };
        if (G.effects.silence < 9999) G.effects.silence = 0;
        G.effects.famine = 0; G.pending = null; G.backlash = null;
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) if (G.walls[r][c] > 0 && G.walls[r][c] < 9999) { G.walls[r][c] = 0; n++; }
        updateCells();
        const r = boardWrap.getBoundingClientRect();
        fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#7fffd4', 44);
        ring(r.width / 2, r.height / 2, '#7fffd4', 150);
        sfx('power'); vib([25, 35, 25]);
        announce('PURIFICATION', n ? n + ' menace(s) dissipée(s)' : 'Rien à dissiper');
      }
      function snapshot() {
        return {
          cells: G.grid.map(function (row) { return row.map(function (t) { return t ? { v: t.value, k: t.kind, l: t.lock, f: t.fuse } : null; }); }),
          walls: G.walls.map(function (r) { return r.slice(); }),
          score: G.score, moves: G.moves, merges: G.merges, streak: G.streak, combos: G.combos, res: G.resonances,
          heat: G.heat, nova: G.nova,
          effects: JSON.parse(JSON.stringify(G.effects)),
          pending: G.pending ? Object.assign({}, G.pending) : null,
          backlash: G.backlash ? Object.assign({}, G.backlash) : null,
          bonuses: Object.assign({}, G.bonuses),
          bosses: G.bosses.map(function (b) { return { hp: b.hp, tick: b.tick }; }),
          usedBonus: G.usedBonus
        };
      }
      function doUndo() {
        if (!G.snapshot || G.busy || !setScore) { sfx('deny'); return; }
        if ((G.bonuses.undo || 0) <= 0) { sfx('deny'); return; }
        const left = G.bonuses.undo - 1, s = G.snapshot;
        G.seq++;
        G.score = s.score; G.moves = s.moves; G.merges = s.merges; G.streak = s.streak; G.combos = s.combos;
        G.resonances = s.res; G.heat = s.heat; G.nova = s.nova;
        G.effects = JSON.parse(JSON.stringify(s.effects)); G.pending = s.pending; G.backlash = s.backlash;
        G.usedBonus = s.usedBonus;
        G.walls = s.walls.map(function (r) { return r.slice(); });
        G.bonuses = Object.assign({}, s.bonuses); G.bonuses.undo = left;
        s.bosses.forEach(function (b, i) { if (G.bosses[i]) { G.bosses[i].hp = b.hp; G.bosses[i].tick = b.tick; } });
        rebuildBossCells();
        G.grid = []; for (let r = 0; r < G.N; r++) G.grid.push(new Array(G.N).fill(null));
        tilesEl.innerHTML = '';
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) if (s.cells[r][c]) { const d = s.cells[r][c]; addTile(r, c, d.v, false, d.k, d.l, d.f); }
        G.snapshot = null; G.over = false; G.busy = false; G.activeBonus = null;
        hideHint(); renderBosses(); renderBonuses(); setScore(G.score);
        const r = boardWrap.getBoundingClientRect();
        fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#9dff00', 30);
        ring(r.width / 2, r.height / 2, '#9dff00', 110);
        sfx('power'); vib([15, 25, 15]);
        announce('RETOUR', 'Dernier coup annulé');
        updateHUD();
      }
      function grantBonus(silent) {
        const w = [['spawn', 26], ['hammer', 20], ['undo', 16], ['shuffle', 13], ['upgrade', 13], ['purge', 12]];
        const avail = w.filter(function (kv) { return (G.bonuses[kv[0]] || 0) < G.mods.cap && !(kv[0] === 'undo' && (G.mods.noUndo || !setScore)); });
        if (!avail.length) { G.score += 250; return; }
        const tot = avail.reduce(function (a, kv) { return a + kv[1]; }, 0);
        let roll = G.rng() * tot, pk = avail[0][0];
        for (const kv of avail) { roll -= kv[1]; if (roll <= 0) { pk = kv[0]; break; } }
        G.bonuses[pk] = (G.bonuses[pk] || 0) + 1;
        if (!silent) announce('BONUS OBTENU', BONUSES[pk].name);
        sfx('eat'); vib([15, 20, 30]); renderBonuses();
        const btn = bonusBar.querySelector('[data-key="' + pk + '"]');
        if (btn) { btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); }
      }

      /* ---------- interactions plateau ---------- */
      function tap(cx, cy) {
        if (G.busy || G.over) return;
        const rect = tilesEl.getBoundingClientRect(), m = metrics(), step = m.size + GAP;
        const c = Math.floor((cx - rect.left) / step), r = Math.floor((cy - rect.top) / step);
        if (r < 0 || r >= G.N || c < 0 || c >= G.N) return;
        const t = G.grid[r][c], pos = center(r, c);
        /* pouvoir armé : PURGE narrative (mécanique Marteau) */
        if (armedPower === 'PURGE') {
          if (!t) { sfx('deny'); return; }
          if (!ctx.spend('PURGE')) { armedPower = null; return; }
          rmTile(t); G.grid[r][c] = null; armedPower = null;
          const p = client(r, c);
          fx.burst(p[0], p[1], '#ffe36b', 32); ring(pos.x, pos.y, '#ffe36b');
          for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2; bolt(pos.x, pos.y, pos.x + Math.cos(a) * 65, pos.y + Math.sin(a) * 65, '#ffe36b'); }
          sfx('power'); vib([30, 20, 40]); shake(false);
          announce('PURGE', 'Tuile détruite');
          after(); return;
        }
        if (!G.activeBonus) { if (t && t.kind === 'mystery') reveal(t); return; }
        const k = G.activeBonus;
        if (k === 'spawn') {
          if (t || blocked(r, c)) { sfx('deny'); shake(false); return; }
          addTile(r, c, 8, true); consume('spawn');
          const p = client(r, c);
          fx.burst(p[0], p[1], '#00e5ff', 26); ring(pos.x, pos.y, '#00e5ff');
          for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2; bolt(pos.x, pos.y, pos.x + Math.cos(a) * 60, pos.y + Math.sin(a) * 60, '#00e5ff'); }
          sfx('power'); vib([20, 25, 20]); announce('INVOCATION', 'Tuile 8 créée'); after();
        } else if (k === 'hammer') {
          if (!t) { sfx('deny'); return; }
          rmTile(t); G.grid[r][c] = null; consume('hammer');
          const p = client(r, c);
          fx.burst(p[0], p[1], '#ff3b5c', 32); ring(pos.x, pos.y, '#ff3b5c');
          for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2; bolt(pos.x, pos.y, pos.x + Math.cos(a) * 65, pos.y + Math.sin(a) * 65, '#ff3b5c'); }
          sfx('power'); vib([30, 20, 40]); shake(false); after();
        } else if (k === 'upgrade') {
          if (!t) { sfx('deny'); return; }
          if (t.kind === 'mystery') { reveal(t); consume('upgrade'); after(); return; }
          t.value *= 2; setVis(t); popAnim(t); consume('upgrade');
          const p = client(r, c);
          fx.burst(p[0], p[1], '#ffb020', 30); ring(pos.x, pos.y, '#ffb020');
          for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2; bolt(pos.x, pos.y, pos.x + Math.cos(a) * 60, pos.y + Math.sin(a) * 60, '#ffb020'); }
          sfx('merge'); vib([20, 30, 20]); after();
        }
      }

      /* ---------- malus / FLUX ---------- */
      function spawnBomb(silent) {
        const e = empties(); if (!e.length) return false;
        const rc = pick(e);
        const fuse = Math.max(3, 6 + G.mods.fusePlus);
        addTile(rc[0], rc[1], 2, !silent, 'bomb', 0, fuse);
        if (!silent) { burstAt(rc[0], rc[1], '#ff5a3d', 24); sfx('deny'); }
        return true;
      }
      function activeMalusCount() {
        let n = 0;
        if (G.effects.swarm > 0 && G.effects.swarm < 9999) n++;
        if (G.effects.entrave.n > 0 && G.effects.entrave.n < 9999) n++;
        if (G.effects.silence > 0 && G.effects.silence < 9999) n++;
        if (G.effects.famine > 0) n++;
        let locks = 0, bombs = 0;
        each(function (t) { if (t.lock > 0) locks++; if (t.kind === 'bomb') bombs++; });
        if (locks) n++; if (bombs) n++;
        let tw = 0; G.walls.flat().forEach(function (v) { if (v > 0 && v < 9999) tw++; });
        if (tw) n++;
        return n;
      }
      function canMalus() {
        if (G.effects.grace) { G.effects.grace = false; announce('GRÂCE', 'Anomalie annulée'); return false; }
        if (activeMalusCount() >= 2) return false;
        const cells = G.N * G.N - G.walls.flat().filter(function (v) { return v > 0; }).length - G.bossCells.size;
        const anyBonus = BORDER.some(function (k) { return (G.bonuses[k] || 0) > 0; });
        if (cells > 0 && tileCount() / cells > .85 && !anyBonus) return false;
        return true;
      }
      function queueMalus(type, delay) {
        if (!canMalus()) return;
        G.pending = { type: type, in: delay || G.mods.telegraph };
        announce('ANOMALIE DANS ' + G.pending.in, MALUS[type].name + ' — ' + MALUS[type].desc);
        sfx('deny'); updateHUD();
      }
      function applyMalus(type) {
        if (!canMalus()) return;
        const m = MALUS[type]; let detail = m.desc;
        if (type === 'verrou') {
          const list = []; each(function (t) { if (t.kind === 'normal' && t.lock <= 0) list.push(t); });
          if (!list.length) { applyMalus('taxe'); return; }
          const picks = [];
          while (picks.length < Math.min(2, list.length)) { const t = pick(list); if (!picks.includes(t)) picks.push(t); }
          picks.forEach(function (t) {
            t.lock = Math.max(1, 4 - G.mods.lockMinus); setVis(t); burstAt(t.r, t.c, '#7f9cff', 16);
          });
          detail = picks.length + ' tuile(s) gelée(s)'; sfx('deny');
        } else if (type === 'rouille') {
          let hi = null;
          each(function (t) { if (t.kind === 'normal' && (!hi || t.value > hi.value)) hi = t; });
          if (!hi || hi.value <= 2) { applyMalus('taxe'); return; }
          const old = hi.value; hi.value = Math.max(2, hi.value / 2); setVis(hi);
          burstAt(hi.r, hi.c, '#ff8a3d', 26); floatText(center(hi.r, hi.c), old + ' → ' + hi.value, '#ff8a3d');
          detail = old + ' devient ' + hi.value;
        } else if (type === 'essaim') { G.effects.swarm = 3; detail = '2 tuiles par coup · 3 coups'; }
        else if (type === 'taxe') {
          const loss = Math.floor(G.score * .2);
          G.score = Math.max(0, G.score - loss);
          if (setScore) setScore(G.score);
          addE(-30);
          floatText({ x: boardWrap.getBoundingClientRect().width / 2, y: boardWrap.getBoundingClientRect().height / 2 }, '−' + loss, '#ffd75e');
          detail = '−' + loss + ' points · −30 énergie';
        } else if (type === 'entrave') {
          const d = Math.floor(G.rng() * 4);
          G.effects.entrave = { dir: d, n: 3 };
          detail = ['HAUT', 'DROITE', 'BAS', 'GAUCHE'][d] + ' interdit · 3 coups';
        } else if (type === 'bombe') {
          if (!spawnBomb(false)) { applyMalus('essaim'); return; }
          detail = 'Fusionne-la avant la fin de la mèche';
        } else if (type === 'mur') {
          const e = empties(); if (!e.length) { applyMalus('taxe'); return; }
          const rc = pick(e); G.walls[rc[0]][rc[1]] = 8; updateCells();
          burstAt(rc[0], rc[1], '#8f5bff', 22);
          detail = 'Case condamnée · 8 coups';
        } else if (type === 'silence') { G.effects.silence = 3; detail = 'Pouvoirs désactivés · 3 coups'; }
        else if (type === 'famine') { G.effects.famine = 4; detail = 'Énergie ÷2 · 4 coups'; }
        announce(m.name.toUpperCase(), detail);
        sfx('deny'); vib([40, 30, 60]); shake(type === 'bombe' || type === 'rouille');
        updateHUD();
      }
      function triggerFlux() {
        const f = pick(FLUX);
        if (f.k === 'surge') G.effects.surge = 3;
        else if (f.k === 'eclipse') G.effects.eclipse = true;
        else if (f.k === 'calm') G.effects.calm = 2;
        else G.effects.grace = true;
        announce('FLUX · ' + f.name, f.desc);
        sfx('eat'); vib([15, 25, 15]);
        const r = boardWrap.getBoundingClientRect();
        ring(r.width / 2, r.height / 2, f.color, 160);
        fx.burst(r.left + r.width / 2, r.top + r.height / 2, f.color, 26);
        updateHUD();
      }

      /* ---------- mystère / Résonance / boss ---------- */
      function spawnMystery() {
        const e = empties(); if (!e.length) return false;
        const rc = pick(e);
        addTile(rc[0], rc[1], G.rng() < .75 ? 2 : 4, true, 'mystery');
        burstAt(rc[0], rc[1], '#8f5bff', 22);
        const p = center(rc[0], rc[1]);
        for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2; bolt(p.x, p.y, p.x + Math.cos(a) * 55, p.y + Math.sin(a) * 55, '#8f5bff'); }
        sfx('click'); G.sinceMystery = 0;
        announce('TUILE MYSTÈRE', odds() + '% de cadeau · touche-la');
        return true;
      }
      function reveal(t) {
        const p = center(t.r, t.c);
        t.kind = 'normal'; t.lock = 0; setVis(t);
        t.el.classList.remove('reveal'); void t.el.offsetWidth; t.el.classList.add('reveal');
        setTimeout(function () { t.el.classList.remove('reveal'); }, 520);
        const cp = client(t.r, t.c);
        fx.burst(cp[0], cp[1], '#ffffff', 30); ring(p.x, p.y, '#ffffff', 110);
        let good = G.rng() * 100 < odds();
        if (G.effects.eclipse) { good = true; G.effects.eclipse = false; }
        if (good) { sfx('eat'); vib([20, 30, 40]); grantBonus(true); announce('MYSTÈRE · CADEAU', 'Un pouvoir rejoint ton inventaire'); }
        else {
          sfx('deny'); vib([60, 40, 80]); announce('MYSTÈRE · PIÈGE', 'Anomalie immédiate');
          const seq = G.seq;
          setTimeout(function () { if (seq === G.seq && !G.over) applyMalus(pick(MKEYS)); }, 380);
        }
        updateHUD();
      }
      function findSquare() {
        for (let r = 0; r < G.N - 1; r++) for (let c = 0; c < G.N - 1; c++) {
          const a = G.grid[r][c], b = G.grid[r][c + 1], d = G.grid[r + 1][c], e = G.grid[r + 1][c + 1];
          if (a && b && d && e && [a, b, d, e].every(function (t) { return t.kind === 'normal' && t.lock <= 0; }) && a.value === b.value && a.value === d.value && a.value === e.value) {
            return { r: r, c: c, v: a.value, tiles: [a, b, d, e] };
          }
        }
        return null;
      }
      function bossAdjacent(sq) {
        const cells = [[sq.r, sq.c], [sq.r, sq.c + 1], [sq.r + 1, sq.c], [sq.r + 1, sq.c + 1]];
        const hit = [];
        G.bosses.forEach(function (b) {
          if (b.hp <= 0) return;
          let adj = false;
          for (let r = b.r; r < b.r + 2; r++) for (let c = b.c; c < b.c + 2; c++) {
            cells.forEach(function (cc) { if (Math.abs(cc[0] - r) + Math.abs(cc[1] - c) === 1) adj = true; });
          }
          if (adj) hit.push(b);
        });
        return hit;
      }
      function damageBoss(b, n) {
        b.hp = Math.max(0, b.hp - n); sfx('boss'); shake(true);
        if (b.el) { b.el.classList.remove('hit'); void b.el.offsetWidth; b.el.classList.add('hit'); }
        const p = center(b.r, b.c), cp = client(b.r, b.c);
        fx.burst(cp[0], cp[1], '#ff3b5c', 36); ring(p.x, p.y, '#ff3b5c', 150);
        for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2; bolt(p.x, p.y, p.x + Math.cos(a) * 110, p.y + Math.sin(a) * 110, '#ff3b5c'); }
        if (b.hp <= 0) {
          G.score += 600 * b.maxHp; if (setScore) setScore(G.score);
          addE(50); sfx('win'); vib([80, 60, 120]);
          announce(b.name + ' VAINCU', '+' + (600 * b.maxHp) + ' points · +50 énergie');
          for (let i = 0; i < 50; i++) {
            fx.burst(cp[0] + (Math.random() - .5) * 140, cp[1] + (Math.random() - .5) * 140, ['#ff3b5c', '#ffd75e', '#00e5ff'][i % 3], 3);
          }
          rebuildBossCells(); renderBosses(); updateCells();
        } else announce('IMPACT', b.name + ' · ' + b.hp + ' PV restants');
        renderBosses(); updateHUD();
      }
      function triggerResonance(sq) {
        const v = sq.v, tiles = sq.tiles, nv = v * 4;
        const cs = tiles.map(function (t) { return center(t.r, t.c); });
        const tg = center(sq.r, sq.c);
        tiles.forEach(function (t) { rmTile(t); G.grid[t.r][t.c] = null; });
        const nt = addTile(sq.r, sq.c, nv, true);
        popAnim(nt);
        const tc = client(sq.r, sq.c);
        cs.forEach(function (p) {
          for (let i = 0; i < 3; i++) bolt(p.x, p.y, tg.x, tg.y, colorFor(nv));
          fx.burst(tc[0], tc[1], colorFor(v), 14);
        });
        fx.burst(tc[0], tc[1], '#ffffff', 46);
        ring(tg.x, tg.y, colorFor(nv), 170); ring(tg.x, tg.y, '#ffffff', 120);
        const gain = Math.round(nv * 2 * G.mods.scoreMul);
        G.score += gain; if (setScore) setScore(G.score);
        G.resonances++;
        addE(Math.round(40 * (G.effects.famine > 0 ? .5 : 1)));
        G.nova = Math.min(100, G.nova + 34);
        floatText(tg, '+' + gain, '#ffd75e'); shake(true); sfx('power'); vib([50, 40, 90]);
        announce('RÉSONANCE ×4', v + ' ×4 → ' + nv);
        bossAdjacent(sq).forEach(function (b) { damageBoss(b, 1); });
        if (!G.mods.noBacklash) G.backlash = { type: pick(['verrou', 'essaim', 'bombe', 'taxe', 'entrave']), in: 2 };
        updateHUD();
      }
      function bossPulse() {
        G.bosses.forEach(function (b) {
          if (b.hp <= 0) return;
          b.tick++;
          if (b.tick >= b.every) {
            b.tick = 0;
            const list = [];
            each(function (t) { if (t.kind === 'normal' && t.lock <= 0) list.push(t); });
            if (list.length) {
              const t = pick(list);
              t.lock = Math.max(1, 3 - G.mods.lockMinus); setVis(t); burstAt(t.r, t.c, '#7f9cff', 18);
            }
            if (b.el) { b.el.classList.remove('pulse'); void b.el.offsetWidth; b.el.classList.add('pulse'); }
            sfx('boss'); shake(false); vib([30, 20, 40]);
            announce(b.name + ' PULSE', 'Une tuile est verrouillée');
          }
        });
      }
      function fireNova() {
        if (G.nova < 100 || G.busy || G.over) return;
        G.nova = 0;
        const thresh = Math.max(16, maxTile() / 8);
        let gained = 0, n = 0;
        const list = [];
        each(function (t) { if (t.kind === 'normal' && t.value < thresh) list.push(t); });
        list.forEach(function (t) {
          gained += t.value * 2; n++;
          const cp = client(t.r, t.c);
          fx.burst(cp[0], cp[1], '#ffd75e', 14);
          rmTile(t); G.grid[t.r][t.c] = null;
        });
        G.score += Math.round(gained * G.mods.scoreMul); if (setScore) setScore(G.score);
        addE(10);
        const r = boardWrap.getBoundingClientRect();
        ring(r.width / 2, r.height / 2, '#ffd75e', 220);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bolt(r.width / 2, r.height / 2, r.width / 2 + Math.cos(a) * 200, r.height / 2 + Math.sin(a) * 200, '#ffd75e'); }
        floatText({ x: r.width / 2, y: r.height / 2 }, '+' + Math.round(gained * G.mods.scoreMul), '#ffd75e');
        shake(true); sfx('win'); vib([60, 50, 100]);
        announce('NOVA', n + ' tuiles converties');
        updateHUD(); checkEnd();
      }

      /* ---------- ticks ---------- */
      function tickLocks() { each(function (t) { if (t.lock > 0) { t.lock--; setVis(t); } }); }
      function tickBombs() {
        const boom = [];
        each(function (t) {
          if (t.kind === 'bomb') { t.fuse--; if (t.fuse <= 0) boom.push(t); else { setVis(t); if (t.fuse <= 3) sfx('tick'); } }
        });
        boom.forEach(explode);
      }
      function explode(t) {
        const p = center(t.r, t.c), cp = client(t.r, t.c);
        rmTile(t); G.grid[t.r][t.c] = null;
        let locked = 0;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
          const r = t.r + d[0], c = t.c + d[1];
          if (r < 0 || r >= G.N || c < 0 || c >= G.N) return;
          const n = G.grid[r][c];
          if (n) { n.lock = 3; setVis(n); locked++; burstAt(r, c, '#7f9cff', 12); }
        });
        G.score = Math.max(0, G.score - 120); if (setScore) setScore(G.score);
        floatText(p, '−120', '#ff3b5c');
        fx.burst(cp[0], cp[1], '#ff5a3d', 50); ring(p.x, p.y, '#ff3b5c', 180);
        for (let i = 0; i < 6; i++) { const a = Math.random() * Math.PI * 2; bolt(p.x, p.y, p.x + Math.cos(a) * 120, p.y + Math.sin(a) * 120, '#ff5a3d'); }
        shake(true); sfx('lose'); vib([80, 50, 120]);
        announce('EXPLOSION', locked ? locked + ' tuile(s) verrouillée(s) · −120' : '−120 points');
      }
      function tickWalls() {
        let ch = false;
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) {
          if (G.walls[r][c] > 0 && G.walls[r][c] < 9999) { G.walls[r][c]--; if (!G.walls[r][c]) ch = true; }
        }
        if (ch) updateCells();
      }
      function tickTide() {
        if (!G.tide.length || G.moves % 4 !== 0) return;
        const vecs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
        G.tide.forEach(function (t) {
          const v = vecs[t.dir], nr = t.r + v[0], nc = t.c + v[1];
          if (nr >= 0 && nr < G.N && nc >= 0 && nc < G.N && !G.grid[nr][nc] && !G.bossCells.has(nr * G.N + nc)) {
            G.walls[t.r][t.c] = 0; t.r = nr; t.c = nc; G.walls[nr][nc] = 9999;
          } else t.dir = (t.dir + 2) % 4;
        });
        updateCells();
        announce('MARÉE', 'Les murs se déplacent');
      }
      function conveyorPush() {
        if (!G.conveyor) return;
        const idx = G.conveyor.idx, dir = G.conveyor.dir;
        const vec = [[-1, 0], [0, 1], [1, 0], [0, -1]][dir];
        const order = [];
        for (let i = 0; i < G.N; i++) order.push(dir === 1 || dir === 2 ? G.N - 1 - i : i);
        order.forEach(function (i) {
          const r = vec[0] ? i : idx, c = vec[1] ? i : idx;
          const t = G.grid[r][c]; if (!t) return;
          const nr = r + vec[0], nc = c + vec[1];
          if (nr < 0 || nr >= G.N || nc < 0 || nc >= G.N) return;
          if (!G.grid[nr][nc] && !blocked(nr, nc)) {
            G.grid[r][c] = null; t.r = nr; t.c = nc; G.grid[nr][nc] = t; setVis(t);
          }
        });
      }
      function tickEffects() {
        const e = G.effects;
        if (e.entrave.n > 0 && e.entrave.n < 9999) { e.entrave.n--; if (!e.entrave.n) e.entrave.dir = -1; }
        if (G.rotateEntrave) e.entrave.dir = (e.entrave.dir + 1) % 4;
        if (e.silence > 0 && e.silence < 9999) { e.silence--; if (!e.silence) renderBonuses(); }
        if (e.famine > 0) e.famine--;
        if (e.surge > 0) e.surge--;
        if (e.calm > 0) e.calm--;
      }

      /* ---------- déplacement ---------- */
      const VEC = [{ r: -1, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 0, c: -1 }];
      function slide(t, vec) {
        let r = t.r, c = t.c, steps = 0;
        const seen = new Set();
        let lr = r, lc = c;
        while (steps < G.N * 3) {
          let tr = r + vec.r, tc = c + vec.c;
          if (G.toroidal) { tr = (tr + G.N) % G.N; tc = (tc + G.N) % G.N; }
          else if (tr < 0 || tr >= G.N || tc < 0 || tc >= G.N) break;
          if (blocked(tr, tc)) {
            if (!phaseActive()) break;
            r = tr; c = tc; steps++; continue;   /* PHASE : traverse sans s'arrêter */
          }
          const o = G.grid[tr][tc];
          if (o) {
            if (!o.merged && !t.merged && t.lock <= 0 && o.lock <= 0 && (o.value === t.value || t.kind === 'mystery' || o.kind === 'mystery')) return { r: tr, c: tc };
            break;
          }
          r = tr; c = tc; lr = r; lc = c;
          const key = r * G.N + c, pp = portalPair(r, c);
          if (pp && !seen.has(key)) {
            seen.add(key);
            const pr = pp[0], pc = pp[1];
            if (!G.grid[pr][pc] && (!blocked(pr, pc) || phaseActive())) { r = pr; c = pc; seen.add(pr * G.N + pc); if (!blocked(r, c)) { lr = r; lc = c; } }
            else break;
          }
          steps++;
        }
        return { r: lr, c: lc };
      }
      function move(dir) {
        if (G.busy || G.over || armedPower) return;
        if (G.effects.entrave.n > 0 && G.effects.entrave.dir === dir) {
          sfx('deny'); shake(false); vib([30, 20, 30]);
          announce('DIRECTION INTERDITE', ['HAUT', 'DROITE', 'BAS', 'GAUCHE'][dir] + ' bloqué');
          return;
        }
        const vec = VEC[dir];
        const rows = [], cols = [];
        for (let i = 0; i < G.N; i++) { rows.push(i); cols.push(i); }
        if (dir === 2) rows.reverse(); if (dir === 1) cols.reverse();
        const snap = snapshot();
        let moved = false;
        const merges = [];
        each(function (t) { t.merged = false; });
        rows.forEach(function (r) {
          cols.forEach(function (c) {
            const t = G.grid[r][c]; if (!t) return;
            const dest = slide(t, vec);
            if (dest.r === r && dest.c === c) return;
            const target = G.grid[dest.r][dest.c];
            G.grid[r][c] = null;
            if (target) {
              const wasMy = t.kind === 'mystery' || target.kind === 'mystery';
              const wasBomb = t.kind === 'bomb' || target.kind === 'bomb';
              let nv;
              if (t.kind === 'mystery' && target.kind === 'mystery') nv = 4;
              else if (t.kind === 'mystery') nv = target.value * 2;
              else if (target.kind === 'mystery') nv = t.value * 2;
              else nv = t.value * 2;
              target.value = nv; target.kind = 'normal'; target.lock = 0; target.fuse = 0; target.merged = true;
              t.r = dest.r; t.c = dest.c; setVis(t);
              merges.push({ into: target, from: t, wasMy: wasMy, wasBomb: wasBomb });
            } else {
              t.r = dest.r; t.c = dest.c; G.grid[dest.r][dest.c] = t; setVis(t);
            }
            moved = true;
          });
        });
        if (!moved) return;
        G.snapshot = snap; G.busy = true; G.moves++; G.sinceMystery++; G.sinceFlux++;
        sfx('move'); vib(8); updateHUD();
        const seq = G.seq;
        setTimeout(function () {
          if (seq !== G.seq) return;
          if (merges.length) {
            G.streak++;
            if (G.streak >= 2) { G.combos++; sfx('merge'); }
          } else G.streak = 0;
          const mult = 1 + .25 * Math.min(4, Math.max(0, G.streak - 1));
          const reveals = [];
          merges.forEach(function (m) {
            rmTile(m.from); setVis(m.into); popAnim(m.into);
            const gain = Math.round(m.into.value * mult * G.mods.scoreMul);
            G.score += gain; if (setScore) setScore(G.score);
            G.merges++;
            const pos = center(m.into.r, m.into.c), col = colorFor(m.into.value);
            const cp = client(m.into.r, m.into.c);
            floatText(pos, '+' + gain, col);
            fx.burst(cp[0], cp[1], col, 26); ring(pos.x, pos.y, col);
            for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2, d = 55 + Math.random() * 40; bolt(pos.x, pos.y, pos.x + Math.cos(a) * d, pos.y + Math.sin(a) * d, col); }
            shake(m.into.value >= 128);
            vib(m.into.value >= 1024 ? [30, 40, 60] : m.into.value >= 128 ? [20, 30, 30] : 15);
            sfx('merge');
            /* énergie issue des fusions (règle validée) */
            let eg = 2 + Math.log2(m.into.value) * .5;
            if (G.effects.surge > 0) eg *= 2;
            if (G.effects.famine > 0) eg /= 2;
            addE(Math.round(eg));
            if (G.heatOn) {
              G.heat += 8;
              if (G.heat >= 100) {
                G.heat = 0;
                announce('SURCHAUFFE', 'Le noyau décharge');
                shake(true); sfx('lose');
                const list = [];
                each(function (t) { if (t.kind === 'normal') list.push(t); });
                if (list.length) { const t = pick(list); t.lock = 3; setVis(t); }
              }
            }
            if (m.wasMy) reveals.push(m.into);
            if (m.wasBomb) { addE(10); announce('DÉSAMORCÉE', 'Bombe neutralisée'); }
          });
          tickLocks(); tickBombs(); tickWalls(); tickTide(); conveyorPush(); bossPulse();
          reveals.forEach(function (t) { if (seq === G.seq) reveal(t); });
          let guard = 0, sq;
          while (guard < 2 && (sq = findSquare())) { triggerResonance(sq); guard++; }
          const isFree = G.extraMove > 0;
          if (isFree) G.extraMove--;
          else {
            if (G.backlash) { G.backlash.in--; if (G.backlash.in <= 0) { const t = G.backlash.type; G.backlash = null; applyMalus(t); } }
            if (G.pending) { G.pending.in--; if (G.pending.in <= 0) { const t = G.pending.type; G.pending = null; applyMalus(t); } }
            spawnTurn(); tickEffects();
            const rt = rates();
            if (!G.over && !G.pending && rt.malus > 0 && G.rng() < rt.malus) queueMalus(pick(MKEYS));
            if (G.sinceFlux >= G.mods.fluxEvery) { G.sinceFlux = 0; triggerFlux(); }
          }
          if (isFree) announce('DOUBLE COUP', 'Rejouez immédiatement');
          G.busy = false; updateHUD(); checkEnd();
        }, 150);
      }
      function spawnTurn() {
        if (G.noSpawn) return;
        if (G.effects.calm > 0) { announce('CALME', 'Aucune apparition ce coup'); return; }
        const extra = (G.effects.swarm > 0) ? 1 : 0;
        const rt = rates();
        for (let i = 0; i < 1 + extra; i++) {
          const e = empties(); if (!e.length) return;
          let my = 0; each(function (t) { if (t.kind === 'mystery') my++; });
          const force = G.sinceMystery >= 13 && my === 0;
          if ((force || (rt.mystery > 0 && G.rng() < rt.mystery)) && my < 2 && spawnMystery()) continue;
          const rc = pick(e);
          const v = G.rng() < .9 ? 2 : 4;
          addTile(rc[0], rc[1], v, true);
          burstAt(rc[0], rc[1], v === 2 ? '#4d7dff' : '#00e5ff', 8);
          sfx('place');
        }
      }

      /* ---------- fin ---------- */
      function objectiveMet() {
        const o = def.obj;
        if (o.type === 'reach') return maxTile() >= o.value;
        if (o.type === 'score') return G.score >= o.value;
        if (o.type === 'merges') return G.merges >= o.value;
        if (o.type === 'resonance') return G.resonances >= o.value;
        if (o.type === 'combos') return G.combos >= o.value;
        if (o.type === 'clear') return tileCount() <= o.value;
        if (o.type === 'symmetry') return o.cells.every(function (cc) { return G.grid[cc[0]] && G.grid[cc[0]][cc[1]] && G.grid[cc[0]][cc[1]].value === o.value; });
        if (o.type === 'boss') return G.bosses.every(function (b) { return b.hp <= 0; });
        return false;
      }
      function checkEnd() {
        if (G.over) return;
        if (objectiveMet()) { win(); return; }
        const o = def.obj;
        if (o.maxMoves && G.moves >= o.maxMoves) { lose('Coups épuisés !'); return; }
        if (!movesAvailable()) lose('Plus de mouvements possibles.');
      }
      function win() {
        if (G.over) return;
        G.over = true;
        const par = def.obj.maxMoves || def.par || 30;
        let stars = 1;
        if (G.moves <= Math.ceil(par * .6)) stars = 3;
        else if (G.moves <= par) stars = 2;
        NX.games.g2048.lastResult = { score: Math.floor(G.score), moves: G.moves, stars: stars, def: def };
        const r = boardWrap.getBoundingClientRect();
        for (let i = 0; i < 70; i++) {
          fx.burst(r.left + Math.random() * r.width, r.top + Math.random() * r.height, ['#00e5ff', '#ff2fd6', '#ffe93d', '#9dff00'][i % 4], 3);
        }
        shake(true); sfx('win'); vib([50, 50, 50, 50, 100]);
        setTimeout(function () { ctx.win(); }, 900);
      }
      function lose(reason) {
        if (G.over) return;
        G.over = true;
        NX.games.g2048.lastResult = { score: Math.floor(G.score), moves: G.moves, stars: 0, def: def };
        shake(true); sfx('lose'); vib([100, 50, 100, 50, 200]);
        setTimeout(function () { ctx.lose(reason); }, 800);
      }

      /* ---------- initialisation ---------- */
      function init() {
        buildCells();
        G.grid = []; G.walls = [];
        for (let r = 0; r < G.N; r++) { G.grid.push(new Array(G.N).fill(null)); G.walls.push(new Array(G.N).fill(0)); }
        tilesEl.innerHTML = '';
        G.score = 0; G.moves = 0; G.merges = 0; G.streak = 0; G.combos = 0; G.resonances = 0;
        G.heat = 0; G.nova = 0; G.busy = false; G.over = false; G.activeBonus = null; G.snapshot = null;
        G.milestone = 0; G.sinceMystery = 0; G.sinceFlux = 0; G.usedBonus = 0; G.tileId = 0;
        G.effects = { swarm: 0, entrave: { dir: -1, n: 0 }, silence: 0, famine: 0, surge: 0, calm: 0, eclipse: false, grace: false };
        G.pending = null; G.backlash = null; G.phaseMs = 0; G.extraMove = 0; G.doubleQueued = false;
        G.bonuses = { spawn: 0, hammer: 0, shuffle: 0, upgrade: 0, undo: 0, purge: 0 };
        const hz = def.hz || {};
        Object.entries(def.bonus || {}).forEach(function (kv) { G.bonuses[kv[0]] = kv[1]; });
        G.rng = Math.random;
        (hz.walls || []).forEach(function (w) { if (w[0] < G.N && w[1] < G.N) G.walls[w[0]][w[1]] = 9999; });
        G.portals = (hz.portals || []).map(function (p) { return p.map(function (x) { return x.slice(); }); });
        G.conveyor = hz.conveyor || null;
        G.tide = (hz.tide || []).map(function (t) { return Object.assign({}, t); });
        G.toroidal = !!hz.toroidal;
        G.noSpawn = !!hz.noSpawn;
        G.heatOn = !!hz.heat;
        G.rotateEntrave = !!hz.rotateEntrave;
        G.contract = def.contract || null;
        if (hz.silence) G.effects.silence = 9999;
        if (G.rotateEntrave) G.effects.entrave = { dir: Math.floor(G.rng() * 4), n: 9999 };
        (hz.bosses || []).forEach(function (b) {
          G.bosses.push({ r: b.r, c: b.c, hp: b.hp, maxHp: b.hp, every: b.every, name: b.name, tick: 0, el: null });
        });
        rebuildBossCells();
        for (let r = 0; r < G.N; r++) for (let c = 0; c < G.N; c++) {
          const v = (def.layout[r] || [])[c];
          if (v && !blocked(r, c)) addTile(r, c, v, false);
        }
        if (hz.bombs) for (let i = 0; i < hz.bombs; i++) spawnBomb(true);
        if (!tileCount()) {   /* niveau sans disposition initiale (histoire) : deux tuiles de départ */
          const e1 = empties(), rc1 = pick(e1);
          addTile(rc1[0], rc1[1], 2, false);
          const e2 = empties(), rc2 = pick(e2);
          addTile(rc2[0], rc2[1], G.rng() < .9 ? 2 : 4, false);
        }
        novaRow.style.display = hz.bosses ? 'flex' : 'none';
        updateHUD();
      }

      /* ---------- boucle ---------- */
      let raf = 0;
      function frame(t) {
        raf = requestAnimationFrame(frame);
        if (!G.over && !ctx.paused && !ctx.ended && G.phaseMs > 0) G.phaseMs -= 16;
      }

      /* ---------- contrôles ---------- */
      function onKey(e) {
        if (ctx.paused || ctx.ended) return;
        const map = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
        if (map[e.key] !== undefined) { e.preventDefault(); move(map[e.key]); return; }
        if (e.key >= '1' && e.key <= '6') { activate(BORDER[+e.key - 1]); return; }
        if (e.key === 'n' || e.key === 'N') { fireNova(); return; }
        if (e.key === 'Escape') { armedPower = null; cancelTarget(); }
      }
      let ts = null;
      function onTouchStart(e) { ts = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }
      function onTouchMove(e) { if (e.cancelable) e.preventDefault(); }
      function onTouchEnd(e) {
        if (!ts) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - ts.x, dy = t.clientY - ts.y;
        ts = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) { tap(t.clientX, t.clientY); return; }
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : 3); else move(dy > 0 ? 2 : 0);
      }
      function onMouseDown(e) { ms = { x: e.clientX, y: e.clientY }; }
      let ms = null;
      function onMouseUp(e) {
        if (!ms) return;
        const dx = e.clientX - ms.x, dy = e.clientY - ms.y;
        ms = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) { tap(e.clientX, e.clientY); return; }
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : 3); else move(dy > 0 ? 2 : 0);
      }
      function onResize() { resizeFx(); layoutAll(); }
      const novaBtn = novaRow.querySelector('button');
      novaBtn.addEventListener('click', fireNova);
      window.addEventListener('keydown', onKey);
      boardWrap.addEventListener('touchstart', onTouchStart, { passive: true });
      boardWrap.addEventListener('touchmove', onTouchMove, { passive: false });
      boardWrap.addEventListener('touchend', onTouchEnd);
      boardWrap.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mouseup', onMouseUp);
      boardWrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      window.addEventListener('resize', onResize);

      /* ---------- pouvoirs (dock énergie) ---------- */
      let armedPower = null;
      function power(id) {
        if (G.busy || G.over) return;
        if (id === 'PURGE') {
          if (armedPower === 'PURGE') { armedPower = null; return; }
          if (!ctx.canAfford('PURGE')) { ctx.spend('PURGE'); return; }
          armedPower = 'PURGE';
          announce('PURGE', 'Touche la tuile à détruire');
          sfx('click');
          return;
        }
        if (id === 'PHASE') {
          if (G.phaseMs > 0) return;
          if (!ctx.spend('PHASE')) return;
          G.phaseMs = 3000;
          const r = boardWrap.getBoundingClientRect();
          ring(r.width / 2, r.height / 2, '#bd72ff', 180);
          fx.burst(r.left + r.width / 2, r.top + r.height / 2, '#bd72ff', 30);
          sfx('power'); vib([20, 30, 20]);
          announce('PHASE', 'Tu traverses les murs · 3 s');
          updateHUD();
          return;
        }
        if (id === 'DOUBLE') {
          if (G.doubleQueued) return;
          if (!ctx.spend('DOUBLE')) return;
          G.doubleQueued = true;
          sfx('power'); vib([15, 25, 15]);
          announce('DOUBLE COUP', 'Tu joues deux fois de suite');
          updateHUD();
        }
      }

      /* ---------- démarrage ---------- */
      init();
      resizeFx();
      raf = requestAnimationFrame(frame);
      /* consume une activation DOUBLE en attente au premier coup joué */
      const origMove = move;
      move = function (d) {
        if (G.doubleQueued && !G.busy && !G.over) { G.doubleQueued = false; G.extraMove = 1; }
        origMove(d);
      };

      return {
        power: power,
        destroy() {
          G.seq++; G.over = true;
          cancelAnimationFrame(raf);
          if (fxRaf) cancelAnimationFrame(fxRaf);
          clearTimeout(bT);
          window.removeEventListener('keydown', onKey);
          window.removeEventListener('resize', onResize);
          window.removeEventListener('mouseup', onMouseUp);
          boardWrap.removeEventListener('touchstart', onTouchStart);
          boardWrap.removeEventListener('touchmove', onTouchMove);
          boardWrap.removeEventListener('touchend', onTouchEnd);
          boardWrap.removeEventListener('mousedown', onMouseDown);
          wrap.remove();
        }
      };
    }
  };
})();
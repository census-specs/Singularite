/* Démarrage. */
(function () {
  const NX = window.NX;
  NX.save.load();
  NX.applySettings();
  NX.ui.title();
  // Les navigateurs exigent un geste avant de lancer le son.
  document.addEventListener('pointerdown', function once() {
    NX.audio.init();
    document.removeEventListener('pointerdown', once);
  });
})();

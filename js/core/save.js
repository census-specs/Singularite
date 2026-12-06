/* Sauvegarde locale. Progression stockée par identifiants d'étapes terminées. */
(function () {
  const NX = (window.NX = window.NX || {});
  const KEY = 'singularite.v1';
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const DEF = () => ({ done: [], seen: {}, set: { hq: false, fx: !reduced, eco: (navigator.deviceMemory || 4) <= 2, sound: true, music: true, vibe: true } });

  NX.save = {
    d: DEF(),
    load() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
      const d = DEF();
      if (raw && typeof raw === 'object') {
        if (Array.isArray(raw.done)) d.done = raw.done.filter(x => typeof x === 'string');
        if (raw.set && typeof raw.set === 'object') Object.assign(d.set, raw.set);
        if (raw.seen && typeof raw.seen === 'object') d.seen = raw.seen;
        if (raw.arc && typeof raw.arc === 'object') d.arc = raw.arc;
      }
      this.d = d;
    },
    write() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* stockage indisponible : on continue en mémoire */ } },
    reset() { const set = this.d.set, arc = this.d.arc; this.d = DEF(); this.d.set = set; if (arc) this.d.arc = arc; this.write(); }
  };
})();

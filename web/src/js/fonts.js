'use strict';
/* Bundled fonts are loaded only when something uses them. FONT_LIST is written by the build. */
const Fonts = {
  local: [], faces: new Map(), loading: new Map(), onLoad: null,
  get bundled() { return typeof FONT_LIST === 'undefined' ? [] : FONT_LIST; },
  init() {
    for (const f of this.bundled) {
      const face = new FontFace(f.family, `url("fonts/${f.file}")`, f.wght ? { weight: `${f.wght[0]} ${f.wght[1]}` } : {});
      document.fonts.add(face); this.faces.set(f.family, face);
    }
  },
  ready(family) { const f = this.faces.get(family); return !f || f.status === 'loaded' || f.status === 'error'; },
  load(family) {
    const face = this.faces.get(family); if (!face || face.status === 'loaded') return Promise.resolve();
    let p = this.loading.get(family);
    if (!p) { p = face.load().then(() => this.onLoad && this.onLoad(family), () => { console.warn('Font failed to load: ' + family); }); this.loading.set(family, p); }
    return p;
  },
  used: p => [...new Set(p.clips.filter(c => c.kind === 'text').map(c => c.text.font))],
  ensureProject(p) { return Promise.all(this.used(p).map(f => this.load(f))); },
  missing(p) {
    const have = new Set([...this.faces.keys(), ...this.local]);
    return this.used(p).filter(f => !have.has(f) && !document.fonts.check(`32px "${f}"`));
  },
  async loadLocal() {
    if (!window.queryLocalFonts) throw new Error('Listing the fonts installed on this computer is not supported here.');
    const list = await window.queryLocalFonts();
    this.local = [...new Set(list.map(f => f.family))].filter(f => !this.faces.has(f)).sort();
    return this.local.length;
  }
};

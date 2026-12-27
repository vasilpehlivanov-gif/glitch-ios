'use strict';
/* The black loading screen. The bar follows real work: every file, the fonts, the first frame and the preview cards.
   Outside the loading screen the same signals drive a small progress message. */
const Loading = {
  on: false, want: 0, shown: 0, files: 1, done: 0, note: null,
  async show(title) {
    const box = $('#loading'); if (this.on) return; this.on = true; this.want = this.shown = 0; this.files = 1; this.done = 0; this.t0 = performance.now();
    const cut = i => el('span', { style: `--k:${i}` }, 'GLITCH'), bar = el('div', { class: 'lBar' }, el('i'));
    box.replaceChildren(el('div', { class: 'lBox' }, el('div', { class: 'lLogo' }, el('div', { class: 'brand' }, 'GLITCH'), cut(0), cut(1), cut(2)), el('div', { class: 'lTop' }, el('b', {}, title), el('em', {}, '0%')), bar, el('p', { role: 'status' }, 'Opening')));
    box.getAnimations().forEach(a => a.cancel()); box.hidden = false; box.style.pointerEvents = ''; this.tick();
    if (!$('#splash')) await sliceWipe(box, { ms: 280, seed: 9 });
  },
  tick() {
    if (!this.on) return; const box = $('#loading'); this.shown += (this.want - this.shown) * .16; if (this.want - this.shown < .004) this.shown = this.want;
    box.querySelector('.lTop em').textContent = Math.round(this.shown * 100) + '%'; requestAnimationFrame(() => this.tick());
  },
  set(p, text) { if (!this.on) return; this.want = Math.max(this.want, Math.min(1, p)); const box = $('#loading'); box.querySelector('.lBar i').style.transform = `scaleX(${this.want})`; if (text) box.querySelector('p').textContent = text; },
  expect(n) { this.files = Math.max(1, n); this.done = 0; },
  /* called by the media reader with 0..1 for the file it is working on */
  file(name, f) {
    if (this.on) { this.set(.06 + .74 * (this.done + f) / this.files, `Loading ${name}`); if (f >= 1) this.done = Math.min(this.files, this.done + 1); return; }
    if (f >= 1) { const n = this.note; clearTimeout(this.noteT); this.note = null; if (n?.el) { n.el.style.setProperty('--p', 1); setTimeout(() => dropToast(n.el), 260); } return; }
    if (!this.note) { const n = this.note = { name, f, el: null }; this.noteT = setTimeout(() => { if (this.note === n) n.el = pushToast(el('div', { class: 'work' }, el('span', {}, `Reading ${n.name}`), el('i')), 0); if (n.el) n.el.style.setProperty('--p', n.f); }, 350); }
    this.note.name = name; this.note.f = f; if (this.note.el) { this.note.el.firstChild.textContent = `Reading ${name}`; this.note.el.style.setProperty('--p', f); }
  },
  /* cover the window, do the work, wait until the editor is really drawn, then open it */
  async run(title, job) {
    if (this.busy) return; /* a double click opens a project once */
    this.busy = true; const fromHome = Home.open;
    try {
      await this.show(title); Home.drop(); this.set(.04, 'Opening');
      const out = await job();
      this.set(.86, 'Loading fonts'); await Fonts.ensureProject(S.p).catch(() => {});
      this.set(.9, 'Drawing the first frame'); layoutStage(); drawTimeline(); try { await Render.prepare(S.p, S.f); paint(); } catch (e) { console.warn(e); }
      this.set(.95, 'Preparing the effects'); await this.previews(); this.set(1, 'Ready');
      await new Promise(r => setTimeout(r, calm() ? 60 : Math.max(420, 1500 - (performance.now() - this.t0)))); await this.leave(true); return out;
    } catch (e) { await this.leave(false); if (fromHome) await Home.show(); throw e; } finally { this.busy = false; }
  },
  async previews() {
    const end = performance.now() + 3000; let quiet = 0;
    while (performance.now() < end && quiet < 3) { await new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 16); }); }); quiet = Thumbs.queue.length || Thumbs.timer ? 0 : quiet + 1; }
  },
  async leave(good) { const box = $('#loading'); this.on = false; box.style.pointerEvents = 'none'; if (good) Motion.editor(); await sliceWipe(box, { out: true, ms: 460, n: 13, seed: 5 }); if (!this.on) { box.hidden = true; box.replaceChildren(); box.getAnimations().forEach(a => a.cancel()); } }
};

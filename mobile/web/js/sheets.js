'use strict';
/* Panels that slide up over the timeline. They show the same library and settings as the PC app. */
const Sheets = {
  mode: '', tall: false,
  show(mode, title) {
    const s = $('#sheet'), was = s.hidden; this.mode = mode; $('#library').hidden = mode !== 'lib'; $('#inspector').hidden = mode !== 'insp'; $('#sheetFind').hidden = mode !== 'lib' || S.tab === 'beats'; $('#searchBox').hidden = true; $('#sheetTitle').textContent = title; s.hidden = false; document.body.classList.add('sheeted');
    if (was) { this.size(false); if (!calm()) s.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.05,.3,1)' }); } Chrome.update(); requestAnimationFrame(layoutStage);
  },
  close() {
    const s = $('#sheet'); if (s.hidden) return; document.activeElement?.blur?.(); document.body.classList.remove('sheeted'); this.mode = ''; const end = () => { if (this.mode) return; s.hidden = true; s.getAnimations().forEach(a => a.cancel()); Live.clear(); Chrome.update(); layoutStage(); }; Chrome.update(); if (calm()) return end();
    s.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 240, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' }).finished.then(end, end);
  },
  size(tall) { this.tall = tall; $('#sheet').classList.toggle('tall', tall); },
  library(tab, cat, title) { if (cat) L.cat[tab] = cat; S.tab = tab; L.q = ''; $('#search').value = ''; this.show('lib', title); $('#libBody').scrollTop = 0; drawLibrary(); Motion.list($('#libBody')); },
  anim(text) { L.animTarget = text ? 'text' : 'clip'; L.animKind = 'i'; this.library('anim', 'All', 'Animations'); },
  inspector(tab, title, anchor) { inspTab = tab; this.show('insp', title); Motion.panel = ''; const box = $('#inspector'); box.scrollTop = 0; drawInspector(); if (anchor) requestAnimationFrame(() => { const h = [...box.querySelectorAll('h4')].find(n => n.textContent.startsWith(anchor)); if (h) box.scrollTop = h.parentNode.offsetTop - 6; }); },
  ratio() {
    const names = { '9:16': 'Phone', '16:9': 'YouTube', '1:1': 'Square', '4:5': 'Post', '4:3': 'Old TV' }, now = ratioName(); const d = dialog('Shape of the video', el('div', { class: 'ratios' }, SHAPES.map(([a, , w, h]) => el('button', { class: a === now ? 'on' : '', onclick: () => { [S.p.width, S.p.height] = ASPECTS[a]; Thumbs.src = null; resizePreview(); commit('Aspect ratio'); d.close(); } }, el('i', { style: `width:${w * 2.6}px;height:${h * 2.6}px` }), el('b', {}, a), el('span', {}, names[a])))));
  },
  init() {
    $('#sheetDone').append(icon('check')); $('#sheetDone').onclick = () => this.close(); $('#sheetFind').append(icon('search')); $('#sheetFind').onclick = () => { const b = $('#searchBox'); b.hidden = !b.hidden; if (!b.hidden) { this.size(true); $('#search').focus(); } else { L.q = ''; $('#search').value = ''; drawLibrary(); } }; $('#search').oninput = e => { L.q = e.target.value.trim().toLowerCase(); drawLibrary(); };
    /* the grip: up for a tall panel, down to close */
    for (const n of [$('#grab'), $('#sheetHead')]) n.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return; const y0 = e.clientY, t0_ = performance.now(), s = $('#sheet'); s.style.transition = 'none';
      drag(m => { const d = m.clientY - y0; s.style.transform = `translateY(${d > 0 ? d : d / 6}px)`; }, up => { const d = up.clientY - y0, v = d / Math.max(1, performance.now() - t0_); s.style.transition = ''; if (d > 110 || v > .6) { if (this.tall) { this.size(false); s.style.transform = ''; } else { s.style.transform = ''; this.close(); } } else { if (d < -40 || v < -.5) this.size(true); s.style.transform = ''; } layoutStage(); });
    });
  }
};
/* library: categories become a row of chips */
function cats(list) { const side = $('#cats'); side.hidden = !list; if (!list) return; const x = side.dataset.tab === S.tab ? side.scrollLeft : 0; side.dataset.tab = S.tab; side.replaceChildren(...list.map(([id, label, count]) => el('button', { class: L.cat[S.tab] === id ? 'on' : '', onclick: e => { L.cat[S.tab] = id; L.q = ''; $('#search').value = ''; const at = side.scrollLeft; $('#libBody').scrollTop = 0; drawLibrary(); Motion.list($('#libBody')); side.scrollLeft = at; [...side.querySelectorAll('button')].find(b => b.classList.contains('on'))?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } }, label || id, count ? el('em', {}, count) : null))); side.scrollLeft = x; if (!x) { const on = side.querySelector('.on'); if (on) side.scrollLeft = on.offsetLeft - 40; } }
function showTab(id) { if (Loading.on || Home.open) { S.tab = id; return; } const names = { media: 'Files', audio: 'Audio', text: 'Text', fx: 'Effects', lab: 'LAB 15', trans: 'Transitions', anim: 'Animations', beats: 'Beats' }; Sheets.library(id, null, names[id]); }
function libraryRefresh() { if (Home.open && Home.tab !== 'explore' || !Home.open && Sheets.mode !== 'lib') return; if (['media', 'audio', 'beats'].includes(S.tab)) return drawLibrary(); if (Thumbs.key && Thumbs.current() !== Thumbs.key) return drawLibrary(); const c = primary(), op = c?.kind === 'fx' ? c.op : null, tr = c?.trans?.type, an = c?.anim; for (const n of $('#libBody').querySelectorAll('.card')) n.classList.toggle('on', !!(n.dataset.op && n.dataset.op === op || n.dataset.trans && n.dataset.trans === tr || n.dataset.anim && an && [an.in?.id, an.out?.id, an.loop].includes(n.dataset.anim))); }
function drawLibrary() {
  if (!S.p) return; const body = $('#libBody'), top = body.scrollTop; Live.clear(); Thumbs.reset(body); drawLibHead();
  $('#search').placeholder = { media: 'Search files', audio: 'Search sounds', text: 'Search fonts', fx: `Search ${FX.list.length} effects`, lab: 'Search', trans: 'Search transitions', anim: 'Search animations', beats: '' }[S.tab];
  ({ media: () => drawMedia(body, false), audio: () => drawMedia(body, true), text: () => drawText(body), fx: () => drawFx(body), lab: () => drawLab(body), trans: () => drawTrans(body), anim: () => drawAnim(body), beats: () => drawBeats(body) })[S.tab](); body.scrollTop = top; markPills();
}
const markPills = () => { Motion.pill($('#cats'), 'cats' + S.tab); $('#libBody').querySelectorAll('.seg').forEach((n, i) => Motion.pill(n, 'seg' + S.tab + i)); };
/* touch: a tap uses the card, scrolling stays free */
function dragCard(card, label, drop, click) { card.onclick = e => { if (e.target.closest('button') && e.target.closest('button') !== card) return; Native.tap(); click?.(); }; }
/* previews play by themselves while they are on screen */
const Live = {
  set: new Map(), raf: 0, at: 0, clear() { this.set.clear(); this.io?.disconnect(); this.io = null; },
  add(card, draw) { if (!this.io) this.io = new IntersectionObserver(es => es.forEach(e => { const x = this.set.get(e.target); if (x) x.seen = e.isIntersecting; })); this.set.set(card, { draw, seen: false, n: 0, t0: performance.now() - Math.random() * 1500 }); this.io.observe(card); if (!this.raf) this.step(); },
  step() { this.raf = requestAnimationFrame(() => { this.raf = 0; if (!this.set.size) return; this.step(); if (S.playing || document.hidden || TL.user || calm()) return; const l = [...this.set].filter(([n, x]) => x.seen && n.isConnected); if (!l.length) return; const end = performance.now() + 7; for (let i = 0; i < l.length && performance.now() < end; i++) { const x = l[this.at++ % l.length][1]; try { x.draw((performance.now() - x.t0) / 1000, x.n++); } catch (e) {} } }); }
};
function hoverLoop(card, draw) { queueMicrotask(() => { if (card.isConnected) Live.add(card, draw); else requestAnimationFrame(() => card.isConnected && Live.add(card, draw)); }); }
/* the preview picture before anything is imported: a chrome star instead of a drawing */
function sampleArt() { if (sampleCv) return sampleCv; const c = document.createElement('canvas'); c.width = 480; c.height = 360; try { const s = document.createElement('canvas'), h = new Shade(s, STAR_FRAG, { preserveDrawingBuffer: true }); h.size(720, 540); h.draw(9.3); c.getContext('2d').drawImage(s, 0, 0, 480, 360); h.kill(); } catch (e) { const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 480, 360); l.addColorStop(0, '#ff2e4d'); l.addColorStop(.5, '#a02ff0'); l.addColorStop(1, '#2b5bff'); g.fillStyle = l; g.fillRect(0, 0, 480, 360); } return sampleCv = c; }
/* files: the phone's own picker */
async function addMedia() { const f = await pickFiles('media'); if (f.length) await importBusy(f); }
async function addOverlay() { const f = await pickFiles('media'); if (!f.length) return; const before = new Set(S.p.clips.map(c => c.id)), at = S.f; await importBusy(f); const t = S.p.tracks.find(t => t.name === 'Overlay'), l = S.p.clips.filter(c => !before.has(c.id) && c.kind === 'media' && trackOf(c).type === 'video'); if (!t || before.size === 0) return; l.forEach(c => { c.trackId = t.id; c.start = freeStart(t.id, at, c.dur); c.scale = .6; }); S.sel = new Set(l.map(c => c.id)); packMain(); S.f = at; commit('Add overlay'); }
/* an import into an open project also places the files right away */
async function importBusy(files) { const had = S.p.clips.length, got = await importFiles(files); if (had) { for (const a of got) if (a.type !== 'audio') addAsset(a, null, S.p.tracks.find(t => t.name === 'Video')?.id, true); else addAsset(a, S.f, null, true); commit('Add files'); const c = S.p.clips[S.p.clips.length - 1]; if (c && got.length) { S.f = c.start; refresh(); } } return got; }
function drawMedia(body, audio) {
  cats(null); const key = audio ? 'audio' : 'media', seg = segControl(audio ? [['files', 'Your sounds'], ['extra', `Sound effects (${SFX.length})`]] : [['files', 'Your files'], ['extra', `Backgrounds (${BACKGROUNDS.length})`]], L[key], v => L[key] = v);
  if (L[key] === 'extra') { body.replaceChildren(seg); return audio ? drawSfx(body) : drawBackgrounds(body); }
  const list = S.p.assets.filter(a => (a.type === 'audio') === audio && !a.builtin && has(a.name));
  body.replaceChildren(...[seg, el('button', { class: 'drop', onclick: () => pickFiles(audio ? 'audio' : 'media').then(f => f.length && importBusy(f)).then(() => drawLibrary()).catch(fail) }, icon('plus'), el('b', {}, audio ? 'Add a song or sound' : 'Add videos or photos')), list.length ? el('div', { class: 'grid' }, list.map(mediaCard)) : el('p', { class: 'muted' }, audio ? 'Nothing added yet. The sound inside your videos plays by itself.' : 'Nothing added yet.')].filter(Boolean));
}

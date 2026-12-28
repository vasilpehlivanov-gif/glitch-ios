'use strict';
/* The glass bars. The page only describes them; the iPhone app draws them with real Liquid Glass.
   In a normal browser, and on iPhones before iOS 26, the page draws a similar bar itself. */
const TOOL_ICONS = { /* our icon -> Apple's symbol */
  home: 'house.fill', explore: 'sparkles', gear: 'gearshape.fill', close: 'xmark', left: 'chevron.left', more: 'ellipsis', split: 'scissors', audio: 'music.note', text: 'textformat', fx: 'wand.and.stars', lab: 'flask.fill', layers: 'square.3.layers.3d', media: 'photo.on.rectangle.angled', image: 'photo', sticker: 'face.smiling', filter: 'camera.filters', adjust: 'slider.horizontal.3', beats: 'waveform.path.ecg', ratio: 'aspectratio', trash: 'trash', dup: 'plus.square.on.square', speed: 'gauge.with.dots.needle.67percent', sound: 'speaker.wave.2.fill', mute: 'speaker.slash.fill', anim: 'circle.dotted.and.circle', trans: 'square.righthalf.filled', freeze: 'snowflake', move: 'arrow.up.and.down.and.arrow.left.and.right', font: 'textformat.size', write: 'pencil.line', style: 'paintpalette.fill', length: 'timer', swap: 'arrow.triangle.2.circlepath', export: 'square.and.arrow.up', plus: 'plus', delLeft: 'arrow.left.to.line', delRight: 'arrow.right.to.line', full: 'arrow.up.left.and.arrow.down.right', overlay: 'square.on.square', compare: 'square.split.2x1'
};
Object.assign(ICONS, { write: 'M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19zM14 7l3 3', explore: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 16v4M17 18h4', sticker: 'M12 3a9 9 0 1 0 9 9c-5 0-9-4-9-9zM12 3l9 9M8.500 13.500c1 1.500 2.500 2 4 2', filter: 'M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM8 11a5 5 0 1 0 5 7M16 11a5 5 0 1 1-5 7', adjust: 'M4 8h9M19 8h1M4 16h1M11 16h9M16 5.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM8 13.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', ratio: 'M4 5h16v14H4zM8 12V9h3M16 12v3h-3', speed: 'M4 17a9 9 0 1 1 16 0M12 14l4-5', move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', style: 'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2-.700-1.500.300-2.500 1.500-2.500h2a4 4 0 0 0 4-4C21 7 17 3 12 3zM8 11h.01M11 7.500h.01M15.500 8.500h.01', length: 'M12 7v6l3 2M12 4a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 1.500h6', swap: 'M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4', overlay: 'M4 4h11v11H4zM9 9h11v11H9z' });

const Chrome = {
  last: '', wait: 0, act: {},
  /* items: [id, label, icon, run, {on, off, text}] */
  pack(list) { return list.filter(Boolean).map(([id, label, ic, run, o = {}]) => { this.act[id] = run; return { id, label, icon: ic, sf: TOOL_ICONS[ic] || 'circle', on: !!o.on, off: !!o.off, main: !!o.main, wide: !!o.wide }; }); },
  update() { if (!this.wait) this.wait = requestAnimationFrame(() => { this.wait = 0; this.send(); }); },
  covered: () => $('#menu').style.display === 'block' || $('#dlg').open || Loading.on || !!$('#splash') || !$('#exportView').hidden || !$('#loading').hidden,
  send() {
    this.act = {}; let bar = null, dock = null; const cover = this.covered(), page = Home.open ? Home.tab : 'editor', sheet = !$('#sheet').hidden;
    if (!cover) {
      if (page !== 'editor') dock = { kind: 'tabs', key: 'tabs', items: this.pack([['t-home', 'Edit', 'home', () => Home.go('home'), { on: page === 'home' }], ['t-explore', 'Explore', 'explore', () => Home.go('explore'), { on: page === 'explore' }], ['t-prefs', 'Settings', 'gear', () => Home.go('prefs'), { on: page === 'prefs' }]]) };
      else {
        bar = { left: this.pack([['b-close', 'Projects', 'close', () => Home.show().catch(fail)]]), right: this.pack([['b-ratio', ratioName(), 'ratio', () => Sheets.ratio(), { wide: true }], ['b-export', 'Export', 'export', () => ExportView.open(), { main: true, wide: true, off: !Core.duration(S.p) }]]) };
        if (!sheet) { const [key, items] = dockItems(); dock = { kind: 'tools', key, back: key !== 'root', items: this.pack(items) }; if (dock.back) this.act.back = () => { S.sel.clear(); refresh(); }; }
      }
    }
    const state = { theme: opt('theme'), accent: ACCENTS[opt('accent')]?.[1] || '#ff2e4d', calm: calm(), bar, dock }, s = JSON.stringify(state); if (s === this.last) return; this.last = s;
    if (Native.on) Native.call('chrome', { json: s }).catch(() => {});
    if (!document.body.classList.contains('nativeGlass')) this.draw(state);
  },
  tap(id) { const f = this.act[id]; if (!f) return; Native.tap(); Promise.resolve().then(f).catch(fail); },
  /* the page's own version of the bars */
  draw({ bar, dock }) {
    const top = $('#webBar'), low = $('#webDock'), btn = i => el('button', { class: 'gb' + (i.main ? ' main' : '') + (i.wide ? ' wide' : ''), 'data-id': i.id, disabled: i.off, 'aria-label': i.label, onclick: () => this.tap(i.id) }, i.main ? null : icon(i.icon), i.wide ? el('span', {}, i.label) : null);
    top.hidden = !bar; if (bar) top.replaceChildren(...bar.left.map(btn), el('span', { class: 'grow' }), ...bar.right.map(btn));
    if (!dock) { low.hidden = true; low.dataset.key = ''; return; }
    const fresh = low.dataset.key !== dock.key, x = low.querySelector('.run')?.scrollLeft || 0; low.hidden = false; low.dataset.key = dock.key; low.className = dock.kind + ' glass';
    const items = dock.items.map((i, n) => el('button', { class: 'ti' + (i.on ? ' on' : ''), 'data-id': i.id, disabled: i.off, style: `--i:${n}`, onclick: () => this.tap(i.id) }, icon(i.icon), el('span', {}, i.label)));
    low.replaceChildren(...(dock.back ? [el('button', { class: 'tback', 'data-id': 'back', 'aria-label': 'Back', onclick: () => this.tap('back') }, icon('left'))] : []), el('div', { class: 'run' + (fresh ? ' fresh' : '') }, items)); if (!fresh) low.querySelector('.run').scrollLeft = x;
    if (dock.kind === 'tabs') Motion.pill(low.querySelector('.run'), 'dockTabs');
  }
};
window.glitchTap = id => Chrome.tap(id);
/* the app tells the page how much room its glass bars take */
window.glitchInsets = (o = {}) => { const r = document.documentElement.style; if (o.glass != null) { document.body.classList.toggle('nativeGlass', !!o.glass); $('#webBar').hidden = $('#webDock').hidden = !!o.glass; Chrome.last = ''; Chrome.update(); } for (const k of ['top', 'bottom', 'bar', 'dock']) if (o[k] != null) r.setProperty('--n' + k, o[k] + 'px'); layoutStage(); };

const ratioName = () => Object.entries(ASPECTS).find(([, v]) => v[0] === S.p.width && v[1] === S.p.height)?.[0] || 'Custom';
const lib = (tab, cat, title) => () => Sheets.library(tab, cat, title);
const insp = (tab, title, anchor) => () => Sheets.inspector(tab, title, anchor);
/* bottom tools: general ones, or the ones for the selected thing */
function dockItems() {
  const c = primary(), many_ = S.sel.size > 1;
  if (many_) return ['many', [['dup', 'Duplicate', 'dup', () => Cmd.dup()], ['del', 'Delete', 'trash', () => Cmd.del()]]];
  if (!c) return ['root', [
    ['edit', 'Edit', 'split', () => { const v = clipUnder(S.f) || S.p.clips.filter(c => c.kind === 'media' && trackOf(c).type === 'video').sort((a, b) => Math.abs(a.start + a.dur / 2 - S.f) - Math.abs(b.start + b.dur / 2 - S.f))[0]; if (!v) return toast('Add a video first.'); if (S.f < v.start || S.f >= v.start + v.dur) S.f = S.f < v.start ? v.start : v.start + v.dur - 1; S.sel = new Set([v.id]); refresh(); }],
    ['audio', 'Audio', 'audio', () => Sheets.library('audio', null, 'Audio')], ['text', 'Text', 'text', lib('text', 'Titles', 'Text')], ['fx', 'Effects', 'fx', lib('fx', 'All', 'Effects')], ['lab', 'LAB 15', 'lab', lib('lab', null, 'LAB 15')], ['looks', 'Looks', 'layers', lib('fx', 'Looks', 'Looks')],
    ['overlay', 'Overlay', 'overlay', () => addOverlay()], ['filters', 'Filters', 'filter', lib('fx', 'Color', 'Filters')], ['stickers', 'Stickers', 'sticker', lib('fx', 'Stickers', 'Stickers')], ['beats', 'Beats', 'beats', lib('beats', null, 'Beats')], ['bg', 'Background', 'image', () => { L.media = 'extra'; Sheets.library('media', null, 'Backgrounds'); }], ['media', 'Files', 'media', () => { L.media = 'files'; Sheets.library('media', null, 'Files'); }]]];
  const del = ['del', 'Delete', 'trash', () => { const main = trackOf(c).name === 'Video'; Cmd.del(main); }], dup = ['dup', 'Duplicate', 'dup', () => Cmd.dup()], split = ['split', 'Split', 'split', () => Cmd.split()];
  if (c.kind === 'fx') return ['fx', [['fxset', 'Adjust', 'adjust', insp('main', FX.byId[c.op]?.name || 'Effect')], ['swap', 'Change', 'swap', lib(FX.byId[c.op]?.cat === 'LAB 15' ? 'lab' : 'fx', FX.byId[c.op]?.cat, 'Change effect')], ['whole', 'Whole video', 'length', () => { c.start = 0; c.dur = Math.max(1, Core.duration(S.p)); if (!Core.free(S.p, c.trackId, c.start, c.dur, c.id)) c.trackId = Core.fxLane(S.p, c.start, c.dur, c.id).id; commit('Effect on whole video'); }], ['fit', 'Fit to clip', 'fit', () => { const u = clipUnder(clamp(S.f, c.start, c.start + c.dur - 1)); if (!u) return toast('There is no video under this effect.'); c.start = u.start; c.dur = u.dur; if (!Core.free(S.p, c.trackId, c.start, c.dur, c.id)) c.trackId = Core.fxLane(S.p, c.start, c.dur, c.id).id; commit('Fit effect to clip'); }], ['beatfx', 'On beats', 'beats', () => { L.beatFx = c.op; Sheets.library('beats', null, 'Beats'); }], split, dup, del]];
  if (c.kind === 'text') return ['text', [['words', 'Edit', 'write', () => { Sheets.inspector('main', 'Text'); setTimeout(() => $('#inspector textarea')?.focus(), 60); }], ['font', 'Font', 'font', lib('text', 'All fonts', 'Fonts')], ['style', 'Style', 'style', insp('style', 'Style')], ['tanim', 'Animate', 'anim', () => Sheets.anim(true)], ['tset', 'Timing', 'length', insp('anim', 'Animation')], ['tpos', 'Position', 'move', insp('style', 'Position', 'Position and size')], split, dup, del]];
  const audio = trackOf(c).type === 'audio', a = Core.asset(S.p, c.assetId);
  if (audio) return ['audio', [split, ['vol', 'Volume', 'sound', insp('main', 'Sound')], ['aspeed', 'Speed', 'speed', insp('main', 'Speed', 'Speed')], ['abeats', 'Beats', 'beats', lib('beats', null, 'Beats')], ['cutl', 'Trim left', 'delLeft', () => Cmd.cutSide('l')], ['cutr', 'Trim right', 'delRight', () => Cmd.cutSide('r')], dup, del]];
  const moving = a?.type === 'video';
  return ['clip', [split, moving && !c.freeze && ['speed', 'Speed', 'speed', insp('main', 'Speed', 'Speed')], Media.get(c.assetId)?.audio && ['volume', 'Volume', 'sound', insp('audio', 'Sound')], ['canim', 'Animate', 'anim', () => Sheets.anim(false)], ['cfx', 'Effects', 'fx', () => { store.set('fxLen', 'clip'); Sheets.library('fx', 'All', 'Effects'); }], joined(c) && ['trans', 'Transition', 'trans', () => Sheets.library('trans', 'All', 'Transitions')], ['cset', 'Adjust', 'adjust', insp('main', 'Adjust', 'Frame')], ['cutl', 'Trim left', 'delLeft', () => { Cmd.cutSide('l'); packMain(true); }], ['cutr', 'Trim right', 'delRight', () => { Cmd.cutSide('r'); packMain(true); }], moving && ['freeze', 'Freeze', 'freeze', () => Cmd.freeze()], dup, del]];
}

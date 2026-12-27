'use strict';
/* Settings, editable keyboard shortcuts and the settings window. Every option here changes real behaviour. */
const VERSION = '1.3.1';
const DEFAULTS = {
  home: true, splash: true, splashSound: true, aspect: '9:16', fps: 30, fxLen: '3', fxFade: 0, imageLen: 4, titleLen: 3, snap: true, confirmDelete: true,
  q: .5, startLoop: false, lessMotion: false, exSize: '1080', exFps: 'project', exQuality: 'balanced', accent: 'red', trackSize: 'normal'
};
const opt = k => store.get(k, DEFAULTS[k]);
const ACCENTS = { red: ['Signal red', '#ff2e4d'], blue: ['Electric blue', '#2f7bff'], green: ['Acid green', '#17b85a'], violet: ['Violet', '#8b5cf6'], orange: ['Orange', '#f2700f'], pink: ['Hot pink', '#e8309c'], mono: ['Graphite', '#6d6d7a'] };
function applyLook() {
  Fonts.load('Unbounded');
  const c = (ACCENTS[opt('accent')] || ACCENTS.red)[1], root = document.documentElement.style;
  document.documentElement.classList.toggle('calm', calm()); root.setProperty('--accent', c); root.setProperty('--accent-soft', c + '2b');
}

/* ---------- shortcuts ---------- */
const ACTIONS = [
  ['play', 'Play or pause', 'space', () => togglePlay()], ['split', 'Split at the playhead', 's', () => Cmd.split()],
  ['cutL', 'Delete the part left of the playhead', 'q', () => Cmd.cutSide('l')], ['cutR', 'Delete the part right of the playhead', 'w', () => Cmd.cutSide('r')],
  ['del', 'Delete', 'delete', () => Cmd.del()], ['ripple', 'Delete and close the gap', 'shift+delete', () => Cmd.del(true)],
  ['dup', 'Duplicate', 'ctrl+d', () => Cmd.dup()], ['copy', 'Copy', 'ctrl+c', () => Cmd.copy()], ['paste', 'Paste at the playhead', 'ctrl+v', () => Cmd.paste()], ['selectAll', 'Select all', 'ctrl+a', () => Cmd.selectAll()],
  ['undo', 'Undo', 'ctrl+z', () => undo()], ['redo', 'Redo', 'ctrl+y', () => undo(true)],
  ['save', 'Save a project file', 'ctrl+s', () => saveProject()], ['saveAs', 'Save a project file as', 'ctrl+shift+s', () => saveProject(true)], ['open', 'Open a project file', 'ctrl+o', () => $('#fProject').click()],
  ['import', 'Import media', 'ctrl+i', () => $('#fMedia').click()], ['export', 'Export video', 'ctrl+e', () => exportDialog()], ['home', 'Projects (start page)', 'ctrl+h', () => Home.show()], ['settings', 'Settings', 'ctrl+,', () => settingsDialog()],
  ['back1', 'Back one frame', 'arrowleft', () => Cmd.nudge(-1)], ['fwd1', 'Forward one frame', 'arrowright', () => Cmd.nudge(1)], ['back10', 'Back ten frames', 'shift+arrowleft', () => Cmd.nudge(-10)], ['fwd10', 'Forward ten frames', 'shift+arrowright', () => Cmd.nudge(10)],
  ['prevCut', 'Previous cut', 'arrowup', () => Cmd.jumpEdge(-1)], ['nextCut', 'Next cut', 'arrowdown', () => Cmd.jumpEdge(1)], ['start', 'Go to the start', 'home', () => setFrame(0)], ['end', 'Go to the end', 'end', () => setFrame(Core.duration(S.p))],
  ['zoomIn', 'Zoom the timeline in', '=', () => Cmd.zoom(1.33)], ['zoomOut', 'Zoom the timeline out', '-', () => Cmd.zoom(.75)], ['fit', 'Fit the whole edit', 'shift+z', () => Cmd.fitZoom()],
  ['marker', 'Add a marker', 'm', () => Cmd.marker()], ['snap', 'Snapping on or off', 'n', () => Cmd.snapToggle()], ['loop', 'Loop on or off', 'l', () => toggleView('loop')], ['before', 'Before and after', 'b', () => toggleView('before')],
  ['full', 'Full screen preview', 'f', () => fullscreen()], ['help', 'Help', 'f1', () => helpDialog()]];
const Keys = {
  get(id) { return store.get('keys', {})[id] ?? ACTIONS.find(a => a[0] === id)[2]; },
  set(id, combo) { const k = store.get('keys', {}); if (combo === null) delete k[id]; else k[id] = combo; store.set('keys', k); },
  combo(e) {
    let k = e.key.toLowerCase(); if (k === ' ') k = 'space'; if (k === '+') k = '='; if (k === '_') k = '-'; if (k === 'backspace') k = 'delete'; if (k === '<') k = ',';
    if (['control', 'shift', 'alt', 'meta'].includes(k)) return '';
    return (e.ctrlKey || e.metaKey ? 'ctrl+' : '') + (e.shiftKey && k !== '=' ? 'shift+' : '') + (e.altKey ? 'alt+' : '') + k;
  },
  find(combo) { return ACTIONS.find(a => this.get(a[0]) === combo) || (combo === 'ctrl+shift+z' ? ACTIONS.find(a => a[0] === 'redo') : null); },
  label(id) {
    const names = { arrowleft: '←', arrowright: '→', arrowup: '↑', arrowdown: '↓', delete: 'Del', space: 'Space', ctrl: 'Ctrl', shift: 'Shift', alt: 'Alt', home: 'Home', end: 'End', f1: 'F1' };
    const c = this.get(id); return c ? c.split('+').map(p => names[p] || (p.length === 1 ? p.toUpperCase() : p)).join('+') : '';
  }
};

/* "{split}" in a text becomes the key that is set for it now */
const withKeys = t => t.replace(/ ?\(\{(\w+)\}\)/g, (_, id) => Keys.label(id) ? ` (${Keys.label(id)})` : '').replace(/\{(\w+)\}/g, (_, id) => Keys.label(id) || 'its key');

/* ---------- settings window ---------- */
let setTab = 'General', lastSet = '';
function settingsDialog(tab) {
  const was = $('#dlg').open && setTab === (tab || setTab) ? $('#dlg .setPage')?.scrollTop : 0;
  if (tab) setTab = tab;
  pause();
  const save = (k, v) => { store.set(k, v); applySettings(k); };
  const row = (label, help, node) => el('div', { class: 'setRow' }, el('div', {}, el('b', {}, label), help ? el('p', { class: 'muted' }, help) : null), node);
  const sel = (k, list, help, label) => { const s = el('select', { 'aria-label': label, 'data-set': k, onchange: () => save(k, list[s.selectedIndex][0]) }, list.map(([, t]) => el('option', {}, t))); s.selectedIndex = Math.max(0, list.findIndex(([v]) => v === opt(k))); return row(label, help, s); };
  const tick = (k, label, help) => row(label, help, el('input', { type: 'checkbox', class: 'switch', 'data-set': k, checked: !!opt(k), 'aria-label': label, onchange: e => save(k, e.target.checked) }));
  const pages = {
    General: () => [tick('home', 'Show the start page when GLITCH opens', 'Off: it opens the last project straight away.'),
      tick('splash', 'Play the startup animation', 'Click or press any key to skip it.'), tick('splashSound', 'Sound in the startup animation', null),
      sel('aspect', Object.keys(ASPECTS).map(a => [a, a]), 'Used by new projects.', 'Default video shape'),
      sel('fps', [24, 25, 30, 60].map(f => [f, f + ' fps']), 'Used by new projects.', 'Default frame rate'),
      tick('confirmDelete', 'Ask before deleting a project', null)],
    Editing: () => [sel('fxLen', FX_LENGTHS, 'How long a new effect block is.', 'New effect length'),
      sel('fxFade', [[0, 'No fade'], [.15, 'Very short'], [.4, 'Soft'], [1, 'Slow']], 'Fade in and out given to new effect blocks.', 'New effect fade'),
      sel('titleLen', [2, 3, 4, 6, 10].map(n => [n, n + ' s']), null, 'New title length'),
      sel('imageLen', [1, 2, 4, 6, 10].map(n => [n, n + ' s']), 'How long a picture stays when you add it.', 'New picture length'),
      tick('snap', 'Snapping', withKeys('Clips stick to cuts, beats and the playhead. Press {snap} to switch any time.')),
      sel('trackSize', [['compact', 'Compact'], ['normal', 'Normal'], ['tall', 'Tall']], null, 'Timeline track height')],
    Playback: () => [sel('q', [[1, 'Full'], [.5, 'Half'], [.25, 'Quarter']], 'Lower plays smoother. Export is always full quality.', 'Preview quality'),
      tick('startLoop', 'Loop playback', null)],
    Export: () => [sel('exSize', [['720', '720p'], ['1080', '1080p'], ['1440', '1440p'], ['2160', '4K']], null, 'Default size'),
      sel('exFps', [['project', 'Same as the project'], [24, '24 fps'], [30, '30 fps'], [60, '60 fps']], null, 'Default frame rate'),
      sel('exQuality', [['small', 'Smaller file'], ['balanced', 'Balanced'], ['best', 'Best quality']], null, 'Default quality')],
    Appearance: () => [tick('lessMotion', 'Less motion', 'Turns off the animations in the app. Your video is not affected.'), row('Accent color', 'Buttons and highlights.', el('div', { class: 'swatches' }, Object.entries(ACCENTS).map(([k, [name, c]]) => el('button', { class: 'swatch' + (opt('accent') === k ? ' on' : ''), style: `background:${c}`, 'aria-label': name, 'data-tip': name, 'data-accent': k, onclick: () => { save('accent', k); settingsDialog(); } }))))],
    Shortcuts: () => [el('p', { class: 'muted' }, 'Click a key, then press the new one. Press Escape to cancel.'),
      ...ACTIONS.map(([id, label, def]) => el('div', { class: 'keyRow' }, el('span', {}, label),
        el('button', { class: 'keyBtn', 'data-key': id, onclick: e => captureKey(e.target, id) }, Keys.label(id) || 'None'),
        Keys.get(id) !== def ? ib('reset', 'Back to the normal key', () => { Keys.set(id, null); settingsDialog(); }, { class: 'sm' }) : el('i'))),
      el('div', { class: 'btns' }, el('button', { onclick: () => { store.set('keys', {}); settingsDialog(); } }, 'Reset all shortcuts'))],
    Storage: () => storagePage(),
    About: () => [el('h3', { class: 'brandBig' }, 'GLITCH'), el('p', {}, 'Version ' + VERSION), el('p', { class: 'muted' }, contentCounts()), el('p', { class: 'muted' }, 'Everything stays on this computer. Nothing is uploaded.'),
      el('div', { class: 'btns' }, el('button', { onclick: () => licenses(() => settingsDialog('About')) }, 'Licenses and credits'))]
  };
  const nav = el('nav', { class: 'setNav' }, Object.keys(pages).map(n => el('button', { class: n === setTab ? 'on' : '', onclick: () => settingsDialog(n) }, icon({ General: 'gear', Editing: 'split', Playback: 'play', Export: 'export', Appearance: 'fx', Shortcuts: 'key', Storage: 'folder', About: 'help' }[n]), n)));
  const d = dialog('Settings', el('div', { class: 'settings' }, nav, el('div', { class: 'setPage' }, pages[setTab]())));
  d.classList.add('wideDlg'); Motion.pill(nav, 'setNav'); if (setTab !== lastSet) { lastSet = setTab; if (!calm()) [...d.querySelectorAll('.setPage > *')].slice(0, 24).forEach((n, i) => n.animate([{ transform: 'translateX(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 230, delay: i * 18, easing: SMOOTH, fill: 'backwards' })); } else if (was) d.querySelector('.setPage').scrollTop = was;
  d.addEventListener('close', () => lastSet = '', { once: true });
}
function captureKey(btn, id) {
  btn.textContent = 'Press a key…'; btn.classList.add('on');
  const on = e => {
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') return done();
    const c = Keys.combo(e); if (!c) return;
    const other = ACTIONS.find(a => a[0] !== id && Keys.get(a[0]) === c);
    if (other) { Keys.set(other[0], ''); toast(`That key was used by "${other[1]}", which now has no key.`); }
    Keys.set(id, c); done();
  };
  const done = () => { removeEventListener('keydown', on, true); settingsDialog(); };
  addEventListener('keydown', on, true);
  $('#dlg').addEventListener('close', () => removeEventListener('keydown', on, true), { once: true });
}
function storagePage() {
  const used = el('p', {}, 'Measuring…'), count = el('p', { class: 'muted' });
  navigator.storage?.estimate?.().then(e => used.textContent = `${((e.usage || 0) / 1048576).toFixed(0)} MB used on this PC for projects and media copies.`);
  Projects.index().then(l => count.textContent = `${l.length} saved project${l.length === 1 ? '' : 's'}.`);
  return [used, count, el('p', { class: 'muted' }, 'GLITCH keeps its own copy of imported files so a project opens even if you move the originals.'),
    el('div', { class: 'btns' }, el('button', { onclick: async () => { const n = await Projects.cleanMedia(); toast(n ? `Removed ${n} unused media cop${n === 1 ? 'y' : 'ies'}.` : 'There was nothing unused to remove.'); settingsDialog(); } }, 'Remove unused media copies'),
      el('button', { onclick: async () => { await DB.del('kv', 'snapshots'); toast('Older recovery copies removed. Your projects are untouched.'); settingsDialog(); } }, 'Delete older recovery copies'))];
}
const contentCounts = () => `${FX.list.length} effects, ${Object.keys(TRANSITIONS).length} transitions, ${TEXT_ANIMS.length} title animations, ${CLIP_ANIMS.length} video animations, ${TITLE_PRESETS.length} title templates, ${LOOKS.length} looks, ${SFX.length} sound effects, ${Fonts.bundled.length} fonts.`;
/* apply a changed setting at once */
function applySettings(k) {
  if (k === 'accent' || k === 'lessMotion') applyLook();
  if (k === 'snap') { S.snap = opt('snap'); $('#bSnap')?.classList.toggle('on', S.snap); }
  if (k === 'q') { S.q = opt('q'); const s = $('#quality'); if (s) s.value = S.q; resizePreview(); seekShow(); }
  if (k === 'startLoop') { S.loop = opt('startLoop'); $('#bLoop')?.classList.toggle('on', S.loop); }
  if (k === 'trackSize') drawTimeline();
  if (k === 'fxLen') drawLibHead();
}

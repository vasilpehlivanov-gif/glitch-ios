'use strict';
/* The menu bar and the right-click menus. Items are [label, shortcut, action, {on, off}]. */
const item = (label, id, extra) => { const a = ACTIONS.find(a => a[0] === id); return [label || a[1], Keys.label(id), a[3], extra]; };
const none = () => !selected().length;
const MENUS = {
  File: () => [item('Projects', 'home'), ['New project…', '', () => Home.show()], item('Open project file…', 'open'), item('Save project file', 'save'), item('Save project file as…', 'saveAs'), '-',
    item('Import media…', 'import'), item('Export video…', 'export'), ['Save this frame as a picture', '', () => saveFrame()], '-', item('Settings…', 'settings')],
  Edit: () => [item('Undo', 'undo', { off: !S.h.undoS.length }), item('Redo', 'redo', { off: !S.h.redoS.length }), '-',
    item('Copy', 'copy', { off: none() }), item('Paste', 'paste'), item('Duplicate', 'dup', { off: none() }), item('Delete', 'del', { off: none() }), item('Delete and close the gap', 'ripple', { off: none() }), '-',
    item('Select all', 'selectAll'), ['Select nothing', 'Esc', () => { S.sel.clear(); refresh(); }]],
  Clip: () => [item('Split at playhead', 'split'), item('Delete left of playhead', 'cutL'), item('Delete right of playhead', 'cutR'), ['Freeze frame', '', () => Cmd.freeze()], '-',
    ['Add a title here', '', () => addText()], ['Add an effect…', '', () => showTab('fx')], ['Help me transition', '', () => { const c = cutNear(); c ? Helper.open(c.id) : toast('A transition needs two clips that touch.'); }], '-',
    ['Remove all effects', '', () => { const ids = S.p.clips.filter(c => c.kind === 'fx').map(c => c.id); if (!ids.length) return toast('There are no effect blocks.'); Core.remove(S.p, ids); commit('Remove all effects'); }, { off: !S.p.clips.some(c => c.kind === 'fx') }],
    ['Remove all transitions', '', () => { S.p.clips.forEach(c => c.trans = null); commit('Remove all transitions'); }, { off: !S.p.clips.some(c => c.trans) }],
    ['Remove all markers', '', () => { S.p.markers = []; commit('Remove markers'); }, { off: !S.p.markers.length }]],
  View: () => [item('Zoom in', 'zoomIn'), item('Zoom out', 'zoomOut'), item('Fit timeline', 'fit'), '-', item('Snapping', 'snap', { on: S.snap }), item('Loop', 'loop', { on: S.loop }), item('Show video without effects', 'before', { on: S.before }),
    ['Safe areas', '', () => toggleView('safe'), { on: S.safe }], '-', item('Full screen preview', 'full')],
  Help: () => [item('Help and shortcuts', 'help'), ['Change shortcuts…', '', () => settingsDialog('Shortcuts')], ['Licenses and credits', '', () => licenses()], ['About GLITCH', '', () => settingsDialog('About')]]
};
function toggleView(key) {
  S[key] = !S[key];
  $({ loop: '#bLoop', before: '#bBefore', safe: '#bSafe' }[key])?.classList.toggle('on', S[key]);
  seekShow();
}
let openMenu = null;
function initMenuBar() {
  const show = (name, btn) => { popup(btn, MENUS[name]()); openMenu = name; [...$('#menubar').children].forEach(b => b.classList.toggle('on', b === btn)); };
  const clear = () => { openMenu = null; [...$('#menubar').children].forEach(b => b.classList.remove('on')); };
  $('#menubar').replaceChildren(...Object.keys(MENUS).map(name => el('button', { id: 'menu-' + name,
    onclick: e => openMenu === name && $('#menu').style.display === 'block' ? (closePopup(), clear()) : show(name, e.currentTarget),
    onpointerenter: e => { if (openMenu && openMenu !== name && $('#menu').style.display === 'block') show(name, e.currentTarget); } }, name)));
  $('#menu').addEventListener('popupclosed', clear);
}
/* Save the picture on screen, at full project size. */
async function saveFrame() {
  if (!Core.duration(S.p)) return toast('Add something to the timeline first.');
  pause();
  const c = document.createElement('canvas'); c.width = S.p.width; c.height = S.p.height;
  await Render.prepare(S.p, S.f); Render.frame(S.p, S.f, c);
  const out = await pickSave(safeName(S.p.name) + ' frame.png', 'PNG picture', 'image/png', '.png');
  if (out) { await out.write(await new Promise(r => c.toBlob(r, 'image/png'))); toast('Frame saved.'); }
  seekShow();
}

/* ---------- right-click ---------- */
function clipMenu(e, c) {
  if (!S.sel.has(c.id)) { S.sel = new Set([c.id]); refresh(); }
  const items = [item('Split at playhead', 'split', { off: !(S.f > c.start && S.f < c.start + c.dur) }), item('Copy', 'copy'), item('Paste', 'paste'), item('Duplicate', 'dup'), '-'];
  if (c.kind === 'fx') items.push(['Fit to the clip under it', '', () => { const u = clipUnder(c.start) || clipUnder(c.start + c.dur - 1); if (!u) return toast('There is no video under this block.'); c.start = u.start; c.dur = u.dur; settle([c.id], null, c.id); commit('Fit effect'); }],
    ['Stretch over the whole video', '', () => { c.start = 0; c.dur = Math.max(1, Core.duration(S.p)); settle([c.id], null, c.id); commit('Effect on whole video'); }],
    ['Move up a lane (applies earlier)', '', () => moveLane(c, -1)], ['Move down a lane (applies later)', '', () => moveLane(c, 1)],
    ['Reset settings', '', () => { c.p = FX.defaults(c.op); c.kf = {}; c.intensity = 1; commit('Reset effect'); }], '-');
  else if (c.kind === 'media' && trackOf(c).type === 'video') items.push(['Put an effect on this clip…', '', () => { S.f = clamp(S.f, c.start, c.start + c.dur - 1); showTab('fx'); $('#fxLen').value = 'clip'; store.set('fxLen', 'clip'); toast('New effects now match the clip length.'); }],
    ['Animate…', '', () => { L.animTarget = 'clip'; showTab('anim'); }], ['Help me transition', '', () => Helper.open(c.id), { off: !joined(c) }], '-');
  else if (c.kind === 'text') items.push(['Change font…', '', () => { L.cat.text = 'All fonts'; showTab('text'); }], ['Animate…', '', () => { L.animTarget = 'text'; showTab('anim'); }], '-');
  items.push(item('Delete', 'del'), item('Delete and close the gap', 'ripple'));
  popup(e.target, items, { x: e.clientX, y: e.clientY });
}
function moveLane(c, dir) {
  const lanes = S.p.tracks.filter(t => t.type === 'fx'), i = lanes.findIndex(t => t.id === c.trackId), to = lanes[i + dir];
  if (!to && (dir < 0 || lanes.length > 8)) return toast(dir < 0 ? 'It is already on the top effects lane.' : 'That is enough lanes.');
  if (!to) { const t = { id: uid(), type: 'fx', name: '', muted: false, hidden: false, locked: false }; S.p.tracks.splice(S.p.tracks.indexOf(lanes[i]) + 1, 0, t); c.trackId = t.id; }
  else {
    /* swap places with whatever is in the way */
    const block = S.p.clips.filter(k => k.id !== c.id && k.trackId === to.id && k.start < c.start + c.dur && k.start + k.dur > c.start);
    const from = c.trackId; block.forEach(k => k.trackId = from); c.trackId = to.id;
    block.forEach(k => { if (!Core.free(S.p, k.trackId, k.start, k.dur, k.id)) k.trackId = Core.fxLane(S.p, k.start, k.dur, k.id).id; });
  }
  commit('Move effect lane');
}
function laneMenu(e, frame, trackId) {
  const f = Math.max(0, Math.round(frame));
  popup(e.target, [['Paste here', Keys.label('paste'), () => { setFrame(f, true); Cmd.paste(); }], ['Add a title here', '', () => addText({}, f)], ['Add a marker here', '', () => { setFrame(f, true); Cmd.marker(); }], ['Import media…', Keys.label('import'), () => $('#fMedia').click()], '-',
    ['Move the playhead here', '', () => setFrame(f)], item('Select all', 'selectAll'), item('Fit timeline', 'fit')], { x: e.clientX, y: e.clientY });
}
function onContextMenu(e) {
  if (e.target.matches('input, textarea')) return;
  e.preventDefault();
  if (Home.open || $('#dlg').open) return;
  const at = { x: e.clientX, y: e.clientY };
  const clip = e.target.closest('#lanes .clip');
  if (clip) return clipMenu(e, Core.clip(S.p, clip.dataset.id));
  if (e.target.closest('#lanes')) return laneMenu(e, frameAt(e.clientX), e.target.closest('.lane')?.dataset.track);
  const fxc = e.target.closest('.card.fx');
  if (fxc) {
    const id = fxc.dataset.op, favs = store.get('favs', []);
    return popup(fxc, [['Add at the playhead', '', () => addFx(id)], ['Add over the whole video', '', () => addFx(id, { length: 'all' })], ['Add over the clip under the playhead', '', () => addFx(id, { length: 'clip' })], ['Put it on every beat…', '', () => { L.beatFx = id; showTab('beats'); }], '-',
      [favs.includes(id) ? 'Remove from favorites' : 'Add to favorites', '', () => { const f = store.get('favs', []), i = f.indexOf(id); i < 0 ? f.push(id) : f.splice(i, 1); store.set('favs', f); drawLibrary(); }]], at);
  }
  const media = e.target.closest('.card.media[data-asset]');
  if (media) {
    const a = Core.asset(S.p, media.dataset.asset), used = S.p.clips.some(c => c.assetId === a.id);
    return popup(media, [['Add to the timeline', '', () => addAsset(a)], ['Remove from this project', '', () => { S.p.assets = S.p.assets.filter(x => x.id !== a.id); commit('Remove media'); }, { off: used }]], at);
  }
  if (e.target.closest('#stageWrap')) popup($('#stageWrap'), [['Save this frame as a picture', '', () => saveFrame()], item('Show video without effects', 'before', { on: S.before }), item('Full screen preview', 'full')], at);
}

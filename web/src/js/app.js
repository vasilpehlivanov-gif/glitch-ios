'use strict';
/* Startup, menus, keyboard, drop zone, panel sizes and the link to the Windows host. */
function initBars() {
  initMenuBar();
  $('.brand').onclick = () => Home.show().catch(fail);
  $('#bExport').replaceChildren(icon('export'), 'Export'); $('#bExport').onclick = exportDialog;
  $('#bHelp').replaceChildren(icon('help')); $('#bHelp').onclick = helpDialog;
  $('#searchBox').prepend(icon('search'));
  $('#pname').onchange = e => { S.p.name = e.target.value.trim() || 'Untitled Project'; e.target.value = S.p.name; commit('Rename project'); };
  const asp = $('#aspect'); asp.append(el('option', { value: '' }, 'Custom'), ...Object.keys(ASPECTS).map(a => el('option', { value: a }, a)));
  asp.onchange = () => { if (!asp.value) return; [S.p.width, S.p.height] = ASPECTS[asp.value]; Thumbs.src = null; resizePreview(); commit('Aspect ratio'); };
  const btn = (name, tip, fn, extra) => ib(name, tip, fn, extra);
  $('#tlbar').replaceChildren(
    btn('undo', 'Undo ({undo})', () => undo(), { id: 'bUndo' }), btn('redo', 'Redo ({redo})', () => undo(true), { id: 'bRedo' }), el('i', { class: 'sep' }),
    btn('split', 'Split at the playhead ({split})', () => Cmd.split(), { id: 'bSplit' }), btn('delLeft', 'Delete everything left of the playhead ({cutL})', () => Cmd.cutSide('l')), btn('delRight', 'Delete everything right of the playhead ({cutR})', () => Cmd.cutSide('r')),
    btn('dup', 'Duplicate ({dup})', () => Cmd.dup()), btn('trash', 'Delete ({del})', () => Cmd.del(), { id: 'bDel' }), btn('freeze', 'Freeze frame for 2 seconds', () => Cmd.freeze()), btn('marker', 'Add a marker ({marker})', () => Cmd.marker()),
    el('span', { class: 'grow' }),
    el('button', { class: 'chipBtn', id: 'bAddFx', 'data-tip': 'Pick an effect. It becomes a block under the video.', onclick: () => { showTab('fx'); } }, icon('fx'), 'Add effect'),
    btn('magnet', 'Snapping ({snap})', () => Cmd.snapToggle(), { id: 'bSnap' }), btn('zoomOut', 'Zoom out ({zoomOut})', () => Cmd.zoom(.75)), el('input', { type: 'range', id: 'zoom', min: 0, max: 1, step: .001, 'aria-label': 'Timeline zoom' }), btn('zoomIn', 'Zoom in ({zoomIn})', () => Cmd.zoom(1.33)), btn('fit', 'Fit the whole edit ({fit})', () => Cmd.fitZoom()));
  const q = el('select', { id: 'quality', 'aria-label': 'Preview quality', 'data-tip': 'Preview sharpness. Lower plays smoother. Export is always full quality.', onchange: e => { S.q = +e.target.value; store.set('q', S.q); resizePreview(); seekShow(); } }, [[1, 'Full quality'], [.5, 'Half quality'], [.25, 'Quarter quality']].map(([v, t]) => el('option', { value: v }, t)));
  S.q = opt('q'); q.value = S.q; S.snap = opt('snap'); S.loop = opt('startLoop');
  const toggle = (name, tip, key) => ib(name, tip, () => toggleView(key), { id: { loop: 'bLoop', before: 'bBefore', safe: 'bSafe' }[key], class: S[key] ? 'on' : '' });
  $('#transport').replaceChildren(
    el('div', { class: 'tcBox' }, el('b', { id: 'tc' }, '00:00:00'), el('span', { id: 'tcd' }, '00:00:00')),
    el('div', { class: 'playBox' }, ib('stepB', 'Back one frame ({back1})', () => Cmd.nudge(-1)), ib('play', 'Play or pause ({play})', togglePlay, { id: 'bPlay', class: 'play', filled: true }), ib('stepF', 'Forward one frame ({fwd1})', () => Cmd.nudge(1))),
    el('div', { class: 'viewBox' }, toggle('compare', 'Before: show the video without effects', 'before'), toggle('loop', 'Loop the selected item, or everything', 'loop'), toggle('safe', 'Safe areas for phone screens', 'safe'), q, ib('full', 'Full screen preview ({full})', fullscreen)));
  for (const id of ['fStart', 'fSong']) $('#' + id).onchange = e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) (id === 'fSong' ? Home.startSong(files) : Home.startMedia(files)).catch(fail); };
  for (const id of ['fMedia', 'fRelink', 'fProject']) $('#' + id).onchange = e => { const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; id === 'fMedia' ? importFiles(files) : id === 'fRelink' ? relink(files) : openProjectFile(files[0]); };
  $('#emptyImport').onclick = () => $('#fMedia').click();
}
function fullscreen() { document.fullscreenElement ? document.exitFullscreen() : $('#stageWrap').requestFullscreen(); }
function initSplitters() {
  const root = document.documentElement, set = (k, v) => { root.style.setProperty(k, v + 'px'); store.set(k, v); };
  for (const k of ['--libW', '--inspW', '--tlH']) { const v = store.get(k); if (v) root.style.setProperty(k, v + 'px'); }
  const bind = (id, move) => $(id).onpointerdown = e => { e.preventDefault(); document.body.classList.add('resizing'); drag(m => { move(m); layoutStage(); }, () => { document.body.classList.remove('resizing'); drawTimeline(); }); };
  bind('#splitL', m => set('--libW', clamp(m.clientX, 300, innerWidth * .46)));
  bind('#splitR', m => set('--inspW', clamp(innerWidth - m.clientX, 240, innerWidth * .34)));
  bind('#splitT', m => set('--tlH', clamp(innerHeight - m.clientY, 190, innerHeight * .65)));
}
const typing = e => e.target.matches('textarea, select, input:not([type=range]):not([type=checkbox])');
function onKey(e) {
  const busy = $('#dlg').open;
  if (e.key === 'Escape') {
    if ($('#menu').style.display === 'block') return closePopup();
    if (Helper.active) Helper.cancel(); else if (!busy && Home.open) { if (S.p.clips.length || S.p.assets.length) Home.hide(); } else if (!busy && S.sel.size) { S.sel.clear(); refresh(); }
    return;
  }
  const combo = Keys.combo(e); if (!combo) return;
  const hit = Keys.find(combo);
  if (hit && hit[0] === 'help') { e.preventDefault(); if (!exporting && !Loading.on) helpDialog(); return; }
  if (Loading.on) return;
  if (busy) return;
  const id = hit && hit[0];
  /* file commands work even while typing */
  if (['save', 'saveAs', 'export', 'open', 'import', 'settings', 'home'].includes(id) && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (Home.open && ['save', 'saveAs', 'export', 'import'].includes(id)) return; return hit[3](); }
  if (Home.open || typing(e)) return;
  if (!hit) { if ((e.ctrlKey || e.metaKey) && ['=', '+', '-', 'r', 'p', 'f'].includes(e.key.toLowerCase())) e.preventDefault(); return; }
  if (e.target.matches('input') && combo.includes('arrow')) return;
  if (id !== 'copy') e.preventDefault();
  if (id === 'play' && e.target.matches('button')) e.target.blur();
  hit[3]();
}
/* The Windows program asks the page to save before closing. */
function initHost() {
  const host = window.chrome?.webview; if (!host) return;
  host.addEventListener('message', async e => {
    if (e.data !== 'flush') return;
    if (exporting) return host.postMessage('close-busy');
    await autosave(); host.postMessage('close-ok');
  });
  host.postMessage('ready');
}
function initDrop() {
  let depth = 0; const zone = $('#dropzone'), files = e => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', e => { if (files(e)) { depth++; zone.hidden = false; } });
  addEventListener('dragleave', e => { if (files(e) && --depth <= 0) { depth = 0; zone.hidden = true; } });
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); depth = 0; zone.hidden = true; const got = [...e.dataTransfer.files]; if (!got.length || Loading.on || exporting) return; if (Home.open && !got.some(f => /\.glitch(\.json)?$|\.json$/i.test(f.name))) Home.startMedia(got).catch(fail); else importFiles(got); });
}
async function boot() {
  try {
    FX.init(); Fonts.init();
    Fonts.onLoad = () => { if (S.p) seekShow(); };
    initBars(); initTips(); Motion.init(); initSplitters(); initStage(); initTimeline(); initDrop();
    applyLook();
    setProjectQuiet(Core.newProject('Untitled Project', opt('aspect'), opt('fps')));
    initLibrary(); refresh();
    addEventListener('keydown', onKey);
    addEventListener('resize', () => { layoutStage(); drawTimeline(); });
    addEventListener('contextmenu', onContextMenu);
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.dirtyFile) autosave(); });
    initHost();
    await Projects.migrate().catch(e => console.warn('Older work could not be added to the library', e));
    const after = await startUp();
    document.body.dataset.ready = '1';
    await Splash.play(); await after?.();
  } catch (e) {
    console.error(e);
    document.body.replaceChildren(el('div', { class: 'fatal' }, el('h2', {}, 'GLITCH could not start'), el('p', {}, e.message)));
    window.chrome?.webview?.postMessage('ready');
  }
}
/* first project: set up state before the panels exist */
function setProjectQuiet(p) { S.p = p; S.h = new History(p); $('#pname').value = p.name; $('#aspect').value = opt('aspect'); resizePreview(); }
/* the start page, or straight back into the last project. Returns what is left to do after the startup animation. */
async function startUp() {
  if (!opt('home')) {
    const last = (await Projects.index().catch(() => [])).sort((a, b) => b.at - a.at)[0];
    if (last) { Loading.show(last.name); return () => Home.openProject(last.id).catch(async e => { fail(e); await Home.show(); }); }
    return null;
  }
  await Home.show(); return null;
}
boot();

'use strict';
/* Project files, export, start page, help. */
const safeName = n => n.replace(/[^\p{L}\p{N} _.-]/gu, '').trim() || 'glitch-video';
function download(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/* Real "Save as" window when the system offers it, otherwise the Downloads folder. */
async function pickSave(name, description, mime, ext) {
  if (window.showSaveFilePicker) {
    try { const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description, accept: { [mime]: [ext] } }] }); return { name: h.name, handle: h, write: async blob => { const w = await h.createWritable(); await w.write(blob); await w.close(); } }; }
    catch (e) { if (e.name === 'AbortError') return null; }
  }
  return { name, write: async blob => download(blob, name) };
}

/* ---------- project files ---------- */
let projectFile = null;
async function saveProject(asNew) {
  try {
    if (asNew || !projectFile) projectFile = await pickSave(safeName(S.p.name) + '.glitch', 'GLITCH project', 'application/json', '.glitch');
    if (!projectFile) return;
    await projectFile.write(new Blob([JSON.stringify(S.p)], { type: 'application/json' }));
    if (!projectFile.handle) projectFile = null;
    S.dirtyFile = false; toast('Project saved. It remembers your edit; keep the media files too.');
  } catch (e) { projectFile = null; fail(new Error('The project could not be saved. ' + e.message)); }
}
async function loadProject(p) {
  pause(); if (Helper.active) Helper.active = false;
  /* keep the last half second of edits in the project we are leaving */
  clearTimeout(saveTimer); if (hasWork() && S.p.id !== p.id && S.dirtyFile) await Projects.save(S.p).catch(fail);
  const moved = Core.migrate(p); p = moved.p; Core.validate(p); Core.tidy(p);
  const unknown = [...new Set(p.clips.filter(c => c.kind === 'fx' && !FX.byId[c.op]).map(c => c.op))];
  Loading.expect(p.assets.filter(a => !Media.get(a.id)).length);
  for (const a of p.assets) if (!Media.get(a.id)) {
    const s = await DB.get('media', a.id).catch(() => null);
    if (s) await Library.load(a.id, s.blob, a.name, a.type).catch(fail);
  }
  S.f = 0; S.sel.clear(); Thumbs.src = null; setProject(p); S.dirtyFile = false; await Fonts.ensureProject(p); autosave(); Cmd.fitZoom(); showTab(S.tab); seekShow();
  const missing = p.assets.filter(a => !Media.get(a.id)).length; if (missing) toast(`${many(missing, "media file")} could not be found. Use "Locate missing files" in the Media panel.`, true);
  const mf = Fonts.missing(p); if (mf.length) toast(`These fonts are not available, so a substitute is shown: ${mf.join(', ')}.`, true);
  if (moved.dropped) toast(`${moved.dropped} effects from the first prototype could not be carried over.`, true);
  if (unknown.length) toast(`Some effect blocks use effects this version does not have: ${unknown.join(', ')}.`, true);
}
async function openProjectFile(file) {
  try {
    let data; try { data = JSON.parse(await file.text()); } catch (e) { throw new Error(`"${file.name}" is not a GLITCH project file.`); }
    await Loading.run(data.name || file.name.replace(/\.glitch.*$|\.json$/i, ''), () => loadProject(data)); projectFile = null;
  } catch (e) { fail(e); }
}
async function relink(files) {
  let ok = 0;
  for (const a of S.p.assets.filter(a => !Media.get(a.id))) {
    const f = [...files].find(f => f.name === a.name && f.size === a.size);
    if (!f) continue;
    try { Object.assign(a, await Library.load(a.id, f, a.name, a.type)); await DB.put('media', a.id, { blob: f, name: a.name, type: a.type }); ok++; } catch (e) { fail(e); }
  }
  toast(ok ? `Reconnected ${many(ok, "file")}.` : 'No match. The name and size must be the same as the original.', !ok); commit('Relink'); showTab(S.tab);
}
/* "Project 3" instead of ten projects that are all called the same */
async function freeName() { const used = new Set((await Projects.index().catch(() => [])).map(e => e.name)); let n = used.size + 1; while (used.has('Project ' + n)) n++; return 'Project ' + n; }
async function newProject(name, aspect, fps) { projectFile = null; await loadProject(Core.newProject(name || await freeName(), aspect, fps)); }

/* ---------- export ---------- */
let exporting = null;
async function exportDialog() {
  pause();
  if (!Core.duration(S.p)) return toast('Add something to the timeline first.');
  const sup = await Exporter.support();
  const pick = (id, list, def) => { const s = el('select', { id }, list.map(([v, t]) => el('option', { value: v }, t))); s.value = def; return s; };
  const line = (label, help, node) => el('div', { class: 'row2' }, el('label', {}, label, help ? info(help) : null), node);
  const name = el('input', { value: safeName(S.p.name), id: 'xn', class: 'wide' }), size = pick('xs', [['720', '720p'], ['1080', '1080p'], ['1440', '1440p'], ['2160', '4K']], opt('exSize')), fps = pick('xf', [...new Set([24, 25, 30, 60, S.p.fps])].map(v => [v, v + ' fps']), opt('exFps') === 'project' ? S.p.fps : opt('exFps')),
    q = pick('xq', [['small', 'Smaller file'], ['balanced', 'Balanced'], ['best', 'Best quality']], opt('exQuality')), aud = el('input', { type: 'checkbox', checked: true }), c = primary(),
    rng = pick('xr', [['all', 'Entire project'], ...(c ? [['sel', 'Selected item only']] : [])], 'all');
  const prog = el('progress', { max: 1, value: 0 }), msg = el('p', { class: 'muted', id: 'xmsg' }), actions = el('div', { class: 'btns' });
  prog.hidden = true;
  const go = el('button', { class: 'primary', id: 'xgo', disabled: !sup.video, onclick: async () => {
    const out = await pickSave(safeName(name.value) + '.mp4', 'MP4 video', 'video/mp4', '.mp4');
    if (!out) return;
    const abort = exporting = new AbortController(); go.disabled = true; prog.hidden = false; actions.replaceChildren(el('button', { onclick: () => abort.abort() }, 'Cancel export'));
    const short = +size.value, portrait = S.p.height > S.p.width, ar = S.p.width / S.p.height;
    const width = Math.round((portrait ? short : short * ar) / 2) * 2, height = Math.round((portrait ? short / ar : short) / 2) * 2, t0 = performance.now();
    try {
      const r = await Exporter.run(S.p, { width, height, fps: +fps.value, quality: q.value, audio: aud.checked, signal: abort.signal, from: rng.value === 'sel' ? c.start : 0, to: rng.value === 'sel' ? c.start + c.dur : undefined,
        onProgress: (p, i, n) => { prog.value = p; const s = (performance.now() - t0) / 1000; msg.textContent = `Rendering frame ${i} of ${n}, ${s.toFixed(0)} s so far` + (p > .05 ? `, about ${Math.ceil(s / p - s)} s left` : ''); } });
      await out.write(r.blob);
      window.lastExport = r;
      msg.textContent = `Saved and checked: ${out.name}, ${width} × ${height}, ${r.seconds.toFixed(1)} s, ${(r.blob.size / 1048576).toFixed(1)} MB.` + (out.handle ? '' : ' It is in your Downloads folder.') + (r.audioCodec === 'opus' ? ' The sound is Opus because AAC is not available here; some players need AAC.' : '');
      actions.replaceChildren(el('button', { onclick: () => download(r.blob, out.name) }, 'Save another copy'));
    } catch (e) {
      msg.textContent = e.name === 'AbortError' ? 'Export canceled. No file was saved and your project is unchanged.' : 'Export failed: ' + e.message; actions.replaceChildren(); if (e.name !== 'AbortError') console.error(e);
    }
    exporting = null; go.disabled = false; prog.hidden = true; FX.resetHistory(); seekShow();
  } }, 'Export');
  const d = dialog('Export video',
    line('File name', null, name), line('Size', 'Bigger is sharper and takes longer.', size), line('Frame rate', 'Pictures per second.', fps),
    line('Quality', 'Higher keeps more detail and makes a bigger file.', q), line('Include sound', null, aud), line('Range', null, rng),
    el('p', { class: 'muted' }, `MP4 with H.264 video and ${sup.audio === 'opus' ? 'Opus' : 'AAC'} sound. Keep the window in front while it renders.`), sup.video ? null : el('p', { class: 'warn' }, 'Video encoding is not available on this computer.'), prog, msg, el('div', { class: 'btns' }, go), actions);
  d.onclose = () => { exporting?.abort(); d.onclose = null; };
}

/* ---------- help ---------- */
const HELP = [
  ['How do I add an effect?', 'Move the playhead where it should start and click an effect. A block appears on the effects lane under the video.'],
  ['How do I change how long an effect lasts?', 'Drag the left or right edge of its block, or select it and type a length in seconds on the right.'],
  ['How do I put one effect on the whole video?', 'Select the block and press "Whole video".'],
  ['Can I stack effects?', 'Yes. Add another block over the same time. It gets its own lane, and the top lane is applied first.'],
  ['How do I cut a clip?', 'Put the playhead where you want the cut and press {split}.'], ['How do I remove a gap?', 'Select the clip and press {ripple}.'],
  ['How do I make text move?', 'Select a title, open Animate on the left and click a card.'], ['How do I cut to the music?', 'Open Beats, press Find beats, select a clip, then press Cut selected clip.'],
  ['Why is playback slow?', 'Heavy effects take work. Choose a lower preview quality under the picture. The export is still full quality.'],
  ['What is a keyframe?', 'A saved value at one moment. With two, the value moves smoothly between them.']];
function helpDialog() {
  const q = el('input', { placeholder: 'Search the help', class: 'wide', type: 'search', 'aria-label': 'Search the help' }), list = el('div', { class: 'faq' }), keys = el('div', { class: 'keys' });
  const all = [...ACTIONS.filter(a => Keys.get(a[0])).map(a => [Keys.label(a[0]), a[1]]), ['Ctrl+wheel', 'Zoom the timeline'], ['Alt+drag', 'Skip snapping']];
  const draw = () => { const t = q.value.toLowerCase(), h = HELP.map(x => x.map(withKeys)).filter(h => (h[0] + h[1]).toLowerCase().includes(t)), k = all.filter(k => k.join(' ').toLowerCase().includes(t));
    list.replaceChildren(...(h.length ? h.map(([a, b]) => el('details', { name: 'faq' }, el('summary', {}, a), el('p', {}, b))) : [el('p', { class: 'muted' }, 'No answer matches that.')]));
    keys.replaceChildren(...k.map(([a, b]) => el('div', {}, el('span', {}, b), el('span', { class: 'caps' }, a.split('+').map(x => el('kbd', {}, x)))))); };
  q.oninput = draw; draw();
  const d = dialog('Help', el('div', { class: 'two' }, el('div', {}, q, list), el('div', {}, el('h3', {}, 'Keyboard'), keys, el('div', { class: 'btns' }, el('button', { onclick: () => settingsDialog('Shortcuts') }, icon('key'), 'Change shortcuts'), el('button', { onclick: () => licenses(helpDialog) }, 'Licenses and credits')))));
  d.classList.add('bigDlg');
}

/* ---------- licenses and credits ---------- */
const LICENSE_NAMES = { OFL: 'SIL Open Font License 1.1', APACHE2: 'Apache License 2.0' };
let creditTab = 'app';
function licenses(back) {
  pause(); const go = t => { creditTab = t; licenses(back); }, tabs = [['app', 'GLITCH'], ['fonts', `Fonts (${Fonts.bundled.length})`], ['other', 'Other parts']];
  const nav = el('div', { class: 'seg' }, tabs.map(([id, t]) => el('button', { class: id === creditTab ? 'on' : '', onclick: () => go(id) }, t))), page = el('div', { class: 'credPage' });
  if (creditTab === 'app') {
    const n = (v, t) => el('div', {}, el('b', {}, v), el('span', {}, t));
    page.append(el('div', { class: 'credHero' }, el('div', { class: 'lLogo' }, el('div', { class: 'brand' }, 'GLITCH'), [0, 1, 2].map(i => el('span', { style: `--k:${i}` }, 'GLITCH'))), el('p', {}, `Version ${VERSION}. A music-video editor that runs on your computer.`)),
      el('div', { class: 'credNums' }, n(FX.list.length, 'effects'), n(TEXT_ANIMS.length + CLIP_ANIMS.length, 'animations'), n(Object.keys(TRANSITIONS).length, 'transitions'), n(SFX.length, 'sounds')),
      el('p', {}, 'The effects, animations, transitions, sounds and backgrounds were made for GLITCH. The sounds are calculated by the app, so there is nothing to clear before you publish a video.'),
      el('p', { class: 'muted' }, 'The LAB 15 looks are original code made to resemble the looks in the GLITCH LAB demo video. No plugin code or files were used.'));
    page.querySelectorAll('.credNums b').forEach(b => Motion.count(b, +b.textContent));
  } else if (creditTab === 'other') {
    const part = (t, by, text) => el('div', { class: 'credPart' }, el('b', {}, t), el('span', { class: 'muted' }, by), el('p', {}, text));
    page.append(part('Microsoft Edge WebView2', 'Microsoft Corporation', 'Draws the window. It is part of Windows. The header file used to build GLITCH has a BSD-style license, which is included with the source code.'),
      part('webview', 'The webview project', 'GLITCH finds WebView2 on your computer the same way this open-source library does. MIT license.'),
      part('Google Fonts', 'Hundreds of type designers', 'All bundled fonts come from this collection. Each designer is listed under Fonts.'));
  } else {
    const q = el('input', { type: 'search', class: 'wide', placeholder: 'Search a font or a designer', 'aria-label': 'Search fonts' }), list = el('div', { class: 'credList' }), count = el('p', { class: 'muted' });
    const seen = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); const n = e.target.querySelector('b'); Fonts.load(n.textContent).then(() => { n.style.fontFamily = `"${n.textContent}"`; n.classList.add('in'); }); }), { root: page, rootMargin: '120px' });
    const row = f => { const d = el('details', { name: 'fontcredit' }, el('summary', {}, el('b', {}, f.family), el('span', { class: 'tag' }, f.license === 'OFL' ? 'OFL' : 'Apache')), el('p', { class: 'muted' }, f.copyright.replace(/\\(.)/g, '$1').replace(/^(Copyright \(c\) \d+, )(?=Copyright)/, '')), el('pre', {}, 'Loading…'));
      d.ontoggle = () => { if (!d.open || d.dataset.got) return; d.dataset.got = 1; fetch('licenses/' + f.file.replace(/\.\w+$/, '.txt')).then(r => r.ok ? r.text() : Promise.reject()).then(t => d.querySelector('pre').textContent = t.trim(), () => d.querySelector('pre').textContent = LICENSE_NAMES[f.license]); }; seen.observe(d); return d; };
    const fill = () => { const t = q.value.trim().toLowerCase(), l = Fonts.bundled.filter(f => (f.family + ' ' + f.copyright).toLowerCase().includes(t)); count.textContent = t ? `${l.length} found` : 'Free to use in your videos, also paid ones. Click a font to read its license.'; list.replaceChildren(...l.map(row)); };
    q.oninput = fill; fill(); page.append(el('div', { class: 'credFind' }, q, count), list);
  }
  dialog.back = back; const d = dialog('Licenses and credits', nav, page); d.classList.add('bigDlg', 'credits'); Motion.pill(nav, 'credits');
  if (!calm() && creditTab !== 'fonts') [...page.children].forEach((n, i) => n.animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 45, easing: SMOOTH, fill: 'backwards' }));
}

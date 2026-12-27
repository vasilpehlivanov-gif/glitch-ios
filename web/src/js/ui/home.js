'use strict';
/* Start page: new project, your projects, settings and help. */
const SHAPES = [['9:16', 'Phone', 9, 16], ['16:9', 'YouTube', 16, 9], ['1:1', 'Square', 12, 12], ['4:5', 'Post', 11, 14], ['4:3', 'Old TV', 14, 10.5]];
const fileTitle = files => (files[0]?.name || '').replace(/\.[^.]+$/, '').slice(0, 60);
const hasWork = () => S.p && (S.p.clips.length || S.p.assets.length);
const Home = {
  open: false, q: '', sort: 'edited',
  async show() {
    pause(); if (Helper.active) Helper.cancel(); if ($('#dlg').open) $('#dlg').close();
    if (hasWork()) await Projects.save(S.p, Projects.thumbnail()).catch(fail);
    const was = this.open, box = $('#home'); this.open = true; this.q = ''; box.getAnimations().forEach(a => a.cancel()); box.classList.remove('leaving'); box.hidden = false; await this.draw(); box.querySelector('.homeMain').scrollTop = 0;
    if (!was && !Splash.running && !$('#splash')) { sliceWipe(box, { ms: 380, seed: 2 }); this.enter(60); }
    this.live(); Motion.pill($('#home .shapes'), 'shapes'); document.querySelectorAll('#home .tool em').forEach(n => Motion.count(n, +n.textContent)); document.activeElement?.blur?.();
  },
  hide() {
    if (!this.open) return;
    const box = $('#home'); this.open = false; closePopup(); layoutStage(); drawTimeline();
    const end = () => { if (this.open) return; box.hidden = true; box.classList.remove('leaving'); box.getAnimations().forEach(a => a.cancel()); };
    if (calm()) return end();
    box.classList.add('leaving'); sliceWipe(box, { out: true, ms: 340, seed: 6 }).then(end);
  },
  /* gone at once: the loading screen already covers it */
  drop() { if (!this.open) return; this.open = false; closePopup(); const box = $('#home'); box.hidden = true; box.classList.remove('leaving'); box.getAnimations().forEach(a => a.cancel()); },
  /* start a new project behind the loading screen, then do something in it */
  async start(then, name = '', aspect = opt('aspect')) { const title = name || await freeName(); return Loading.run(title, async () => { await newProject(title, aspect, opt('fps')); await then?.(); }); },
  startMedia(files) { return this.start(() => importFiles(files), fileTitle(files)); },
  startSong(files) { return this.start(async () => { showTab('beats'); const got = await importFiles(files); if (got.some(a => a.type === 'audio')) { Loading.set(.83, 'Finding the beats'); findBeats(); await new Promise(r => setTimeout(r, 60)); } }, fileTitle(files)); },
  /* a tool opens the project you were in; without one it opens a new project */
  tool(tab, set) { const go = () => { set?.(); showTab(tab); }; return hasWork() ? (this.hide(), go()) : this.start(go); },
  async draw() {
    const list = await Projects.index(), box = $('#home'), latest = [...list].sort((a, b) => b.at - a.at)[0];
    box.replaceChildren(this.side(latest), el('div', { class: 'homeMain' }, this.top(), this.tools(), ...this.library(list, latest)));
  },
  side(latest) {
    const nav = (ic, label, fn, on) => el('button', { class: on ? 'on' : '', onclick: fn }, icon(ic), label);
    const now = hasWork() && latest && latest.id === S.p.id, back = latest && el('button', { class: 'resume', id: now ? 'nBack' : 'nResume', onclick: () => now ? this.hide() : this.openProject(latest.id).catch(fail) },
      latest.thumb ? el('img', { src: latest.thumb, alt: '' }) : el('i'), el('span', {}, el('em', {}, now ? 'Back to' : 'Continue'), el('b', {}, latest.name)), icon('play', true));
    return el('aside', {}, el('div', { class: 'brand' }, 'GLITCH'),
      nav('home', 'Home', () => $('.homeMain').scrollTo({ top: 0, behavior: 'smooth' }), true), nav('folder', 'Open project file', () => $('#fProject').click()),
      el('hr'), nav('gear', 'Settings', () => settingsDialog('General')), nav('key', 'Shortcuts', () => settingsDialog('Shortcuts')), nav('help', 'Help', () => helpDialog()),
      el('span', { class: 'grow' }), back || null, el('p', { class: 'muted' }, `Version ${VERSION}. Everything stays on this PC.`));
  },
  top() {
    const shapes = el('div', { class: 'shapes', role: 'radiogroup', 'aria-label': 'Shape of the new project' }, SHAPES.map(([a, label, w, h]) => el('button', { role: 'radio', 'data-aspect': a, 'aria-checked': String(a === opt('aspect')), 'data-tip': `${label}, ${a}`,
      onclick: ev => { store.set('aspect', a); for (const b of shapes.querySelectorAll('button')) b.setAttribute('aria-checked', String(b === ev.currentTarget)); Motion.pill(shapes, 'shapes'); } }, el('i', { style: `width:${w}px;height:${h}px` }), label)));
    const banner = el('div', { class: 'banner', onpointermove: e => { const r = banner.getBoundingClientRect(); this.mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; this.over = 1; }, onpointerleave: () => this.over = 0 },
      el('canvas', { id: 'bannerCv', 'aria-hidden': 'true' }), el('button', { id: 'nGo', class: 'create', onclick: () => this.start().catch(fail) }, el('span', { class: 'plus' }, icon('plus')), el('b', {}, 'Create project')), shapes);
    const card = (id, cls, title, note, art, fn) => el('button', { id, class: 'way ' + cls, onclick: fn }, el('span', { class: 'art', 'aria-hidden': 'true' }, art), el('b', {}, title), el('span', { class: 'sub' }, note));
    const heights = [5, 9, 16, 30, 14, 9, 22, 12, 34, 18, 10, 26, 13, 8, 32, 16, 9, 24, 12, 6];
    return el('div', { class: 'homeTop' }, banner,
      card('nVideo', 'wVideo', 'Start with a video', 'Pick a clip and go.', [el('i'), el('i'), el('i', {}, icon('play', true))], () => $('#fStart').click()),
      card('nSong', 'wSong', 'Start with a song', 'GLITCH finds the beats.', heights.map((h, i) => el('i', { class: i % 4 === 0 ? 'hit' : '', style: `height:${h * 2}px;--d:${i * -.11}s` })), () => $('#fSong').click()),
      card('nLyrics', 'wLyrics', 'Lyric video', 'Paste words, get titles.', ['say it', 'louder', 'again'].map((w, i) => el('i', { style: `--d:${i * .5}s` }, w)), () => lyricsDialog()),
      el('button', { class: 'lab', id: 'nLab', onclick: () => this.tool('lab') }, el('canvas', { id: 'labCv', width: 300, height: 380, 'aria-hidden': 'true' }), el('span', { class: 'labText' }, el('span', {}, 'LAB 15'), el('b', { id: 'labName' }, 'Heat Map'), el('span', { class: 'dots' }, LAB_SHOW.map(() => el('i'))))));
  },
  tools() {
    const t = (id, ic, label, n, tab, set) => el('button', { class: 'tool', 'data-tool': id, onclick: () => Promise.resolve(this.tool(tab, set)).catch(fail) }, el('span', { class: 'box' }, icon(ic)), el('b', {}, label), el('em', {}, n));
    return el('section', {}, el('h2', {}, 'Tools'), el('div', { class: 'tools' },
      t('fx', 'fx', 'Effects', FX.list.length, 'fx', () => L.cat.fx = 'All'), t('looks', 'layers', 'Looks', LOOKS.length, 'fx', () => L.cat.fx = 'Looks'), t('titles', 'text', 'Titles', TITLE_PRESETS.length, 'text', () => L.cat.text = 'Titles'), t('fonts', 'font', 'Fonts', Fonts.bundled.length, 'text', () => L.cat.text = 'All fonts'),
      t('anim', 'anim', 'Animations', TEXT_ANIMS.length + CLIP_ANIMS.length, 'anim'), t('trans', 'trans', 'Transitions', Object.keys(TRANSITIONS).length, 'trans'), t('sfx', 'sound', 'Sounds', SFX.length, 'audio', () => L.audio = 'extra'), t('bg', 'image', 'Backgrounds', BACKGROUNDS.length, 'media', () => L.media = 'extra')));
  },
  library(list, latest) {
    const grid = el('div', { class: 'projects' });
    const fill = () => {
      const shown = list.filter(e => e.name.toLowerCase().includes(this.q.toLowerCase())).sort(this.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : this.sort === 'length' ? (a, b) => b.seconds - a.seconds : (a, b) => b.at - a.at);
      grid.replaceChildren(...(shown.length ? shown.map(e => this.card(e, latest && e.id === latest.id)) : [list.length ? el('p', { class: 'muted' }, 'No project has that name.') : el('div', { class: 'noProj' }, el('i'), el('i'), el('i'), el('i'), el('p', {}, 'Your projects go here.'))]));
    };
    const search = el('input', { type: 'search', placeholder: 'Search projects', 'aria-label': 'Search projects', value: this.q, oninput: e => { this.q = e.target.value; fill(); } });
    const sort = el('select', { 'aria-label': 'Sort projects', onchange: e => { this.sort = e.target.value; fill(); } }, [['edited', 'Last edited'], ['name', 'Name'], ['length', 'Longest first']].map(([v, t]) => el('option', { value: v }, t))); sort.value = this.sort;
    fill();
    return [el('div', { class: 'homeHead' }, el('h2', {}, 'Projects'), ...(list.length ? [search, sort] : [])), grid];
  },
  /* the page assembles itself: every block arrives in strips, one after another */
  enter(wait = 0) {
    if (calm()) return;
    [...document.querySelectorAll('#home .banner, #home .way, #home .lab, #home .tool, #home .homeHead, #home .proj, #home .noProj')].slice(0, 26).forEach((n, i) => {
      const at = wait + (n.matches('.tool') ? 230 + i * 22 : n.matches('.proj, .homeHead, .noProj') ? 420 + i * 14 : i * 60);
      n.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], at).finished.then(() => sliceWipe(n, { ms: 360, n: n.matches('.banner, .lab') ? 13 : 5, seed: i + 3 })).catch(() => {});
    });
  },
  /* moving pictures: the banner and the LAB card. Both stop when the start page is not on screen. */
  live() {
    if (this.loop) return;
    let banner = null, star = null, bcv = null, last = 0, press = 0, tick = 0, lab = null; const t0 = performance.now() - 8000; this.mouse = this.mouse || [.5, .5];
    const src = document.createElement('canvas'), flat = document.createElement('canvas'); src.width = 450; src.height = 570; flat.width = 300; flat.height = 380;
    try { star = new Shade(src, STAR_FRAG, { preserveDrawingBuffer: true }); } catch (e) { console.warn(e); }
    const paint = (t, all) => {
      const cv = $('#bannerCv');
      if (cv && cv !== bcv) { banner?.kill(); bcv = cv; try { banner = new Shade(cv, BANNER_FRAG); } catch (e) { banner = null; console.warn(e); } }
      if (banner) { const r = cv.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1); banner.size(r.width * k, r.height * k); press += ((this.over ? 1 : 0) - press) * .16; banner.draw(t, { M: this.mouse, P: press, Q: $('#nGo')?.matches(':active') ? 1.6 : 0 }); }
      const out = $('#labCv');
      if (star && out && out.offsetParent && (all || tick++ % 2 === 0)) {
        const i = Math.floor(t / 2.8) % LAB_SHOW.length, d = FX.byId[LAB_SHOW[i]], local = t % 2.8; star.draw(t); const g = flat.getContext('2d'); g.drawImage(src, 0, 0, 300, 380);
        const pic = FX.render(flat, { op: d.id, p: FX.defaults(d.id) }, { time: t, frame: Math.floor(t * 30), beatAge: t % .5, prog: local / 2.8, key: 'home' + d.id }), x = out.getContext('2d'); x.drawImage(pic, 0, 0, 300, 380);
        /* a short tear when the effect changes */
        if (local < .22 && !all) for (let k = 0; k < 9; k++) { const y = Math.floor(Track.rand(k + Math.floor(t * 24)) * 360), h = 6 + Track.rand(k * 3 + 1) * 34; x.drawImage(out, 0, y, 300, h, (Track.rand(k * 5 + Math.floor(t * 24)) - .5) * 130, y, 300, h); }
        if (lab !== i || $('#labName').textContent !== d.name) { lab = i; $('#labName').textContent = d.name; document.querySelectorAll('#home .dots i').forEach((n, k) => n.classList.toggle('on', k === i)); }
      }
    };
    this.paint = paint;
    const step = now => {
      if (!this.open) { this.loop = 0; banner?.kill(); star?.kill(); return; }
      this.loop = requestAnimationFrame(step); if (document.hidden || $('#dlg').open || now - last < 30 || Splash.running && !$('#splashLogo')) return; last = now;
      try { paint((now - t0) / 1000); } catch (e) { console.warn(e); cancelAnimationFrame(this.loop); this.loop = 0; this.open && (this.live = () => {}); }
    };
    if (calm()) { try { paint(9.5, true); } catch (e) { console.warn(e); } return; }
    this.loop = requestAnimationFrame(step);
  },
  card(e, latest) {
    const mins = Math.floor(e.seconds / 60), len = `${mins}:${String(Math.floor(e.seconds % 60)).padStart(2, '0')}`;
    const open = () => this.openProject(e.id).catch(fail);
    const more = ib('more', 'More', ev => { ev.stopPropagation(); this.menu(e, ev.currentTarget); }, { class: 'sm more' });
    const card = el('div', { class: 'proj', tabindex: '0', 'data-id': e.id, id: latest ? 'nContinue' : null, onclick: open, onkeydown: ev => { if (ev.key === 'Enter' && ev.target === card) open(); }, oncontextmenu: ev => { ev.preventDefault(); ev.stopPropagation(); this.menu(e, card, { x: ev.clientX, y: ev.clientY }); } },
      el('div', { class: 'shot' }, e.thumb ? el('img', { src: e.thumb, alt: '' }) : icon('media'), el('span', { class: 'len' }, len)),
      el('div', { class: 'projRow' }, el('b', {}, e.name), more),
      el('span', { class: 'muted' }, `Edited ${ago(e.at)}`));
    return card;
  },
  menu(e, anchor, at) {
    popup(anchor, [['Open', '', () => this.openProject(e.id).catch(fail)],
      ['Rename', '', () => ask('Rename project', e.name, async n => { if (!n) return; await Projects.rename(e.id, n); if (S.p.id === e.id) { S.p.name = n; $('#pname').value = n; S.h.commit(S.p, 'Rename'); } this.draw(); })],
      ['Duplicate', '', async () => { await Projects.duplicate(e.id); this.draw(); }],
      ['Save a copy as a file', '', async () => { const p = await Projects.get(e.id), out = await pickSave(safeName(p.name) + '.glitch', 'GLITCH project', 'application/json', '.glitch'); if (out) await out.write(new Blob([JSON.stringify(p)], { type: 'application/json' })); }],
      '-', ['Delete', '', () => this.remove(e)]], at);
  },
  remove(e) {
    const go = async () => {
      await Projects.remove(e.id);
      if (S.p.id === e.id) { S.f = 0; S.sel.clear(); setProject(Core.newProject('Untitled Project', opt('aspect'), opt('fps'))); }
      const card = document.querySelector(`.proj[data-id="${e.id}"]`); if (card && !calm()) await sliceWipe(card, { out: true, ms: 300, n: 7 }); await this.draw(); toast(`Deleted "${e.name}".`);
    };
    if (!opt('confirmDelete')) return go().catch(fail);
    dialog('Delete project', el('p', {}, `Delete "${e.name}"? This cannot be undone. Your original media files are not touched.`),
      el('div', { class: 'btns end' }, el('button', { onclick: () => $('#dlg').close() }, 'Keep it'), el('button', { class: 'primary', id: 'delYes', onclick: () => { $('#dlg').close(); go().catch(fail); } }, 'Delete')));
  },
  async openProject(id) {
    const entry = (await Projects.index()).find(e => e.id === id);
    return Loading.run(entry?.name || 'Project', async () => {
      /* if the project itself is gone, use the newest recovery copy of it */
      let p = await Projects.get(id);
      if (!p) p = [await DB.get('kv', 'autosave'), ...((await DB.get('kv', 'snapshots')) || [])].find(s => s?.project?.id === id)?.project;
      if (!p) throw new Error('That project could not be read from this PC.');
      projectFile = null; await loadProject(p);
    });
  }
};
const ago = t => { const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' minutes ago' : s < 86400 ? Math.round(s / 3600) + ' hours ago' : s < 86400 * 14 ? Math.round(s / 86400) + ' days ago' : new Date(t).toLocaleDateString(); };
const LAB_SHOW = ['lab_heat', 'lab_phantom', 'lab_void', 'lab_asciifire', 'lab_glitter', 'lab_stardust', 'lab_coderain'];

/* ---------- lyric video: one timed title per line, over a background ---------- */
/* Break a long line where it leaves the biggest letters, and return the size that fits. */
function fitLine(text, look, W, H) {
  const g = document.createElement('canvas').getContext('2d'); g.font = `${look.italic ? 'italic ' : ''}${look.bold ? 'bold ' : ''}100px "${look.font}", sans-serif`;
  const words = text.split(/\s+/), unit = Math.min(W, H) / 1080, room = W * .84 / unit, tall = H * .6 / unit, wide = s => g.measureText(look.upper ? s.toUpperCase() : s).width / 100 + [...s].length * (look.tracking || 0) / (look.size || 160); let best = null;
  for (let n = 1; n <= Math.min(5, words.length); n++) {
    const rows = [], goal = wide(text) / n; let row = '';
    for (const w of words) { const next = row ? row + ' ' + w : w; if (row && rows.length < n - 1 && wide(next) - goal > goal - wide(row)) { rows.push(row); row = w; } else row = next; } rows.push(row);
    const size = Math.floor(Math.min(look.size || 160, room / Math.max(...rows.map(wide)), tall / (rows.length * (look.leading || 1.05))));
    if (!best || size > best.size * 1.12) best = { size, content: rows.join('\n') };
  }
  return best;
}
async function makeLyrics({ lines, preset, background, seconds, song }) {
  const [, look] = preset; await Fonts.load(look.text.font);
  await Home.start(async () => {
    const p = S.p, dur = Math.max(2, Math.round(seconds * p.fps)), total = dur * lines.length, lane = p.tracks.find(t => t.type === 'video' && !t.locked);
    if (background) { await addBackground(background, 0); const c = p.clips.find(c => c.kind === 'media'); if (c) c.dur = total; }
    lines.forEach((line, i) => {
      const fit = fitLine(line, look.text, p.width, p.height), c = Core.newClip('text', lane.id, i * dur, dur, { text: Object.assign(Text.defaults(), look.text, { size: fit.size, content: fit.content }), anim: clone(look.anim) });
      for (const k of ['in', 'out']) if (c.anim[k]) { if (!ANIM_BY_ID.has(c.anim[k].id)) c.anim[k] = null; else c.anim[k].dur = Math.min(c.anim[k].dur || ANIM_BY_ID.get(c.anim[k].id).dur, seconds * .4); }
      p.clips.push(c);
    });
    if (song) await importFiles([song]).then(got => { const a = got[0]; if (a && !p.clips.some(c => c.assetId === a.id)) addAsset(a, 0, null, true); });
    S.sel.clear(); commit('Lyric video'); S.h = new History(p); Cmd.fitZoom(); setFrame(Math.min(total - 1, Math.round(dur * .5))); refresh(); showTab('text');
    toast(`${many(lines.length, "title")} placed, ${seconds} s each. Drag them on the timeline to match the song.`);
  }, 'Lyric video');
}
function lyricsDialog() {
  const box = el('textarea', { rows: 8, id: 'lyText', placeholder: 'One line for each title', 'aria-label': 'Lyrics', oninput: () => sum() });
  const groups = [...new Set(TITLE_PRESETS.map(p => p[2]))], style = el('select', { id: 'lyStyle', 'aria-label': 'Title style' }, groups.map(g => el('optgroup', { label: g }, TITLE_PRESETS.map((p, i) => p[2] === g ? el('option', { value: i }, p[0]) : null))));
  style.value = TITLE_PRESETS.findIndex(p => p[0] === 'Lyric line');
  const bg = el('select', { 'aria-label': 'Background' }, el('option', { value: '' }, 'None'), BACKGROUNDS.map((b, i) => el('option', { value: i }, b.name))); bg.value = BACKGROUNDS.findIndex(b => b.name === 'Neon Night');
  const secsEach = el('select', { 'aria-label': 'Time for each line', onchange: () => sum() }, [1, 1.5, 2, 3, 4, 5].map(n => el('option', { value: n }, n + ' s'))); secsEach.value = 2;
  const song = el('input', { type: 'file', accept: 'audio/*', hidden: true, id: 'lySong', onchange: () => { pick.lastChild.textContent = song.files[0]?.name || 'Choose a song'; } }), pick = el('button', { class: 'pickSong', onclick: () => song.click() }, icon('audio'), el('span', {}, 'Choose a song')), note = el('span', { class: 'muted grow' }), go = el('button', { class: 'primary', id: 'lyGo' }, 'Create lyric video');
  const lines = () => box.value.split('\n').map(l => l.trim()).filter(Boolean), sum = () => { const n = lines().length; note.textContent = n ? `${many(n, "title")}, ${n * secsEach.value} s` : ''; go.disabled = !n || n > 300; };
  go.onclick = () => { $('#dlg').close(); makeLyrics({ lines: lines(), preset: TITLE_PRESETS[+style.value], background: bg.value === '' ? null : BACKGROUNDS[+bg.value], seconds: +secsEach.value, song: song.files[0] }).catch(fail); };
  const row = (label, node) => el('div', { class: 'row2' }, el('label', {}, label), node);
  const d = dialog('Lyric video', el('p', { class: 'muted' }, 'Every line becomes its own title, one after another.'), box, row('Title style', style), row('Background', bg), row('Time for each line', secsEach), row('Song (optional)', pick), song, el('div', { class: 'btns end' }, note, go)); d.dataset.keep = 1; sum(); box.focus();
}

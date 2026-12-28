'use strict';
/* Edit, Explore and Settings pages. */
Object.assign(Home, {
  tab: 'home',
  async show() {
    pause(); if (Helper.active) Helper.cancel(); Sheets.close(); if ($('#dlg').open) $('#dlg').close();
    if (hasWork()) await Projects.save(S.p, Projects.thumbnail()).catch(fail);
    const was = this.open; this.open = true; await this.go('home', true); if (!was && !$('#splash')) { this.enter(40); } this.live();
  },
  async go(tab, force) {
    if (this.tab === tab && !force && this.open) return $('#' + tab).scrollTo({ top: 0, behavior: 'smooth' }); const from = ['home', 'explore', 'prefs'].indexOf(this.tab), to = ['home', 'explore', 'prefs'].indexOf(tab); this.tab = tab; Live.clear();
    if (tab === 'home') await this.draw(); if (tab === 'explore') this.explore(); if (tab === 'prefs') Prefs.draw(); if (tab !== 'explore') this.libraryBack();
    for (const id of ['home', 'explore', 'prefs']) $('#' + id).hidden = id !== tab; const box = $('#' + tab); if (tab === 'explore') { drawLibrary(); Motion.pill(box.querySelector('.seg'), 'explore'); } if (tab === 'prefs') Motion.pill($('#themeSeg'), 'theme'); if (!force && !calm() && from !== to) box.animate([{ transform: `translateX(${to > from ? 46 : -46}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: SMOOTH }); document.body.dataset.page = tab; Chrome.update(); if (tab === 'home') this.live();
  },
  hide() { if (!this.open) return; const box = $('#' + this.tab); const end = () => { if (!this.open) for (const id of ['home', 'explore', 'prefs']) { $('#' + id).hidden = true; $('#' + id).getAnimations().forEach(a => a.cancel()); } }; this.off(); if (calm()) return end(); sliceWipe(box, { out: true, ms: 320, seed: 6 }).then(end); },
  drop() { if (!this.open) return; this.off(); for (const id of ['home', 'explore', 'prefs']) $('#' + id).hidden = true; },
  off() { this.open = false; this.libraryBack(); document.body.dataset.page = 'editor'; closePopup(); Live.clear(); Chrome.update(); requestAnimationFrame(() => { layoutStage(); drawTimeline(); }); },
  /* the library lives in the panel; Explore borrows it */
  libraryBack() { const l = $('#library'); if (l.parentNode.id !== 'sheet') $('#sheet').append(l, $('#inspector')); },
  tool(tab, set) { const go = () => { set?.(); Sheets.library(tab, L.cat[tab], { fx: L.cat.fx === 'Looks' ? 'Looks' : 'Effects', lab: 'LAB 15', text: 'Text', anim: 'Animations', trans: 'Transitions', audio: 'Audio', media: 'Backgrounds', beats: 'Beats' }[tab]); }; return hasWork() ? (this.hide(), go()) : this.newVideo().then(ok => ok && go()); },
  async newVideo() { const f = await pickFiles('media'); if (!f.length) return false; await this.startMedia(f); return true; },
  async draw() {
    const list = await Projects.index(), box = $('#home'), latest = [...list].sort((a, b) => b.at - a.at)[0], tile = (cls, id, title, note, fn, ...art) => el('button', { class: 'tile ' + cls, id, onclick: () => Promise.resolve(fn()).catch(fail) }, el('span', { class: 'art', 'aria-hidden': 'true' }, ...art), el('b', {}, title), note ? el('em', {}, note) : null);
    const heights = [6, 11, 20, 34, 16, 10, 25, 14, 36, 20, 12, 28, 15, 9], t = (id, ic, label, tab, set) => el('button', { class: 'tool', 'data-tool': id, onclick: () => Promise.resolve(this.tool(tab, set)).catch(fail) }, el('span', { class: 'box glass' }, icon(ic)), el('b', {}, label));
    box.replaceChildren(el('header', { class: 'homeBar' }, el('div', { class: 'brand' }, 'GLITCH')),
      el('div', { class: 'hero' }, el('button', { class: 'tile big', id: 'nGo', onclick: () => this.newVideo().catch(fail), onpointermove: e => { const r = e.currentTarget.getBoundingClientRect(); this.mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; this.over = 1; }, onpointerleave: () => this.over = 0 }, el('canvas', { id: 'bannerCv' }), el('span', { class: 'plus' }, icon('plus')), el('b', {}, 'New video')),
        tile('song', 'nSong', 'From a song', null, async () => { const f = await pickFiles('audio', false); if (f.length) await this.startSong(f); }, ...heights.map((h, i) => el('i', { class: i % 4 === 0 ? 'hit' : '', style: `height:${h}px;--d:${i * -.13}s` }))), tile('lyr', 'nLyrics', 'Lyric video', null, () => lyricsDialog(), el('i', {}, 'louder'))),
      el('div', { class: 'tools' }, t('fx', 'fx', 'Effects', 'fx', () => L.cat.fx = 'All'), t('looks', 'layers', 'Looks', 'fx', () => L.cat.fx = 'Looks'), t('text', 'text', 'Titles', 'text', () => L.cat.text = 'Titles'), t('fonts', 'font', 'Fonts', 'text', () => L.cat.text = 'All fonts'), t('anim', 'anim', 'Animate', 'anim'), t('sfx', 'sound', 'Sounds', 'audio', () => L.audio = 'extra'), t('beats', 'beats', 'Beats', 'beats'), t('bg', 'image', 'Scenes', 'media', () => L.media = 'extra')),
      el('button', { class: 'labWide', id: 'nLab', onclick: () => Promise.resolve(this.tool('lab')).catch(fail) }, el('canvas', { id: 'labCv', width: 300, height: 380 }), el('span', { class: 'labText' }, el('span', {}, 'LAB 15'), el('b', { id: 'labName' }, 'Heat Map'), el('span', { class: 'dots' }, LAB_SHOW.map(() => el('i'))))),
      el('div', { class: 'homeHead' }, el('h2', {}, 'Projects'), el('button', { class: 'pillBtn glass', onclick: () => pickFiles('project', false).then(f => f[0] && openProjectFile(f[0])).catch(fail) }, icon('folder'), 'Open file')),
      list.length ? el('div', { class: 'projects' }, list.sort((a, b) => b.at - a.at).map(e => this.card(e, latest?.id === e.id))) : el('div', { class: 'noProj' }, icon('media'), el('p', {}, 'Your projects show up here.'), el('p', { class: 'muted' }, 'Tap New video to start one.')));
  },
  explore() {
    const box = $('#explore'); if (!['fx', 'lab', 'text', 'anim', 'trans'].includes(S.tab)) S.tab = 'lab'; const row = el('div', { class: 'seg wide' }, [['lab', 'LAB 15'], ['fx', 'Effects'], ['text', 'Titles'], ['anim', 'Motion'], ['trans', 'Cuts']].map(([id, n]) => el('button', { class: S.tab === id ? 'on' : '', onclick: () => { S.tab = id; L.q = ''; $('#search').value = ''; this.explore(); drawLibrary(); Motion.list($('#libBody')); } }, n))), find = el('button', { class: 'round glass', 'aria-label': 'Search', onclick: () => { const b = $('#searchBox'); b.hidden = !b.hidden; if (!b.hidden) $('#search').focus(); else { L.q = ''; $('#search').value = ''; drawLibrary(); } } }, icon('search'));
    $('#library').hidden = false; $('#searchBox').hidden = true; box.replaceChildren(el('header', { class: 'pageBar' }, el('h1', {}, 'Explore'), find), row, $('#library')); Motion.pill(row, 'explore');
  },
  enter(wait = 0) { if (calm()) return; [...document.querySelectorAll('#home .tile, #home .tool, #home .labWide, #home .homeHead, #home .proj, #home .noProj')].slice(0, 24).forEach((n, i) => n.animate([{ transform: 'translateY(38px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: wait + i * 34, easing: 'cubic-bezier(.2,1.25,.3,1)', fill: 'backwards' })); }
});
/* in Explore a card opens a video with that effect on it */
{
  const fx = applyFx, look = addLook, an = applyAnim, tx = applyTransition, title = addText; let pass = false;
  const first = (run, needs = true) => { if (!Home.open || pass) return false; (async () => { if (hasWork()) Home.hide(); else if (!await Home.newVideo()) return; pass = true; try { run(); } finally { pass = false; } })().catch(fail); return true; };
  applyFx = op => { if (!first(() => fx(op))) fx(op); }; addLook = (l, at, t) => { if (!first(() => look(l, at, t))) look(l, at, t); }; applyAnim = (a, t) => { if (!first(() => an(a, t))) an(a, t); }; applyTransition = (id, at) => { if (!first(() => tx(id, at))) tx(id, at); }; addText = (p, at) => first(() => title(p, at)) ? null : title(p, at);
}
/* ---------- settings page ---------- */
const Prefs = {
  row: (name, help, node) => el('div', { class: 'pRow' }, el('div', {}, el('b', {}, name), help ? el('p', { class: 'muted' }, help) : null), node),
  draw() {
    const save = (k, v) => { store.set(k, v); applySettings(k); Native.tap(); if (k === 'theme' || k === 'accent' || k === 'lessMotion') { applyLook(); Chrome.update(); } }, tick = (k, n, h) => this.row(n, h, el('input', { type: 'checkbox', class: 'switch', checked: !!opt(k), 'aria-label': n, onchange: e => save(k, e.target.checked) }));
    const sel = (k, l, n, h) => { const s = el('select', { 'aria-label': n, onchange: () => save(k, l[s.selectedIndex][0]) }, l.map(([, t]) => el('option', {}, t))); s.selectedIndex = Math.max(0, l.findIndex(([v]) => v === opt(k))); return this.row(n, h, s); }, link = (ic, n, f) => el('button', { class: 'pRow link', onclick: f }, icon(ic), el('b', {}, n), icon('right')), box = (t, ...k) => [el('h4', {}, t), el('div', { class: 'pBox glass' }, ...k)];
    const theme = el('div', { class: 'seg wide', id: 'themeSeg' }, [['system', 'Automatic'], ['dark', 'Dark'], ['light', 'Light']].map(([v, t]) => el('button', { class: opt('theme') === v ? 'on' : '', onclick: () => { save('theme', v); for (const b of theme.querySelectorAll('button')) b.classList.toggle('on', b.textContent === t); Motion.pill(theme, 'theme'); } }, t)));
    const sw = el('div', { class: 'swatches' }, Object.entries(ACCENTS).map(([k, [n, c]]) => el('button', { class: 'swatch' + (opt('accent') === k ? ' on' : ''), style: `background:${c}`, 'aria-label': n, onclick: e => { save('accent', k); for (const b of sw.children) b.classList.toggle('on', b === e.currentTarget); } }))), used = el('b', {}, '…'); navigator.storage?.estimate?.().then(async e => { const n = Native.on ? (await Native.call('storage').catch(() => null))?.bytes || 0 : 0; used.textContent = Math.round(((e.usage || 0) + n) / 1048576) + ' MB'; });
    $('#prefs').replaceChildren(el('header', { class: 'pageBar' }, el('h1', {}, 'Settings')),
      ...box('Look', theme, this.row('Color', null, sw), tick('lessMotion', 'Less motion', 'Turns off animations in the app.')), ...box('Start', tick('splash', 'Startup animation', null), tick('splashSound', 'Sound in the animation', null)),
      ...box('Editing', sel('fxLen', FX_LENGTHS, 'New effect length'), sel('fxFade', [[0, 'None'], [.15, 'Very short'], [.4, 'Soft'], [1, 'Slow']], 'New effect fade'), sel('imageLen', [1, 2, 3, 4, 6, 10].map(n => [n, n + ' s']), 'Photo length'), sel('titleLen', [2, 3, 4, 6, 10].map(n => [n, n + ' s']), 'Title length'), tick('snap', 'Snapping', 'Clips stick to cuts, beats and the needle.')),
      ...box('Export', sel('exSize', [['720', '720p'], ['1080', '1080p'], ['1440', '2K'], ['2160', '4K']], 'Size'), sel('exFps', [['project', 'Same as project'], [24, '24 fps'], [30, '30 fps'], [60, '60 fps']], 'Frame rate')),
      ...box('Storage', this.row('Used on this phone', 'GLITCH keeps a copy of the videos you add.', used), link('trash', 'Remove files no project uses', async () => { const n = await Projects.cleanMedia(); toast(n ? `Removed ${many(n, 'file')}.` : 'Nothing to remove.'); this.draw(); })),
      ...box('About', link('help', 'Help', () => helpDialog()), link('star', 'Licenses and credits', () => licenses()), this.row('Version', null, el('span', { class: 'muted' }, VERSION))), el('p', { class: 'muted foot' }, 'Everything stays on this phone. Nothing is uploaded.')); Motion.pill(theme, 'theme'); if (!calm()) [...$('#prefs').children].forEach((n, i) => n.animate([{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: Math.min(i, 10) * 24, easing: SMOOTH, fill: 'backwards' }));
  }
};
ICONS.right = 'M9 5l7 7-7 7';

/* ---------- help, in touch words ---------- */
Keys.label = id => ({ marker: 'Beats, Tap tempo' }[id] || ACTIONS.find(a => a[0] === id)?.[1] || '');
const TOUCH = [['move', 'Move through the video', 'Slide the timeline with one finger. The needle stays in the middle.'], ['zoomIn', 'See more or less time', 'Pinch the timeline with two fingers.'], ['split', 'Cut a clip', 'Put the needle on the spot, tap Edit, then Split.'], ['adjust', 'Change how long something is', 'Tap it, then drag its white ends.'], ['dup', 'Move a clip', 'Hold it until it lifts, then drag it.'], ['fx', 'Add an effect', 'Put the needle where it starts, tap Effects and pick one. It gets its own block under the video.'], ['text', 'Place a title or a clip', 'Tap it, then drag it on the picture. Two fingers change its size and turn it.'], ['trans', 'Add a transition', 'Tap the small button between two clips.'], ['beats', 'Cut to the music', 'Add a song, open Beats and tap Find beats. Then select a clip and tap Cut selected clip.'], ['compare', 'Compare with the original', 'Hold the split-picture button next to Undo.'], ['speed', 'Playback stutters', 'Heavy effects take work, so GLITCH draws a smaller preview. The exported video is always full size.']];
function helpDialog() { const d = dialog('Help', el('div', { class: 'steps2' }, TOUCH.map(([ic, a, b]) => el('div', {}, icon(ic), el('b', {}, a), el('p', {}, b))))); d.classList.add('bigDlg'); }

'use strict';
/* Left panel: media, audio, titles and fonts, effects, the LAB 15, transitions, animations, beats. */
const TABS = [['media', 'media', 'Media'], ['audio', 'audio', 'Audio'], ['text', 'text', 'Text'], ['fx', 'fx', 'Effects'], ['lab', 'lab', 'LAB 15'], ['trans', 'trans', 'Transitions'], ['anim', 'anim', 'Animate'], ['beats', 'beats', 'Beats']];
const L = { cat: { fx: 'All', anim: 'All', text: 'Titles', trans: 'All' }, q: '', animTarget: 'text', animKind: 'i', cyr: false, media: 'files', audio: 'files', beatFx: '' };
const segControl = (items, cur, set) => el('div', { class: 'seg' }, items.map(([v, t]) => el('button', { class: v === cur ? 'on' : '', 'data-seg': v, onclick: () => { set(v); $('#libBody').scrollTop = 0; drawLibrary(); Motion.list($('#libBody')); } }, t)));
const has = (...s) => !L.q || s.join(' ').toLowerCase().includes(L.q);

function initLibrary() {
  $('#tabs').replaceChildren(...TABS.map(([id, ic, name]) => el('button', { class: 'tab', id: 'tab-' + id, 'aria-label': name, onclick: () => showTab(id) }, icon(ic), el('span', {}, name))));
  $('#search').oninput = e => { L.q = e.target.value.trim().toLowerCase(); drawLibrary(); };
  showTab(S.tab);
}
function showTab(id) { S.tab = id; L.q = ''; $('#search').value = ''; const b = $('#libBody'); b.scrollTop = 0; drawLibrary(); Motion.list(b); }
function libraryRefresh() {
  if (S.tab === 'media' || S.tab === 'audio' || S.tab === 'beats' || S.tab === 'trans') return drawLibrary();
  if (S.tab === 'anim' && Thumbs.key && Thumbs.current() !== Thumbs.key) return drawLibrary();
  if (S.tab === 'fx' || S.tab === 'lab') { if (Thumbs.key && Thumbs.current() !== Thumbs.key) return drawLibrary(); const c = primary(), op = c && c.kind === 'fx' ? c.op : null; for (const n of $('#libBody').querySelectorAll('.card.fx')) n.classList.toggle('on', n.dataset.op === op); drawLibHead(); }
}

/* ---------- thumbnails: one lazy queue for every preview card ---------- */
const Thumbs = {
  src: null, key: '', queue: [], timer: 0, obs: null,
  reset(root) {
    this.queue = []; this.obs?.disconnect();
    this.obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { this.obs.unobserve(e.target); this.queue.push(e.target); this.run(); } }), { root, rootMargin: '150px' });
  },
  add(cv, draw) { cv._draw = draw; this.obs.observe(cv); },
  run() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = 0; const t = performance.now();
      while (this.queue.length && performance.now() - t < 14) { const cv = this.queue.shift(); if (cv.isConnected) try { cv._draw(); } catch (e) { console.error(e); } }
      if (this.queue.length) this.run();
    }, 8);
  },
  /* 4:3 picture for preview cards: the video under the playhead, else the first one, else the built-in scene. */
  current() {
    const visual = c => c.kind === 'media' && trackOf(c).type === 'video' && Media.get(c.assetId)?.still;
    const c = S.p && (clipUnder(S.f) || S.p.clips.filter(visual).sort((a, b) => a.start - b.start)[0]);
    return c && visual(c) ? c.assetId : 'sample';
  },
  source() {
    const key = this.current();
    if (this.src && this.key === key) return this.src;
    const out = this.src || document.createElement('canvas'); out.width = 240; out.height = 180; const g = out.getContext('2d');
    const from = key === 'sample' ? sampleArt() : Media.get(key).still;
    const s = Math.max(240 / from.width, 180 / from.height); g.drawImage(from, (240 - from.width * s) / 2, (180 - from.height * s) * .28, from.width * s, from.height * s);
    this.src = out; this.key = key;
    return out;
  }
};
/* A drawn scene (not a photo) so previews work before anything is imported. */
let sampleCv = null;
function sampleArt() {
  if (sampleCv) return sampleCv;
  const c = sampleCv = document.createElement('canvas'); c.width = 480; c.height = 360; const g = c.getContext('2d');
  const R = Track.rand, grad = (x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, v]) => l.addColorStop(o, v)); return l; };
  const disc = (x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  /* evening sky with a low sun */
  g.fillStyle = grad(0, 0, 0, 300, [[0, '#0d1440'], [.35, '#3b2a7a'], [.62, '#c2456f'], [.8, '#ff8a4c'], [1, '#ffd27a']]); g.fillRect(0, 0, 480, 360);
  for (let i = 0; i < 70; i++) disc(R(i) * 480, R(i + 90) * 120, R(i + 7) * 1.3 + .3, R(i + 7) * 1.3 + .3, `rgba(255,255,255,${.3 + R(i + 3) * .7})`);
  const halo = g.createRadialGradient(345, 205, 20, 345, 205, 110); halo.addColorStop(0, '#fff3c4'); halo.addColorStop(.36, '#ffe08acc'); halo.addColorStop(1, '#ff9a5000'); g.fillStyle = halo; g.fillRect(230, 90, 230, 230); disc(345, 205, 42, 42, '#fff2c8');
  /* two rows of buildings with lit windows */
  for (const [color, base, lo, hi, seed] of [['#2c2458', 300, 40, 120, 11], ['#110f26', 330, 20, 105, 47]]) {
    for (let x = -10, i = seed; x < 480; i++) {
      const w = 26 + R(i) * 36, h = lo + R(i + 5) * (hi - lo); g.fillStyle = color; g.fillRect(x, base - h, w, h + 60);
      for (let y = base - h + 8; y < base - 6; y += 13) for (let wx = x + 5; wx < x + w - 7; wx += 10) if (R(wx * 13 + y * 7) > .68) { g.fillStyle = R(wx + y) > .7 ? '#63f0e6' : '#ffd36b'; g.fillRect(wx, y, 4, 6); }
      x += w + 2;
    }
  }
  g.fillStyle = grad(0, 318, 0, 360, [[0, '#1a1232'], [1, '#05040c']]); g.fillRect(0, 318, 480, 42);
  for (let i = 0; i < 40; i++) { g.fillStyle = R(i + 2) > .5 ? '#ff7a5955' : '#5ce6e655'; g.fillRect(R(i) * 470, 322 + R(i + 1) * 34, 10 + R(i + 4) * 36, 2); }
  /* person in a hoodie, lit from the right */
  g.fillStyle = grad(120, 0, 330, 0, [[0, '#141722'], [.62, '#252b3f'], [1, '#c2566a']]);
  g.beginPath(); g.moveTo(112, 360); g.bezierCurveTo(118, 278, 150, 250, 190, 236); g.bezierCurveTo(150, 196, 158, 82, 228, 76); g.bezierCurveTo(300, 72, 318, 190, 276, 234); g.bezierCurveTo(322, 248, 350, 280, 356, 360); g.fill();
  disc(230, 154, 47, 62, '#0b0a12');
  disc(232, 162, 36, 49, grad(196, 0, 270, 0, [[0, '#6a3f36'], [.6, '#c4826a'], [1, '#ffb08a']]));
  g.fillStyle = '#120c12'; g.beginPath(); g.moveTo(195, 150); g.bezierCurveTo(198, 100, 268, 98, 270, 148); g.bezierCurveTo(245, 128, 222, 140, 195, 150); g.fill();
  disc(218, 158, 7, 3, '#160d10'); disc(249, 158, 7, 3, '#160d10'); disc(220, 157, 1.6, 1.6, '#fff'); disc(251, 157, 1.6, 1.6, '#fff');
  g.strokeStyle = '#4a221f'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(209, 149); g.lineTo(227, 147); g.moveTo(240, 147); g.lineTo(258, 149); g.moveTo(235, 162); g.lineTo(230, 179); g.lineTo(239, 180); g.moveTo(219, 193); g.quadraticCurveTo(233, 199, 248, 192); g.stroke();
  g.strokeStyle = '#ffd86b'; g.lineWidth = 3; g.beginPath(); g.arc(233, 232, 38, .45, 2.7); g.stroke(); disc(234, 270, 6, 6, '#ffe9a8');
  g.strokeStyle = '#ece6f2'; g.lineWidth = 3; g.beginPath(); g.moveTo(206, 232); g.lineTo(202, 292); g.moveTo(262, 232); g.lineTo(268, 288); g.stroke();
  return c;
}
let hoverRaf = 0;
function hoverLoop(card, draw, rest) {
  card.onpointerenter = () => { if (calm()) return; cancelAnimationFrame(hoverRaf); const t0 = performance.now(); let n = 0; const step = () => { if (!card.isConnected) return; try { draw((performance.now() - t0) / 1000, n++); } catch (e) { return; } hoverRaf = requestAnimationFrame(step); }; step(); };
  card.onpointerleave = () => { cancelAnimationFrame(hoverRaf); try { rest(); } catch (e) {} };
}

/* ---------- drag a card onto the timeline or the picture ---------- */
function dragCard(card, label, drop, click) {
  card.onpointerdown = e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const x0 = e.clientX, y0 = e.clientY; let ghost = null;
    drag(m => {
      if (!ghost && Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return;
      if (!ghost) { ghost = el('div', { class: 'ghost' }, label); document.body.append(ghost); }
      ghost.style.left = m.clientX + 12 + 'px'; ghost.style.top = m.clientY + 12 + 'px';
      const over = document.elementFromPoint(m.clientX, m.clientY)?.closest('#timeline, #stageWrap'); ghost.classList.toggle('ok', !!over);
    }, up => {
      if (!ghost) return click && up.type === 'pointerup' && click();
      ghost.remove(); const at = document.elementFromPoint(up.clientX, up.clientY);
      if (at?.closest('#timeline')) drop(Math.max(0, Math.round(frameAt(up.clientX))), at.closest('.lane')?.dataset.track);
      else if (at?.closest('#stageWrap')) drop(S.f);
    });
  };
  card.onkeydown = e => { if (e.key === 'Enter' && click) click(); };
}

/* ---------- panel heads ---------- */
function drawLibHead() {
  const head = $('#libHead'), kids = [];
  if (S.tab === 'fx' || S.tab === 'lab') {
    const s = el('select', { id: 'fxLen', 'aria-label': 'Length of new effect blocks', onchange: e => store.set('fxLen', e.target.value) }, FX_LENGTHS.map(([v, t]) => el('option', { value: v }, t))); s.value = fxLength();
    const c = primary();
    kids.push(el('div', { class: 'row2' }, el('span', { class: 'muted' }, 'New effect length'), s, info('How long an effect block is when you add it. You can change any block afterwards by dragging its edges.')));
    if (swappable()) kids.push(el('p', { class: 'note' }, `Clicking a card swaps your ${clipName(c)} block. Press + to add another one.`));
  }
  head.replaceChildren(...kids);
}
function cats(list) {
  const side = $('#cats');
  if (!list) { side.hidden = true; return; }
  side.hidden = false;
  side.replaceChildren(...list.map(([id, label, count]) => el('button', { class: L.cat[S.tab] === id ? 'on' : '', onclick: () => { L.cat[S.tab] = id; L.q = ''; $('#search').value = ''; $('#libBody').scrollTop = 0; drawLibrary(); Motion.list($('#libBody')); } }, el('span', {}, label || id), count != null ? el('em', {}, count) : null)));
}

/* ---------- effects ---------- */
function fxCard(d, big) {
  const cv = el('canvas', { width: 240, height: 180 });
  const render = (time, frame, prog) => {
    const g = cv.getContext('2d'), out = FX.render(Thumbs.source(), { op: d.id, p: FX.defaults(d.id) }, { time, frame, beatAge: time % .5, prog, thumb: true });
    g.clearRect(0, 0, 240, 180); g.drawImage(out, 0, 0, 240, 180);
  };
  const still = () => render(1.2, 36, .55);
  Thumbs.add(cv, still);
  const favs = store.get('favs', []), sel = primary();
  const star = el('button', { class: 'fav' + (favs.includes(d.id) ? ' on' : ''), 'aria-label': 'Favorite', 'data-tip': 'Keep in Favorites.', onclick: e => { e.stopPropagation(); const f = store.get('favs', []), i = f.indexOf(d.id); i < 0 ? f.push(d.id) : f.splice(i, 1); store.set('favs', f); star.classList.toggle('on', i < 0); if (L.cat.fx === 'Favorites') drawLibrary(); } }, icon('star'));
  const add = el('button', { class: 'add', 'aria-label': 'Add ' + d.name, 'data-tip': 'Add as a new block at the playhead.', onclick: e => { e.stopPropagation(); addFx(d.id); } }, icon('plus'));
  const card = el('div', { class: 'card fx' + (big ? ' big' : '') + (sel && sel.kind === 'fx' && sel.op === d.id ? ' on' : ''), tabindex: '0', 'data-op': d.id, style: `--c:${FX_COLORS[d.cat] || '#666'}` },
    el('div', { class: 'pic' }, cv, star, add), el('div', { class: 'cap', 'data-tip': d.help }, d.name));
  hoverLoop(card, (t, n) => render(1.2 + t, 36 + n, (t / 2.4) % 1), still);
  dragCard(card, d.name, (at, lane) => addFx(d.id, { at, trackId: lane }), () => applyFx(d.id));
  return card;
}
function drawFx(body) {
  const favs = store.get('favs', []), recent = store.get('recent', []);
  const groups = [...new Set(FX.list.map(e => e.cat))];
  cats([['All', 'All', FX.list.length], ['Looks', 'Looks', LOOKS.length], ['Favorites', 'Favorites', favs.length], ['Recent', 'Recent'], ...groups.map(g => [g, g, FX.list.filter(e => e.cat === g).length])]);
  const c = L.cat.fx;
  if (c === 'Looks') return drawLooks(body);
  const list = L.q ? FX.list.filter(d => has(d.name, d.cat, d.help)) : c === 'All' ? FX.list : c === 'Favorites' ? FX.list.filter(d => favs.includes(d.id)) : c === 'Recent' ? recent.map(id => FX.byId[id]).filter(Boolean) : FX.list.filter(d => d.cat === c);
  if (!list.length) return body.replaceChildren(el('p', { class: 'muted' }, c === 'Favorites' && !L.q ? 'No favorites yet. Press the star on any effect.' : 'Nothing matches that search.'));
  body.replaceChildren(el('div', { class: 'grid' }, list.map(d => fxCard(d))));
}
function drawLab(body) {
  cats(null);
  const list = FX.list.filter(e => e.cat === 'LAB 15' && has(e.name, e.help));
  body.replaceChildren(
    el('div', { class: 'labHead' }, el('h3', {}, 'LAB 15'), el('p', {}, 'The fifteen looks from the GLITCH LAB video, rebuilt for this editor.'),
      el('button', { class: 'primary', onclick: labReel }, 'Place all 15 across the video')),
    el('div', { class: 'grid two' }, list.map(d => fxCard(d, true))));
}

/* ---------- media and audio ---------- */
function mediaCard(a) {
  const m = Media.get(a.id);
  const card = el('div', { class: 'card media', tabindex: '0', 'data-asset': a.id },
    el('div', { class: 'pic' }, m?.thumb ? el('img', { src: m.thumb, alt: '', draggable: false }) : icon(a.type === 'audio' ? 'audio' : 'media'), a.duration ? el('span', { class: 'len' }, a.duration.toFixed(1) + ' s') : null,
      el('button', { class: 'add', 'aria-label': 'Add to timeline', 'data-tip': 'Add to the timeline.', onclick: e => { e.stopPropagation(); addAsset(a); } }, icon('plus'))),
    el('div', { class: 'cap', title: a.name }, m ? a.name : 'Offline: ' + a.name));
  dragCard(card, a.name, (at, lane) => addAsset(a, at, lane), () => addAsset(a));
  return card;
}
function drawMedia(body, audio) {
  cats(null);
  const key = audio ? 'audio' : 'media', seg = segControl(audio ? [['files', 'Your sounds'], ['extra', `Sound effects (${SFX.length})`]] : [['files', 'Your files'], ['extra', `Backgrounds (${BACKGROUNDS.length})`]], L[key], v => L[key] = v);
  if (L[key] === 'extra') { body.replaceChildren(seg); return audio ? drawSfx(body) : drawBackgrounds(body); }
  const list = S.p.assets.filter(a => (a.type === 'audio') === audio && has(a.name));
  const offline = S.p.assets.some(a => !Media.get(a.id));
  body.replaceChildren(...[seg,
    el('button', { class: 'drop', onclick: () => $('#fMedia').click() }, icon('plus'), el('b', {}, audio ? 'Import a song or sound' : 'Import video or pictures'), el('span', {}, 'or drop files anywhere in the window')),
    offline ? el('button', { class: 'warnBtn', onclick: () => $('#fRelink').click() }, 'Locate missing files') : null,
    list.length ? el('div', { class: 'grid' }, list.map(mediaCard)) : el('p', { class: 'muted' }, audio ? 'No sound imported yet. Sound inside your videos plays from the video itself.' : 'Nothing imported yet.')].filter(Boolean));
}

/* ---------- titles and fonts ---------- */
const TITLE_PRESETS = [
  ['Artist name', { text: { content: 'ARTIST NAME', font: 'Anton', size: 200 }, anim: { in: { id: 't_stagger_smash', dur: .6 }, out: { id: 't_fade_out', dur: .3 }, loop: '' } }],
  ['Song title', { text: { content: 'song title', font: 'Archivo Black', size: 120 }, anim: { in: { id: 't_letter_scramble_in', dur: .9 }, out: { id: 't_blur_out', dur: .4 }, loop: '' } }],
  ['Lyric line', { text: { content: 'your lyric goes here', font: 'Montserrat', size: 72, bold: true, shadow: 6 }, anim: { in: { id: 't_word_rise_stagger', dur: .7 }, out: { id: 't_fade_out', dur: .3 }, loop: '' }, y: .32 }],
  ['Terminal', { text: { content: '> now playing_', font: 'VT323', size: 100, color: '#43ff6b', glow: 18, glowColor: '#1aff55' }, anim: { in: { id: 't_typewriter', dur: 1 }, out: null, loop: 't_terminal_flicker' }, y: .3 }],
  ['Red stamp', { text: { content: 'OUT NOW', font: 'Anton', size: 260, color: '#e8001c' }, anim: { in: { id: 't_smash_in', dur: .35 }, out: { id: 't_digital_glitch_out', dur: .3 }, loop: 't_beat_pop' } }],
  ['Glitch hook', { text: { content: 'GLITCH', font: 'Rubik Glitch', size: 250 }, anim: { in: { id: 't_digital_glitch_in', dur: .5 }, out: { id: 't_pixel_disassemble', dur: .5 }, loop: 't_chromatic_jitter' } }],
  ['Date and place', { text: { content: 'SOFIA  27.12', font: 'Space Mono', size: 56, tracking: 10 }, anim: { in: { id: 't_tracking_gather', dur: .9 }, out: { id: 't_fade_out', dur: .4 }, loop: '' }, y: .38 }],
  ['Credits', { text: { content: 'dir. your name\nedit. your name', font: 'EB Garamond', size: 56 }, anim: { in: { id: 't_credit_roll_rise', dur: 1.6 }, out: { id: 't_fade_out', dur: .8 }, loop: '' } }]];
const fontStyles = () => [...new Set(Fonts.bundled.map(f => f.style))].sort();
function fontCard(family, meta) {
  const sample = el('span', { class: 'sample' }, (primary()?.kind === 'text' ? primary().text.content.split('\n')[0] : '') || family);
  const card = el('div', { class: 'card font', tabindex: '0', 'data-font': family }, sample, el('em', {}, family));
  Thumbs.obs.observe(card);
  card._draw = () => Fonts.load(family).then(() => sample.style.fontFamily = `"${family}"`);
  const use = () => {
    const sel = selected().filter(c => c.kind === 'text');
    Fonts.load(family);
    if (!sel.length) return addText({ text: { font: family, content: 'YOUR TITLE', size: 160 } });
    sel.forEach(c => c.text.font = family); commit('Font ' + family);
  };
  dragCard(card, family, at => addText({ text: { font: family, content: 'YOUR TITLE', size: 160 } }, at), use);
  return card;
}
function drawText(body) {
  const list = [['Titles', 'Titles', TITLE_PRESETS.length], ['All fonts', 'All fonts', Fonts.bundled.length], ...fontStyles().map(s => [s, s, Fonts.bundled.filter(f => f.style === s).length]), ['This PC', 'This PC', Fonts.local.length || null]];
  cats(list);
  const c = L.cat.text;
  if (c === 'Titles' && !L.q) {
    const make = ([name, preset]) => {
      const cv = el('canvas', { width: 240, height: 135 });
      let size = 0;
      /* big enough to read on the card, small enough to fit whatever the font */
      const fit = g => { g.font = `${preset.text.italic ? 'italic ' : ''}${preset.text.bold ? 'bold ' : ''}100px "${preset.text.font}", sans-serif`; const w = Math.max(...preset.text.content.split('\n').map(l => g.measureText(preset.text.upper ? l.toUpperCase() : l).width)); return Math.min(330, 165000 / Math.max(1, w)); };
      const draw = (t, len) => { const g = cv.getContext('2d'); size = size || fit(g); g.fillStyle = '#000'; g.fillRect(0, 0, 240, 135); Text.draw(g, 240, 135, { ...Text.defaults(), ...preset.text, size, tracking: 0, glow: preset.text.glow || 0 }, preset.anim, t, len, { age: t % .5, index: Math.floor(t * 2), period: .5 }); };
      Thumbs.add(cv, () => Fonts.load(preset.text.font).then(() => draw(1.5, 3)));
      const card = el('div', { class: 'card title', tabindex: '0' }, el('div', { class: 'pic wide' }, cv), el('div', { class: 'cap' }, name));
      hoverLoop(card, t => draw(t % 3, 3), () => draw(1.5, 3));
      dragCard(card, name, at => addText(preset, at), () => addText(preset));
      return card;
    };
    const groups = [...new Set(TITLE_PRESETS.map(p => p[2]))];
    return body.replaceChildren(el('button', { class: 'drop slim', onclick: () => addText() }, icon('plus'), el('b', {}, 'Add plain title')), ...groups.flatMap(g => [el('h4', {}, g), el('div', { class: 'grid' }, TITLE_PRESETS.filter(p => p[2] === g).map(make))]));
  }
  if (c === 'This PC' && !L.q) return body.replaceChildren(...[el('button', { class: 'drop slim', onclick: () => Fonts.loadLocal().then(n => { drawLibrary(); toast(`Found ${many(n, "font")} on this PC.`); }, fail) }, icon('folder'), el('b', {}, 'List the fonts installed on this PC')), ...Fonts.local.map(f => fontCard(f))]);
  const fonts = Fonts.bundled.filter(f => (L.q ? has(f.family, f.style) : c === 'All fonts' || f.style === c) && (!L.cyr || f.cyr));
  const cyr = el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: L.cyr, onchange: e => { L.cyr = e.target.checked; drawLibrary(); } }), 'Cyrillic only');
  body.replaceChildren(el('div', { class: 'row2' }, el('span', { class: 'muted' }, many(fonts.length, "font")), cyr), ...fonts.map(f => fontCard(f.family)));
}

/* ---------- transitions ---------- */
function drawTrans(body) {
  const groups = [...new Set(Object.values(TRANSITIONS).map(t => t.group))];
  cats([['All', 'All', Object.keys(TRANSITIONS).length], ...groups.map(g => [g, g, Object.values(TRANSITIONS).filter(t => t.group === g).length])]);
  const c = L.cat.trans;
  const list = Object.entries(TRANSITIONS).filter(([, t]) => L.q ? has(t.name, t.help) : c === 'All' || t.group === c);
  const shot = hue => { const o = document.createElement('canvas'); o.width = 240; o.height = 180; const g = o.getContext('2d'); g.filter = hue; g.drawImage(Thumbs.source(), 0, 0); return o; };
  let A = null, B = null;
  const items = list.map(([id, t]) => {
    const cv = el('canvas', { width: 240, height: 180 });
    const draw = p => { A = A || shot('none'); B = B || shot('hue-rotate(160deg) saturate(1.3) brightness(1.15)'); const g = cv.getContext('2d'); g.drawImage(FX.transition(A, B, id, p, .6, 0), 0, 0); };
    Thumbs.add(cv, () => draw(.45));
    const card = el('div', { class: 'card', tabindex: '0', 'data-trans': id }, el('div', { class: 'pic' }, cv), el('div', { class: 'cap', 'data-tip': t.help + (t.flashy ? ' Flashes brightly.' : '') }, t.name));
    hoverLoop(card, s => draw(clamp((s % 1.6 - .2) / 1.1, 0, 1)), () => draw(.45));
    dragCard(card, t.name, at => applyTransition(id, at), () => applyTransition(id));
    return card;
  });
  body.replaceChildren(
    el('button', { class: 'drop slim', onclick: () => { const c = cutNear(); c ? Helper.open(c.id) : toast('A transition needs two clips that touch. Split a clip or add a second one.'); } }, icon('fx'), el('b', {}, 'Help me transition')),
    el('div', { class: 'grid' }, items));
}
const joined = c => c.kind === 'media' && trackOf(c).type === 'video' && S.p.clips.some(o => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start + o.dur - c.start) <= 1);
/* the cut the user most likely means: the selected clip's, else the one nearest to the frame */
function cutNear(at = S.f) {
  const sel = primary(); if (sel && joined(sel)) return sel;
  return S.p.clips.filter(joined).sort((a, b) => Math.abs(a.start - at) - Math.abs(b.start - at))[0] || null;
}
function applyTransition(id, at) {
  const c = at != null ? S.p.clips.filter(joined).sort((a, b) => Math.abs(a.start - at) - Math.abs(b.start - at))[0] : cutNear();
  if (!c) return toast('A transition needs two clips that touch. Split a clip or add a second one.');
  if (!editable(c)) return toast('This track is locked.');
  c.trans = { type: id, dur: c.trans?.dur || Math.round(S.p.fps * .5), k: c.trans?.k ?? .5, dir: c.trans?.dir || 0 }; S.sel = new Set([c.id]); commit('Transition ' + TRANSITIONS[id].name);
  play([Math.max(0, c.start - S.p.fps), c.start + Math.round(S.p.fps * 1.4)]);
}

/* ---------- animations ---------- */
const animHelp = a => `${a.kind === 'i' ? 'How it arrives.' : a.kind === 'o' ? 'How it leaves.' : 'Repeats while it is on screen.'}${a.kind !== 'l' && a.unit !== 'W' ? ' Moves one ' + { c: 'letter', w: 'word', n: 'line' }[a.unit] + ' at a time.' : ''}${a.ops.some(o => o.t === 'beat') ? ' Follows your beat markers (120 BPM without them).' : ''}${a.ops.some(o => ['blink', 'strobe', 'wh'].includes(o.t) || o.p === 'wh' || (o.p === 'a' && o.t === 'beat' && o.amp < 0)) ? ' Flashes brightly.' : ''}`;
function animPreview(cv, a, isText, t, len) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const anim = a.kind === 'l' ? { loop: a.id } : { [a.kind === 'i' ? 'in' : 'out']: { id: a.id } };
  const beat = { age: t % .5, index: Math.floor(t * 2), period: .5 };
  if (isText) return Text.draw(g, W, H, { ...Text.defaults(), content: a.unit === 'w' || a.unit === 'n' ? 'TURN IT\nUP LOUD' : 'GLITCH', size: a.unit === 'w' || a.unit === 'n' ? 250 : 300 }, anim, t, len, beat);
  const h = Anim.layer(anim, t, len, beat), src = Thumbs.source(), layer = Render.buf(11, W, H), lg = layer.getContext('2d');
  lg.clearRect(0, 0, W, H); lg.save();
  if (h) {
    for (const m of h.masks) Anim.mask(lg, m.v, { x: 0, y: 0, w: W, h: H }, m.p);
    lg.globalAlpha = clamp(h.a, 0, 1); if (h.blur > .005) lg.filter = `blur(${(h.blur * 2.7).toFixed(1)}px)`;
    lg.translate(W / 2 + h.dx * W, H / 2 + h.dy * H); lg.rotate(h.rot); lg.transform(1, 0, -h.skew * .5, 1, 0, 0); lg.scale(h.sx, h.sy); lg.translate(-W / 2, -H / 2);
  }
  lg.drawImage(src, 0, (src.height - src.width * H / W) / 2, src.width, src.width * H / W, 0, 0, W, H); lg.restore();
  if (h) Render.post(layer, h, Math.floor(t * 30));
  g.drawImage(layer, 0, 0);
}
const animSlot = a => a.kind === 'i' ? 'in' : a.kind === 'o' ? 'out' : 'loop';
function setAnim(c, key, id) {
  c.anim = c.anim || { in: null, out: null, loop: '' };
  if (key === 'loop') c.anim.loop = id || '';
  else c.anim[key] = id ? { ...(c.anim[key] || {}), id, dur: ANIM_BY_ID.get(id).dur } : null;
}
function applyAnim(a, isText) {
  let list = selected().filter(c => isText ? c.kind === 'text' : c.kind === 'media' && trackOf(c).type === 'video');
  if (!list.length && isText) { const c = addText({ anim: { in: null, out: null, loop: '' } }); if (!c) return; list = [c]; }
  if (!list.length) { const c = clipUnder(S.f); if (c && editable(c)) { S.sel = new Set([c.id]); list = [c]; } }
  if (!list.length) return toast('Select a video or picture on the timeline first.');
  list.forEach(c => setAnim(c, animSlot(a), a.id)); commit('Animation ' + a.name);
  const c = list[0], n = Math.min(c.dur, Math.round(S.p.fps * (a.kind === 'l' ? 2.5 : a.dur + .6)));
  play(a.kind === 'o' ? [c.start + c.dur - n, c.start + c.dur] : [c.start, c.start + n]);
}
function drawAnim(body) {
  const isText = L.animTarget === 'text', all = (isText ? TEXT_ANIMS : CLIP_ANIMS).filter(a => a.kind === L.animKind), favs = store.get('favs', []);
  const groups = [...new Set(all.map(a => a.cat))];
  if (![...groups, 'All', 'Favorites'].includes(L.cat.anim)) L.cat.anim = 'All';
  cats([['All', 'All', all.length], ['Favorites', 'Favorites'], ...groups.map(g => [g, g, all.filter(a => a.cat === g).length])]);
  const c = L.cat.anim, list = all.filter(a => L.q ? has(a.name, a.cat) : c === 'All' || (c === 'Favorites' ? favs.includes(a.id) : a.cat === c));
  const seg = (items, cur, set) => el('div', { class: 'seg' }, items.map(([v, t]) => el('button', { class: v === cur ? 'on' : '', onclick: () => { set(v); $('#libBody').scrollTop = 0; drawLibrary(); Motion.list($('#libBody')); } }, t)));
  body.replaceChildren(
    seg([['text', `Titles (${TEXT_ANIMS.length})`], ['clip', `Video (${CLIP_ANIMS.length})`]], L.animTarget, v => L.animTarget = v),
    seg([['i', 'In'], ['l', 'While shown'], ['o', 'Out']], L.animKind, v => L.animKind = v),
    el('div', { class: 'grid' }, list.map(a => {
      const cv = el('canvas', { width: 240, height: 135 }), d = a.kind === 'l' ? 2.4 : a.dur, len = a.kind === 'l' ? 3 : d + .7, rest = a.kind === 'i' ? d * .55 : a.kind === 'o' ? len - d * .45 : .37;
      const draw = t => animPreview(cv, a, isText, t, len);
      Thumbs.add(cv, () => draw(rest));
      const star = el('button', { class: 'fav' + (favs.includes(a.id) ? ' on' : ''), 'aria-label': 'Favorite', onclick: e => { e.stopPropagation(); const f = store.get('favs', []), i = f.indexOf(a.id); i < 0 ? f.push(a.id) : f.splice(i, 1); store.set('favs', f); star.classList.toggle('on', i < 0); } }, icon('star'));
      const card = el('div', { class: 'card', tabindex: '0', 'data-anim': a.id }, el('div', { class: 'pic wide' }, cv, star), el('div', { class: 'cap', 'data-tip': animHelp(a) }, a.name));
      hoverLoop(card, t => draw(t % len), () => draw(rest));
      dragCard(card, a.name, () => applyAnim(a, isText), () => applyAnim(a, isText));
      return card;
    })));
}

/* ---------- beats ---------- */
function drawBeats(body) {
  cats(null);
  const beats = S.p.markers.filter(m => m.type === 'beat').length, users = S.p.markers.filter(m => m.type === 'user').sort((a, b) => a.f - b.f);
  const bpm = el('input', { type: 'number', min: 40, max: 250, step: .1, value: String(S.p.bpm || 140), 'aria-label': 'Tempo', class: 'num' });
  const every = el('select', { 'aria-label': 'Cut every' }, [1, 2, 4, 8].map(n => el('option', { value: n }, n === 1 ? 'Every beat' : `Every ${n} beats`)));
  body.replaceChildren(...[
    el('h4', {}, 'Find the beat', info('GLITCH listens to your song and suggests where the beats are. Check them by ear. It never cuts anything by itself.')),
    el('div', { class: 'btns' }, el('button', { class: 'primary', onclick: findBeats }, 'Find beats'), el('button', { onclick: () => { S.p.markers = S.p.markers.filter(m => m.type !== 'beat'); commit('Clear beats'); } }, `Clear ${many(beats, "beat")}`)),
    S.p.bpm ? el('p', { class: 'muted' }, `Tempo about ${S.p.bpm} BPM.` + (S.p.bpmConf < .35 ? ' Low confidence, please check it.' : '')) : null,
    el('h4', {}, 'Or set the tempo yourself', info('Type the beats per minute, move the playhead to a beat, then place the grid.')),
    el('div', { class: 'btns' }, bpm, el('button', { onclick: () => gridBeats(+bpm.value, S.f) }, 'Place grid'), el('button', { onclick: () => { const v = tap(); if (v) bpm.value = v; } }, 'Tap tempo')),
    el('h4', {}, 'Cut to the beat'),
    el('div', { class: 'btns' }, every, el('button', { onclick: () => Cmd.splitBeats(+every.value) }, 'Cut selected clip'), el('button', { onclick: () => Cmd.alignBeat() }, 'Snap start to beat')),
    ...beatFxSection(),
    el('h4', {}, 'Your markers'),
    el('div', { class: 'btns' }, el('button', { onclick: () => Cmd.marker() }, withKeys('Add marker ({marker})'))),
    ...users.map(m => el('div', { class: 'markRow' }, el('button', { class: 'tc', onclick: () => setFrame(m.f) }, tcode(m.f)), el('input', { value: m.label, placeholder: 'Intro, hook, drop…', 'aria-label': 'Marker name', onchange: e => { m.label = e.target.value; commit('Name marker'); } }), ib('close', 'Delete marker', () => { S.p.markers = S.p.markers.filter(x => x !== m); commit('Delete marker'); }, { class: 'sm' })))].filter(Boolean));
}

function drawLibrary() {
  if (!S.p) return;
  const body = $('#libBody'), top = body.scrollTop;
  cancelAnimationFrame(hoverRaf);
  Thumbs.reset(body);
  for (const [id] of TABS) $('#tab-' + id).classList.toggle('on', id === S.tab);
  $('#search').placeholder = { media: L.media === 'extra' ? 'Search backgrounds' : 'Search your files', audio: L.audio === 'extra' ? 'Search sound effects' : 'Search your sounds', text: 'Search fonts', fx: L.cat.fx === 'Looks' ? 'Search looks' : `Search ${FX.list.length} effects`, lab: 'Search LAB 15', trans: 'Search transitions', anim: 'Search animations', beats: '' }[S.tab];
  $('#searchBox').hidden = S.tab === 'beats';
  drawLibHead();
  ({ media: () => drawMedia(body, false), audio: () => drawMedia(body, true), text: () => drawText(body), fx: () => drawFx(body), lab: () => drawLab(body), trans: () => drawTrans(body), anim: () => drawAnim(body), beats: () => drawBeats(body) })[S.tab]();
  body.scrollTop = top;
  Motion.pill($('#tabs'), 'tabs', 'line'); Motion.pill($('#cats'), 'cats' + S.tab); body.querySelectorAll('.seg').forEach((n, i) => Motion.pill(n, 'seg' + S.tab + i));
}

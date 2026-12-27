'use strict';
/* Timeline: titles, pictures and video on top, effect blocks under the video, sound at the bottom. */
const FX_COLORS = { 'LAB 15': '#e8334f', Glitch: '#c2459b', Retro: '#b8742a', Color: '#2f8f83', Light: '#a48a1f', Distort: '#7457d6', Camera: '#3a78c9', Blur: '#4f7f9e', Art: '#9a4fb8', 'Pixel & Text': '#2f8a4a', 'Mirror & Split': '#5a64c4', Particles: '#b85a7d', Frames: '#7a7a86', 'Cut-out': '#5f8f2f', 'Music Video': '#d6366b', Film: '#8c6a3f', Screen: '#2f7d9e', Stickers: '#c07b1e', Weather: '#46689e', '3D & Warp': '#6a4fc4' };
const clipName = c => c.kind === 'fx' ? (FX.byId[c.op]?.name || 'Missing effect') : c.kind === 'text' ? (c.text.content.split('\n')[0] || 'Title') : Core.asset(S.p, c.assetId)?.name || '?';
const TRACK_SCALE = { compact: .76, normal: 1, tall: 1.4 };
const trackHeight = tr => Math.round(rawTrackHeight(tr) * (TRACK_SCALE[opt('trackSize')] || 1));
function rawTrackHeight(tr) {
  const used = S.p.clips.some(c => c.trackId === tr.id);
  if (tr.type === 'fx') return 30;
  if (tr.type === 'audio') return used ? 44 : 26;
  if (tr.name === 'Video') return 62;
  return used ? (S.p.clips.some(c => c.trackId === tr.id && c.kind === 'media') ? 46 : 30) : 26;
}
function drawTimeline() {
  const p = S.p, lanes = $('#lanes'), heads = $('#heads'), sc = $('#scroll'), dur = Core.duration(p), was = Motion.snap();
  const width = Math.max(sc.clientWidth - 2, (dur + p.fps * 10) * S.ppf);
  lanes.style.width = width + 'px';
  const ruler = el('div', { id: 'ruler' });
  const steps = [1, 2, 5, 10, p.fps, p.fps * 2, p.fps * 5, p.fps * 10, p.fps * 30, p.fps * 60, p.fps * 300]; const step = steps.find(s => s * S.ppf > 72) || steps[steps.length - 1];
  for (let f = 0; f * S.ppf < width; f += step) ruler.append(el('div', { class: 'tick', style: `left:${f * S.ppf}px` }, step < p.fps ? tcode(f) : tcode(f).slice(0, 5)));
  for (let f = 0; f * S.ppf < width; f += step / 4) if (f % step) ruler.append(el('div', { class: 'tick minor', style: `left:${f * S.ppf}px` }));
  lanes.replaceChildren(ruler);
  heads.replaceChildren(el('div', { class: 'rulerGap' }));
  for (const tr of p.tracks) {
    const h = trackHeight(tr);
    const flag = (k, on, off, tip) => ib(tr[k] ? on : off, tip, () => { tr[k] = !tr[k]; commit('Track ' + k); }, { class: 'sm' + (tr[k] ? ' on' : '') });
    heads.append(el('div', { class: 'head ' + tr.type, style: `height:${h}px` },
      el('span', { 'data-tip': 'Double-click to rename.', ondblclick: () => ask('Track name', tr.name, n => { if (n) { tr.name = n; commit('Rename track'); } }) }, tr.name),
      tr.type === 'audio' ? flag('muted', 'mute', 'sound', 'Mute this track.') : flag('hidden', 'eyeOff', 'eye', tr.type === 'fx' ? 'Turn this effects lane off. Nothing is deleted.' : 'Hide this track. Nothing is deleted.'),
      flag('locked', 'lock', 'unlock', 'Lock: stops changes to this track.')));
    const lane = el('div', { class: `lane ${tr.type}${tr.hidden || tr.muted ? ' off' : ''}`, 'data-track': tr.id, style: `height:${h}px` });
    const mine = p.clips.filter(c => c.trackId === tr.id).sort((a, b) => a.start - b.start);
    if (tr.type === 'fx' && !mine.length && tr === p.tracks.find(t => t.type === 'fx')) lane.append(el('div', { class: 'laneHint' }, 'Effects go here, under the video. Click an effect or drag it onto this lane.'));
    for (const c of mine) lane.append(clipNode(c, h - 4));
    if (tr.type === 'video') for (const c of mine) {
      const prev = mine.find(o => o.id !== c.id && Math.abs(o.start + o.dur - c.start) <= 1);
      if (prev && c.kind === 'media' && c.dur * S.ppf > 22) lane.append(el('button', { class: 'cut' + (c.trans ? ' on' : ''), style: `left:${c.start * S.ppf}px`, 'data-tip': c.trans && TRANSITIONS[c.trans.type] ? `${TRANSITIONS[c.trans.type].name}, ${secs(c.trans.dur)}. Click to change.` : 'Add a transition here. GLITCH suggests a few; nothing changes until you apply one.', onpointerdown: e => e.stopPropagation(), onclick: () => Helper.open(c.id) }, icon('trans')));
    }
    lanes.append(lane);
  }
  for (const mk of p.markers) lanes.append(el('div', { class: 'mk' + (mk.type === 'user' ? ' user' : ''), style: `left:${mk.f * S.ppf}px`, title: mk.label || '' }));
  lanes.append(el('div', { id: 'playhead', style: `left:${S.f * S.ppf}px` }), el('div', { id: 'snapline' }, el('span')));
  $('#zoom').value = Math.log(S.ppf / .05) / Math.log(800); fillRange($('#zoom'));
  $('#bSnap').classList.toggle('on', S.snap);
  Motion.timeline(was);
}
function clipNode(c, h) {
  const p = S.p, a = c.kind === 'media' ? Core.asset(p, c.assetId) : null, m = a && Media.get(a.id), w = Math.max(3, c.dur * S.ppf);
  const def = c.kind === 'fx' ? FX.byId[c.op] : null;
  const node = el('div', { class: `clip ${c.kind === 'media' ? (a ? a.type : '') : c.kind}${S.sel.has(c.id) ? ' sel' : ''}${a && !m ? ' offline' : ''}`, 'data-id': c.id, style: `left:${c.start * S.ppf}px;width:${w}px` + (def ? `;--c:${FX_COLORS[def.cat] || '#666'}` : '') });
  if (m && trackOf(c).type === 'audio' && m.peaks) node.append(waveArt(c, m, w, h));
  else if (m && m.strip?.length) node.append(stripArt(c, a, m, w, h));
  const label = el('span', { class: 'nm' });
  if (c.kind === 'fx') label.append(icon(def?.cat === 'LAB 15' ? 'lab' : 'fx'), clipName(c), el('em', {}, secs(c.dur)));
  else label.append(c.kind === 'text' ? icon('text') : '', (a && !m ? 'Offline: ' : '') + clipName(c), c.speed !== 1 ? el('em', {}, c.speed + 'x') : '', c.freeze ? el('em', {}, 'freeze') : '');
  node.append(label);
  if (c.fadeIn > 0) node.append(el('div', { class: 'fade in', style: `width:${Math.min(w, c.fadeIn * p.fps * S.ppf)}px` }));
  if (c.fadeOut > 0) node.append(el('div', { class: 'fade out', style: `width:${Math.min(w, c.fadeOut * p.fps * S.ppf)}px` }));
  if (c.anim) for (const k of ['in', 'out']) { const set = c.anim[k]; if (set && ANIM_BY_ID.has(set.id)) node.append(el('div', { class: 'animbar ' + k, style: `width:${Math.min(w, (set.dur || ANIM_BY_ID.get(set.id).dur) * p.fps * S.ppf)}px`, title: ANIM_BY_ID.get(set.id).name })); }
  if (c.anim?.loop) node.append(el('div', { class: 'animbar loop' }));
  if (c.trans && TRANSITIONS[c.trans.type]) node.append(el('div', { class: 'trz', style: `width:${c.trans.dur * S.ppf}px` }));
  Object.values(c.kf).flat().forEach(k => node.append(el('div', { class: 'kfd', style: `left:${k.f * S.ppf}px` })));
  node.append(el('div', { class: 'hl l' }), el('div', { class: 'hl r' }));
  return node;
}
function stripArt(c, a, m, w, h) {
  const cv = el('canvas'), W = Math.max(1, Math.min(4000, Math.round(w))); cv.width = W; cv.height = h; const g = cv.getContext('2d');
  const tw = Math.max(8, Math.round(h * m.strip[0].width / m.strip[0].height));
  for (let x = 0; x < W; x += tw) {
    const t = c.freeze ? c.in / S.p.fps : c.in / S.p.fps + (x + tw / 2) / Math.max(w, 1) * c.dur / S.p.fps * c.speed;
    const i = a.type === 'video' ? clamp(Math.floor(t / a.duration * m.strip.length), 0, m.strip.length - 1) : 0;
    g.drawImage(m.strip[i], x, 0, tw, h);
  }
  return cv;
}
function waveArt(c, m, w, h) {
  const cv = el('canvas'), W = Math.max(1, Math.min(4000, Math.round(w))); cv.width = W; cv.height = h; const g = cv.getContext('2d');
  for (let x = 0; x < W; x++) { const t = c.in / S.p.fps + x / Math.max(w, 1) * c.dur / S.p.fps * c.speed; const v = m.peaks[Math.floor(t * 50)] || 0, k = Math.min(1, v * c.volume) * (h - 6); g.fillStyle = v * c.volume > .99 ? '#ff647c' : '#57d8c4'; g.fillRect(x, (h - k) / 2, 1, k || .5); }
  return cv;
}
/* frame position under a pointer event */
const frameAt = clientX => (clientX - $('#lanes').getBoundingClientRect().left) / S.ppf;
function timelinePointer(e) {
  if (e.button !== 0) return;
  if (e.target.closest('.cut')) return;
  const node = e.target.closest('.clip');
  if (!node) { /* scrub */
    const onRuler = !!e.target.closest('#ruler');
    if (!onRuler && !e.shiftKey && S.sel.size) { S.sel.clear(); drawTimeline(); drawInspector(); }
    const go = ev => { let f = frameAt(ev.clientX); if (S.snap) { const s = Core.snap(S.p, f, 6 / S.ppf, null); if (s) f = s.f; } setFrame(f, true); };
    go(e); drag(go, () => { drawInspector(); libraryRefresh(); }); return;
  }
  const c = Core.clip(S.p, node.dataset.id);
  if (e.shiftKey || e.ctrlKey || e.metaKey) { S.sel.has(c.id) ? S.sel.delete(c.id) : S.sel.add(c.id); refresh(); return; }
  if (!S.sel.has(c.id)) S.sel = new Set([c.id]);
  drawTimeline(); drawInspector(); drawHandles(); libraryRefresh();
  if (!editable(c)) return toast('This track is locked.');
  const edge = e.target.classList.contains('hl') ? (e.target.classList.contains('l') ? 'l' : 'r') : null;
  const x0 = frameAt(e.clientX), before = clone(S.p.clips), tracksBefore = clone(S.p.tracks), group = S.p.clips.filter(k => S.sel.has(k.id)).map(k => k.id); let moved = false;
  drag(m => {
    const dx = frameAt(m.clientX) - x0; if (!moved && Math.abs(dx * S.ppf) < 3 && Math.abs(m.clientY - e.clientY) < 8) return; moved = true; pause();
    S.p.clips = clone(before); S.p.tracks = clone(tracksBefore);
    const k = Core.clip(S.p, c.id); let d = Math.round(dx), snapped = null;
    const snapTo = f => (S.snap && !m.altKey) ? Core.snap(S.p, f, 8 / S.ppf, c.id, [S.f]) : null;
    if (edge) {
      const target = (edge === 'l' ? k.start : k.start + k.dur) + d, s = snapTo(target); if (s) { d += s.f - target; snapped = s; }
      Core.trim(S.p, k.id, edge, d); status(`Length ${secs(k.dur)}`);
    } else {
      const s1 = snapTo(k.start + d), s2 = snapTo(k.start + k.dur + d);
      if (s1) { d = s1.f - k.start; snapped = s1; } else if (s2) { d = s2.f - k.start - k.dur; snapped = s2; }
      const movers = S.p.clips.filter(q => group.includes(q.id)); d = Math.max(d, -Math.min(...movers.map(q => q.start)));
      movers.forEach(q => { q.start += d; });
      const row = document.elementFromPoint(m.clientX, m.clientY)?.closest('.lane');
      if (row && movers.length === 1) { const tr = Core.track(S.p, row.dataset.track), have = Core.track(S.p, k.trackId); if (tr && tr.type === have.type && !tr.locked) k.trackId = tr.id; }
      status(`Starts at ${tcode(k.start)}`);
    }
    drawTimeline();
    const line = $('#snapline'); if (snapped) { line.style.display = 'block'; line.style.left = snapped.f * S.ppf + 'px'; line.firstChild.textContent = snapped.label; }
    seekShow();
  }, () => {
    if (!moved) return;
    settle(group, edge, c.id);
    status(''); commit(edge ? 'Trim' : 'Move');
  });
}
/* No two blocks may overlap on one lane after a drag. */
function settle(group, edge, main) {
  if (edge) {
    const k = Core.clip(S.p, main);
    for (const o of S.p.clips) if (o.id !== k.id && o.trackId === k.trackId && o.start < k.start + k.dur && o.start + o.dur > k.start) {
      if (edge === 'r') k.dur = Math.max(1, o.start - k.start); else Core.trim(S.p, k.id, 'l', o.start + o.dur - k.start);
    }
    return;
  }
  for (const id of group) {
    const k = Core.clip(S.p, id);
    /* effects move to another lane so they stay exactly where you dropped them */
    if (k.kind === 'fx') { if (!Core.free(S.p, k.trackId, k.start, k.dur, k.id)) k.trackId = Core.fxLane(S.p, k.start, k.dur, k.id).id; continue; }
    const others = S.p.clips.filter(o => o.id !== k.id && o.trackId === k.trackId && !group.includes(o.id)); let hit;
    while ((hit = others.find(o => o.start < k.start + k.dur && o.start + o.dur > k.start))) k.start = hit.start + hit.dur;
  }
}
function initTimeline() {
  const sc = $('#scroll');
  $('#lanes').onpointerdown = timelinePointer;
  sc.addEventListener('scroll', () => $('#heads').style.transform = `translateY(${-sc.scrollTop}px)`);
  sc.addEventListener('wheel', e => {
    if (e.ctrlKey) { e.preventDefault(); Cmd.zoom(e.deltaY < 0 ? 1.18 : .85); }
    else if (e.shiftKey || (Math.abs(e.deltaY) > Math.abs(e.deltaX) && sc.scrollHeight <= sc.clientHeight + 1)) { e.preventDefault(); sc.scrollLeft += e.deltaY + e.deltaX; }
  }, { passive: false });
  $('#zoom').oninput = e => Cmd.zoomTo(.05 * Math.pow(800, +e.target.value));
}

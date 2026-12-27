'use strict';
/* Everything that changes the project from a button, key or drop. */
const freeStart = (trackId, start, dur) => {
  let s = Math.max(0, Math.round(start));
  for (;;) { const hit = S.p.clips.find(c => c.trackId === trackId && c.start < s + dur && c.start + c.dur > s); if (!hit) return s; s = hit.start + hit.dur; }
};

/* ---------- media ---------- */
async function importFiles(files) {
  const wasEmpty = !S.p.clips.length, added = []; Loading.expect(files.length);
  for (const file of files) {
    const type = Library.kind(file);
    if (/\.glitch(\.json)?$|\.json$/i.test(file.name)) { await openProjectFile(file); continue; }
    if (!type) { fail(new Error(`"${file.name}" is not a video, song or picture GLITCH can use.`)); continue; }
    const same = S.p.assets.find(a => a.name === file.name && a.size === file.size);
    if (same && Media.get(same.id)) { added.push(same); continue; }
    try {
      const id = same ? same.id : uid(), a = await Library.load(id, file, file.name, type);
      if (same) Object.assign(same, a); else S.p.assets.push(a);
      added.push(a);
      DB.put('media', id, { blob: file, name: file.name, type }).catch(() => toast('This file is too big to keep a recovery copy of. Keep the original where it is.', true));
    } catch (e) { fail(e); }
  }
  if (!added.length) return added;
  /* first import into an empty project: take the video's shape and put it on the timeline */
  if (wasEmpty) {
    const v = added.find(a => a.type === 'video');
    if (v && v.width && v.height) {
      const r = v.width / v.height, best = Object.values(ASPECTS).reduce((b, s) => Math.abs(Math.log(s[0] / s[1] / r)) < Math.abs(Math.log(b[0] / b[1] / r)) ? s : b);
      [S.p.width, S.p.height] = best;
    }
    for (const a of added) addAsset(a, a.type === 'audio' ? 0 : null, null, true);
    setProject(S.p, true);
  }
  commit('Import media');
  if (wasEmpty && S.p.clips.length) { S.sel.clear(); S.f = 0; Cmd.fitZoom(); seekShow(); }
  return added;
}
function addAsset(a, at, trackId, quiet) {
  const p = S.p;
  if (!Media.get(a.id)) return toast('This file is missing. Use "Locate missing files" in the Media panel first.', true);
  const want = a.type === 'audio' ? 'audio' : 'video';
  let tr = trackId && Core.track(p, trackId);
  if (!tr || tr.type !== want || tr.locked) tr = p.tracks.find(t => t.type === want && !t.locked && t.name === (a.type === 'image' && p.clips.some(c => c.kind === 'media' && Core.asset(p, c.assetId)?.type === 'video') ? 'Overlay' : want === 'video' ? 'Video' : 'Song')) || p.tracks.find(t => t.type === want && !t.locked);
  if (!tr) return toast('All ' + want + ' tracks are locked.', true);
  const dur = a.type === 'image' ? p.fps * opt('imageLen') : Math.max(1, Math.floor(a.duration * p.fps));
  const end = p.clips.filter(c => c.trackId === tr.id).reduce((m, c) => Math.max(m, c.start + c.dur), 0);
  const c = Core.newClip('media', tr.id, freeStart(tr.id, at ?? (tr.name === 'Overlay' ? S.f : end), dur), dur, { assetId: a.id });
  p.clips.push(c);
  if (!quiet) { S.sel = new Set([c.id]); commit('Add clip'); }
  return c;
}

/* ---------- titles ---------- */
function addText(preset = {}, at) {
  const p = S.p, tr = p.tracks.find(t => t.type === 'video' && !t.locked); if (!tr) return toast('All video tracks are locked.', true);
  const dur = p.fps * opt('titleLen'), c = Core.newClip('text', tr.id, freeStart(tr.id, at ?? S.f, dur), dur, { text: Object.assign(Text.defaults(), preset.text || {}), anim: clone(preset.anim || { in: { id: 't_fade_in', dur: .5 }, out: { id: 't_fade_out', dur: .4 }, loop: '' }) });
  for (const k of ['in', 'out']) if (c.anim[k] && !ANIM_BY_ID.has(c.anim[k].id)) c.anim[k] = null;
  c.y = preset.y || 0; p.clips.push(c); S.sel = new Set([c.id]); S.f = c.start + Math.min(dur - 1, Math.round(p.fps * 1));
  Fonts.load(c.text.font); commit('Add title'); return c;
}

/* ---------- effect blocks ---------- */
const FX_LENGTHS = [['1', '1 s'], ['2', '2 s'], ['3', '3 s'], ['5', '5 s'], ['10', '10 s'], ['clip', 'The clip under it'], ['all', 'Whole video']];
const fxLength = () => store.get('fxLen', '3');
/* Video clip under frame f (top-most). */
const clipUnder = f => Render.visible(S.p, f).map(x => x.clip).filter(c => c.kind === 'media').pop() || null;
function fxSpan(at, len) {
  const p = S.p, total = Core.duration(p);
  if (len === 'all') return [0, Math.max(p.fps, total)];
  if (len === 'clip') { const sel = primary(); const c = sel && sel.kind === 'media' && trackOf(sel).type === 'video' && at >= sel.start && at < sel.start + sel.dur ? sel : clipUnder(at); if (c) return [c.start, c.dur]; len = '3'; }
  let start = at, dur = Math.round(+len * p.fps);
  /* stay inside the video when possible: a block near the end starts earlier instead of hanging off */
  if (total && start + dur > total) start = Math.max(0, total - dur);
  return [start, total ? Math.min(dur, total - start) : dur];
}
function addFx(op, opts = {}) {
  const p = S.p, def = FX.byId[op];
  if (!def) return;
  const [start, dur] = opts.span || fxSpan(Math.round(opts.at ?? S.f), opts.length || fxLength());
  const lane = Core.fxLane(p, start, dur, null, opts.trackId);
  if (!lane) return toast('All effect lanes are locked.', true);
  const c = Core.newFx(lane.id, op, FX.defaults(op), start, dur);
  c.fadeIn = c.fadeOut = Math.min(+opt('fxFade'), dur / p.fps / 2);
  p.clips.push(c); S.sel = new Set([c.id]);
  if (S.f < start || S.f >= start + dur) S.f = start + Math.min(dur - 1, Math.round(p.fps * .4));
  remember(op);
  if (!opts.noCommit) commit('Add effect ' + def.name);
  if (!opts.quiet) toast(`${def.name} added: ${secs(dur)}. Drag its edges on the timeline to change the length.`);
  return c;
}
/* The selected effect block, if the playhead is on it. */
const swappable = () => { const c = primary(); return c && c.kind === 'fx' && editable(c) && S.f >= c.start && S.f < c.start + c.dur ? c : null; };
/* Clicking an effect: swap the block under the playhead if it is selected, otherwise add a new block. */
function applyFx(op) {
  if (!S.p.clips.some(c => c.kind === 'media' || c.kind === 'text')) toast('Tip: import a video first so you can see the effect on it.');
  const c = swappable();
  if (c) {
    c.op = op; c.p = FX.defaults(op); c.kf = {}; remember(op);
    return commit('Change effect to ' + FX.byId[op].name);
  }
  addFx(op);
}
const remember = op => { const r = store.get('recent', []).filter(x => x !== op); r.unshift(op); store.set('recent', r.slice(0, 24)); };
/* The fifteen LAB looks one after another across the video, like the plugin's demo reel. */
function labReel() {
  const p = S.p, total = Core.duration(p); if (!total) return toast('Import a video first.');
  const list = FX.list.filter(e => e.cat === 'LAB 15'), each = total / list.length;
  if (each < 2) return toast('The video is too short for fifteen blocks.');
  const fill = () => {
    let first = null;
    list.forEach((d, i) => { const a = Math.round(i * each), b = Math.round((i + 1) * each); const c = addFx(d.id, { span: [a, b - a], quiet: true, noCommit: true }); first = first || c; });
    commit('Place the LAB 15');
    S.sel = new Set([first.id]); S.f = first.start + Math.min(first.dur - 1, 8); refresh(); toast('15 effect blocks placed. Each one can be moved, resized or deleted. Undo removes them all.');
  };
  fill();
}

/* ---------- edit commands ---------- */
const selected = () => S.p.clips.filter(c => S.sel.has(c.id) && editable(c));
const underPlayhead = () => { let l = selected().filter(c => S.f > c.start && S.f < c.start + c.dur); if (!l.length) l = S.p.clips.filter(c => editable(c) && c.kind !== 'fx' && S.f > c.start && S.f < c.start + c.dur); return l; };
const Cmd = {
  split() {
    const list = underPlayhead(); if (!list.length) return toast('Move the playhead over a clip, then split.');
    S.sel = new Set(list.map(c => Core.split(S.p, c.id, S.f).id)); commit('Split');
  },
  /* cut away everything left (side 'l') or right (side 'r') of the playhead */
  cutSide(side) {
    const list = underPlayhead(); if (!list.length) return toast('Move the playhead over a clip first.');
    for (const c of list) { if (side === 'l') Core.trim(S.p, c.id, 'l', S.f - c.start); else Core.trim(S.p, c.id, 'r', S.f - c.start - c.dur); }
    S.sel = new Set(list.map(c => c.id)); commit(side === 'l' ? 'Delete left part' : 'Delete right part');
  },
  del(ripple) { const ids = selected().map(c => c.id); if (!ids.length) return toast('Select something on the timeline first.'); Core.remove(S.p, ids, ripple); S.sel.clear(); commit(ripple ? 'Delete and close gap' : 'Delete'); },
  dup() {
    const l = selected(); if (!l.length) return toast('Select something on the timeline first.');
    S.sel = new Set(l.map(c => {
      if (c.kind === 'fx') { const d = clone(c); d.id = uid(); d.start = c.start + c.dur; d.trackId = Core.fxLane(S.p, d.start, d.dur, null, c.trackId).id; S.p.clips.push(d); return d.id; }
      return Core.duplicate(S.p, c.id).id;
    })); commit('Duplicate');
  },
  freeze() {
    const c = underPlayhead().find(c => c.kind === 'media' && Core.asset(S.p, c.assetId)?.type === 'video');
    if (!c) return toast('Move the playhead over a video clip first.');
    const hold = S.p.fps * 2, at = S.f, right = Core.split(S.p, c.id, at); if (!right) return;
    for (const o of S.p.clips) if (o.trackId === c.trackId && o.start >= at) o.start += hold;
    const still = clone(right); still.id = uid(); still.start = at; still.dur = hold; still.freeze = true; still.kf = {}; still.trans = null; still.anim = null;
    S.p.clips.push(still); S.sel = new Set([still.id]); commit('Freeze frame');
  },
  copy() { const l = S.p.clips.filter(c => S.sel.has(c.id)); if (l.length) { S.clip = clone(l); toast(`Copied ${l.length}.`); } },
  paste() {
    if (!S.clip) return;
    const base = Math.min(...S.clip.map(c => c.start)); S.sel = new Set();
    for (const o of S.clip) {
      const c = clone(o); c.id = uid(); c.trans = null;
      if (c.kind === 'fx') { c.start = S.f + o.start - base; c.trackId = Core.fxLane(S.p, c.start, c.dur, null, o.trackId).id; }
      else { if (!Core.track(S.p, c.trackId)) continue; c.start = freeStart(c.trackId, S.f + o.start - base, c.dur); }
      S.p.clips.push(c); S.sel.add(c.id);
    }
    commit('Paste');
  },
  selectAll() { S.sel = new Set(S.p.clips.filter(editable).map(c => c.id)); refresh(); },
  marker() { if (!S.p.markers.some(m => m.f === S.f && m.type === 'user')) S.p.markers.push({ f: S.f, type: 'user', label: '' }); commit('Add marker'); },
  snapToggle() { S.snap = !S.snap; $('#bSnap').classList.toggle('on', S.snap); toast('Snapping ' + (S.snap ? 'on' : 'off')); },
  zoom(k) { this.zoomTo(S.ppf * k); },
  zoomTo(v) { const sc = $('#scroll'), anchor = S.f * S.ppf - sc.scrollLeft; S.ppf = clamp(v, .05, 40); drawTimeline(); sc.scrollLeft = S.f * S.ppf - anchor; },
  fitZoom() { const sc = $('#scroll'); S.ppf = clamp((sc.clientWidth - 40) / Math.max(S.p.fps * 5, Core.duration(S.p)), .05, 40); drawTimeline(); sc.scrollLeft = 0; },
  splitBeats(every = 1) {
    const c = primary(); if (!c || c.kind === 'fx') return toast('Select a video clip first.');
    const beats = S.p.markers.filter(m => m.f > c.start && m.f < c.start + c.dur).map(m => m.f).sort((a, b) => a - b);
    const pick = beats.filter((_, i) => i % every === 0).reverse();
    if (!pick.length) return toast('No beat markers inside this clip. Find beats first.');
    pick.forEach(f => Core.split(S.p, c.id, f)); commit('Split on beats'); toast(`Cut at ${many(pick.length, "beat")}. Undo brings it back.`);
  },
  alignBeat() { const c = primary(); if (!c || !S.p.markers.length) return toast('Select a clip and add beat markers first.'); const m = S.p.markers.reduce((a, b) => Math.abs(b.f - c.start) < Math.abs(a.f - c.start) ? b : a); c.start = m.f; commit('Align to beat'); },
  nudge(d) { setFrame(S.f + d); },
  jumpEdge(dir) {
    const pts = [...new Set([0, Core.duration(S.p), ...S.p.clips.flatMap(c => [c.start, c.start + c.dur])])].sort((a, b) => a - b);
    const t = dir > 0 ? pts.find(f => f > S.f) : [...pts].reverse().find(f => f < S.f);
    if (t != null) setFrame(t);
  }
};

/* ---------- beats ---------- */
function findBeats() {
  const c = S.p.clips.filter(c => c.kind === 'media' && Media.get(c.assetId)?.audio).sort((a, b) => (trackOf(a).name === 'Song' ? -1 : 0) - (trackOf(b).name === 'Song' ? -1 : 0) || b.dur - a.dur)[0];
  if (!c) return toast('Put a song or a video with sound on the timeline first.', true);
  toast('Listening for the beat…');
  setTimeout(() => {
    try {
      const r = Audio_.beats(Media.get(c.assetId).audio);
      S.p.markers = S.p.markers.filter(m => m.type !== 'beat');
      for (const t of r.times) { const f = c.start + Math.round((t - c.in / S.p.fps) / c.speed * S.p.fps); if (f >= c.start && f < c.start + c.dur) S.p.markers.push({ f, type: 'beat', label: '' }); }
      S.p.bpm = Math.round(r.bpm * c.speed * 10) / 10; S.p.bpmConf = r.confidence; commit('Find beats');
    } catch (e) { fail(e); }
  }, 30);
}
function gridBeats(bpm, from) {
  if (!(bpm >= 40 && bpm <= 250)) return toast('Type a tempo between 40 and 250.', true);
  const step = S.p.fps * 60 / bpm, end = Math.max(Core.duration(S.p), S.p.fps * 10);
  S.p.markers = S.p.markers.filter(m => m.type !== 'beat');
  for (let k = Math.ceil(-from / step); from + k * step < end; k++) S.p.markers.push({ f: Math.round(from + k * step), type: 'beat', label: '' });
  S.p.bpm = bpm; S.p.bpmConf = 1; commit('Place beat grid');
}
let taps = [];
function tap() { const n = performance.now(); if (taps.length && n - taps[taps.length - 1] > 2000) taps = []; taps.push(n); return taps.length > 3 ? Math.round(60000 / ((n - taps[0]) / (taps.length - 1))) : null; }

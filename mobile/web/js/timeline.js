'use strict';
/* Touch timeline: the needle stays in the middle and the film moves under it. */
const TL = { user: false, idle: 0, auto: false, contiguous: true };
const LANE_H = { video: 58, overlay: 46, text: 32, fx: 32, audio: 42 };
const laneKind = t => t.type === 'fx' ? 'fx' : t.type === 'audio' ? 'audio' : t.name === 'Video' ? 'video' : S.p.clips.some(c => c.trackId === t.id && c.kind === 'media') ? 'overlay' : 'text';
function drawTimeline() {
  const p = S.p, lanes = $('#lanes'), sc = $('#scroll'), was = Motion.snap(), dur = Core.duration(p), _ = $('#tl').hidden = !dur, half = sc.clientWidth / 2, top = sc.scrollTop; if (!half) return;
  lanes.style.setProperty('--half', half + 'px'); lanes.style.width = Math.max(dur, 1) * S.ppf + half * 2 + 'px';
  const ruler = el('div', { id: 'ruler' }), step = [p.fps / 2, p.fps, p.fps * 2, p.fps * 5, p.fps * 10, p.fps * 30, p.fps * 60].find(s => s * S.ppf > 74) || p.fps * 60, end = dur + half / S.ppf;
  for (let i = 0, f = 0; f <= end && i < 900; i++, f += step / 2) ruler.append(i % 2 ? el('i', { style: `left:${half + f * S.ppf}px` }) : el('span', { style: `left:${half + f * S.ppf}px` }, step < p.fps && f % p.fps ? (f / p.fps).toFixed(1) : tcode(Math.round(f)).slice(0, 5)));
  const used = t => p.clips.some(c => c.trackId === t.id), order = [...p.tracks.filter(t => t.name === 'Video' && t.type === 'video'), ...p.tracks.filter(t => t.type === 'video' && t.name !== 'Video' && used(t)).reverse(), ...p.tracks.filter(t => t.type === 'fx' && used(t)), ...p.tracks.filter(t => t.type === 'audio' && used(t))], rows = [ruler];
  for (const t of order) {
    const kind = laneKind(t), h = LANE_H[kind], lane = el('div', { class: 'lane ' + kind + (t.hidden || t.muted && t.type === 'audio' ? ' off' : ''), 'data-track': t.id, style: `height:${h}px` }), mine = p.clips.filter(c => c.trackId === t.id).sort((a, b) => a.start - b.start);
    for (const c of mine) { const n = clipNode(c, h - 4); n.style.left = half + c.start * S.ppf + 'px'; lane.append(n); }
    if (kind === 'video') for (const c of mine) if (joined(c) && c.dur * S.ppf > 26) lane.append(el('button', { class: 'cut' + (c.trans ? ' on' : ''), 'aria-label': 'Transition', style: `left:${half + c.start * S.ppf}px`, onclick: e => { e.stopPropagation(); S.sel = new Set([c.id]); refresh(); Sheets.library('trans', 'All', 'Transitions'); } }, icon('trans')));
    rows.push(lane);
  }
  const ask = (label, fn) => el('div', { class: 'lane ask' }, el('button', { style: `left:${half}px;width:${Math.max(150, dur * S.ppf)}px`, 'aria-label': label, onclick: fn }, el('span', {}, icon('plus'), label)));
  if (dur) { if (!p.clips.some(c => trackOf(c).type === 'audio')) rows.push(ask('Add audio', () => Sheets.library('audio', null, 'Audio'))); if (!p.clips.some(c => c.kind === 'text')) rows.push(ask('Add text', () => Sheets.library('text', 'Titles', 'Text'))); }
  /* a touched node must stay in the page until the finger is up, or the gesture dies */
  const keep = new Set((TL.held || []).map(n => n.isConnected && n.closest('#lanes > *')).filter(Boolean)); for (const n of [...lanes.children]) if (keep.has(n)) n.style.display = 'none'; else n.remove(); lanes.append(...rows); lanes.classList.toggle('picked', S.sel.size > 0); for (const m of p.markers) lanes.append(el('div', { class: 'mk' + (m.type === 'user' ? ' user' : ''), style: `left:${half + m.f * S.ppf}px` }));
  $('#tlSide').replaceChildren(...(p.clips.some(c => trackOf(c).name === 'Video' && Media.get(c.assetId)?.audio) ? [muteButton()] : [])); sc.scrollTop = top; syncScroll(true); Motion.timeline(was); Chrome.update();
}
function muteButton() { const list = S.p.clips.filter(c => c.kind === 'media' && trackOf(c).type === 'video' && Media.get(c.assetId)?.audio), off = list.every(c => c.volume === 0); return el('button', { class: 'glass', 'aria-label': off ? 'Turn clip sound on' : 'Mute clip sound', onclick: () => { list.forEach(c => c.volume = off ? 1 : 0); commit('Mute clips'); toast(off ? 'Clip sound on' : 'Clip sound off'); } }, icon(off ? 'mute' : 'sound')); }
/* time -> scroll position, except while a finger moves the film */
function syncScroll(force) { const sc = $('#scroll'); if (TL.user && !force) return; const x = S.f * S.ppf; if (Math.abs(sc.scrollLeft - x) > .6) { TL.auto = true; sc.scrollLeft = x; requestAnimationFrame(() => TL.auto = false); } }
/* main video lane without holes: later clips move up when something gets shorter or goes away */
function packMain(save) {
  const t = S.p.tracks.find(t => t.name === 'Video' && t.type === 'video'); let at = 0; if (!t) return;
  for (const c of S.p.clips.filter(c => c.trackId === t.id).sort((a, b) => a.start - b.start)) { c.start = at; at += c.dur; } if (save) commit('Close gaps');
}
const packed = () => { const t = S.p.tracks.find(t => t.name === 'Video' && t.type === 'video'); let at = 0; return S.p.clips.filter(c => c.trackId === t?.id).sort((a, b) => a.start - b.start).every(c => { const ok = Math.abs(c.start - at) <= 1; at = c.start + c.dur; return ok; }); };
const frameAt2 = x => ($('#scroll').scrollLeft + x - $('#scroll').getBoundingClientRect().left - $('#scroll').clientWidth / 2) / S.ppf;
function initTimeline() {
  const sc = $('#scroll'), lanes = $('#lanes'); let pinch = null, lift = null;
  const touching = on => { clearTimeout(TL.idle); if (on) { TL.user = true; if (S.playing) pause(); } else TL.idle = setTimeout(() => { TL.user = false; syncScroll(); drawInspector(); Chrome.update(); }, 180); };
  sc.addEventListener('scroll', () => { if (TL.auto || S.playing) return; if (TL.user) touching(false), TL.user = true; else return; const f = clamp(Math.round(sc.scrollLeft / S.ppf), 0, Math.max(0, Core.duration(S.p) - 1)); if (f !== S.f) { S.f = f; const cut = S.p.clips.some(c => c.start === f || c.start + c.dur === f); if (cut) Native.tap('soft'); seekShow(); times(); } }, { passive: true });
  sc.addEventListener('wheel', () => { TL.user = true; touching(false); TL.user = true; if (S.playing) pause(); }, { passive: true });
  sc.addEventListener('touchstart', e => { touching(true); TL.held = [...e.touches].map(x => x.target); if (e.touches.length === 2) pinch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: S.ppf }; }, { passive: true });
  sc.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { e.preventDefault(); const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); S.ppf = clamp(pinch.z * d / pinch.d, .12, 26); drawTimeline(); } else if (lift || TL.trim) e.preventDefault(); }, { passive: false });
  for (const x of ['touchend', 'touchcancel']) sc.addEventListener(x, e => { if (e.touches.length < 2) pinch = null; if (!e.touches.length) { touching(false); if (TL.held) { TL.held = null; for (const n of [...lanes.children]) if (n.style.display === 'none') n.remove(); } } }, { passive: true });
  lanes.onpointerdown = e => {
    if (e.button || e.target.closest('button')) return; const node = e.target.closest('.clip'), x0 = e.clientX, y0 = e.clientY; if (!e.isPrimary) return; try { sc.setPointerCapture(e.pointerId); } catch (x) {}
    if (!node) { let far = false; drag(m => { if (Math.hypot(m.clientX - x0, m.clientY - y0) > 8) far = true; }, () => { if (!far && S.sel.size) { S.sel.clear(); refresh(); } }); return; }
    const c = Core.clip(S.p, node.dataset.id), hl = e.target.closest('.hl'); if (hl && S.sel.has(c.id)) { e.preventDefault(); return trim(c, hl.classList.contains('l') ? 'l' : 'r', x0); }
    let far = false; const hold = setTimeout(() => { if (!far && editable(c)) { lift = true; Native.tap('medium'); S.sel = new Set([c.id]); refresh(); begin(); } }, 330); let move = null;
    const begin = () => {
      const before = clone(S.p.clips), tracks = clone(S.p.tracks), from = frameAt2(x0), tidy = trackOf(c).name === 'Video' && packed(), ghost = $(`.clip[data-id="${c.id}"]`); ghost?.classList.add('lift'); $('#tl').classList.add('lifting');
      move = m => {
        S.p.clips = clone(before); S.p.tracks = clone(tracks); const k = Core.clip(S.p, c.id); let start = k.start + Math.round(frameAt2(m.clientX) - from); const s1 = S.snap && Core.snap(S.p, start, 9 / S.ppf, k.id, [S.f]), s2 = S.snap && Core.snap(S.p, start + k.dur, 9 / S.ppf, k.id, [S.f]); if (s1) start = s1.f; else if (s2) start = s2.f - k.dur; k.start = Math.max(0, start);
        const row = document.elementFromPoint(m.clientX, m.clientY)?.closest('.lane[data-track]'); if (row) { const t = Core.track(S.p, row.dataset.track), have = trackOf(k); if (t && t.type === have.type && !t.locked) k.trackId = t.id; }
        if ((s1 || s2) && TL.snapAt !== k.start) { TL.snapAt = k.start; Native.tap('soft'); } drawTimeline(); $(`.clip[data-id="${c.id}"]`)?.classList.add('lift');
        const r = $('#scroll').getBoundingClientRect(); if (m.clientX > r.right - 34) $('#scroll').scrollLeft += 7; else if (m.clientX < r.left + 34) $('#scroll').scrollLeft -= 7;
      };
      move.done = () => {
        const k = Core.clip(S.p, c.id); if (tidy && trackOf(k).name === 'Video') { const mid = k.start + k.dur / 2, list = S.p.clips.filter(o => o.trackId === k.trackId && o.id !== k.id).sort((a, b) => a.start - b.start), i = list.findIndex(o => o.start + o.dur / 2 > mid); list.splice(i < 0 ? list.length : i, 0, k); let at = 0; for (const o of list) { o.start = at; at += o.dur; } } else settle([k.id], null, k.id);
        $('#tl').classList.remove('lifting'); commit('Move');
      };
    };
    const slow = m => { if (Math.hypot(m.clientX - x0, m.clientY - y0) > 9) { far = true; clearTimeout(hold); } if (move) move(m); };
    drag(slow, up => { clearTimeout(hold); lift = false; if (move) return move.done(); if (!far && up.type === 'pointerup') { Native.tap('soft'); S.sel = S.sel.has(c.id) && S.sel.size === 1 ? new Set() : new Set([c.id]); refresh(); } });
  };
  function trim(c, side, x0) {
    const before = clone(S.p.clips), tidy = trackOf(c).name === 'Video' && packed(), from = frameAt2(x0); TL.trim = true; pause(); Native.tap();
    drag(m => { S.p.clips = clone(before); const k = Core.clip(S.p, c.id); let d = Math.round(frameAt2(m.clientX) - from); const to = (side === 'l' ? k.start : k.start + k.dur) + d, s = S.snap && Core.snap(S.p, to, 8 / S.ppf, k.id, [S.f]); if (s) { d += s.f - to; if (TL.snapAt !== s.f) { TL.snapAt = s.f; Native.tap('soft'); } } Core.trim(S.p, k.id, side, d); drawTimeline(); status(secs(k.dur)); },
      () => { TL.trim = false; status(''); settle([c.id], side, c.id); if (tidy) packMain(); commit('Trim'); });
  }
  let w = 0; new ResizeObserver(() => { if (sc.clientWidth !== w) { w = sc.clientWidth; if (S.p) drawTimeline(); } }).observe(sc);
}
const times = () => { $('#tc').textContent = tcode(S.f).slice(0, 5); $('#tcd').textContent = tcode(Core.duration(S.p)).slice(0, 5); };
/* player pieces that touch the timeline */
function paint() { const v = view(); try { Render.frame(S.p, S.f, v, { noFx: S.before }); } catch (e) { status(e.message); console.error(e); } times(); if (S.playing) { TL.user = false; } syncScroll(); drawHandles(); }
function tick() {
  if (!S.playing) return;
  const now = performance.now(), ft = now - lastTick; lastTick = now; slowCount = clamp(slowCount + (ft > 1700 / S.p.fps ? 1 : -1), 0, 60);
  const f = f0 + Math.floor(Math.max(0, Clock.now()) * S.p.fps), end = range ? range[1] : Core.duration(S.p);
  if (f >= end) { if (range && S.loop) { S.f = range[0]; return play(range); } S.f = Math.max(0, end - 1); pause(); seekShow(); return; }
  S.f = f; if (f % 20 === 0) sparePlayers(S.p, f); syncVideos(); paint();
  /* too much for this phone right now: draw a smaller preview. The export is always full size. */
  if (slowCount > 45 && S.q > .25) { S.q = S.q > .4 ? .34 : .25; slowCount = 0; resizePreview(); }
  raf = requestAnimationFrame(tick);
}
function playButton() { const b = $('#bPlay'); document.body.classList.toggle('playing', S.playing); if (b) { b.replaceChildren(icon(S.playing ? 'pause' : 'play', true)); b.setAttribute('aria-label', S.playing ? 'Pause' : 'Play'); } }
function layoutStage() { const w = $('#stageWrap'), s = $('#stage'); if (!S.p || !w.clientWidth) return; const k = Math.min((w.clientWidth - 20) / S.p.width, (w.clientHeight - 12) / S.p.height); s.style.width = Math.max(10, S.p.width * k) + 'px'; s.style.height = Math.max(10, S.p.height * k) + 'px'; }
Cmd.zoomTo = v => { S.ppf = clamp(v, .12, 26); drawTimeline(); };
Cmd.fitZoom = () => { const d = Core.duration(S.p), w = $('#scroll').clientWidth || innerWidth; S.ppf = clamp(d ? Math.max(w * 1.3 / d, 1.1) : 2.4, .12, 5); drawTimeline(); };

/* While a video jumps it has no picture for a moment. The last one is shown meanwhile, so nothing flashes black. */
function keepPicture(v) { if (v.readyState < 2 || v.seeking || !v.videoWidth) return; const c = v.snap || document.createElement('canvas'), k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext('2d').drawImage(v, 0, 0, w, h); v.snap = c; }
/* Keeps the playing videos on the project's clock. Seeking on a phone is slow, so small differences are caught up by playing a little faster or slower. */
function syncVideos() {
  const active = new Set(), now = performance.now(), fps = S.p.fps;
  for (const { clip: c } of Render.visible(S.p, S.f)) {
    if (c.kind !== 'media') continue; const a = Core.asset(S.p, c.assetId); if (!a || a.type !== 'video' || !Media.get(c.assetId)) continue;
    const v = Render.video(c), t = Render.sourceTime(S.p, c, S.f), y = v.sync || (v.sync = { at: -1e9, lag: .1, wait: false }); active.add(v); if (v.readyState < 1 || v.seeking) continue;
    if (y.wait) { y.wait = false; y.lag = clamp((y.lag + (now - y.at) / 1000) / 2, .03, 1.2); }
    if (c.freeze || t >= a.duration - .05) { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - t) > .05 && !v.seeking) v.currentTime = Math.min(t, a.duration - .05); continue; }
    const off = t - v.currentTime, jump = v.paused ? .06 : Math.max(.35, y.lag * 1.2); if (Math.abs(off) > jump && !v.seeking && now - y.at > (v.paused ? 0 : Math.max(1000, y.lag * 3500))) { keepPicture(v); v.currentTime = Math.min(t + (v.paused ? .02 : y.lag * c.speed), a.duration - .05); y.at = now; y.wait = true; if (v.paused) continue; }
    const rate = clamp(c.speed * (Math.abs(off) > .045 && Math.abs(off) <= .5 ? 1 + clamp(off * .7, -.2, .25) : 1), .0625, 16); if (Math.abs(v.playbackRate - rate) > .035 * c.speed) v.playbackRate = rate; if (v.paused) v.play().catch(() => {});
  }
  /* open the next clip early and put it on its first picture */
  for (const c of S.p.clips) if (c.kind === 'media' && c.start > S.f && c.start - S.f < fps * 1.6 && Media.get(c.assetId) && Core.asset(S.p, c.assetId).type === 'video') {
    const v = Render.video(c), t = c.in / fps; active.add(v); if (v.readyState >= 1 && !v.seeking) { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - t) > .05) v.currentTime = t; else if (v.snapAt !== t) { keepPicture(v); v.snapAt = t; } }
  }
  for (const m of Media.values()) for (const v of m.el.values()) if (!active.has(v) && !v.paused) v.pause();
}

/* The sound is the clock. When iOS holds the sound back (a call, another app, just after opening), the picture runs on its own clock and the sound joins as soon as it is allowed. */
const Clock = {
  own: false, last: -1, still: 0, base: 0, asked: 0,
  start() { this.own = false; this.last = -1; this.still = performance.now(); this.asked = 0; },
  now() {
    const c = Audio_.ctx, a = c.currentTime, n = performance.now(), moving = a !== this.last && this.last >= 0; if (a !== this.last) this.still = n; this.last = a;
    if (!this.own) { if (n - this.still < 350) return a - t0; this.own = true; this.base = n - Math.max(0, a - t0) * 1000; this.asked = n; c.resume().catch(() => {}); Native.call('log', { text: 'sound is held back: ' + c.state }).catch(() => {}); }
    const s = (n - this.base) / 1000;
    if (moving && c.state === 'running') { Audio_.stop(); f0 += Math.floor(s * S.p.fps); t0 = a + .06; Audio_.nodes = Audio_.schedule(c, S.p, f0 / S.p.fps, t0); this.start(); return 0; }
    if (n - this.asked > 1500) { this.asked = n; if (c.state !== 'running' || ++this.tries > 1) { this.tries = 0; Audio_.stop(); c.close().catch(() => {}); Audio_.ctx = null; this.last = -1; } Audio_.context().resume().catch(() => {}); }
    return s;
  }, tries: 0
};
{ const go = play; play = r => { go(r); if (S.playing) Clock.start(); }; }

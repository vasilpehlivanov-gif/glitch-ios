'use strict';
/* Preview window and playback. */
const view = () => $('#preview');
function resizePreview() {
  const v = view(); v.width = Math.round(S.p.width * S.q / 2) * 2; v.height = Math.round(S.p.height * S.q / 2) * 2;
  layoutStage();
}
/* keep the picture as large as the free space allows, in the project's shape */
function layoutStage() {
  const w = $('#stageWrap'), s = $('#stage'); if (!S.p || !w.clientWidth) return;
  const k = Math.min((w.clientWidth - 24) / S.p.width, (w.clientHeight - 24) / S.p.height);
  s.style.width = Math.max(10, S.p.width * k) + 'px'; s.style.height = Math.max(10, S.p.height * k) + 'px';
}
function paint() {
  const v = view();
  try { Render.frame(S.p, S.f, v, { noFx: S.before }); }
  catch (e) { status(e.message); console.error(e); }
  const g = v.getContext('2d'), W = v.width, H = v.height;
  if (S.safe) { g.save(); g.lineWidth = 1; g.strokeStyle = '#ffffff88'; g.setLineDash([6, 6]); g.strokeRect(W * .05, H * .05, W * .9, H * .9); if (H > W) { g.strokeStyle = '#ffd04d99'; g.strokeRect(W * .04, H * .13, W * .8, H * .65); } g.restore(); }
  $('#tc').textContent = tcode(S.f); $('#tcd').textContent = tcode(Core.duration(S.p));
  const ph = $('#playhead'); if (ph) ph.style.left = S.f * S.ppf + 'px';
  drawHandles();
}
function status(t) { const s = $('#status'); s.textContent = t || ''; s.style.display = t ? 'block' : 'none'; }
let showBusy = false, showAgain = false;
async function seekShow() {
  if (S.playing || !S.p) return;
  if (showBusy) { showAgain = true; return; }
  showBusy = true;
  const slow = setTimeout(() => status('Loading frame…'), 300);
  try { await Render.prepare(S.p, S.f); clearTimeout(slow); status(S.before ? 'Showing the video without effects' : ''); paint(); }
  catch (e) { clearTimeout(slow); status(e.message); }
  showBusy = false;
  if (showAgain) { showAgain = false; seekShow(); }
}
function setFrame(f, keep) {
  pause(); S.f = Math.round(clamp(f, 0, Math.max(0, Core.duration(S.p)))); seekShow();
  if (!keep) drawInspector();
}
let t0 = 0, f0 = 0, raf = 0, range = null, slowCount = 0, lastTick = 0;
function play(loopRange) {
  const total = Core.duration(S.p); if (!total) return toast('Add something to the timeline first.');
  pause();
  const c = primary();
  range = loopRange || (S.loop ? (c ? [c.start, c.start + c.dur] : [0, total]) : null);
  if (range && (S.f < range[0] || S.f >= range[1] - 1)) S.f = range[0];
  if (!range && S.f >= total - 1) S.f = 0;
  const ctx = Audio_.context(); ctx.resume();
  f0 = S.f; t0 = ctx.currentTime + .06;
  Audio_.nodes = Audio_.schedule(ctx, S.p, f0 / S.p.fps, t0);
  S.playing = true; playButton(); slowCount = 0; lastTick = performance.now();
  FX.resetHistory();
  raf = requestAnimationFrame(tick);
}
function playButton() { const b = $('#bPlay'); document.body.classList.toggle('playing', S.playing); b.replaceChildren(icon(S.playing ? 'pause' : 'play', true)); b.setAttribute('aria-label', S.playing ? 'Pause' : 'Play'); }
const togglePlay = () => S.playing ? pause() : play();
function syncVideos() {
  const active = new Set();
  for (const { clip: c } of Render.visible(S.p, S.f)) {
    if (c.kind !== 'media') continue;
    const a = Core.asset(S.p, c.assetId); if (!a || a.type !== 'video' || !Media.get(c.assetId)) continue;
    const v = Render.video(c), t = Render.sourceTime(S.p, c, S.f); active.add(v);
    const ended = t >= a.duration - .05;
    if (c.freeze || ended) { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - t) > .05 && !v.seeking) v.currentTime = Math.min(t, a.duration - .05); continue; }
    v.playbackRate = clamp(c.speed, .0625, 16);
    if (Math.abs(v.currentTime - t) > .18 && !v.seeking) v.currentTime = t;
    if (v.paused) v.play().catch(() => {});
  }
  /* warm up clips that start within the next second */
  for (const c of S.p.clips) if (c.kind === 'media' && c.start > S.f && c.start - S.f < S.p.fps && Media.get(c.assetId) && Core.asset(S.p, c.assetId).type === 'video') {
    const v = Render.video(c); if (!v.seeking && Math.abs(v.currentTime - c.in / S.p.fps) > .05) v.currentTime = c.in / S.p.fps;
  }
  for (const m of Media.values()) for (const v of m.el.values()) if (!active.has(v) && !v.paused) v.pause();
}
function tick() {
  if (!S.playing) return;
  const now = performance.now(), ft = now - lastTick; lastTick = now;
  slowCount = clamp(slowCount + (ft > 1500 / S.p.fps ? 1 : -1), 0, 40);
  let f = f0 + Math.floor(Math.max(0, Audio_.ctx.currentTime - t0) * S.p.fps);
  const end = range ? range[1] : Core.duration(S.p);
  if (f >= end) { if (range) { S.f = range[0]; return play(range); } S.f = Math.max(0, end - 1); pause(); seekShow(); return; }
  S.f = f; syncVideos(); paint();
  status(slowCount > 20 ? 'Preview is dropping frames. Choose a lower preview quality. Export is not affected.' : '');
  const sc = $('#scroll'), x = f * S.ppf; if (x > sc.scrollLeft + sc.clientWidth - 40 || x < sc.scrollLeft) sc.scrollLeft = x - 40;
  raf = requestAnimationFrame(tick);
}
function pause() {
  if (!S.playing) return;
  S.playing = false; cancelAnimationFrame(raf); Audio_.stop(); playButton();
  for (const m of Media.values()) for (const v of m.el.values()) v.pause();
  drawInspector(); seekShow();
}

/* ---------- on-picture handles for effects that have movable points ---------- */
function drawHandles() {
  const layer = $('#handles'), c = S.p && primary();
  const def = c && c.kind === 'fx' && FX.byId[c.op];
  if (!def || !def.handles || S.playing || S.f < c.start || S.f >= c.start + c.dur) { if (layer.childElementCount) layer.replaceChildren(); return; }
  if (layer.dataset.for === c.id && layer.childElementCount === def.handles.length && layer.dataset.dragging) return position();
  layer.dataset.for = c.id;
  layer.replaceChildren(...def.handles.map(pair => {
    const [kx, ky] = pair.split(',');
    return el('button', { class: 'handle', 'data-x': kx, 'data-y': ky, 'data-tip': 'Drag to move this point. Keyframes on the right make it move over time.', onpointerdown: e => {
      e.preventDefault(); e.stopPropagation(); layer.dataset.dragging = '1';
      const r = $('#stage').getBoundingClientRect(), local = S.f - c.start, node = e.currentTarget;
      drag(m => {
        const put = (k, v) => { if (c.kf[k]?.length) { const q = c.kf[k].find(q => q.f === local); q ? q.v = v : c.kf[k].push({ f: local, v, e: 'smooth' }); } else c.p[k] = v; };
        put(kx, clamp((m.clientX - r.left) / r.width, 0, 1)); put(ky, clamp((m.clientY - r.top) / r.height, 0, 1));
        if ('follow' in c.p) c.p.follow = 0;
        seekShow(); node.style.left = clamp((m.clientX - r.left) / r.width, 0, 1) * 100 + '%'; node.style.top = clamp((m.clientY - r.top) / r.height, 0, 1) * 100 + '%';
      }, () => { delete layer.dataset.dragging; commit('Move effect point'); });
    } });
  }));
  position();
  function position() {
    const local = S.f - c.start;
    for (const n of layer.children) { const d = FX.defaults(c.op); n.style.left = Core.value(c.kf[n.dataset.x], c.p[n.dataset.x] ?? d[n.dataset.x], local) * 100 + '%'; n.style.top = Core.value(c.kf[n.dataset.y], c.p[n.dataset.y] ?? d[n.dataset.y], local) * 100 + '%'; }
  }
}
/* drag the selected picture or title directly in the preview */
function initStage() {
  const v = view();
  v.onpointerdown = e => {
    const c = primary(); if (!c || !editable(c) || c.kind === 'fx' || trackOf(c).type === 'audio') return;
    pause(); const r = v.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, ox = c.x, oy = c.y; let moved = false;
    drag(m => { moved = true; c.x = ox + (m.clientX - x0) / r.width; c.y = oy + (m.clientY - y0) / r.height; if (Math.abs(c.x) < .012) c.x = 0; if (Math.abs(c.y) < .012) c.y = 0; delete c.kf.x; delete c.kf.y; seekShow(); }, () => moved && commit('Move in preview'));
  };
  v.onwheel = e => { const c = primary(); if (!c || c.kind === 'fx' || !e.ctrlKey) return; e.preventDefault(); c.scale = clamp(c.scale * (e.deltaY < 0 ? 1.05 : .95), .05, 10); commit('Scale'); };
  new ResizeObserver(layoutStage).observe($('#stageWrap'));
}

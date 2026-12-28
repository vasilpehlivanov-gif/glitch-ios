'use strict';
/* Compositor. Render.frame(project, frame, canvas) is used by BOTH preview and export.
   Order: video and picture layers, then effect blocks set to "video", then titles,
   then effect blocks set to "everything". */
const Media = new Map(); /* assetId -> {blob,url,img,el:Map(clipId->video),audio:AudioBuffer,peaks,thumb} */
const BLEND = { normal: 'source-over', screen: 'screen', add: 'lighter', multiply: 'multiply', difference: 'difference', lighten: 'lighten', overlay: 'overlay' };
const Render = {
  pool: [],
  buf(i, w, h) { let c = this.pool[i]; if (!c) c = this.pool[i] = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; },
  sourceTime(p, c, f) { return c.freeze ? c.in / p.fps : c.in / p.fps + (f - c.start) / p.fps * c.speed; },
  beatAge(p, f) {
    let best = -1; for (const m of p.markers) if (m.f <= f && m.f > best) best = m.f;
    return best < 0 ? 99 : (f - best) / p.fps;
  },
  /* Beat information for animations. Without markers it assumes 120 BPM from the start of the clip. */
  beat(p, f, clip) {
    const marks = p.markers.map(m => m.f).sort((a, b) => a - b);
    if (!marks.length) { const t = (f - clip.start) / p.fps; return { age: t % .5, index: Math.floor(t * 2), period: .5 }; }
    let i = -1; while (i + 1 < marks.length && marks[i + 1] <= f) i++;
    const period = marks.length > 1 ? Math.max(.1, (marks[Math.min(marks.length - 1, Math.max(1, i + 1))] - marks[Math.min(marks.length - 2, Math.max(0, i))]) / p.fps) : .5;
    return { age: i < 0 ? 99 : (f - marks[i]) / p.fps, index: Math.max(0, i), period };
  },
  video(clip) {
    const m = Media.get(clip.assetId); if (!m) return null;
    let v = m.el.get(clip.id);
    if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = m.url; m.el.set(clip.id, v); }
    return v;
  },
  seek(v, t) {
    t = clamp(t, 0, Math.max(0, (v.duration || t) - .001));
    if (v.readyState >= 2 && !v.seeking && Math.abs(v.currentTime - t) < .004) return Promise.resolve();
    return new Promise((res, rej) => {
      const to = setTimeout(() => done(new Error('A video frame took too long to load. The file may be damaged or use an unsupported codec.')), 15000);
      const done = e => { clearTimeout(to); v.removeEventListener('seeked', ok); v.removeEventListener('loadeddata', again); v.removeEventListener('error', bad); e ? rej(e) : res(); };
      const ok = () => { if (v.readyState >= 2) done(); }, bad = () => done(new Error('This video could not be decoded.'));
      const again = () => { v.currentTime = t; };
      v.addEventListener('seeked', ok); v.addEventListener('error', bad);
      if (v.readyState < 1) v.addEventListener('loadeddata', again); else v.currentTime = t;
    });
  },
  /* Get every video element on the right frame before drawing (export and paused preview). */
  async prepare(p, f) {
    const jobs = [];
    for (const { clip, at } of this.visible(p, f)) {
      if (clip.kind === 'text') continue;
      const a = Core.asset(p, clip.assetId), v = a && a.type === 'video' && this.video(clip);
      if (v) jobs.push(this.seek(v, this.sourceTime(p, clip, at) + .5 / Math.max(p.fps, a.fps || 60) * .5));
    }
    await Promise.all(jobs);
  },
  /* Video-track clips to draw at frame f, bottom layer first. During a transition both sides are listed. */
  visible(p, f) {
    const out = [];
    for (let i = p.tracks.length - 1; i >= 0; i--) {
      const tr = p.tracks[i]; if (tr.type !== 'video' || tr.hidden) continue;
      for (const c of p.clips) if (c.trackId === tr.id && f >= c.start && f < c.start + c.dur) {
        const tx = this.transitionAt(p, c, f);
        if (tx) out.push({ clip: tx.prev, at: f, role: 'out', tx });
        out.push({ clip: c, at: f, role: tx ? 'in' : null, tx });
      }
    }
    return out;
  },
  /* Effect blocks active at frame f, in the order they are applied (top effects lane first). */
  effects(p, f, scope) {
    const out = [];
    for (const tr of p.tracks) {
      if (tr.type !== 'fx' || tr.hidden) continue;
      for (const c of p.clips) if (c.trackId === tr.id && f >= c.start && f < c.start + c.dur && (c.scope || 'video') === scope) out.push(c);
    }
    return out;
  },
  /* 0..1 strength of a block at frame f: its intensity plus fade in and fade out. */
  strength(c, f, fps) {
    const t = (f - c.start) / fps, left = (c.start + c.dur - f) / fps;
    let a = clamp(Core.value(c.kf.intensity, c.intensity ?? 1, f - c.start), 0, 1);
    if (c.fadeIn > 0) a *= clamp(t / c.fadeIn, 0, 1);
    if (c.fadeOut > 0) a *= clamp(left / c.fadeOut, 0, 1);
    return a;
  },
  applyFx(p, f, canvas, scope) {
    const list = this.effects(p, f, scope); if (!list.length) return;
    const g = canvas.getContext('2d');
    for (const c of list) {
      const a = this.strength(c, f, p.fps); if (a <= .002) continue;
      const local = f - c.start, src = (c.in || 0) + local;
      const out = FX.render(canvas, c, { time: src / p.fps, frame: local, beatAge: this.beatAge(p, f), prog: c.dur > 1 ? local / (c.dur - 1) : 0, key: c.id });
      if (out === canvas) continue;
      g.save(); g.globalAlpha = a;
      if (a >= .998) g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(out, 0, 0); g.restore();
    }
  },
  /* A transition lives on the incoming clip and runs over its first frames,
     while the outgoing clip continues (or holds its last frame if it has no spare footage). */
  transitionAt(p, c, f) {
    const tr = c.trans; if (!tr || !TRANSITIONS[tr.type]) return null;
    const d = Math.min(tr.dur, c.dur); if (f - c.start >= d) return null;
    const prev = p.clips.find(o => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start + o.dur - c.start) <= 1);
    return prev ? { prev, t: (f - c.start + .5) / d, tr } : null;
  },
  drawLayer(p, c, f, canvas) {
    const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, local = f - c.start;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const val = k => Core.value(c.kf[k], c[k], local);
    const an = c.kind !== 'text' && c.anim ? Anim.layer(c.anim, local / p.fps, c.dur / p.fps, this.beat(p, f, c)) : null;
    g.save();
    if (an) {
      for (const m of an.masks) Anim.mask(g, m.v, { x: 0, y: 0, w: W, h: H }, m.p);
      g.globalAlpha = clamp(an.a, 0, 1);
      if (an.blur > .005 && !window.NO_CANVAS_FILTER) g.filter = `blur(${Math.min(60, an.blur * Math.min(W, H) * .02).toFixed(1)}px)`;
    }
    g.translate(W / 2 + (val('x') + (an ? an.dx : 0)) * W, H / 2 + (val('y') + (an ? an.dy : 0)) * H); g.rotate(val('rot') * Math.PI / 180 + (an ? an.rot : 0));
    if (an && an.skew) g.transform(1, 0, -an.skew * .5, 1, 0, 0);
    g.scale(val('scale') * (c.flipX ? -1 : 1) * (an ? an.sx : 1), val('scale') * (an ? an.sy : 1));
    g.translate(-W / 2, -H / 2);
    if (c.kind === 'text') Text.draw(g, W, H, c.text, c.anim, local / p.fps, c.dur / p.fps, this.beat(p, f, c));
    else {
      const a = Core.asset(p, c.assetId), m = Media.get(c.assetId);
      let src = null, sw = 0, sh = 0;
      if (!a || !m) { g.fillStyle = '#2a0d14'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff647c'; g.font = `${H / 18}px sans-serif`; g.textAlign = 'center'; g.fillText('Media offline: ' + (a ? a.name : '?'), W / 2, H / 2); }
      else if (a.type === 'image') { src = m.img; sw = src.naturalWidth; sh = src.naturalHeight; }
      else { src = this.video(c); sw = src.videoWidth; sh = src.videoHeight; if (src.snap && S.playing && (src.readyState < 2 || src.seeking)) { sw = src.snap.width; sh = src.snap.height; src = src.snap; } else if (src.readyState < 2) src = null; }
      if (src && sw) {
        const k = c.fit === 'fill' ? Math.max(W / sw, H / sh) : c.fit === 'stretch' ? 0 : Math.min(W / sw, H / sh);
        const dw = k ? sw * k : W, dh = k ? sh * k : H;
        g.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
    }
    g.restore();
    if (an && an.blur > .005 && window.NO_CANVAS_FILTER) { const t = this.buf(8, W, H), tg = t.getContext('2d'); tg.clearRect(0, 0, W, H); tg.drawImage(canvas, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.filter = `blur(${Math.min(60, an.blur * Math.min(W, H) * .02).toFixed(1)}px)`; g.drawImage(t, 0, 0); g.restore(); }
    if (an) this.post(canvas, an, f);
    return canvas;
  },
  /* Animation extras that work on the finished layer: color split, blocks, slices, flash, ghosts, hue. */
  post(canvas, an, f) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
    const copy = () => { const t = this.buf(8, W, H), tg = t.getContext('2d'); tg.clearRect(0, 0, W, H); tg.drawImage(canvas, 0, 0); return t; };
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (an.pix > .002) {
      const size = Math.max(2, an.pix * W), w = Math.max(2, Math.round(W / size)), h = Math.max(2, Math.round(H / size)), small = this.buf(9, w, h), sg = small.getContext('2d');
      sg.clearRect(0, 0, w, h); sg.drawImage(canvas, 0, 0, w, h); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H); g.imageSmoothingEnabled = true;
    }
    if (an.slice > .002) {
      const t = copy(), n = 18; g.clearRect(0, 0, W, H);
      for (let i = 0; i < n; i++) { const y = Math.floor(i * H / n), h = Math.ceil(H / n), dx = (hash(i * 9.7 + Math.floor(f / 2) * 3.1) - .5) * 2 * an.slice * W; g.drawImage(t, 0, y, W, h, dx, y, W, h); }
    }
    if (an.rgb > .0005) {
      const t = copy(), d = an.rgb * W, tint = this.buf(10, W, H), tg = tint.getContext('2d');
      g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      for (const [color, dx] of [['#f00', -d], ['#0f0', 0], ['#00f', d]]) {
        tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.drawImage(t, 0, 0); tg.globalCompositeOperation = 'multiply'; tg.fillStyle = color; tg.fillRect(0, 0, W, H); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(t, 0, 0);
        g.drawImage(tint, dx, 0);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (an.hue) { const t = copy(); g.clearRect(0, 0, W, H); g.filter = `hue-rotate(${an.hue.toFixed(0)}deg)`; g.drawImage(t, 0, 0); g.filter = 'none'; }
    if (an.echo && (an.echo.dx || an.echo.dy)) {
      const t = copy();
      for (let i = 1; i <= an.echo.n; i++) { g.globalAlpha = .42 / i; g.drawImage(t, an.echo.dx * i * W, an.echo.dy * i * H); }
      g.globalAlpha = 1;
    }
    if (an.white > .004) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = clamp(an.white, 0, 1); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
    g.restore();
  },
  fade(c, f, fps) {
    const t = (f - c.start) / fps, left = (c.start + c.dur - f) / fps; let a = 1;
    if (c.fadeIn > 0) a *= clamp(t / c.fadeIn, 0, 1);
    if (c.fadeOut > 0) a *= clamp(left / c.fadeOut, 0, 1);
    return a;
  },
  put(g, p, c, f, layer) {
    g.globalAlpha = clamp(Core.value(c.kf.opacity, c.opacity, f - c.start), 0, 1) * this.fade(c, f, p.fps);
    g.globalCompositeOperation = BLEND[c.blend] || 'source-over';
    g.drawImage(layer, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  /* opts.noFx skips effect blocks (the "Before" button and effect thumbnails). */
  frame(p, f, canvas, opts = {}) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const list = this.visible(p, f), titles = [];
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.role === 'out') {
        /* composite "below + outgoing" and "below + incoming", then mix */
        const next = list[++i];
        if (it.clip.kind === 'text' && next.clip.kind === 'text') { titles.push(next); continue; }
        const A = this.buf(3, W, H), B = this.buf(4, W, H), ga = A.getContext('2d'), gb = B.getContext('2d');
        ga.drawImage(canvas, 0, 0); gb.drawImage(canvas, 0, 0);
        this.put(ga, p, { ...it.clip, fadeOut: 0 }, f, this.drawLayer(p, it.clip, f, this.buf(1, W, H)));
        this.put(gb, p, next.clip, f, this.drawLayer(p, next.clip, f, this.buf(2, W, H)));
        const tr = it.tx.tr;
        g.drawImage(FX.transition(A, B, tr.type, clamp(it.tx.t, 0, 1), tr.k ?? .5, tr.dir || 0), 0, 0);
      } else if (it.clip.kind === 'text') titles.push(it);
      else this.put(g, p, it.clip, f, this.drawLayer(p, it.clip, f, this.buf(1, W, H)));
    }
    if (!opts.noFx) this.applyFx(p, f, canvas, 'video');
    for (const it of titles) if (!opts.noText) this.put(g, p, it.clip, f, this.drawLayer(p, it.clip, f, this.buf(1, W, H)));
    if (!opts.noFx) this.applyFx(p, f, canvas, 'all');
  }
};

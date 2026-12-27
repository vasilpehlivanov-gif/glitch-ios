'use strict';
/* 1 clip, 2 clips */
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/* GLITCH core: project model, timeline math (integer frames), history. No DOM here. */
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clone = o => JSON.parse(JSON.stringify(o));
const SCHEMA = 2;
const ASPECTS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350], '4:3': [1440, 1080] };

const Core = {
  newProject(name = 'Untitled Project', aspect = '16:9', fps = 30) {
    const [w, h] = ASPECTS[aspect] || ASPECTS['16:9'];
    const track = (type, n) => ({ id: uid(), type, name: n, muted: false, hidden: false, locked: false });
    return { schemaVersion: SCHEMA, id: uid(), name, width: w, height: h, fps,
      tracks: [track('video', 'Text'), track('video', 'Overlay'), track('video', 'Video'), track('fx', 'Effects'), track('audio', 'Song'), track('audio', 'Sounds')],
      clips: [], assets: [], markers: [] };
  },
  newClip(kind, trackId, start, dur, extra = {}) {
    return Object.assign({ id: uid(), kind, trackId, start, dur, in: 0, speed: 1, freeze: false,
      x: 0, y: 0, scale: 1, rot: 0, opacity: 1, flipX: false, fit: 'fit', blend: 'normal',
      volume: 1, fadeIn: 0, fadeOut: 0, kf: {}, trans: null }, extra);
  },
  /* An effect block: its own item on an effects lane, with its own start and length. */
  newFx(trackId, op, params, start, dur) {
    return { id: uid(), kind: 'fx', trackId, start, dur, in: 0, speed: 1, op, p: params, kf: {}, intensity: 1, fadeIn: 0, fadeOut: 0, scope: 'video' };
  },
  free: (p, trackId, start, dur, skip) => !p.clips.some(c => c.trackId === trackId && c.id !== skip && c.start < start + dur && c.start + c.dur > start),
  /* First effects lane with room for the block; adds a new lane below the others when all are busy. */
  fxLane(p, start, dur, skip, prefer) {
    const lanes = p.tracks.filter(t => t.type === 'fx' && !t.locked);
    const pick = [lanes.find(t => t.id === prefer), ...lanes].find(t => t && Core.free(p, t.id, start, dur, skip));
    if (pick) return pick;
    const n = p.tracks.filter(t => t.type === 'fx').length;
    const track = { id: uid(), type: 'fx', name: 'Effects ' + (n + 1), muted: false, hidden: false, locked: false };
    let at = -1; p.tracks.forEach((t, i) => { if (t.type === 'fx') at = i; });
    p.tracks.splice(at < 0 ? p.tracks.findIndex(t => t.type === 'audio') : at + 1, 0, track);
    return track;
  },
  /* Extra effect lanes disappear when they become empty; one always stays. */
  tidy(p) {
    let kept = 0;
    p.tracks = p.tracks.filter(t => t.type !== 'fx' || p.clips.some(c => c.trackId === t.id) || t.locked || t.hidden);
    if (!p.tracks.some(t => t.type === 'fx')) { const at = p.tracks.findIndex(t => t.type === 'audio'); p.tracks.splice(at < 0 ? p.tracks.length : at, 0, { id: uid(), type: 'fx', name: 'Effects', muted: false, hidden: false, locked: false }); }
    p.tracks.forEach(t => { if (t.type === 'fx') t.name = ++kept === 1 ? 'Effects' : 'Effects ' + kept; });
  },
  end: c => c.start + c.dur,
  duration(p) { return p.clips.reduce((m, c) => Math.max(m, c.start + c.dur), 0); },
  clip: (p, id) => p.clips.find(c => c.id === id),
  asset: (p, id) => p.assets.find(a => a.id === id),
  track: (p, id) => p.tracks.find(t => t.id === id),
  /* Longest timeline duration a clip can have before its source runs out. */
  maxDur(p, c) {
    const a = Core.asset(p, c.assetId);
    if (c.kind !== 'media' || !a || a.type === 'image' || c.freeze) return Infinity;
    return Math.max(1, Math.floor((a.duration - c.in / p.fps) / c.speed * p.fps + 1e-6));
  },
  split(p, id, frame) {
    const c = Core.clip(p, id);
    if (!c || frame <= c.start || frame >= c.start + c.dur) return null;
    const left = frame - c.start, b = clone(c);
    b.id = uid(); b.start = frame; b.dur = c.dur - left;
    b.in = c.freeze ? c.in : c.in + Math.round(left * c.speed);
    b.fadeIn = 0; c.fadeOut = 0; b.trans = null;
    for (const k in b.kf) b.kf[k] = b.kf[k].map(q => ({ ...q, f: q.f - left }));
    if (b.anim) { b.anim.in = null; c.anim.out = null; }
    c.dur = left;
    p.clips.push(b);
    return b;
  },
  /* edge 'l' or 'r'; delta in frames. Keeps source rules. */
  trim(p, id, edge, delta) {
    const c = Core.clip(p, id);
    if (edge === 'r') c.dur = clamp(c.dur + delta, 1, Core.maxDur(p, c));
    else {
      const a = Core.asset(p, c.assetId), timed = a && a.type !== 'image' && !c.freeze;
      const minD = Math.max(-c.start, timed ? -Math.floor(c.in / c.speed) : -c.start);
      const d = clamp(delta, minD, c.dur - 1);
      c.start += d; c.dur -= d;
      if (timed) c.in = Math.max(0, c.in + Math.round(d * c.speed));
      for (const k in c.kf) c.kf[k].forEach(q => q.f -= d);
    }
  },
  remove(p, ids, ripple) {
    const gone = p.clips.filter(c => ids.includes(c.id));
    p.clips = p.clips.filter(c => !ids.includes(c.id));
    if (ripple) gone.sort((a, b) => b.start - a.start).forEach(g =>
      p.clips.forEach(c => { if (c.trackId === g.trackId && c.start >= g.start + g.dur) c.start -= g.dur; }));
  },
  duplicate(p, id) {
    const c = clone(Core.clip(p, id)); c.id = uid(); c.start += c.dur; c.trans = null;
    while (p.clips.some(o => o.trackId === c.trackId && o.start < c.start + c.dur && o.start + o.dur > c.start))
      c.start = Math.max(...p.clips.filter(o => o.trackId === c.trackId && o.start < c.start + c.dur && o.start + o.dur > c.start).map(Core.end));
    p.clips.push(c); return c;
  },
  /* Nearest snap target within tolerance, or null. */
  snap(p, frame, tol, exclude, extra = []) {
    let best = null, bd = tol + 1;
    const hid = new Set(p.tracks.filter(t => t.hidden || t.locked).map(t => t.id));
    const test = (f, label) => { const d = Math.abs(f - frame); if (d < bd) { bd = d; best = { f, label }; } };
    test(0, 'Start');
    extra.forEach(e => test(e, 'Playhead'));
    p.markers.forEach(m => test(m.f, m.type === 'beat' ? 'Beat' : m.label || 'Marker'));
    p.clips.forEach(c => { if (c.id !== exclude && !hid.has(c.trackId)) { test(c.start, 'Clip start'); test(c.start + c.dur, 'Clip end'); } });
    return best;
  },
  ease(t, type) {
    if (type === 'linear') return t;
    if (type === 'hold') return t >= 1 ? 1 : 0;
    if (type === 'in') return t * t * t;
    if (type === 'out') return 1 - Math.pow(1 - t, 3);
    if (type === 'bounce') { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
    if (type === 'elastic') return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * 2.0944) + 1;
    return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },
  /* Keyframed value at clip-local frame f. */
  value(keys, base, f) {
    if (!keys || !keys.length) return base;
    const k = [...keys].sort((a, b) => a.f - b.f);
    if (f <= k[0].f) return k[0].v;
    if (f >= k[k.length - 1].f) return k[k.length - 1].v;
    let i = 1; while (k[i].f < f) i++;
    const a = k[i - 1], b = k[i];
    return a.v + (b.v - a.v) * Core.ease((f - a.f) / (b.f - a.f || 1), a.e || 'smooth');
  },
  /* Projects from the first prototype kept effects inside clips. Those effect types no longer exist. */
  migrate(p) {
    if (!p || p.schemaVersion !== 1 || !Array.isArray(p.tracks) || !Array.isArray(p.clips)) return { p, dropped: 0 };
    let dropped = 0;
    for (const c of p.clips) { dropped += (c.effects || []).length; delete c.effects; }
    p.schemaVersion = SCHEMA; Core.tidy(p);
    return { p, dropped };
  },
  validate(p) {
    if (!p || p.schemaVersion !== SCHEMA) throw new Error('This project was made by a different GLITCH version (schema ' + (p && p.schemaVersion) + '). The file was not changed.');
    if (!Array.isArray(p.tracks) || !Array.isArray(p.clips) || !Array.isArray(p.assets)) throw new Error('The project file is missing tracks, clips or media.');
    const ids = new Set();
    for (const c of p.clips) {
      if (ids.has(c.id)) throw new Error('Damaged project: two clips share one ID.');
      ids.add(c.id);
      if (!Core.track(p, c.trackId)) throw new Error('Damaged project: a clip points to a missing track.');
      if (!(c.dur >= 1) || !(c.start >= 0)) throw new Error('Damaged project: a clip has an impossible time range.');
      if (c.kind === 'fx' && (!c.p || typeof c.op !== 'string')) throw new Error('Damaged project: an effect block is incomplete.');
    }
    return p;
  }
};

/* Snapshot history: every edit goes through commit(). */
class History {
  constructor(p) { this.reset(p); }
  reset(p) { this.undoS = []; this.redoS = []; this.last = JSON.stringify(p); }
  commit(p, label) {
    const now = JSON.stringify(p);
    if (now === this.last) return false;
    this.undoS.push({ s: this.last, label }); if (this.undoS.length > 200) this.undoS.shift();
    this.redoS = []; this.last = now; return true;
  }
  undo() { const x = this.undoS.pop(); if (!x) return null; this.redoS.push({ s: this.last, label: x.label }); this.last = x.s; return JSON.parse(x.s); }
  redo() { const x = this.redoS.pop(); if (!x) return null; this.undoS.push({ s: this.last, label: x.label }); this.last = x.s; return JSON.parse(x.s); }
}
if (typeof module !== 'undefined') module.exports = { Core, History };

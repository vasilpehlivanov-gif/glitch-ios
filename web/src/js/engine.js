'use strict';
/* Animation engine: turns a catalogue entry + time into draw state. Deterministic, so preview equals export. */
const Anim = {
  state: () => ({ dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, skew: 0, a: 1, blur: 0, glow: 0, white: 0, rgb: 0, slice: 0, pix: 0, aura: 0, shadow: 0, outline: 0, col: null, mix: 0, hue: null, scr: null, parts: null, echo: null, sweep: null, cursor: false, edge: false, masks: [], warps: [], bar: null, line: null, frame: null, type: false }),
  order(n, mode) {
    const idx = [...Array(n).keys()], mid = (n - 1) / 2;
    let sorted = idx;
    if (mode === 'rev') sorted = [...idx].reverse();
    else if (mode === 'center') sorted = [...idx].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    else if (mode === 'edges') sorted = [...idx].sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid));
    else if (mode === 'rand') sorted = [...idx].sort((a, b) => hash(a + 1.7) - hash(b + 1.7));
    const rank = []; sorted.forEach((i, r) => rank[i] = r); return rank;
  },
  /* Progress of one unit. Returns {q, k}: q 0..1 through this unit's motion, k = distance from rest. */
  progress(def, set, rank, n, t, clipDur) {
    const out = def.kind === 'o', dur = Math.max(.05, Math.min(set.dur || def.dur, clipDur)), delay = set.delay || 0;
    const P = clamp((out ? t - (clipDur - dur - delay) : t - delay) / dur, 0, 1);
    const s = n > 1 ? clamp(set.stagger ?? def.stagger ?? .55, 0, .97) : 0;
    const q = clamp((P - (n > 1 ? rank / (n - 1) * s : 0)) / (1 - s), 0, 1);
    const e = set.ease && set.ease !== 'auto' ? set.ease : def.ease;
    let k;
    if (out) k = ['back', 'elastic', 'bounce'].includes(e) ? 1 - Ease(1 - q, e) : Ease(q, e);
    else k = 1 - Ease(clamp((q - def.hold) / (1 - def.hold), 0, 1), e);
    return { q, k, P };
  },
  /* Entrance / exit ops. u = {i, n, ci, cn, ux, uy, t} */
  move(def, h, q, k, K, u) {
    const out = def.kind === 'o', t = u.t, step = Math.floor(t * 24), r = j => hash((u.i + 1) * 7.31 + j);
    if ((!out && q <= 0) || (out && q >= 1)) { h.a = 0; return; }
    if (out ? q <= 0 : q >= 1) return;
    const v = k * K, ak = clamp(1 - k, 0, 1);
    for (const o of def.ops) {
      const n = o.n;
      switch (o.t) {
        case 'a': h.a *= n == null ? ak : n < 1 ? clamp(1 - k * (1 - n), 0, 1) : clamp(ak * n, 0, 1); break;
        case 'x': h.dx += n * v; break;
        case 'y': h.dy += n * v; break;
        case 's': { const m = Math.max(0, 1 + (n - 1) * v); h.sx *= m; h.sy *= m; break; }
        case 'sx': h.sx *= Math.max(0, 1 + (n - 1) * v); break;
        case 'sy': h.sy *= Math.max(0, 1 + (n - 1) * v); break;
        case 'r': h.rot += n * v; break;
        case 'kx': h.skew += n * v; break;
        case 'b': h.blur += n * Math.abs(v); break;
        case 'g': h.glow += n * Math.abs(v); break;
        case 'wh': h.white = Math.max(h.white, clamp(n * k, 0, 1)); break;
        case 'rgb': h.rgb = Math.max(h.rgb, n * Math.abs(v)); break;
        case 'tr': h.dx += (u.ci - (u.cn - 1) / 2) * n * v; break;
        case 'jx': h.dx += (r(step) - .5) * n * v; break;
        case 'jy': h.dy += (r(step + 40) - .5) * n * v; break;
        case 'blink': if (r(step + 80) < Math.abs(k) * .5) h.a = 0; break;
        case 'strobe': if (q > 0 && q < 1 && Math.floor(q * n * 2) % 2 === (out ? 1 : 0)) h.a = 0; break;
        case 'scr': if (k > .02) h.scr = o.v; break;
        case 'type': h.type = true; if (out ? q > .5 : q < .5) h.a = 0; break;
        case 'cur': h.cursor = true; break;
        case 'col': h.col = o.v; h.mix = Math.max(h.mix, clamp(k, 0, 1)); break;
        case 'sl': h.slice = Math.max(h.slice, n * Math.abs(v)); break;
        case 'pix': h.pix = Math.max(h.pix, n * Math.abs(v)); break;
        case 'echo': h.echo = { n, dx: o.n2 * v, dy: o.n3 * v }; break;
        case 'burst': h.dx += u.ux * n * v * .35; h.dy += u.uy * n * v * .9 + (u.n > 1 ? 0 : 0); break;
        case 'alt': { const sg = u.i % 2 ? 1 : -1; h.dx += sg * n * v; h.dy += sg * o.n2 * v; break; }
        case 'scat': h.dx += (r(1) - .5) * n * 2 * v; h.dy += (r(2) - .5) * n * 1.4 * v; h.rot += (r(3) - .5) * n * v; break;
        case 'orbit': { const g = k * 5 + u.i * .3; h.dx += Math.cos(g) * n * v; h.dy += Math.sin(g) * n * v * .6; break; }
        case 'fx': h.sx *= Math.cos(clamp(k, -1, 1) * Math.PI * n); break;
        case 'fy': h.sy *= Math.cos(clamp(k, -1, 1) * Math.PI * n); break;
        case 'sq': { const w = Math.sin(clamp(k, 0, 1) * Math.PI) * n * K; h.sx *= 1 + w; h.sy *= 1 - w; break; }
        case 'arc': h.dy += n * K * Math.sin(clamp(k, 0, 1) * Math.PI); break;
        case 'imp': { const e = q > .6 ? Math.sin((q - .6) / .4 * Math.PI) : 0; h.dy += Math.sin(q * 70) * n * e * K; h.dx += Math.cos(q * 55) * n * e * K; break; }
        case 'outline': h.outline = Math.max(h.outline, clamp(k, .001, 1)); break;
        case 'sh': h.shadow = Math.max(h.shadow, n * Math.abs(v)); break;
        case 'aura': h.aura = Math.max(h.aura, n * Math.abs(v)); break;
        case 'sweep': h.sweep = q; break;
        case 'bar': h.bar = out ? 1 - q : q; break;
        case 'line': h.line = ak; break;
        case 'frame': h.frame = ak; break;
        case 'edge': h.edge = true; break;
        case 'm': h.masks.push({ v: o.v, p: ak }); break;
        case 'w': h.warps.push({ v: o.v, amt: o.amt * K, k }); break;
        case 'pt': h.parts = { shape: o.shape, motion: o.motion, amt: o.amt * K, k: clamp(k, 0, 1) }; break;
      }
    }
  },
  noiseAt(x) { const i = Math.floor(x), f = x - i, a = hash(i), b = hash(i + 1); return (a + (b - a) * f * f * (3 - 2 * f)) * 2 - 1; },
  apply(h, prop, v, u) {
    switch (prop) {
      case 'x': h.dx += v; break; case 'y': h.dy += v; break;
      case 's': h.sx *= 1 + v; h.sy *= 1 + v; break; case 'sx': h.sx *= 1 + v; break; case 'sy': h.sy *= 1 + v; break;
      case 'r': h.rot += v; break; case 'kx': h.skew += v; break; case 'a': h.a *= clamp(1 + v, 0, 1); break;
      case 'b': h.blur += Math.abs(v); break; case 'g': h.glow += Math.abs(v); break; case 'rgb': h.rgb = Math.max(h.rgb, Math.abs(v)); break;
      case 'wh': h.white = Math.max(h.white, clamp(v, 0, 1)); break; case 'tr': h.dx += (u.ci - (u.cn - 1) / 2) * v; break;
      case 'col': h.mix = Math.max(h.mix, clamp(Math.abs(v), 0, 1)); break; case 'hue': h.hue = (Math.abs(v) * 360) % 360; break;
      case 'sweep': h.sweep = v; break; case 'sl': h.slice = Math.max(h.slice, Math.abs(v)); break; case 'pix': h.pix = Math.max(h.pix, Math.abs(v)); break;
      case 'aura': h.aura = Math.max(h.aura, v); break; case 'scr': if (v > .5) h.scr = 'sym'; break;
    }
  },
  /* Loop ops. beat = {age, index, period} */
  loop(def, h, t, prog, beat, speed, K, u) {
    let warpMul = 1;
    for (const o of def.ops) {
      if (o.t === 'col') { h.col = o.v; continue; }
      if (o.t === 'm' || o.t === 'edge') continue;
      if (o.t === 'w') continue;
      if (o.t === 'osc') {
        let v;
        const x = t * speed * o.f + u.i * o.ph;
        if (o.wave === 'clip') v = o.amp * prog; else if (o.wave === 'clipinv') v = o.amp * (1 - prog); else if (o.wave === 'clipc') v = o.amp * (prog - .5);
        else if (o.wave === 'noise') { const n = hash(Math.floor(t * speed * o.f) * 3.7 + u.i * 13.1 + o.ph) * 2 - 1; v = o.p === 'a' ? -o.amp * (n + 1) : o.p === 'g' ? o.amp * (n + 1) / 2 : o.p === 'pix' ? o.amp * Math.max(0, n) : o.amp * n; }
        else if (o.wave === 'smooth') v = o.amp * this.noiseAt(t * speed * o.f + o.ph * 17);
        else v = o.amp * WAVE[o.wave](x);
        if (o.p === 'w') warpMul = v / (o.amp || 1);
        else if (o.p === 'echo') { const w = WAVE[o.wave](x); h.echo = { n: 3, dx: o.amp * .09 * w * K, dy: o.amp * .035 * w * K }; }
        else this.apply(h, o.p, o.wave === 'const' && o.p !== 's' ? o.amp * K : v * K, u);
      } else if (o.t === 'beat') {
        const per = beat.period || .5; let age = beat.age;
        if (o.every > 1) age += (beat.index % o.every) * per; else if (o.every < 1) age %= per * o.every;
        if (o.mode === 'wave') age -= u.i * .035; if (o.mode === 'stag') age -= u.i * .09;
        if (o.mode === 'off' && beat.index % 2 === 0) age = 99;
        let env = age < 0 ? 0 : Math.exp(-age * speed * o.decay);
        if (o.mode === 'arc') env = age >= 0 && age < .36 ? Math.sin(age / .36 * Math.PI) : 0;
        if (o.mode === 'inv') env = 1 - env;
        let sign = 1;
        if (o.mode === 'alt') sign = (u.i + beat.index) % 2 ? 1 : -1;
        if (o.mode === 'noise') sign = hash(Math.floor(t * 30) * 5.1 + u.i + o.amp) * 2 - 1;
        if (o.mode === 'rand') sign = hash(u.i * 3.3 + beat.index * 9.1) < .5 ? 1 : 0;
        this.apply(h, o.p, o.amp * env * sign * K, u);
      }
    }
    for (const o of def.ops) if (o.t === 'w') h.warps.push({ v: o.v, amt: o.amt * K * warpMul, k: 1, t: t * speed });
  },
  /* Whole-layer animation for video / picture clips. */
  layer(anim, t, clipDur, beat) {
    if (!anim) return null;
    const h = this.state(), u = { i: 0, n: 1, ci: 0, cn: 1, ux: 0, uy: 0, t };
    for (const key of ['in', 'out']) {
      const set = anim[key], def = set && ANIM_BY_ID.get(set.id); if (!def) continue;
      const pr = this.progress(def, set, 0, 1, t, clipDur);
      this.move(def, h, pr.q, pr.k, set.k ?? 1, u);
    }
    const lp = anim.loop && ANIM_BY_ID.get(anim.loop);
    if (lp) this.loop(lp, h, t, clamp(t / clipDur, 0, 1), beat, anim.loopSpeed || 1, anim.loopK ?? 1, u);
    return h.dx || h.dy || h.sx !== 1 || h.sy !== 1 || h.rot || h.skew || h.a !== 1 || h.blur || h.masks.length || h.white || h.rgb || h.slice || h.pix || h.hue || h.echo ? h : null;
  },
  /* Clip path for a mask: box {x,y,w,h}, p = how much is revealed (0..1). */
  mask(g, v, b, p) {
    const { x, y, w, h } = b, cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2, path = new Path2D(); let rule = 'nonzero';
    const rect = (a, c, d, e) => path.rect(a, c, Math.max(0, d), Math.max(0, e));
    if (p >= 1) return;
    switch (v) {
      case 'r': rect(x, y, w * p, h); break;
      case 'l': rect(x + w * (1 - p), y, w * p, h); break;
      case 'u': rect(x, y + h * (1 - p), w, h * p); break;
      case 'd': rect(x, y, w, h * p); break;
      case 'win': rect(x, y - h * .05, w, h * 1.1); break;
      case 'circ': path.arc(cx, cy, R * p, 0, 7); break;
      case 'circin': rect(x, y, w, h); path.arc(cx, cy, R * (1 - p), 0, 7); rule = 'evenodd'; break;
      case 'rect': rect(cx - w * p / 2, cy - h * p / 2, w * p, h * p); break;
      case 'rectin': rect(x, y, w, h); rect(cx - w * (1 - p) / 2, cy - h * (1 - p) / 2, w * (1 - p), h * (1 - p)); rule = 'evenodd'; break;
      case 'diag': { const d = (w + h) * p; path.moveTo(x, y); path.lineTo(x + d, y); path.lineTo(x + d - h, y + h); path.lineTo(x, y + h); path.closePath(); break; }
      case 'doors': rect(cx - w * p / 2, y, w * p, h); break;
      case 'center': rect(x, cy - h * p / 2, w, h * p); break;
      case 'collapse': rect(x, y, w, h * p / 2); rect(x, y + h - h * p / 2, w, h * p / 2); break;
      case 'iris': for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + p * 2; path[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * 1.16 * p, cy + Math.sin(a) * R * 1.16 * p); } path.closePath(); break;
      case 'radial': path.moveTo(cx, cy); path.arc(cx, cy, R, -1.5708, -1.5708 + p * 6.2832); path.closePath(); break;
      case 'blinds': for (let i = 0; i < 9; i++) rect(x, y + h / 9 * i, w, h / 9 * p); break;
      case 'noise': { const c = Math.max(8, Math.min(w, h) / 9), nx = Math.ceil(w / c), ny = Math.ceil(h / c); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (hash(i * 7.7 + j * 31.3) < p) rect(x + i * c, y + j * c, c + 1, c + 1); break; }
      case 'brush': for (let j = 0; j < 6; j++) { const q = clamp(p * 1.9 - j * .14 - hash(j) * .1, 0, 1); rect(x, y + h / 6 * j - 1, (w * 1.12) * q - hash(j + 3) * w * .1 * (1 - q), h / 6 + 2); } break;
      case 'wave': { path.moveTo(x, y); for (let j = 0; j <= 20; j++) path.lineTo(x + w * 1.2 * p + Math.sin(j / 20 * 12 + p * 9) * w * .1 * (1 - p), y + h * j / 20); path.lineTo(x, y + h); path.closePath(); break; }
      case 'dots': { const c = Math.max(10, h / 7); for (let j = 0; j * c < h + c; j++) for (let i = 0; i * c < w + c; i++) { const px = x + i * c + (j % 2) * c / 2, py = y + j * c; path.moveTo(px, py); path.arc(px, py, c * .8 * clamp(p * 1.6 - i * c / w * .6, 0, 1), 0, 7); } break; }
      case 'corner': path.moveTo(x, y); path.lineTo(x + w * 2 * p, y); path.lineTo(x, y + h * 2 * p); path.closePath(); break;
      case 'spot': { const sx = x + w * (.05 + p * .6) + Math.sin(p * 9) * w * .15 * (1 - p); path.arc(sx, cy, h * .35 + R * 1.3 * Math.pow(p, 3), 0, 7); break; }
      default: return;
    }
    g.clip(path, rule);
  },
  soft: v => v === 'softl' || v === 'softr' || v === 'softd'
};

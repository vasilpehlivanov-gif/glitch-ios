'use strict';
/* Text rendering: same function for preview and export. */
const hexMix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
const GLYPHS = { sym: '#$%&@<>/\\*+=?!', num: '0123456789', bin: '01', hex: '0123456789ABCDEF', kata: 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾﾀﾁﾂﾃﾄ0123' };
const Text = {
  layers: [],
  layer(i, W, H) { let c = this.layers[i]; if (!c) c = this.layers[i] = document.createElement('canvas'); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); return c; },
  defaults: () => ({ content: 'ARTIST NAME', font: 'Anton', size: 160, color: '#ffffff', color2: '', stroke: 0, strokeColor: '#000000', shadow: 0, glow: 0, glowColor: '#ff2a3d', bg: '', tracking: 0, leading: 1.05, align: 'center', upper: false, italic: false, bold: false }),
  /* g: 2d context of output size. t = seconds into clip, dur = clip seconds, beat = {age,index,period} */
  draw(g, W, H, st, anim, t, dur, beat) {
    beat = beat || { age: t % .5, index: Math.floor(t / .5), period: .5 };
    const unit = Math.min(W, H) / 1080, fs = Math.max(4, st.size * unit);
    g.save();
    const font = `${st.italic ? 'italic ' : ''}${st.bold ? 'bold ' : ''}${fs}px "${st.font}", sans-serif`;
    g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
    const content = st.upper ? st.content.toUpperCase() : st.content;
    const lines = content.split('\n'), tr = st.tracking * unit, lh = fs * st.leading;
    const widthOf = str => [...str].reduce((a, c) => a + g.measureText(c).width + tr, 0) - (str ? tr : 0);
    const maxW = Math.max(...lines.map(widthOf), 1), H2 = lines.length * lh;
    if (st.bg) { g.fillStyle = st.bg; g.fillRect(W / 2 - maxW / 2 - fs * .25, H / 2 - H2 / 2, maxW + fs * .5, H2); }
    const chars = [];
    lines.forEach((line, li) => {
      const lw = widthOf(line), y = H / 2 + (li - (lines.length - 1) / 2) * lh, len = [...line].length;
      let x = st.align === 'left' ? W / 2 - maxW / 2 : st.align === 'right' ? W / 2 + maxW / 2 - lw : W / 2 - lw / 2, word = 0, ci = 0;
      for (const ch of line) { const w = g.measureText(ch).width; chars.push({ ch, x: x + w / 2, y, w, line: li, word: li * 1000 + word, ci: ci++, cn: len, px: x + w / 2, py: y, h: Anim.state(), fx: [] }); if (ch === ' ') word++; x += w + tr; }
    });
    if (!chars.length) { g.restore(); return { w: maxW, h: H2 }; }
    const groups = kind => {
      const vis = chars.filter(c => c.ch !== ' ');
      if (kind === 'c') return vis.map(c => [c]);
      if (kind === 'w' || kind === 'n') { const m = new Map(); vis.forEach(c => { const k = kind === 'w' ? c.word : c.line; (m.get(k) || m.set(k, []).get(k)).push(c); }); return [...m.values()]; }
      return vis.length ? [vis] : [];
    };
    let gid = 0;
    const apply = (def, set, mode) => {
      const gs = groups(def.unit), n = gs.length, rank = Anim.order(n, def.order);
      gs.forEach((grp, i) => {
        const x0 = Math.min(...grp.map(c => c.x - c.w / 2)), x1 = Math.max(...grp.map(c => c.x + c.w / 2)), y0 = Math.min(...grp.map(c => c.y)) - fs * .62, y1 = Math.max(...grp.map(c => c.y)) + fs * .62;
        const box = { x: x0 - fs * .12, y: y0, w: x1 - x0 + fs * .24, h: y1 - y0 }, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const h = Anim.state(); let P = 1;
        for (const c of grp) {
          /* per-character values (tracking) need their own state; everything else is shared by the group */
          const hc = Anim.state(), u = { i, n, ci: c.ci, cn: c.cn, ux: (cx - W / 2) / fs, uy: (cy - H / 2) / fs, t };
          if (mode === 'loop') Anim.loop(def, hc, t, clamp(t / dur, 0, 1), beat, set.speed, set.k, u);
          else { const pr = Anim.progress(def, set, rank[i], n, t, dur); P = pr.P; Anim.move(def, hc, pr.q, pr.k, set.k ?? 1, u); }
          const s = c.h, rx = (c.x - cx) * hc.sx, ry = (c.y - cy) * hc.sy, co = Math.cos(hc.rot), sn = Math.sin(hc.rot);
          c.px += cx + rx * co - ry * sn - c.x + hc.dx * fs; c.py += cy + rx * sn + ry * co - c.y + hc.dy * fs;
          s.sx *= hc.sx; s.sy *= hc.sy; s.rot += hc.rot; s.skew += hc.skew; s.a *= hc.a;
          s.blur += hc.blur; s.glow += hc.glow;
          for (const k of ['white', 'rgb', 'slice', 'pix', 'aura', 'shadow', 'outline', 'mix']) s[k] = Math.max(s[k], hc[k]);
          for (const k of ['col', 'hue', 'scr', 'parts']) if (hc[k] != null) s[k] = hc[k];
          if (hc.type) s.type = true; if (hc.cursor && P < 1) s.cursor = true;
          if (c === grp[0]) Object.assign(h, hc);
        }
        if (h.masks.length || h.warps.length || h.echo || h.sweep != null || h.bar != null || h.line != null || h.frame != null || h.pix) {
          const f = { id: ++gid, box, h };
          grp.forEach(c => c.fx.push(f));
        }
      });
    };
    const def = id => ANIM_BY_ID.get(id);
    if (anim) {
      for (const key of ['in', 'out']) { const set = anim[key], d = set && def(set.id); if (d) apply(d, set, key); }
      const d = anim.loop && def(anim.loop); if (d) apply(d, { speed: anim.loopSpeed || 1, k: anim.loopK ?? 1 }, 'loop');
    }
    let fill = st.color;
    if (st.color2) { fill = g.createLinearGradient(0, -fs / 2, 0, fs / 2); fill.addColorStop(0, st.color); fill.addColorStop(1, st.color2); }
    const cl = new Map();
    for (const c of chars) { if (c.ch === ' ') continue; const key = c.fx.map(f => f.id).join(','); (cl.get(key) || cl.set(key, []).get(key)).push(c); }
    const env = { W, H, fs, unit, st, fill, t, font };
    for (const list of cl.values()) this.cluster(g, list, list[0].fx, env);
    /* typing cursor */
    const typed = chars.filter(c => c.h.cursor && c.h.a > .5);
    if (chars.some(c => c.h.cursor) && Math.floor(t * 5) % 2 === 0) { const last = typed[typed.length - 1] || chars[0]; g.fillStyle = st.color; g.fillRect(last.px + (typed.length ? last.w / 2 + fs * .05 : -last.w / 2), last.py - fs * .42, fs * .08, fs * .84); }
    g.restore();
    return { w: maxW, h: H2 };
  },
  cluster(g, list, fx, env) {
    const { W, H, fs, t } = env;
    const masks = [], warps = []; let echo = null, sweep = null, pix = 0;
    for (const f of fx) {
      for (const m of f.h.masks) masks.push({ ...m, box: f.box });
      for (const w of f.h.warps) warps.push({ ...w, box: f.box });
      if (f.h.echo) echo = { ...f.h.echo, box: f.box };
      if (f.h.sweep != null) sweep = { p: f.h.sweep, box: f.box };
      pix = Math.max(pix, f.h.pix);
    }
    let blur = 0, glow = 0, glowCol = env.st.glowColor;
    for (const c of list) if (c.h.a > .003) { blur = Math.max(blur, c.h.blur * fs * .22); const q = env.st.glow * env.unit + c.h.glow * fs * .25; if (q > glow) { glow = q; if (c.h.col && c.h.mix > 0) glowCol = c.h.col; } }
    const soft = masks.filter(m => Anim.soft(m.v) && m.p < 1), needLayer = warps.length || echo || sweep || pix > .004 || soft.length || blur > .6 || glow > .5;
    g.save();
    for (const m of masks) if (!Anim.soft(m.v)) Anim.mask(g, m.v, m.box, m.p);
    for (const f of fx) if (f.h.bar != null && f.h.bar < 1) {
      const q = f.h.bar, b = f.box, x0 = q < .5 ? 0 : (q - .5) * 2, x1 = q < .5 ? q * 2 : 1;
      if (q < .5) list.forEach(c => c.h.a = 0);
      f.barRect = [b.x + b.w * x0, b.y + fs * .08, b.w * (x1 - x0), b.h - fs * .16];
    }
    if (!needLayer) for (const c of list) this.glyph(g, c, env);
    else {
      let A = this.layer(0, W, H); let a = A.getContext('2d'); a.font = env.font; a.textBaseline = 'middle'; a.textAlign = 'center'; a.lineJoin = 'round';
      for (const c of list) this.glyph(a, c, env);
      if (sweep) {
        const b = sweep.box, x = b.x + (sweep.p * 1.4 - .2) * b.w, gr = a.createLinearGradient(x - fs * .7, 0, x + fs * .7, fs * .4);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,165,40,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        a.globalCompositeOperation = 'source-atop'; a.fillStyle = gr; a.fillRect(0, 0, W, H); a.globalCompositeOperation = 'source-over';
      }
      for (const m of soft) {
        const b = m.box, e = .35, from = m.v === 'softr' ? [b.x + b.w, 0, b.x, 0] : m.v === 'softd' ? [b.x, b.y, b.x + b.w * .7, b.y + b.h * 2] : [b.x, 0, b.x + b.w, 0];
        const gr = a.createLinearGradient(...from), edge = m.p * (1 + e) - e;
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(clamp(edge, 0, 1), 'rgba(0,0,0,1)'); gr.addColorStop(clamp(edge + e, 0, 1), 'rgba(0,0,0,0)');
        a.globalCompositeOperation = 'destination-in'; a.fillStyle = gr; a.fillRect(0, 0, W, H); a.globalCompositeOperation = 'source-over';
      }
      if (pix > .004) {
        const size = Math.max(1, pix * fs), sw = Math.max(1, Math.round(W / size)), sh = Math.max(1, Math.round(H / size));
        const S1 = this.layer(2, sw, sh); S1.getContext('2d').drawImage(A, 0, 0, sw, sh);
        a.clearRect(0, 0, W, H); a.imageSmoothingEnabled = false; a.drawImage(S1, 0, 0, sw, sh, 0, 0, W, H); a.imageSmoothingEnabled = true;
      }
      let flip = 1;
      for (const w of warps) { const B = this.layer(flip, W, H); this.warp(B.getContext('2d'), A, w, env); A = B; flip = 1 - flip; }
      if (echo) for (let i = echo.n; i >= 1; i--) { g.globalAlpha = .5 * (1 - (i - 1) / echo.n); g.drawImage(A, echo.dx * fs * i, echo.dy * fs * i); g.globalAlpha = 1; }
      if (glow > .5) {
        const halo = this.soften(A, Math.min(90, glow) * .5, 3), hg = halo.getContext('2d');
        hg.globalCompositeOperation = 'source-in'; hg.fillStyle = glowCol; hg.fillRect(0, 0, halo.width, halo.height); hg.globalCompositeOperation = 'source-over';
        g.globalCompositeOperation = 'lighter';
        for (let i = glow > 30 ? 3 : 2; i > 0; i--) g.drawImage(halo, 0, 0, W, H);
        g.globalCompositeOperation = 'source-over';
      }
      if (blur > .6) g.drawImage(this.soften(A, blur, 4), 0, 0, W, H); else g.drawImage(A, 0, 0);
    }
    g.restore();
    for (const f of fx) {
      const b = f.box;
      if (f.barRect) { g.fillStyle = env.st.color; g.fillRect(...f.barRect); delete f.barRect; }
      if (f.h.line != null) { g.fillStyle = env.st.glowColor; g.fillRect(b.x + b.w * (1 - f.h.line) / 2, b.y + b.h - fs * .04, b.w * f.h.line, Math.max(2, fs * .045)); }
      if (f.h.frame != null && f.h.frame < 1) { g.fillStyle = env.st.glowColor; g.fillRect(b.x + b.w * f.h.frame - fs * .09, b.y - fs * .1, fs * .18, b.h + fs * .2); }
      const m = f.h.masks[0];
      if (m && f.h.edge !== false && f.h.edge && m.p > 0 && m.p < 1) { g.fillStyle = env.st.color; const x = m.v === 'doors' ? [b.x + b.w * (1 - m.p) / 2, b.x + b.w * (1 + m.p) / 2] : m.v === 'center' ? [] : [b.x + b.w * m.p]; x.forEach(v => g.fillRect(v - 1, b.y, Math.max(2, fs * .03), b.h)); if (m.v === 'center') [b.y + b.h * (1 - m.p) / 2, b.y + b.h * (1 + m.p) / 2].forEach(y => g.fillRect(b.x, y - 1, b.w, Math.max(2, fs * .03))); }
    }
  },
  /* Soft blur by shrinking in halves, then stretching back. Returns a small canvas. */
  soften(src, radius, slot) {
    const f = clamp(radius * .8, 1, 24); let c = src, w = src.width, h = src.height, i = 0;
    const tw = Math.max(2, Math.round(src.width / f)), th = Math.max(2, Math.round(src.height / f));
    do { w = Math.max(tw, Math.round(w / 2)); h = Math.max(th, Math.round(h / 2)); const n = this.layer(slot + (i++ % 2) * 6, w, h); n.getContext('2d').drawImage(c, 0, 0, w, h); c = n; } while (w > tw || h > th);
    return c;
  },
  /* Draw source canvas through moving strips: gives tilt, flip, wave, melt and friends. */
  warp(g, src, w, env) {
    const { W, H, fs } = env, pad = fs * .7, b = w.box, k = w.k, A = w.amt, t = w.t ?? env.t;
    const x = Math.max(0, Math.floor(b.x - pad)), y = Math.max(0, Math.floor(b.y - pad)), bw = Math.min(W - x, Math.ceil(b.w + pad * 2)), bh = Math.min(H - y, Math.ceil(b.h + pad * 2));
    if (bw < 2 || bh < 2) return;
    const cols = ['tiltL', 'tiltR', 'flipY', 'spin', 'wave', 'melt', 'ripple', 'pinch', 'bulge', 'curl', 'corner'].includes(w.v), N = 56;
    const cx = x + bw / 2, cy = y + bh / 2, ang = clamp(k * A, -1.2, 1.2) * 1.45;
    const len = cols ? bw : bh, sl = len / N;
    for (let i = 0; i < N; i++) {
      const u = (i + .5) / N * 2 - 1; let dx = 0, dy = 0, sx = 1, sy = 1;
      switch (w.v) {
        case 'tiltF': sx = 1 + k * A * u * .7; sy = 1 - Math.abs(k * A) * .45; break;
        case 'tiltB': sx = 1 - k * A * u * .7; sy = 1 - Math.abs(k * A) * .45; break;
        case 'tiltL': sy = 1 + k * A * u * .8; sx = 1 - Math.abs(k * A) * .45; break;
        case 'tiltR': sy = 1 - k * A * u * .8; sx = 1 - Math.abs(k * A) * .45; break;
        case 'flipX': sy = Math.cos(ang); sx = 1 + Math.sin(ang) * u * .45; break;
        case 'flipY': sx = Math.cos(ang); sy = 1 + Math.sin(ang) * u * .45; break;
        case 'hinge': sy = Math.cos(ang); sx = 1 + Math.sin(ang) * (u + 1) * .3; dy = -(1 - sy) * bh * .3; break;
        case 'spin': { const a = k * A * Math.PI; sx = Math.cos(a); sy = 1 + Math.sin(a) * u * .35; break; }
        case 'wave': dy = Math.sin(u * 5 + t * 8) * A * k * fs; break;
        case 'liquid': dx = (Math.sin(u * 4.6 + t * 3.1) + .5 * Math.sin(u * 11 - t * 2)) * A * k * fs; break;
        case 'melt': { const r = .25 + hash(Math.floor(i / 2) + 5) * .75; dy = r * A * k * fs * 1.3; sy = 1 + r * A * k * .7; break; }
        case 'ripple': dy = Math.sin(Math.abs(u) * 13 - t * 10) * A * k * fs; break;
        case 'turb': dx = (hash(Math.floor(i / 3) + Math.floor(t * 14) * 7.7) - .5) * A * k * fs * 2; break;
        case 'pinch': sy = 1 - A * k * (1 - u * u); break;
        case 'bulge': sy = 1 + A * k * (1 - u * u); break;
        case 'twist': sx = Math.cos(u * A * k * 2.4); break;
        case 'jello': dx = Math.sin(t * 9) * u * A * k * fs; break;
        case 'curl': dy = -Math.pow(Math.max(0, u), 2) * A * k * fs * 1.6; break;
        case 'corner': dy = u * A * k * fs * .8; sy = 1 + u * A * k * .35; break;
        case 'tape': dx = (Math.sin(u * 19 + t * 21) * .25 + (hash(i + Math.floor(t * 20)) - .5) * .6) * A * k * fs; break;
        case 'roll': { const d = u - ((t * 1.7) % 2 - 1); dx = Math.abs(d) < .35 ? Math.cos(d / .35 * 1.57) * A * k * fs * .8 : 0; break; }
      }
      if (Math.abs(sx) < .01 || Math.abs(sy) < .01) continue;
      if (cols) {
        const s = x + i * sl, mid = s + sl / 2, dw = sl * sx, dh = bh * sy;
        g.drawImage(src, s, y, sl, bh, cx + (mid - cx) * sx + dx - dw / 2, cy + dy - dh / 2, dw + (sx > 0 ? .8 : -.8), dh);
      } else {
        const s = y + i * sl, mid = s + sl / 2, dh = sl * sy, dw = bw * sx;
        g.drawImage(src, x, s, bw, sl, cx + dx - dw / 2, cy + (mid - cy) * sy + dy - dh / 2, dw, dh + (sy > 0 ? .8 : -.8));
      }
    }
  },
  glyph(g, c, env) {
    const s = c.h, { fs, unit, st, t } = env;
    if (s.a <= .003) return;
    let ch = c.ch;
    if (s.scr) { const set = GLYPHS[s.scr] || GLYPHS.sym; ch = set[Math.floor(hash(c.x + c.y * 3 + Math.floor(t * 18) * 1.3) * set.length)]; }
    let fill = env.fill;
    if (s.hue != null) fill = `hsl(${s.hue},100%,60%)`;
    else if (s.col && s.mix > 0) fill = hexMix(st.color, s.col, s.mix);
    if (s.white > .02) fill = s.white > .5 ? '#fff' : hexMix(st.color, '#ffffff', s.white * 2);
    g.save(); g.globalAlpha *= clamp(s.a, 0, 1); g.translate(c.px, c.py); g.rotate(s.rot); g.transform(1, 0, -s.skew * .5, 1, 0, 0); g.scale(s.sx, s.sy);
    if (s.aura > .01) { g.save(); g.shadowColor = st.glowColor; g.shadowBlur = s.aura * fs * .9; g.fillStyle = st.glowColor; g.fillText(ch, 0, 0); g.fillText(ch, 0, 0); g.restore(); }
    if (s.shadow > .01) { g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowOffsetX = g.shadowOffsetY = s.shadow * fs * .25; g.shadowBlur = s.shadow * fs * .12; }
    else if (st.shadow) { g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowOffsetX = g.shadowOffsetY = st.shadow * unit; }
    const put = () => {
      if (s.rgb > .004) {
        const op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
        for (const [col, d] of [['#ff0040', -1], ['#00ff66', 0], ['#0066ff', 1]]) { g.fillStyle = col; g.fillText(ch, d * s.rgb * fs, 0); }
        g.globalCompositeOperation = op;
      } else if (s.outline > 0) {
        const L = fs * 6, done = 1 - s.outline;
        g.strokeStyle = fill; g.lineWidth = Math.max(1, fs * .018); g.setLineDash([L * clamp(done * 1.6, .001, 1), L]); g.strokeText(ch, 0, 0); g.setLineDash([]);
        g.globalAlpha *= clamp(done * 2.5 - 1.5, 0, 1); g.fillStyle = fill; g.fillText(ch, 0, 0);
      } else {
        if (st.stroke) { g.save(); g.strokeStyle = st.strokeColor; g.lineWidth = st.stroke * unit * 2; g.strokeText(ch, 0, 0); g.restore(); }
        g.fillStyle = fill; g.fillText(ch, 0, 0);
      }
    };
    if (s.parts && s.parts.k > .001) this.fragments(g, c, ch, s.parts, env, put);
    else if (s.slice > .004) {
      const N = 8, bh = fs * 1.3 / N, step = Math.floor(t * 22);
      for (let i = 0; i < N; i++) {
        const off = (hash(i * 9.1 + step * 3.3 + c.line) - .5) * s.slice * fs;
        g.save(); g.translate(off, 0); g.beginPath(); g.rect(-fs, -fs * .65 + i * bh, fs * 2, bh + .5); g.clip(); put(); g.restore();
      }
    } else put();
    g.restore();
  },
  /* Cut the letter into pieces and fly them in or out. */
  fragments(g, c, ch, p, env, put) {
    const { fs, t } = env, k = p.k, w = c.w * 1.1, h = fs * 1.15, cells = [], seed = c.x * .13 + c.line * 7;
    const shape = p.shape;
    if (shape === 'hs') for (let j = 0; j < 9; j++) cells.push([0, -h / 2 + (j + .5) * h / 9, path => path.rect(-w / 2, -h / 2 + j * h / 9, w, h / 9 + .6)]);
    else if (shape === 'vs') for (let i = 0; i < 7; i++) cells.push([-w / 2 + (i + .5) * w / 7, 0, path => path.rect(-w / 2 + i * w / 7, -h / 2, w / 7 + .6, h)]);
    else if (shape === 'ring') { const R = Math.hypot(w, h) / 2; for (let i = 0; i < 6; i++) cells.push([0, 0, path => { path.arc(0, 0, (i + 1) * R / 6 + .5, 0, 7); path.arc(0, 0, i * R / 6, 0, 7, true); }]); }
    else if (shape === 'wedge') { const R = Math.hypot(w, h); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, b = (i + 1) / 9 * 6.2832 + .02; cells.push([Math.cos((a + b) / 2) * w * .3, Math.sin((a + b) / 2) * h * .3, path => { path.moveTo(0, 0); path.lineTo(Math.cos(a) * R, Math.sin(a) * R); path.lineTo(Math.cos(b) * R, Math.sin(b) * R); path.closePath(); }]); } }
    else {
      const nx = shape === 'tri' ? 3 : 4, ny = shape === 'tri' ? 4 : 6, cw = w / nx, chh = h / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = -w / 2 + i * cw, y = -h / 2 + j * chh;
        if (shape === 'tri') { cells.push([x + cw * .66, y + chh * .33, path => { path.moveTo(x, y); path.lineTo(x + cw + .6, y); path.lineTo(x + cw + .6, y + chh + .6); path.closePath(); }]); cells.push([x + cw * .33, y + chh * .66, path => { path.moveTo(x, y); path.lineTo(x + cw, y + chh + .6); path.lineTo(x, y + chh + .6); path.closePath(); }]); }
        else cells.push([x + cw / 2, y + chh / 2, path => {
          if (shape === 'dot') path.arc(x + cw / 2, y + chh / 2, Math.max(cw, chh) * (.75 - .3 * Math.min(1, k * 3)), 0, 7);
          else if (shape === 'paper') { const j1 = (hash(i + j * 5) - .5) * cw * .4; path.moveTo(x + j1, y); path.lineTo(x + cw + 1, y + j1 * .5); path.lineTo(x + cw - j1, y + chh + 1); path.lineTo(x, y + chh - j1 * .5); path.closePath(); }
          else path.rect(x, y, cw + .6, chh + .6);
        }]);
      }
    }
    const base = g.globalAlpha;
    cells.forEach(([mx, my, make], i) => {
      const r = n => hash(seed + i * 3.17 + n * 11.3); let ox = 0, oy = 0, rot = 0;
      const A = p.amt * fs;
      switch (p.motion) {
        case 'scat': ox = (r(1) - .5) * A * 2; oy = (r(2) - .5) * A * 1.6; rot = (r(3) - .5) * 4; break;
        case 'boom': { const a = Math.atan2(my || r(1) - .5, mx || r(2) - .5) + (r(3) - .5) * .5, d = A * (.35 + r(4)); ox = Math.cos(a) * d; oy = Math.sin(a) * d; rot = (r(5) - .5) * 3; break; }
        case 'fall': ox = (r(1) - .5) * A * .35; oy = A * (.4 + r(2)); rot = (r(3) - .5) * 2.5; break;
        case 'rise': ox = Math.sin(r(1) * 9 + t * 3) * A * .22; oy = -A * (.4 + r(2)); break;
        case 'rain': ox = (r(1) - .5) * A * .2; oy = -A * (.5 + r(2) * 1.4); rot = (r(3) - .5) * 2; break;
        case 'drift': ox = A * (.3 + r(1)) * (1 + mx / (w || 1)); oy = (r(2) - .5) * A * .35; rot = r(3) - .5; break;
        case 'orbit': { const a = r(1) * 6.28 + k * 6, d = A * (.3 + r(2) * .7); ox = Math.cos(a) * d; oy = Math.sin(a) * d * .6; rot = a * .3; break; }
        case 'collapse': ox = -mx * p.amt; oy = -my * p.amt; rot = (r(1) - .5) * 2; break;
      }
      const path = new Path2D(); make(path);
      g.save(); g.globalAlpha = base * clamp(1 - Math.pow(k, 3), 0, 1);
      g.translate(ox * k, oy * k); g.translate(mx, my); g.rotate(rot * k); g.translate(-mx, -my);
      if (shape === 'glyph' && k > .25) { const set = GLYPHS.sym; g.font = env.font.replace(/[\d.]+px/, fs * .22 + 'px'); g.fillStyle = env.st.color; g.fillText(set[Math.floor(r(6) * set.length)], mx, my); }
      else { if (shape === 'conf') { g.clip(path); g.fillStyle = `hsl(${r(7) * 360},95%,60%)`; if (k > .15) g.fillRect(mx - w / 8, my - h / 12, w / 4, h / 6); else put(); } else { g.clip(path); put(); } }
      g.restore();
    });
  }
};

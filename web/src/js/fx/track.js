'use strict';
/* Very small picture analysis used by the LAB effects. It looks at one frame at a time, so preview
   and export always agree. These are estimates from brightness and color, not AI recognition. */
const Track = {
  rand(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); },
  cv: null,
  sample(src, w = 96) {
    const h = Math.max(8, Math.round(w * src.height / src.width));
    const c = this.cv || (this.cv = document.createElement('canvas'));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h);
    return { w, h, d: g.getImageData(0, 0, w, h).data };
  },
  /* The n busiest areas (contrast + color), spaced apart. id is stable for a grid position. */
  blobs(src, n) {
    const { w, h, d } = this.sample(src, 80), cell = 5, gw = Math.floor(w / cell), gh = Math.floor(h / cell), cells = [];
    const L = (x, y) => { const i = (y * w + x) * 4; return (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; };
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      let e = 0, sx = 0, sy = 0, sw = 0, bright = 0;
      for (let y = gy * cell; y < (gy + 1) * cell && y < h - 1; y++) for (let x = gx * cell; x < (gx + 1) * cell && x < w - 1; x++) {
        const l = L(x, y), k = Math.abs(l - L(x + 1, y)) + Math.abs(l - L(x, y + 1));
        e += k; sx += x * (k + .001); sy += y * (k + .001); sw += k + .001; bright += l;
      }
      if (sw) cells.push({ x: (sx / sw + .5) / w, y: (sy / sw + .5) / h, score: e / (cell * cell) * 2 + bright / (cell * cell) * .12, id: gy * gw + gx });
    }
    cells.sort((a, b) => b.score - a.score || a.id - b.id);
    const out = [], minD = .11;
    for (const c of cells) {
      if (out.length >= n) break;
      if (c.x < .05 || c.x > .95 || c.y < .05 || c.y > .95) continue;
      if (out.every(o => Math.hypot((o.x - c.x), (o.y - c.y) * h / w) > minD)) out.push(c);
    }
    return out;
  },
  /* Estimated face center: the top part of the largest skin-colored area. null if none is found. */
  face(src) {
    const { w, h, d } = this.sample(src, 72), skin = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], Y = .299 * r + .587 * g + .114 * b;
      const cb = 128 - .1687 * r - .3313 * g + .5 * b, cr = 128 + .5 * r - .4187 * g - .0813 * b;
      skin[i] = Y > 35 && cb > 80 && cb < 130 && cr > 135 && cr < 172 && r > g && r - b > 12 ? 1 : 0;
    }
    const seen = new Uint8Array(w * h); let best = null;
    for (let s = 0; s < w * h; s++) {
      if (!skin[s] || seen[s]) continue;
      const stack = [s], px = []; seen[s] = 1;
      while (stack.length) {
        const i = stack.pop(), x = i % w, y = (i / w) | 0; px.push(i);
        for (const j of [x > 0 && i - 1, x < w - 1 && i + 1, y > 0 && i - w, y < h - 1 && i + w]) if (j !== false && skin[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
      /* faces sit high and near the middle, so weigh size by that */
      let my = 0, mx = 0; for (const i of px) { mx += i % w; my += (i / w) | 0; } mx /= px.length; my /= px.length;
      const score = px.length * (1.3 - my / h) * (1.2 - Math.abs(mx / w - .5));
      if (px.length > w * h * .006 && (!best || score > best.score)) best = { score, px };
    }
    if (!best) return null;
    let top = h, bottom = 0; for (const i of best.px) { const y = (i / w) | 0; if (y < top) top = y; if (y > bottom) bottom = y; }
    const limit = top + Math.max(4, Math.min(bottom - top, h * .2));
    let sx = 0, sy = 0, c = 0; for (const i of best.px) { const y = (i / w) | 0; if (y <= limit) { sx += i % w; sy += y; c++; } }
    return { x: (sx / c + .5) / w, y: (sy / c + .5) / h };
  }
};

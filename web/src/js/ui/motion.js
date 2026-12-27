'use strict';
/* Everything that moves in the interface. Only GLITCH's own "Less motion" switch turns it off:
   the Windows setting is ignored on purpose, because it is often off for reasons that have nothing to do with this app. */
const calm = () => !!opt('lessMotion');
const SMOOTH = 'cubic-bezier(.2,.85,.25,1)';

/* Cut an element into horizontal strips that leave (or arrive) at different speeds. */
function sliceWipe(node, { out = false, ms = 420, n = 11, seed = 1 } = {}) {
  if (calm()) return Promise.resolve();
  const rnd = i => Track.rand(i * 3.7 + seed * 11.3), ys = [0];
  for (let i = 1; i < n; i++) ys.push(clamp((i + (rnd(i) - .5) * .9) / n * 100, 0, 100)); ys.push(100);
  const steps = 7, frames = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, l = [], r = [];
    for (let i = 0; i < n; i++) {
      const wait = rnd(i + 40) * .45, k = clamp((t - wait) / .55, 0, 1), e = out ? k * k * k : 1 - Math.pow(1 - k, 3), open = (out ? 1 - e : e) * 100, left = rnd(i + 80) > .5;
      l.push(left ? 0 : 100 - open); r.push(left ? open : 100);
    }
    const pts = []; for (let i = 0; i < n; i++) pts.push(`${r[i].toFixed(2)}% ${ys[i].toFixed(2)}%`, `${r[i].toFixed(2)}% ${ys[i + 1].toFixed(2)}%`); for (let i = n - 1; i >= 0; i--) pts.push(`${l[i].toFixed(2)}% ${ys[i + 1].toFixed(2)}%`, `${l[i].toFixed(2)}% ${ys[i].toFixed(2)}%`);
    frames.push({ clipPath: `polygon(${pts.join(',')})` });
  }
  return node.animate(frames, { duration: ms, fill: out ? 'forwards' : 'none' }).finished.catch(() => {});
}
/* colored part of a slider */
const fillRange = n => n.style.setProperty('--v', ((n.value - n.min) / ((n.max - n.min) || 1) * 100).toFixed(1) + '%');

const Motion = {
  held: false, pressed: null, spots: {}, known: null, panel: '',
  PRESS: 'button, .card, .proj, summary, .check, input.switch',
  init() {
    addEventListener('pointerdown', e => {
      if (e.target.closest?.('#lanes')) this.held = !e.target.closest('.cut');
      const n = e.button === 0 && e.target.closest?.(this.PRESS); if (!n || n.disabled || calm()) return;
      this.release(); this.burst(n, e.clientX, e.clientY);
      const big = n.offsetWidth > 260 || n.offsetHeight > 130; this.pressed = { n, big, a: n.animate({ transform: `scale(${big ? .985 : .92})` }, { duration: 90, fill: 'forwards', easing: 'ease-out', composite: 'add' }) };
    }, true);
    for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, () => { this.held = false; this.release(); }, true);
    /* keyboard presses get the same answer as mouse presses */
    addEventListener('click', e => { const n = e.detail === 0 && e.isTrusted && e.target.closest?.('button'); if (n && !calm() && n.isConnected) { const r = n.getBoundingClientRect(); if (r.width) this.burst(n, r.left + r.width / 2, r.top + r.height / 2); } }, true);
    addEventListener('input', e => { if (e.target.type === 'range') fillRange(e.target); }, true);
    /* start page cards lean towards the pointer */
    addEventListener('pointermove', e => {
      const n = calm() || !Home.open ? null : e.target.closest?.('.way, .lab, .proj, .tool .box, .resume');
      if (this.lean && this.lean !== n) { this.lean.style.removeProperty('--rx'); this.lean.style.removeProperty('--ry'); this.lean = null; }
      if (!n) return; this.lean = n; const r = n.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = Math.min(9, 1500 / r.width);
      n.style.setProperty('--ry', ((x - .5) * k).toFixed(2) + 'deg'); n.style.setProperty('--rx', ((.5 - y) * k).toFixed(2) + 'deg'); n.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); n.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
  },
  release() {
    const p = this.pressed; if (!p) return; this.pressed = null; p.a.cancel();
    if (p.n.isConnected) p.n.animate(p.big ? [{ transform: 'scale(.985)' }, { transform: 'scale(1.006)', offset: .5 }, { transform: 'scale(1)' }] : [{ transform: 'scale(.92)' }, { transform: 'scale(1.06)', offset: .42 }, { transform: 'scale(.985)', offset: .72 }, { transform: 'scale(1)' }], { duration: p.big ? 260 : 340, easing: 'ease-out', composite: 'add' });
  },
  /* a ring and three torn strips spread from the pointer, clipped to the button's shape */
  burst(n, x, y) {
    n = n.querySelector(':scope > .box, :scope > .shot, :scope > .pic') || n; const r = n.getBoundingClientRect(), s = getComputedStyle(n), d = Math.max(r.width, r.height) * 2.2, light = n.matches('.primary, .on, .way, .create, .lab, .tab.on, .box, .shot, .pic, .play');
    const box = el('i', { class: 'press' + (light ? ' light' : ''), style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${s.borderRadius}` });
    const ring = el('i', { style: `left:${x - r.left - d / 2}px;top:${y - r.top - d / 2}px;width:${d}px;height:${d}px` }); box.append(ring);
    const all = [ring.animate([{ transform: 'scale(.06)', opacity: .9 }, { transform: 'scale(1)', opacity: 0 }], { duration: 460, easing: SMOOTH, fill: 'forwards' })];
    for (let i = 0; i < 3; i++) { const h = Math.max(2, r.height * (.05 + Math.random() * .12)), b = el('b', { style: `top:${Math.random() * (r.height - h)}px;height:${h}px` }), to = i % 2 ? 1 : -1; box.append(b); all.push(b.animate([{ transform: `translateX(${to * -60}%)`, opacity: 1 }, { transform: `translateX(${to * 110}%)`, opacity: 0 }], { duration: 240 + i * 70, easing: SMOOTH, fill: 'forwards' })); }
    (n.closest('dialog') || document.body).append(box); if (r.width < 260 && r.height < 130) box.animate({ transform: 'scale(.92)' }, { duration: 90, fill: 'forwards' }); Promise.all(all.map(a => a.finished)).then(() => box.remove(), () => box.remove());
  },
  /* a highlight that slides from the old choice to the new one, even when the buttons were rebuilt */
  pill(box, key, cls = '') {
    if (!box || box.hidden) return; const on = box.querySelector('.on, [aria-checked=true]'); let p = box.querySelector(':scope > i.pill'); if (!on) return p?.remove();
    box.classList.add('hasPill'); if (!p) { p = el('i', { class: 'pill ' + cls }); box.prepend(p); }
    const set = q => { p.style.transform = `translate(${q[0]}px,${q[1]}px)`; p.style.width = q[2] + 'px'; p.style.height = q[3] + 'px'; }, now = [on.offsetLeft, on.offsetTop, on.offsetWidth, on.offsetHeight], old = this.spots[key];
    if (!now[2]) return; this.spots[key] = now;
    if (old && !calm() && old.join() !== now.join()) { p.style.transition = 'none'; set(old); void p.offsetWidth; p.style.transition = ''; } set(now);
  },
  /* cards arrive one after another */
  list(box) {
    if (!box || calm()) return; box.classList.remove('deal'); let i = 0; for (const n of box.querySelectorAll('.card, h4, .drop, .seg, .row2, .btns, .labHead, .markRow')) { if (i > 44) break; n.style.setProperty('--i', i++); }
    void box.offsetWidth; box.classList.add('deal'); clearTimeout(this.dealT); this.dealT = setTimeout(() => box.classList.remove('deal'), 1100);
  },
  /* timeline: remember where clips were, then move them from there instead of jumping */
  snap() { if (calm() || this.held) return null; const m = new Map(); for (const n of $('#lanes').querySelectorAll('.clip:not(.dying)')) m.set(n.dataset.id, { left: parseFloat(n.style.left), track: n.parentNode.dataset.track, n }); return { m, ppf: this.ppf, id: this.pid }; },
  timeline(was) {
    this.ppf = S.ppf; this.pid = S.p.id; if (!was || was.ppf !== S.ppf) return; const fresh = was.id !== S.p.id, seen = new Set(); let i = 0;
    for (const n of $('#lanes').querySelectorAll('.clip')) {
      const id = n.dataset.id, o = was.m.get(id), left = parseFloat(n.style.left); seen.add(id);
      if (!o || fresh) { if (i < 90) n.animate([{ transform: 'scaleY(.2)', filter: 'brightness(3)', opacity: 0 }, { transform: 'scaleY(1.08)', filter: 'brightness(1.6)', opacity: 1, offset: .55 }, { transform: 'none', filter: 'none', opacity: 1 }], { duration: 320, delay: fresh ? Math.min(i, 30) * 16 : 0, easing: SMOOTH, fill: 'backwards' }); i++; }
      else if (Math.abs(o.left - left) > .5 && o.track === n.parentNode.dataset.track) n.animate([{ transform: `translateX(${o.left - left}px)` }, { transform: 'none' }], { duration: 260, easing: SMOOTH });
    }
    if (!fresh) for (const [id, o] of was.m) if (!seen.has(id)) { const lane = $(`.lane[data-track="${o.track}"]`) || (o.n.matches('.fx') && $('.lane.fx')); if (!lane) continue; o.n.classList.add('dying'); lane.append(o.n); o.n.animate([{ transform: 'none', opacity: 1, filter: 'brightness(2.2)' }, { transform: 'scaleY(.04)', opacity: 0, filter: 'brightness(4)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished.then(() => o.n.remove(), () => {}); }
  },
  /* the right panel slides in when something else is selected, not on every small change */
  inspector() { const k = S.p.id + [...S.sel].join(); if (k === this.panel) return; this.panel = k; if (calm()) return; [...$('#inspector').children].forEach((n, i) => n.animate([{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: Math.min(i, 12) * 22, easing: SMOOTH, fill: 'backwards' })); },
  /* the editor assembles itself from the edges of the window */
  editor() {
    if (calm()) return; const go = (sel, from, delay) => { const n = $(sel); n && n.animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay, easing: SMOOTH, fill: 'backwards' }); };
    go('#top', 'translateY(-48px)', 60); go('#library', 'translateX(-70px)', 110); go('#inspector', 'translateX(70px)', 110); go('#timeline', 'translateY(90px)', 160); go('#player', 'scale(.94)', 200); this.list($('#libBody'));
  },
  count(n, to) { if (calm()) return; const t0 = performance.now(), step = t => { const k = clamp((t - t0) / 700, 0, 1); n.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1 && n.isConnected) requestAnimationFrame(step); else n.textContent = to; }; requestAnimationFrame(step); }
};

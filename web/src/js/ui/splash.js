'use strict';
/* The startup animation. */
const Splash = {
  FLY: 2.74, END: 3.5, WIDE: .66, running: false,
  /* Draw the word twice with the same outline position. */
  letters() {
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 512; const g = cv.getContext('2d', { willReadFrequently: true });
    const word = (weight, family, color) => { g.font = `${weight} 100px "${family}"`; const m0 = g.measureText('GLITCH'), size = 100 * 1960 / (m0.actualBoundingBoxLeft + m0.actualBoundingBoxRight); g.font = `${weight} ${size}px "${family}"`; const m = g.measureText('GLITCH'); g.fillStyle = color; g.fillText('GLITCH', 44 + m.actualBoundingBoxLeft, 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
    g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 512); g.globalCompositeOperation = 'lighter';
    word(900, 'Rubik', '#f00'); word(400, 'Rubik Glitch', '#0f0');
    return cv;
  },
  /* The finished word alone, in the accent color. It flies to the logo's place in the page. */
  flyer() {
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 512; const g = cv.getContext('2d');
    g.font = '100px "Rubik Glitch"'; const m0 = g.measureText('GLITCH'), size = 100 * 1960 / (m0.actualBoundingBoxLeft + m0.actualBoundingBoxRight); g.font = `${size}px "Rubik Glitch"`; const m = g.measureText('GLITCH');
    g.fillStyle = (ACCENTS[opt('accent')] || ACCENTS.red)[1]; g.fillText('GLITCH', 44 + m.actualBoundingBoxLeft, 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    return cv;
  },
  /* where the ink of the page's own logo is */
  target() {
    const b = Home.open ? $('#home .brand') : Loading.on ? $('#loading .brand') : $('#top .brand'); if (!b) return null;
    const r = b.getBoundingClientRect(), s = getComputedStyle(b), fs = parseFloat(s.fontSize), g = document.createElement('canvas').getContext('2d'); g.font = `${fs}px "Rubik Glitch"`; const m = g.measureText('GLITCH');
    const lh = parseFloat(s.lineHeight) || fs, base = r.top + parseFloat(s.paddingTop) + (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    return { node: b, x: r.left + parseFloat(s.paddingLeft) - m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, cy: base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 };
  },
  sound() {
    const d = 3.4, o = Syn.buf(d), S = Syn, H = 1.42, add = (gain, fn) => { const b = S.buf(d); fn(b); for (let i = 0; i < b.length; i++) o[i] += b[i] * gain; }, after = (t, at) => Math.max(0, t - at);
    add(.10, b => S.tone(b, t => 50 + 26 * t, t => t < H ? Math.min(1, t * 3) * .8 : 0, 'saw'));
    add(.55, b => S.noise(b, t => 250 + 5200 * Math.pow(Math.min(1, t / H), 3), t => t < H ? Math.pow(t / H, 3) : 0, 'bp', 1.6, 5));
    for (const [at, f] of [[.5, 2600], [.64, 3300], [.75, 2100], [.86, 3900], [.97, 2900]]) add(.28, b => S.noise(b, () => f, S.exp(34, 1, at), 'bp', 2.2, Math.round(f)));
    add(1, b => { S.tone(b, t => 36 + 130 * Math.exp(-after(t, H) * 13), S.exp(2.1, 1, H)); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * 2.1); });
    add(.7, b => S.noise(b, t => 4200 * Math.exp(-after(t, H) * 4) + 90, S.exp(4.2, 1, H), 'lp', .9, 11));
    for (const at of [1.92, 2.3]) add(.2, b => S.tone(b, t => 90 + 260 * (Math.floor(t * 62) * 7 % 5), t => t > at && t < at + .11 ? 1 : 0, 'sq'));
    add(.34, b => S.noise(b, t => 700 + 4200 * Math.max(0, Math.sin(Math.PI * Math.min(1, after(t, 2.62) / .5))), t => t > 2.62 && t < 3.12 ? Math.pow(Math.sin(Math.PI * (t - 2.62) / .5), 2) : 0, 'bp', 1.6, 21));
    let peak = 0; for (const v of o) peak = Math.max(peak, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] *= .8 / peak * Math.min(1, (o.length - i) / 4000);
    return o;
  },
  async play() {
    const box = $('#splash'), done = () => { this.running = false; box.remove(); $('#splashLogo')?.remove(); document.querySelectorAll('.brand').forEach(b => b.style.visibility = ''); };
    if (!box) return;
    if (!opt('splash') || calm()) { box.animate([{ opacity: 1 }, { opacity: 0 }], 160).finished.then(done, done); return; }
    this.running = true;
    let sh = null, node = null, ctx = null; const quit = setTimeout(() => { if (this.running) done(); }, 20000);
    try {
      await Promise.race([Promise.all([Fonts.load('Rubik'), Fonts.load('Rubik Glitch')]), new Promise(r => setTimeout(r, 1500))]);
      const cv = el('canvas'); box.append(cv); sh = new Shade(cv, SPLASH_FRAG); sh.texture(this.letters());
      let px = Math.min(devicePixelRatio || 1, 1.5), slow = 0; const wide = Math.min(innerWidth * this.WIDE, 1180), fit = () => sh.size(innerWidth * px, innerHeight * px); fit();
      const frame = t => sh.draw(t, { W: wide * px, K: 4 }); this.frame = frame; frame(0);
      let samples = null; if (opt('splashSound')) try { ctx = Audio_.context(); samples = this.sound(); ctx.resume?.(); } catch (e) { ctx = null; }
      await new Promise(r => setTimeout(r, 90));
      /* Windows may refuse sound before the first click. Then the animation simply runs silent. */
      if (ctx && samples && ctx.state === 'running') { const b = ctx.createBuffer(1, samples.length, SR); b.copyToChannel(samples, 0); node = ctx.createBufferSource(); const g = ctx.createGain(); g.gain.value = .6; node.buffer = b; node.connect(g); g.connect(ctx.destination); node.start(); node.gain_ = g; }
      let skip = 0; const jump = e => { e.preventDefault(); e.stopPropagation(); skip = skip || 1; if (node) node.gain_.gain.setTargetAtTime(0, ctx.currentTime, .05); };
      const types = ['pointerdown', 'keydown', 'click', 'contextmenu']; types.forEach(x => addEventListener(x, jump, true)); const free = () => types.forEach(x => removeEventListener(x, jump, true));
      let flying = null, clock = 0, last = 0;
      await new Promise(res => {
        const step = now => {
          /* own clock: if the computer stutters while starting, the animation waits instead of jumping ahead */
          clock += last ? Math.min(.09, (now - last) / 1000) : 0; slow = last && now - last > 34 ? slow + 1 : 0; last = now; if (slow > 3 && px > .5) { px *= .65; slow = 0; fit(); } /* weak graphics: fewer pixels, same speed */
          if (skip === 1 && !flying) { clock = Math.max(clock, this.FLY); skip = 2; }
          const t = clock;
          if (!this.running) return res();
          frame(Math.min(t, 3));
          if (t >= this.FLY && !flying) { free(); flying = this.leave(box, wide).then(res); }
          if (!flying || t < 3) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      free();
    } catch (e) { console.warn('Startup animation: using the simple version', e); if (this.running) try { box.replaceChildren(); await this.simple(box); } catch (x) {} }
    clearTimeout(quit); sh?.kill(); done();
  },
  /* without a working graphics card: the finished word cuts in, holds, then flies */
  async simple(box) {
    const wide = Math.min(innerWidth * this.WIDE, 1180), logo = this.flyer(); logo.style.cssText = `position:absolute;left:${(innerWidth - wide) / 2}px;top:${(innerHeight - wide / 4) / 2}px;width:${wide}px;height:${wide / 4}px`; box.append(logo);
    await sliceWipe(logo, { ms: 700, n: 15, seed: 3 }); await new Promise(r => setTimeout(r, 900)); logo.remove(); await this.leave(box, wide);
  },
  /* The word flies to its place while the black screen falls apart in strips. */
  leave(box, wide) {
    box.style.pointerEvents = 'none'; /* the page can be used as soon as it shows */
    const to = this.target(), logo = this.flyer(), h = wide / 4; logo.id = 'splashLogo'; logo.style.cssText = `left:${(innerWidth - wide) / 2}px;top:${(innerHeight - h) / 2}px;width:${wide}px;height:${h}px`; document.body.append(logo);
    if (to) to.node.style.visibility = 'hidden';
    if (Home.open) Home.enter(180);
    const wipe = sliceWipe(box, { out: true, ms: 720, n: 17, seed: 4 });
    if (!to) return wipe;
    const ink = wide * 1960 / 2048, k = to.w / ink, x = to.x + to.w / 2 - innerWidth / 2, y = to.cy - innerHeight / 2;
    return Promise.all([wipe, logo.animate([{ transform: 'none', easing: 'cubic-bezier(.3,0,.1,1)' }, { transform: `translate(${x}px,${y}px) scale(${k})` }], { duration: 700, fill: 'forwards' }).finished]);
  }
};

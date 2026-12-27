'use strict';
/* "Help me transition": looks at both sides of a cut and suggests a few ideas. */
const VIBES = {
  'Smooth': [['dissolve', 1.2, .3, 'One shot melts into the other, so the change feels calm.'], ['softblur', 1, .4, 'Focus drifts away and returns on the new shot.'], ['wipe', 1.1, .3, 'A soft line reveals the next shot.']],
  'Hard hit': [['flash', .6, .7, 'A burst of light accents the cut like a drum hit.'], ['shake', .5, .8, 'The frame jolts exactly on the change.'], ['zoom', .7, .8, 'Pushes into the next shot.']],
  'Glitchy': [['glitch', .7, .6, 'A brief distortion hides the cut.'], ['pixel', .8, .5, 'The picture breaks into blocks and rebuilds.'], ['slices', .7, .6, 'Slices shoot apart in both directions.']],
  'Dreamy': [['dissolve', 2.2, .2, 'A long melt feels like a memory.'], ['luma', 1.8, .5, 'Bright areas give way first.'], ['iris', 1.6, .3, 'The new shot blooms from the middle.']],
  'Fast': [['push', .45, .7, 'The new shot shoves the old one away.'], ['whipdown', .4, .9, 'A whip that keeps the energy up.'], ['spin', .5, .7, 'A quick twirl into the next shot.']],
  'Cinematic': [['dipblack', 1.8, .4, 'A dip to black gives a visual reset.'], ['lumadark', 1.6, .2, 'Shadows change first, slowly.'], ['leak', 1.6, .5, 'Warm light washes across the change.']],
  'Retro': [['static', .7, .5, 'TV noise swallows the cut.'], ['melt', 1.1, .5, 'The old shot drips away.'], ['clock', 1, .3, 'A classic clock sweep.']],
  'Match movement': [['push', .7, .5, 'Moves the frame the same way as your footage.'], ['blur', .7, .6, 'A motion smear in the same direction bridges the shots.'], ['slideover', .8, .4, 'The new shot slides in with the movement.']],
  'Keep it simple': [['', 0, 0, 'A clean cut. If the cut already feels strong, adding nothing is the best choice.'], ['dissolve', .6, .1, 'A very short, gentle melt.']]
};
const Helper = {
  active: false, motion: { conf: 0 },
  async analyze(c, prev) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const g = cv.getContext('2d', { willReadFrequently: true });
    const grab = async (k, f) => { const a = Core.asset(S.p, k.assetId); if (a.type === 'video') await Render.seek(Render.video(k), Render.sourceTime(S.p, k, f)); Render.drawLayer(S.p, k, f, Render.buf(7, 64, 36)); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 36); g.drawImage(Render.buf(7, 64, 36), 0, 0); return g.getImageData(0, 0, 64, 36).data; };
    const stats = d => { let l = 0, r = 0, gg = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; l += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; } const n = d.length / 4; return { l: l / n / 255, rgb: [r / n, gg / n, b / n] }; };
    /* horizontal motion: best column shift between two nearby frames */
    const motion = (a, b) => { const col = d => Array.from({ length: 64 }, (_, x) => { let s = 0; for (let y = 0; y < 36; y++) s += d[(y * 64 + x) * 4 + 1]; return s / 36; }); const A = col(a), B = col(b); let best = 0, be = 1e9, zero = 0; for (let s = -8; s <= 8; s++) { let e = 0; for (let x = 8; x < 56; x++) e += Math.abs(A[x] - B[x + s]); if (s === 0) zero = e; if (e < be) { be = e; best = s; } } return { dir: Math.sign(best), conf: best && zero ? clamp((zero - be) / zero, 0, 1) : 0 }; };
    const out = [];
    try {
      const a0 = await grab(prev, Math.max(prev.start, prev.start + prev.dur - 4)), a1 = await grab(prev, prev.start + prev.dur - 1), b = await grab(c, c.start);
      const A = stats(a1), B = stats(b), m = motion(a0, a1);
      this.motion = m;
      out.push(`Brightness goes from ${Math.round(A.l * 100)}% to ${Math.round(B.l * 100)}%.`);
      if (Math.hypot(...A.rgb.map((v, i) => v - B.rgb[i])) > 60) out.push('The two shots have quite different colors.');
      out.push(m.conf > .3 ? `The first shot seems to move ${m.dir > 0 ? 'right' : 'left'}.` : 'No clear camera movement detected.');
    } catch (e) { this.motion = { conf: 0 }; out.push('The footage could not be analyzed, so ideas are based on your chosen vibe.'); }
    const beat = S.p.markers.length ? Math.min(...S.p.markers.map(k => Math.abs(k.f - c.start))) : null;
    out.push(beat == null ? 'No beat markers yet.' : beat <= 2 ? 'This cut lands on a beat.' : `The nearest beat is ${beat} frames from this cut.`);
    return out;
  },
  async open(id) {
    pause();
    if (this.active) this.cancel();
    const c = Core.clip(S.p, id), prev = c && S.p.clips.find(o => o.trackId === c.trackId && o.id !== c.id && Math.abs(o.start + o.dur - c.start) <= 1);
    if (!prev) return toast('A transition needs two clips that touch on the same track.');
    S.sel = new Set([id]); drawTimeline();
    const original = c.trans ? clone(c.trans) : null; let vibe = store.get('vibe', 'Glitchy');
    if (!VIBES[vibe] && vibe !== 'Surprise me') vibe = 'Glitchy';
    this.active = true;
    const box = $('#inspector'); box.replaceChildren(el('p', { class: 'muted' }, 'Looking at both shots…'));
    const notes = await this.analyze(c, prev), list = el('div');
    const dial = (label, opts, key, def) => { const s = el('select', { 'aria-label': label, onchange: e => { store.set(key, e.target.value); render(); } }, opts.map(o => el('option', { value: o }, o))); s.value = store.get(key, def); return el('div', { class: 'row2' }, el('label', {}, label), s); };
    const clean = el('input', { type: 'checkbox', checked: store.get('clean', false), onchange: e => { store.set('clean', e.target.checked); render(); } });
    const restore = () => { c.trans = original ? clone(original) : null; };
    const make = ([type, len, k]) => {
      if (!type) return null;
      const speed = { Slow: 1.6, Normal: 1, Quick: .55 }[store.get('speed', 'Normal')], level = { Subtle: .5, Medium: 1, Wild: 1.5 }[store.get('level', 'Medium')];
      return { type, dur: clamp(Math.round(len * S.p.fps * .5 * speed), 2, Math.max(2, Math.floor(Math.min(c.dur, prev.dur) / 2))), k: clamp(k * level, 0, 1), dir: this.motion.dir > 0 ? 0 : 1 };
    };
    const render = () => {
      let ideas = VIBES[vibe] || Object.values(VIBES).map(v => v[Math.floor(Math.random() * v.length)]).filter(x => x[0]).sort(() => Math.random() - .5).slice(0, 4);
      if (clean.checked) ideas = ideas.filter(i => !TRANSITIONS[i[0]]?.flashy && !['glitch', 'static'].includes(i[0]));
      if (vibe === 'Match movement' && this.motion.conf <= .3) ideas = [];
      list.replaceChildren(...(ideas.length ? ideas.map(idea => {
        const t = make(idea), name = t ? TRANSITIONS[t.type].name : 'Clean cut', warn = [];
        if (t && t.dur >= Math.floor(Math.min(c.dur, prev.dur) / 2)) warn.push('Shortened because one clip is very short.');
        if (t && S.p.clips.some(k => k.kind === 'text' && k.start < c.start + t.dur && k.start + k.dur > c.start)) warn.push('A title is on screen during this.');
        if (t && TRANSITIONS[t.type].flashy) warn.push('Flashes brightly; may bother light-sensitive viewers.');
        const pa = Core.asset(S.p, prev.assetId); if (t && pa?.type === 'video' && !prev.freeze && prev.in / S.p.fps + (prev.dur + t.dur) / S.p.fps * prev.speed > pa.duration) warn.push('The first clip has no spare footage, so its last frame is held.');
        const card = el('div', { class: 'sugg' }, el('b', {}, name), el('p', { class: 'muted' }, idea[3]), t ? el('p', { class: 'muted' }, `${secs(t.dur)}, strength ${Math.round(t.k * 100)}%. Sound keeps playing.`) : null, ...warn.map(w => el('p', { class: 'warn' }, w)),
          el('div', { class: 'btns' }, el('button', { onclick: () => { c.trans = t; [...list.children].forEach(x => x.classList.remove('on')); card.classList.add('on'); drawTimeline(); S.f = Math.max(0, c.start - S.p.fps); play([S.f, c.start + Math.round(S.p.fps * 1.5)]); } }, 'Preview'),
            el('button', { class: 'primary', onclick: () => { c.trans = t; this.close(); commit('Transition: ' + name); toast(name + ' applied.'); } }, 'Apply')));
        return card;
      }) : [el('p', { class: 'muted' }, vibe === 'Match movement' ? 'No movement could be detected with confidence, so GLITCH will not pretend to match it. Try another vibe.' : 'No suggestions with flashing turned off. Try another vibe.')]));
    };
    const vibes = el('div', { class: 'chips' }, [...Object.keys(VIBES), 'Surprise me'].map(v => el('button', { class: v === vibe ? 'on' : '', onclick: e => { vibe = v; store.set('vibe', v); [...vibes.children].forEach(b => b.classList.toggle('on', b === e.target)); restore(); pause(); render(); } }, v)));
    this.close = () => { pause(); this.active = false; drawInspector(); };
    this.cancel = () => { restore(); this.close(); drawTimeline(); seekShow(); };
    box.replaceChildren(el('h3', {}, 'Help me transition'), el('p', { class: 'muted' }, 'Nothing changes until you press Apply.'), el('ul', { class: 'notes' }, notes.map(n => el('li', {}, n))), el('h4', {}, 'Vibe'), vibes,
      dial('Intensity', ['Subtle', 'Medium', 'Wild'], 'level', 'Medium'), dial('Speed', ['Slow', 'Normal', 'Quick'], 'speed', 'Normal'),
      el('label', { class: 'check' }, clean, 'No flashing', info('Leaves out flashing and flicker.')), list,
      el('div', { class: 'btns' }, el('button', { onclick: () => this.cancel() }, 'Cancel and keep my cut')));
    render();
  }
};

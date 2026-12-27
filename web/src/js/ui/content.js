'use strict';
/* Looks (several effects in one click), built-in sound effects, built-in backgrounds, effects on the beat. */

/* ---------- looks ---------- */
/* [group, name, [effect, {settings}], ...]. Effects apply from first to last. */
const LOOKS = [
  ['Music video', 'Trap Banger', ['mv_kickpunch'], ['mv_rgbkick', { amount: .5 }], ['fm_crushed', { grain: .2 }]],
  ['Music video', 'Drill Night', ['fm_daynight', { amount: .75 }], ['mv_snare', { amount: .6 }], ['f_letterbox']],
  ['Music video', 'Club Lights', ['mv_huejump', { amount: .65 }], ['l_bloom'], ['l_lasers']],
  ['Music video', 'Hyperpop', ['cp_candy'], ['mv_stutterzoom'], ['st_doodles']],
  ['Music video', 'Rage Edit', ['g_deepfry', { amount: .5 }], ['mv_speaker'], ['mv_invert', { every: 4 }]],
  ['Music video', 'Rooftop Freestyle', ['fm_warmstock'], ['m_shake'], ['f_datestamp']],
  ['Music video', 'Money Talks', ['c_golden'], ['q_money', { count: 40 }], ['l_shimmer']],
  ['Music video', 'Street Cipher', ['fm_heavygrain', { grain: .5 }], ['d_fisheye'], ['st_tape']],
  ['Music video', 'Drop Moment', ['mv_shockwave'], ['mv_pump'], ['mv_tunnelhit', { amount: .5 }]],
  ['Film', 'Old Home Video', ['r_vhs'], ['f_vhsosd']],
  ['Film', 'Super 8 Memory', ['r_film8'], ['fm_weave'], ['fm_edgeburn', { amount: .45 }]],
  ['Film', 'Silent Era', ['r_silent'], ['fm_dust']],
  ['Film', 'Indie Movie', ['fm_greenstock'], ['fm_halation', { amount: .6 }], ['f_letterbox']],
  ['Film', 'Disposable Camera', ['fm_overexposed', { amount: .6 }], ['fm_warmstock'], ['f_datestamp']],
  ['Film', 'Noir Detective', ['fm_redfilter'], ['w_storm', { dim: .25, count: 140 }], ['l_vignette']],
  ['Film', 'Expired Roll Dreams', ['fm_expired'], ['b_diffuse', { dist: 14 }], ['fm_dust', { amount: .4 }]],
  ['Screen', 'Caught On Camera', ['sc_cctv'], ['g_interlace']],
  ['Screen', 'Going Live', ['cp_candy', { amount: .4 }], ['sc_live']],
  ['Screen', 'Police Bodycam', ['sc_bodycam'], ['d_fisheye'], ['g_jpeg', { amount: .35 }]],
  ['Screen', 'Hacked Feed', ['g_scramble', { amount: .35 }], ['sc_popups'], ['c_matrix', { amount: .5 }]],
  ['Screen', 'Boss Fight', ['r_console8', { size: 6, levels: 5 }], ['sc_health'], ['m_shake']],
  ['Screen', 'Mission Drone', ['fm_greenstock'], ['sc_drone'], ['sc_target']],
  ['Screen', 'Breaking News', ['c_adjust'], ['sc_ticker'], ['g_scanjitter', { amount: .15 }]],
  ['Glitch', 'Signal Death', ['g_tear'], ['g_rgbsplit'], ['g_static', { amount: .25 }]],
  ['Glitch', 'Corrupted File', ['g_mosh'], ['g_blocks', { amount: .35 }], ['g_macro', { amount: .25 }]],
  ['Glitch', 'Cyber Attack', ['c_cyber'], ['g_wavesync', { amount: .3 }], ['g_deadpix']],
  ['Glitch', 'Data Rain', ['lab_coderain'], ['g_chanswap', { amount: .3 }]],
  ['Glitch', 'Broken Screen', ['g_vslices', { amount: .35 }], ['g_xor', { amount: .4 }], ['g_interlace']],
  ['Dreamy', 'Cloud Nine', ['l_orton'], ['cp_cotton', { amount: .5 }], ['w_clouds', { amount: .35 }]],
  ['Dreamy', 'Moonlit', ['w_moon'], ['l_bloom'], ['q_fireflies', { count: 25 }]],
  ['Dreamy', 'Love Letter', ['c_pinkdream'], ['q_hearts', { count: 26 }], ['l_bokeh']],
  ['Dreamy', 'Golden Summer', ['c_sunkissed'], ['w_sunrays'], ['q_dust', { count: 140 }]],
  ['Dreamy', 'Aurora Sky', ['fm_daynight', { amount: .5 }], ['w_aurora'], ['q_twinkle', { count: 30 }]],
  ['Dreamy', 'Winter Song', ['c_winter'], ['w_blizzard', { count: 180 }]],
  ['Hype', 'Sticker Bomb', ['cp_candy', { amount: .6 }], ['st_sticker'], ['mv_kickpunch', { amount: .45 }]],
  ['Hype', 'King Energy', ['c_golden'], ['st_crown'], ['st_aura', { hue: .13 }]],
  ['Hype', 'Angel', ['l_orton'], ['st_halo'], ['q_twinkle', { count: 24 }]],
  ['Hype', 'Menace', ['cp_blood', { amount: .7 }], ['st_lasereyes'], ['m_bass']],
  ['Hype', 'Caution Zone', ['fm_crushed'], ['st_caution'], ['mv_rgbkick', { amount: .4 }]],
  ['Art', 'Comic Hero', ['s_comic'], ['q_speedlines', { count: 60 }]],
  ['Art', 'Sketchbook', ['s_sketch'], ['st_scribble'], ['st_tape']],
  ['Art', 'Paint Attack', ['cp_riso'], ['st_splatter']],
  ['Art', 'Hologram', ['cp_holo', { amount: .7 }], ['g_interlace'], ['l_rim']]
].map(([group, name, ...fxs]) => ({ group, name, fxs: fxs.map(([op, p]) => ({ op, p: p || {} })) }));

function addLook(look, at, trackId) {
  const [start, dur] = fxSpan(Math.round(at ?? S.f), fxLength()), made = [];
  for (const x of look.fxs) {
    const c = addFx(x.op, { span: [start, dur], quiet: true, noCommit: true, trackId: made.length ? null : trackId });
    if (c) { Object.assign(c.p, x.p); made.push(c); }
  }
  if (!made.length) return;
  S.sel = new Set(made.map(c => c.id)); commit('Look ' + look.name);
  toast(`${look.name}: ${made.length} effect blocks added. Each one can be changed or deleted on its own.`);
}
function lookCard(look) {
  const cv = el('canvas', { width: 240, height: 180 });
  const render = (time, frame) => {
    let img = Thumbs.source();
    for (const x of look.fxs) {
      const out = FX.render(img, { op: x.op, p: { ...FX.defaults(x.op), ...x.p } }, { time, frame, beatAge: time % .5, prog: .5, thumb: true });
      const copy = Render.buf(12, 240, 180), cg = copy.getContext('2d'); cg.clearRect(0, 0, 240, 180); cg.drawImage(out, 0, 0, 240, 180); img = copy;
    }
    const g = cv.getContext('2d'); g.clearRect(0, 0, 240, 180); g.drawImage(img, 0, 0);
  };
  const still = () => render(1.1, 33);
  Thumbs.add(cv, still);
  const card = el('div', { class: 'card look', tabindex: '0', 'data-look': look.name }, el('div', { class: 'pic' }, cv),
    el('div', { class: 'cap', 'data-tip': look.fxs.map(x => FX.byId[x.op].name).join(' + ') }, look.name));
  hoverLoop(card, (t, n) => render(1.1 + t, 33 + n), still);
  dragCard(card, look.name, (at, lane) => addLook(look, at, lane), () => addLook(look));
  return card;
}
function drawLooks(body) {
  const list = LOOKS.filter(l => has(l.name, l.group));
  const groups = [...new Set(list.map(l => l.group))];
  body.replaceChildren(el('p', { class: 'muted' }, 'A look is several effects added together at the playhead.'), ...groups.flatMap(g => [el('h4', {}, g), el('div', { class: 'grid' }, list.filter(l => l.group === g).map(lookCard))]));
}

/* ---------- sound effects, made here from math so there is nothing to license ---------- */
const SR = 44100;
const Syn = {
  buf: d => new Float32Array(Math.round(d * SR)),
  rand(seed = 1) { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; },
  /* add a tone: f(t) Hz, a(t) level, shape of one cycle 0..1 */
  tone(out, f, a, shape = 'sin') {
    let ph = 0; const wave = { sin: p => Math.sin(p * 6.2832), saw: p => p * 2 - 1, sq: p => p < .5 ? 1 : -1, tri: p => 1 - Math.abs(p * 4 - 2) }[shape];
    for (let i = 0; i < out.length; i++) { const t = i / SR; ph = (ph + Math.max(0, f(t)) / SR) % 1; out[i] += wave(ph) * a(t); }
    return out;
  },
  /* add filtered noise: state variable filter with moving cutoff */
  noise(out, f, a, mode = 'bp', q = 1.2, seed = 3) {
    const r = this.rand(seed); let low = 0, band = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR, k = 2 * Math.sin(Math.PI * Math.min(f(t), SR / 7) / SR); let high = 0;
      for (let n = 0; n < 2; n++) { low += k * band * .5; high = r() - low - band / q; band += k * high * .5; }
      out[i] += (mode === 'lp' ? low : mode === 'hp' ? high : band) * a(t);
    }
    return out;
  },
  exp: (rate, gain = 1, start = 0) => t => t < start ? 0 : gain * Math.exp(-(t - start) * rate),
  hump: (d, gain = 1, peak = .5, pow = 2) => t => gain * Math.pow(Math.max(0, t < d * peak ? t / (d * peak) : (d - t) / (d * (1 - peak))), pow),
  rise: (d, gain = 1, pow = 2) => t => gain * Math.pow(Math.min(1, t / d), pow) * Math.min(1, Math.max(0, (d - t) * 60))
};
const sfx = (group, name, d, make) => ({ group, name, dur: d, make: () => {
  const o = Syn.buf(d); make(o, d, Syn);
  let peak = 0; for (const v of o) peak = Math.max(peak, Math.abs(v));
  const fade = Math.min(o.length, 300);
  for (let i = 0; i < o.length; i++) o[i] = (peak ? o[i] / peak * .89 : 0) * Math.min(1, i / 40, (o.length - i) / fade);
  return o;
} });
const SFX = [
  sfx('Whooshes', 'Whoosh', .7, (o, d, S) => S.noise(o, t => 300 + 3600 * Math.sin(Math.PI * t / d), S.hump(d, 1, .5), 'bp', 1.6)),
  sfx('Whooshes', 'Fast Swipe', .28, (o, d, S) => S.noise(o, t => 900 + 6000 * t / d, S.hump(d, 1, .6), 'bp', 2)),
  sfx('Whooshes', 'Deep Whoosh', 1.3, (o, d, S) => { S.noise(o, t => 90 + 700 * Math.sin(Math.PI * t / d), S.hump(d, 1, .6), 'lp', 1); S.tone(o, t => 50 + 40 * Math.sin(Math.PI * t / d), S.hump(d, .25, .6)); }),
  sfx('Whooshes', 'Air Pass By', 1, (o, d, S) => S.noise(o, t => 2400 - 1900 * t / d, S.hump(d, 1, .45, 3), 'bp', 3, 9)),
  sfx('Whooshes', 'Reverse Suck', 1.1, (o, d, S) => S.noise(o, t => 200 + 5000 * Math.pow(t / d, 2), S.rise(d, 1, 3), 'bp', 1.5, 5)),
  sfx('Impacts', 'Boom', 1.8, (o, d, S) => { S.tone(o, t => 38 + 90 * Math.exp(-t * 14), S.exp(2.4)); S.noise(o, () => 220, S.exp(5, .9), 'lp', .8); }),
  sfx('Impacts', 'Punch Hit', .35, (o, d, S) => { S.tone(o, t => 60 + 200 * Math.exp(-t * 40), S.exp(16)); S.noise(o, () => 1800, S.exp(60, .7), 'bp', 1); }),
  sfx('Impacts', 'Cinema Slam', 2.4, (o, d, S) => { S.tone(o, t => 32 + 60 * Math.exp(-t * 8), S.exp(1.7)); S.tone(o, () => 110, S.exp(3, .3), 'saw'); S.noise(o, t => 3000 * Math.exp(-t * 3) + 80, S.exp(3.5), 'lp', .9, 11); }),
  sfx('Impacts', 'Metal Clang', 1.4, (o, d, S) => { for (const [f, g] of [[217, 1], [589, .7], [1103, .55], [1739, .4], [2657, .25]]) S.tone(o, () => f, S.exp(3 + f / 900, g)); S.noise(o, () => 5000, S.exp(40, .6), 'hp'); }),
  sfx('Impacts', 'Explosion', 2.6, (o, d, S) => { S.noise(o, t => 2600 * Math.exp(-t * 2.2) + 70, S.exp(1.5), 'lp', .8, 21); S.tone(o, t => 30 + 50 * Math.exp(-t * 5), S.exp(1.6, .8)); }),
  sfx('Impacts', 'Glass Break', 1.1, (o, d, S) => { S.noise(o, () => 6000, S.exp(9), 'hp'); const r = S.rand(31); for (let i = 0; i < 26; i++) { const at = Math.abs(r()) * .5, f = 2000 + Math.abs(r()) * 5000; S.tone(o, () => f, S.exp(30, .25, at)); } }),
  sfx('Bass', '808 Drop', 1.8, (o, d, S) => { S.tone(o, t => 42 + 120 * Math.exp(-t * 9), t => Math.exp(-t * 1.6)); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 2.4); }),
  sfx('Bass', 'Sub Hit', 1.1, (o, d, S) => S.tone(o, t => 48 + 30 * Math.exp(-t * 20), S.exp(3))),
  sfx('Bass', 'Deep Drone', 4, (o, d, S) => { for (const f of [55, 55.6, 82.4]) S.tone(o, () => f, S.hump(d, .4, .5, 1), 'saw'); const lp = Syn.buf(d); let y = 0; for (let i = 0; i < o.length; i++) { y += (o[i] - y) * .03; lp[i] = y; } o.set(lp); }),
  sfx('Bass', 'Wobble Bass', 2, (o, d, S) => { S.tone(o, () => 55, () => 1, 'saw'); let y = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, k = .01 + .12 * Math.pow(.5 - .5 * Math.cos(t * 6.2832 * 4), 2); y += (o[i] - y) * k; o[i] = y * Math.min(1, (d - t) * 8); } }),
  sfx('Risers', 'Riser', 2.5, (o, d, S) => { S.tone(o, t => 180 * Math.pow(9, t / d), S.rise(d, .35), 'saw'); S.noise(o, t => 500 + 7000 * Math.pow(t / d, 2), S.rise(d, 1), 'bp', 2); }),
  sfx('Risers', 'Long Riser', 5, (o, d, S) => { S.tone(o, t => 110 * Math.pow(8, t / d) * (1 + .01 * Math.sin(t * 40)), S.rise(d, .5, 1.6)); S.noise(o, t => 300 + 8000 * Math.pow(t / d, 3), S.rise(d, .8, 3), 'bp', 1.4, 8); }),
  sfx('Risers', 'Downer', 2, (o, d, S) => { S.tone(o, t => 900 * Math.pow(.07, t / d), S.exp(1.4, .6), 'tri'); S.noise(o, t => 6000 * Math.exp(-t * 2.5) + 100, S.exp(1.8), 'lp'); }),
  sfx('Risers', 'Reverse Cymbal', 2, (o, d, S) => S.noise(o, () => 6200, S.rise(d, 1, 3), 'hp', .8, 13)),
  sfx('Risers', 'Snare Roll', 2, (o, d, S) => { let at = 0, gap = .18; while (at < d - .02) { S.noise(o, () => 2400, S.exp(38, .4 + .6 * at / d, at), 'bp', .9, Math.round(at * 1000)); at += gap; gap = Math.max(.03, gap * .88); } }),
  sfx('Glitch', 'Glitch Stutter', .8, (o, d, S) => { const r = S.rand(41); for (let at = 0; at < d; at += .05) { const f = 120 + Math.abs(r()) * 2200, on = r() > -.35; S.tone(o, () => f, t => on && t >= at && t < at + .04 ? .6 : 0, 'sq'); } }),
  sfx('Glitch', 'Static Burst', .5, (o, d, S) => S.noise(o, () => 5000, t => (Math.sin(t * 190) > -.2 ? 1 : .15) * Math.min(1, (d - t) * 20), 'hp', .7, 17)),
  sfx('Glitch', 'Digital Error', .45, (o, d, S) => { S.tone(o, t => t < .18 ? 440 : 311, t => (t % .2) < .16 ? .7 : 0, 'sq'); }),
  sfx('Glitch', 'Bit Zap', .4, (o, d, S) => S.tone(o, t => 2600 * Math.exp(-t * 14) * (1 + Math.floor(t * 70) % 3 * .5), S.exp(7), 'sq')),
  sfx('Glitch', 'Modem Screech', 1.4, (o, d, S) => { S.tone(o, t => 1200 + 900 * ((Math.floor(t * 38) * 7) % 5) / 4, () => .45, 'sq'); S.tone(o, t => 2100 + 180 * Math.sin(t * 230), () => .35); S.noise(o, () => 3000, () => .3, 'bp', 2); }),
  sfx('Glitch', 'Tape Stop', 1.1, (o, d, S) => { for (const m of [1, 1.5, 2]) S.tone(o, t => 220 * m * Math.pow(1 - t / d, 1.6), t => .5 / m * Math.min(1, (d - t) * 6), 'saw'); }),
  sfx('Glitch', 'Record Scratch', .7, (o, d, S) => { const f = t => 700 + 620 * Math.sin(t * 24) * (1 - t / d * .5); S.tone(o, f, t => .5 * Math.abs(Math.sin(t * 24)), 'saw'); S.noise(o, t => f(t) * 3, t => .9 * Math.abs(Math.sin(t * 24)), 'bp', 3, 7); }),
  sfx('Glitch', 'Vinyl Crackle', 4, (o, d, S) => { const r = S.rand(23); for (let i = 0; i < o.length; i++) { const v = r(); o[i] = Math.abs(v) > .9992 ? v * (.4 + Math.abs(r()) * .6) : v * .012; } }),
  sfx('Camera', 'Shutter', .3, (o, d, S) => { S.noise(o, () => 3500, S.exp(70), 'bp', 1); S.noise(o, () => 1800, S.exp(55, .8, .09), 'bp', 1, 4); S.tone(o, () => 140, S.exp(60, .5, .09)); }),
  sfx('Camera', 'Flash Charge', 1.3, (o, d, S) => S.tone(o, t => 1400 + 4200 * (1 - Math.exp(-t * 2.4)), S.rise(d, .6, .7))),
  sfx('Camera', 'Typewriter', 1.5, (o, d, S) => { const r = S.rand(51); for (let at = .02; at < d - .1; at += .09 + Math.abs(r()) * .08) { S.noise(o, () => 2800, S.exp(90, .8, at), 'bp', 1.2, Math.round(at * 999)); S.tone(o, () => 900, S.exp(80, .2, at)); } }),
  sfx('Camera', 'Film Projector', 3, (o, d, S) => { S.noise(o, () => 1500, t => .2 + .8 * Math.exp(-((t * 24) % 1) * 14), 'bp', 1.3, 14); S.tone(o, () => 96, () => .12, 'saw'); }),
  sfx('Interface', 'Click', .08, (o, d, S) => { S.tone(o, () => 1700, S.exp(120)); S.noise(o, () => 5000, S.exp(200, .5), 'hp'); }),
  sfx('Interface', 'Pop', .14, (o, d, S) => S.tone(o, t => 320 + 4800 * t, S.exp(38))),
  sfx('Interface', 'Ding', 1.4, (o, d, S) => { S.tone(o, () => 1318.5, S.exp(3.2)); S.tone(o, () => 2637, S.exp(5, .35)); }),
  sfx('Interface', 'Message', .6, (o, d, S) => { S.tone(o, () => 880, S.exp(14, .8)); S.tone(o, () => 1174.7, S.exp(9, .8, .13)); }),
  sfx('Interface', 'Camera Beep', .25, (o, d, S) => S.tone(o, () => 2000, t => t < .08 || (t > .14 && t < .22) ? .6 : 0)),
  sfx('Game', 'Coin', .6, (o, d, S) => S.tone(o, t => t < .08 ? 987.8 : 1318.5, S.exp(6, .5), 'sq')),
  sfx('Game', 'Power Up', .9, (o, d, S) => S.tone(o, t => 262 * Math.pow(2, Math.floor(t * 14) * 4 / 12), t => .5 * Math.min(1, (d - t) * 8), 'sq')),
  sfx('Game', 'Power Down', .9, (o, d, S) => S.tone(o, t => 880 * Math.pow(2, -Math.floor(t * 14) * 3 / 12), t => .5 * Math.min(1, (d - t) * 8), 'sq')),
  sfx('Game', 'Laser', .35, (o, d, S) => S.tone(o, t => 1800 * Math.exp(-t * 9) + 90, S.exp(7, .8), 'saw')),
  sfx('Game', 'Jump', .3, (o, d, S) => S.tone(o, t => 200 + 1400 * t, S.exp(7, .6), 'sq')),
  sfx('Game', 'Boing', .8, (o, d, S) => S.tone(o, t => 180 + 260 * t + 70 * Math.sin(t * 95) * Math.exp(-t * 4), S.exp(4.5), 'tri')),
  sfx('World', 'Thunder', 3.5, (o, d, S) => { S.noise(o, t => 380 * Math.exp(-t) + 60, t => Math.exp(-t * .9) * (.6 + .4 * Math.sin(t * 13) * Math.sin(t * 7)), 'lp', .8, 61); S.noise(o, () => 2500, S.exp(14, .6), 'bp', .8); }),
  sfx('World', 'Rain', 5, (o, d, S) => { S.noise(o, () => 3800, () => .7, 'bp', .6, 71); const r = S.rand(72); for (let i = 0; i < o.length; i++) { const v = r(); if (Math.abs(v) > .9985) o[i] += v * .5; } }),
  sfx('World', 'Wind', 5, (o, d, S) => S.noise(o, t => 420 + 260 * Math.sin(t * 1.7) + 140 * Math.sin(t * 4.1), t => .7 + .3 * Math.sin(t * 2.3), 'bp', 4, 81)),
  sfx('World', 'Heartbeat', 2.4, (o, d, S) => { for (let at = .05; at < d - .3; at += .8) { S.tone(o, t => 48 + 45 * Math.exp(-Math.max(0, t - at) * 30), S.exp(18, 1, at)); S.tone(o, () => 52, S.exp(20, .7, at + .22)); } }),
  sfx('World', 'Clock Tick', 3, (o, d, S) => { for (let at = .05, n = 0; at < d; at += .5, n++) { S.noise(o, () => n % 2 ? 2300 : 3100, S.exp(110, 1, at), 'bp', 4, n + 1); } }),
  sfx('World', 'Siren', 3, (o, d, S) => S.tone(o, t => 750 + 350 * Math.sin(t * 4.2), () => .6, 'tri')),
  sfx('World', 'Air Horn', 1.3, (o, d, S) => { for (const f of [466, 470, 588]) S.tone(o, t => f * (1 - .06 * Math.exp(-t * 18)), t => (t < .14 || (t > .2 && t < .34) || t > .4 ? .4 : 0) * Math.min(1, (d - t) * 12), 'saw'); }),
  sfx('World', 'Sparkle', 1.2, (o, d, S) => { const notes = [1568, 2093, 2637, 3136, 3951, 4186]; notes.forEach((f, i) => S.tone(o, () => f, S.exp(8, .5, i * .07))); }),
  sfx('World', 'Bubbles', 1.6, (o, d, S) => { const r = S.rand(91); for (let at = 0; at < d - .15; at += .07 + Math.abs(r()) * .08) { const f = 300 + Math.abs(r()) * 900; S.tone(o, t => f * (1 + (t - at) * 9), t => t < at ? 0 : Math.exp(-(t - at) * 34)); } })
];
function wavFile(samples, name) {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, clamp(samples[i], -1, 1) * 32767, true);
  return new File([buf], name, { type: 'audio/wav' });
}
/* Bring a generated file into the project once, then reuse it. */
const builtinBusy = new Map();
function builtinAsset(key, make) {
  if (builtinBusy.has(key)) return builtinBusy.get(key);
  const p = S.p, have = p.assets.find(a => a.builtin === key && Media.get(a.id));
  if (have) return Promise.resolve(have);
  const job = (async () => {
    const file = await make(), id = uid(), type = Library.kind(file), a = await Library.load(id, file, file.name, type);
    a.builtin = key; if (S.p !== p) throw new Error('The project changed while that was loading.');
    p.assets.push(a); DB.put('media', id, { blob: file, name: file.name, type }).catch(() => {});
    return a;
  })().finally(() => builtinBusy.delete(key));
  builtinBusy.set(key, job); return job;
}
let auditionNode = null;
function audition(s) {
  const ctx = Audio_.context(); ctx.resume?.();
  try { auditionNode?.stop(); } catch (e) {}
  const data = s.make(), b = ctx.createBuffer(1, data.length, SR); b.copyToChannel(data, 0);
  const n = auditionNode = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = .8; n.buffer = b; n.connect(g); g.connect(ctx.destination); n.start();
}
function addSfx(s, at, trackId) {
  return builtinAsset('sfx:' + s.name, async () => wavFile(s.make(), s.name + '.wav')).then(a => {
    const p = S.p, free = t => !p.clips.some(c => c.trackId === t.id && c.start < f + Math.ceil(s.dur * p.fps) && c.start + c.dur > f), f = Math.max(0, Math.round(at ?? S.f));
    /* put it exactly where asked, on an audio track that has room there */
    const audio = p.tracks.filter(t => t.type === 'audio' && !t.locked);
    let tr = [audio.find(t => t.id === trackId), ...audio.filter(t => t.name !== 'Song'), ...audio].find(t => t && free(t));
    if (!tr) { tr = { id: uid(), type: 'audio', name: 'Sounds ' + audio.length, muted: false, hidden: false, locked: false }; p.tracks.push(tr); }
    addAsset(a, f, tr.id);
  }).catch(fail);
}
function drawSfx(body) {
  const list = SFX.filter(s => has(s.name, s.group)), groups = [...new Set(list.map(s => s.group))];
  body.append(el('p', { class: 'muted' }, 'Click to listen. Press + to put it at the playhead.'), ...groups.flatMap(g => [el('h4', {}, g), ...list.filter(s => s.group === g).map(s => {
    const cv = el('canvas', { width: 150, height: 28 });
    Thumbs.obs.observe(cv);
    cv._draw = () => { const d = s.make(), x = cv.getContext('2d'), step = d.length / 75; x.fillStyle = '#56d6c2'; for (let i = 0; i < 75; i++) { let m = 0; for (let j = Math.floor(i * step); j < (i + 1) * step; j += 7) m = Math.max(m, Math.abs(d[j] || 0)); x.fillRect(i * 2, 14 - m * 13, 1.4, Math.max(1, m * 26)); } };
    const row = el('div', { class: 'card sound', tabindex: '0', 'data-sfx': s.name, 'data-tip': 'Click to listen.' }, el('b', {}, s.name), cv, el('em', {}, s.dur.toFixed(1) + ' s'),
      el('button', { class: 'ib sm', 'aria-label': 'Add ' + s.name, 'data-tip': 'Add at the playhead.', onclick: e => { e.stopPropagation(); addSfx(s); } }, icon('plus')));
    dragCard(row, s.name, (at, lane) => addSfx(s, at, lane), () => audition(s));
    return row;
  })]));
}

/* ---------- backgrounds, drawn at the size of the project ---------- */
const bgRand = i => Track.rand(i * 7.31 + .2);
const linear = (g, W, H, stops, diag) => { const l = g.createLinearGradient(0, 0, diag ? W : 0, H); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); g.fillStyle = l; g.fillRect(0, 0, W, H); };
const fill = (g, W, H, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
const glowDot = (g, x, y, r, c, end) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, end); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
const BACKGROUNDS = [
  ['Plain', 'Black', (g, W, H) => fill(g, W, H, '#000')], ['Plain', 'White', (g, W, H) => fill(g, W, H, '#fff')], ['Plain', 'Red', (g, W, H) => fill(g, W, H, '#e8132f')], ['Plain', 'Blue', (g, W, H) => fill(g, W, H, '#1438ff')], ['Plain', 'Yellow', (g, W, H) => fill(g, W, H, '#ffd400')], ['Plain', 'Green Screen', (g, W, H) => fill(g, W, H, '#00d040')],
  ['Gradients', 'Sunset', (g, W, H) => linear(g, W, H, ['#1a1050', '#c2456f', '#ff9a50', '#ffe08a'])], ['Gradients', 'Neon Night', (g, W, H) => linear(g, W, H, ['#0a0030', '#5b0aa8', '#ff2fa0'], true)], ['Gradients', 'Ocean Depth', (g, W, H) => linear(g, W, H, ['#7ff0e6', '#0b6a8c', '#01091f'])], ['Gradients', 'Acid', (g, W, H) => linear(g, W, H, ['#d8ff00', '#00b86b', '#00324a'], true)], ['Gradients', 'Smoke', (g, W, H) => linear(g, W, H, ['#3a3a44', '#0b0b0e'])], ['Gradients', 'Peach', (g, W, H) => linear(g, W, H, ['#ffe3c2', '#ff8fa3', '#7a4fd0'], true)],
  ['Patterns', 'Synthwave Grid', (g, W, H) => { const hy = H * .56, u = Math.min(W, H); linear(g, W, H, ['#05001a', '#3b0a6b', '#05001a']); g.save(); g.beginPath(); g.rect(0, 0, W, hy); g.clip(); const s = g.createLinearGradient(0, hy - u * .4, 0, hy); s.addColorStop(0, '#ffe14d'); s.addColorStop(1, '#ff2f7a'); g.fillStyle = s; g.beginPath(); g.arc(W / 2, hy - u * .08, u * .27, 0, 7); g.fill(); g.fillStyle = '#2a0750'; for (let i = 0; i < 7; i++) g.fillRect(0, hy - u * .02 - i * u * .045, W, u * .004 * (8 - i)); g.restore(); g.fillStyle = '#05001a'; g.fillRect(0, hy, W, H - hy); g.strokeStyle = '#ff2fd0'; g.lineWidth = Math.max(2, u * .004); for (let i = 0; i < 14; i++) { const y = hy + Math.pow(i / 13, 2) * (H - hy); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(W / 2 + i * u * .03, hy); g.lineTo(W / 2 + i * u * .3, H); g.stroke(); } }],
  ['Patterns', 'Checkerboard', (g, W, H) => { const s = Math.min(W, H) / 8; fill(g, W, H, '#f2f2f2'); g.fillStyle = '#0c0c0e'; for (let y = 0; y * s < H; y++) for (let x = y % 2; x * s < W; x += 2) g.fillRect(x * s, y * s, s + 1, s + 1); }],
  ['Patterns', 'Red Stripes', (g, W, H) => { fill(g, W, H, '#10060a'); const s = Math.min(W, H) / 9; g.save(); g.translate(W / 2, H / 2); g.rotate(-.6); g.fillStyle = '#e8132f'; const R = Math.hypot(W, H); for (let x = -R; x < R; x += s * 2) g.fillRect(x, -R, s, R * 2); g.restore(); }],
  ['Patterns', 'Halftone', (g, W, H) => { fill(g, W, H, '#ff2f6d'); const s = Math.min(W, H) / 30; g.fillStyle = '#1a0010'; for (let y = 0; y * s < H + s; y++) for (let x = 0; x * s < W + s; x++) { g.beginPath(); g.arc(x * s + (y % 2) * s / 2, y * s, s * .62 * (y * s / H), 0, 7); g.fill(); } }],
  ['Patterns', 'Blueprint Grid', (g, W, H) => { fill(g, W, H, '#0a2a66'); const s = Math.min(W, H) / 20; for (let i = 0; i * s < Math.max(W, H); i++) { g.fillStyle = i % 4 ? '#ffffff30' : '#ffffff80'; g.fillRect(i * s, 0, 2, H); g.fillRect(0, i * s, W, 2); } }],
  ['Patterns', 'Sunburst', (g, W, H) => { fill(g, W, H, '#ffb000'); const R = Math.hypot(W, H); g.fillStyle = '#ff5a1f'; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, R, i / 24 * 6.2832, (i + 1) / 24 * 6.2832); g.fill(); } }],
  ['Scenes', 'Star Sky', (g, W, H) => { linear(g, W, H, ['#02030c', '#0b1038', '#241a4f']); for (let i = 0; i < 420; i++) { const r = bgRand(i + 900); g.fillStyle = `rgba(255,255,255,${.25 + bgRand(i + 400) * .75})`; g.beginPath(); g.arc(bgRand(i) * W, bgRand(i + 2000) * H, .6 + r * r * r * Math.min(W, H) * .004, 0, 7); g.fill(); } }],
  ['Scenes', 'City Lights', (g, W, H) => { fill(g, W, H, '#06040f'); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 90; i++) { const c = ['#ff2f7a88', '#2fd0ff88', '#ffc23d88', '#8b5cf688'][i % 4], r = Math.min(W, H) * (.02 + bgRand(i + 50) * .09); glowDot(g, bgRand(i) * W, H * (.25 + bgRand(i + 9) * .75), r, c, '#0000'); } }],
  ['Scenes', 'Stage Spotlights', (g, W, H) => { fill(g, W, H, '#05050a'); g.globalCompositeOperation = 'lighter'; [[.15, '#ff2f7a'], [.5, '#ffffff'], [.85, '#2f8bff']].forEach(([x, c], i) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, c + 'aa'); l.addColorStop(1, c + '05'); g.fillStyle = l; g.beginPath(); g.moveTo(W * x - W * .02, 0); g.lineTo(W * x + W * .02, 0); g.lineTo(W * (x + (.5 - x) * .6) + W * .22, H); g.lineTo(W * (x + (.5 - x) * .6) - W * .22, H); g.fill(); }); glowDot(g, W / 2, H, W * .7, '#ffffff40', '#0000'); }],
  ['Scenes', 'Red Room', (g, W, H) => { fill(g, W, H, '#1a0004'); const s = W / 9; for (let i = 0; i < 9; i++) { const l = g.createLinearGradient(i * s, 0, (i + 1) * s, 0); l.addColorStop(0, '#3a0008'); l.addColorStop(.5, '#c4101c'); l.addColorStop(1, '#3a0008'); g.fillStyle = l; g.fillRect(i * s, 0, s + 1, H * .82); } linear2(g, 0, H * .82, W, H * .18); }],
  ['Scenes', 'Paper', (g, W, H) => { fill(g, W, H, '#ece5d4'); for (let i = 0; i < 9000; i++) { g.fillStyle = bgRand(i + 7) > .5 ? '#00000012' : '#ffffff40'; g.fillRect(bgRand(i) * W, bgRand(i + 3000) * H, 1 + bgRand(i + 5) * 3, 1 + bgRand(i + 6) * 3); } glowDot(g, W / 2, H / 2, Math.hypot(W, H) * .7, '#0000', '#6b5a3433'); }]
].map(([group, name, draw]) => ({ group, name, draw }));
function linear2(g, x, y, w, h) { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, '#3d0a10'); l.addColorStop(1, '#0c0002'); g.fillStyle = l; g.fillRect(x, y, w, h); const s = w / 12; g.fillStyle = '#d8d0c822'; for (let i = 0; i < 12; i++) for (let j = i % 2; j * s / 2 < h; j += 2) g.fillRect(i * s, y + j * s / 2, s, s / 2); }
function paintBg(b, W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.save(); b.draw(g, W, H); g.restore(); return c; }
function addBackground(b, at, trackId) {
  const W = S.p.width, H = S.p.height;
  return builtinAsset(`bg:${b.name}:${W}x${H}`, async () => new File([await new Promise(r => paintBg(b, W, H).toBlob(r, 'image/png'))], `${b.name} background.png`, { type: 'image/png' })).then(a => {
    const video = S.p.tracks.find(t => t.type === 'video' && t.name === 'Video' && !t.locked);
    addAsset(a, at ?? (S.p.clips.some(c => c.trackId === video?.id) ? null : 0), trackId || video?.id);
  }).catch(fail);
}
function drawBackgrounds(body) {
  const list = BACKGROUNDS.filter(b => has(b.name, b.group)), groups = [...new Set(list.map(b => b.group))];
  body.append(...groups.flatMap(g => [el('h4', {}, g), el('div', { class: 'grid' }, list.filter(b => b.group === g).map(b => {
    const cv = el('canvas', { width: 160, height: 120 });
    Thumbs.add(cv, () => cv.getContext('2d').drawImage(paintBg(b, 320, 240), 0, 0, 160, 120));
    const card = el('div', { class: 'card bg', tabindex: '0', 'data-bg': b.name }, el('div', { class: 'pic' }, cv), el('div', { class: 'cap' }, b.name));
    dragCard(card, b.name, (at, lane) => addBackground(b, at, lane), () => addBackground(b));
    return card;
  }))]));
}

/* ---------- an effect on every beat ---------- */
function effectOnBeats(op, every, share) {
  const beats = S.p.markers.filter(m => m.type === 'beat').map(m => m.f).sort((a, b) => a - b), total = Core.duration(S.p);
  if (!total) return toast('Put a video on the timeline first.');
  if (beats.length < 2) return toast('Find the beats or place a tempo grid first.');
  const made = [];
  for (let i = 0; i < beats.length && made.length < 400; i += every) {
    const start = beats[i]; if (start >= total) break;
    const gap = (beats[i + 1] ?? start + (beats[i] - beats[i - 1])) - start, dur = Math.max(2, Math.min(total - start, Math.round(gap * share)));
    const c = addFx(op, { span: [start, dur], quiet: true, noCommit: true }); if (c) made.push(c);
  }
  if (!made.length) return toast('No beats fall inside the video.');
  S.sel = new Set(made.map(c => c.id)); commit('Effect on every beat'); toast(`${made.length} blocks of ${FX.byId[op].name} added on the beats. Undo removes them all.`);
}
function beatFxSection() {
  const groups = [...new Set(FX.list.map(d => d.cat))];
  const pick = el('select', { id: 'beatFx', 'aria-label': 'Effect', class: 'wide', onchange: e => L.beatFx = e.target.value }, groups.map(g => el('optgroup', { label: g }, FX.list.filter(d => d.cat === g).map(d => el('option', { value: d.id }, d.name)))));
  pick.value = FX.byId[L.beatFx] ? L.beatFx : 'mv_kickpunch';
  const every = el('select', { id: 'beatEvery', 'aria-label': 'How often' }, [1, 2, 4, 8].map(n => el('option', { value: n }, n === 1 ? 'Every beat' : `Every ${n} beats`)));
  const share = el('select', { 'aria-label': 'How long' }, [[.25, 'Short flash'], [.5, 'Half a beat'], [1, 'A full beat']].map(([v, t]) => el('option', { value: v }, t))); share.value = .5;
  return [el('h4', {}, 'Effect on the beat', info('Adds the same effect over and over, lined up with your beat markers.')), pick, el('div', { class: 'btns' }, every, share, el('button', { class: 'primary', id: 'beatGo', onclick: () => effectOnBeats(pick.value, +every.value, +share.value) }, 'Add'))];
}

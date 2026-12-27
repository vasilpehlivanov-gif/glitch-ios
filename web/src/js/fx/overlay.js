'use strict';
/* Particles, weather and frames drawn on top with Canvas 2D. Positions depend only on the time,
   so preview and export draw exactly the same thing. */
(() => {
  const R = (i, k = 0) => Track.rand(i * 12.9898 + k * 78.233 + .5);
  const frac = v => v - Math.floor(v);
  const big = ctx => ctx.thumb ? 2.3 : 1;
  const hsl = (h, s, l, a = 1) => `hsla(${(h % 1) * 360},${s}%,${l}%,${a})`;
  let C = 'Particles';
  const base = [['count', 'Count', 120, 5, 500], ['size', 'Size', 1, .3, 4], ['speed', 'Speed', 1, 0, 4]];
  const p = (id, name, help, count, draw, extra = []) => fx2d(id, name, C, help, [['count', 'Count', count, 5, 600], base[1], base[2], ...extra], (g, W, H, prm, ctx, src) => {
    const u = Math.min(W, H) / 1080 * big(ctx) * 1.35, n = Math.round(ctx.thumb ? Math.min(prm.count, prm.count * .6 + 4) : prm.count);
    for (let i = 0; i < n; i++) draw(g, W, H, prm, u, i, ctx.time, ctx, src);
  });
  p('q_snow', 'Snow', 'Gentle falling snow.', 220, (g, W, H, s, u, i, t) => {
    const z = .35 + R(i, 1) * .65, x = frac(R(i) + Math.sin(t * .6 * s.speed + i) * .02) * W, y = frac(R(i, 2) + t * s.speed * .06 * z) * (H + 40) - 20;
    g.globalAlpha = .45 + z * .5; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, (2 + z * z * 7) * s.size * u, 0, 7); g.fill();
  });
  p('q_rain', 'Rain', 'Slanted rain streaks.', 260, (g, W, H, s, u, i, t) => {
    const z = .4 + R(i, 1) * .6, y = frac(R(i, 2) + t * s.speed * .95 * z) * (H * 1.2) - H * .1, x = frac(R(i) + y / H * .08) * W * 1.1 - W * .05;
    g.strokeStyle = `rgba(200,220,255,${.18 + z * .35})`; g.lineWidth = Math.max(1, 2 * z * s.size * u); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 * z * u * s.size, y + 90 * z * u * s.size); g.stroke();
  });
  p('q_confetti', 'Confetti', 'Colorful paper tumbling down.', 160, (g, W, H, s, u, i, t) => {
    const z = .5 + R(i, 1) * .5, x = frac(R(i) + Math.sin(t * 1.4 + i) * .03) * W, y = frac(R(i, 2) + t * s.speed * .13 * z) * (H + 60) - 30, a = t * (R(i, 3) * 6 - 3) * s.speed + i;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, Math.max(.15, Math.abs(Math.cos(a * 1.7)))); g.fillStyle = hsl(R(i, 4), 90, 60); g.fillRect(-9 * s.size * u, -5 * s.size * u, 18 * s.size * u, 10 * s.size * u); g.restore();
  });
  p('q_embers', 'Rising Embers', 'Glowing sparks float upward.', 140, (g, W, H, s, u, i, t) => {
    const z = .3 + R(i, 1) * .7, life = frac(R(i, 2) + t * s.speed * .12 * z), x = (R(i) + Math.sin(t * 2 + i) * .015 + life * (R(i, 3) - .5) * .15) * W, y = H * (1.05 - life * 1.15), r = (2 + z * 5) * s.size * u * (1 - life * .6);
    g.globalCompositeOperation = 'lighter'; const c = g.createRadialGradient(x, y, 0, x, y, r * 4); c.addColorStop(0, `rgba(255,235,170,${1 - life})`); c.addColorStop(.25, `rgba(255,120,20,${(1 - life) * .7})`); c.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = c; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  });
  const heart = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r * .8); g.bezierCurveTo(x - r * 1.4, y - r * .1, x - r * .7, y - r * 1.1, x, y - r * .35); g.bezierCurveTo(x + r * .7, y - r * 1.1, x + r * 1.4, y - r * .1, x, y + r * .8); g.fill(); };
  p('q_hearts', 'Floating Hearts', 'Hearts drift up like reactions.', 46, (g, W, H, s, u, i, t) => {
    const z = .4 + R(i, 1) * .6, life = frac(R(i, 2) + t * s.speed * .1 * z), x = (R(i) + Math.sin(t * 1.6 + i * 2) * .03) * W, y = H * (1.1 - life * 1.2);
    g.globalAlpha = Math.min(1, (1 - life) * 2); g.fillStyle = hsl(.93 + R(i, 3) * .1, 90, 55 + R(i, 4) * 15); heart(g, x, y, (10 + z * 26) * s.size * u);
  });
  const spark = (g, x, y, r) => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * .14 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  p('q_twinkle', 'Star Twinkles', 'Four-point stars blink on and off.', 70, (g, W, H, s, u, i, t) => {
    const phase = frac(R(i, 2) + t * s.speed * (.25 + R(i, 3) * .5)), cyc = Math.floor(R(i, 2) + t * s.speed * (.25 + R(i, 3) * .5)), k = Math.sin(phase * Math.PI);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,250,230,${k})`; spark(g, R(i + cyc * 97) * W, R(i + cyc * 89, 1) * H, (8 + R(i, 4) * 30) * s.size * u * k);
  });
  p('q_bubbles', 'Bubbles', 'Soap bubbles rise and wobble.', 40, (g, W, H, s, u, i, t) => {
    const z = .35 + R(i, 1) * .65, life = frac(R(i, 2) + t * s.speed * .08 * z), x = (R(i) + Math.sin(t * 1.8 + i) * .02) * W, y = H * (1.1 - life * 1.2), r = (12 + z * z * 60) * s.size * u;
    g.lineWidth = Math.max(1, 2.5 * u); g.strokeStyle = hsl(R(i, 3) + t * .1, 80, 80, .85); g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .14, 0, 7); g.fill();
  });
  p('q_petals', 'Falling Petals', 'Pink petals on the breeze.', 90, (g, W, H, s, u, i, t) => {
    const z = .5 + R(i, 1) * .5, x = frac(R(i) + t * s.speed * .04 * z + Math.sin(t + i) * .02) * (W + 80) - 40, y = frac(R(i, 2) + t * s.speed * .08 * z) * (H + 60) - 30, a = t * s.speed * (R(i, 3) * 3 - 1.5) + i, r = 14 * z * s.size * u;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, .35 + .65 * Math.abs(Math.sin(a))); g.fillStyle = hsl(.94 + R(i, 4) * .05, 85, 78 + R(i, 5) * 10, .95); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 1.1, r, 0); g.quadraticCurveTo(0, r * .7, -r, 0); g.fill(); g.restore();
  });
  p('q_money', 'Money Rain', 'Play banknotes falling.', 60, (g, W, H, s, u, i, t) => {
    const z = .55 + R(i, 1) * .45, x = frac(R(i) + Math.sin(t * 1.1 + i) * .03) * W, y = frac(R(i, 2) + t * s.speed * .12 * z) * (H + 160) - 80, a = Math.sin(t * 2 * s.speed + i) * .8, w = 110 * z * s.size * u, h = w * .46;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, Math.max(.12, Math.abs(Math.cos(t * 2.3 + i)))); g.fillStyle = '#5f9e6e'; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = '#d7efd3'; g.lineWidth = Math.max(1, 2 * u); g.strokeRect(-w / 2 + h * .1, -h / 2 + h * .1, w - h * .2, h * .8); g.fillStyle = '#d7efd3'; g.beginPath(); g.arc(0, 0, h * .24, 0, 7); g.fill(); g.restore();
  });
  p('q_fireflies', 'Fireflies', 'Lazy glowing bugs.', 55, (g, W, H, s, u, i, t) => {
    const x = (R(i) + Math.sin(t * .5 * s.speed + i * 3) * .07 + Math.sin(t * 1.3 * s.speed + i) * .02) * W, y = (R(i, 2) + Math.cos(t * .4 * s.speed + i * 5) * .06) * H, k = .35 + .65 * Math.max(0, Math.sin(t * 2 + i * 9)), r = 22 * s.size * u;
    g.globalCompositeOperation = 'lighter'; const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(235,255,150,${k})`); c.addColorStop(.18, `rgba(190,255,60,${k * .65})`); c.addColorStop(1, 'rgba(120,200,0,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
  });
  p('q_notes', 'Music Notes', 'Notes float up with the song.', 40, (g, W, H, s, u, i, t) => {
    const life = frac(R(i, 2) + t * s.speed * (.08 + R(i, 1) * .08)), x = (R(i) + Math.sin(t * 2 + i) * .035) * W, y = H * (1.05 - life * 1.1);
    g.globalAlpha = Math.min(1, (1 - life) * 2.5); g.font = `${(34 + R(i, 3) * 50) * s.size * u}px "Segoe UI Symbol",sans-serif`; g.fillStyle = hsl(R(i, 4) * .35 + .5, 95, 72); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6 * u; g.fillText(['♪', '♫', '♬', '♩'][i % 4], x, y);
  });
  p('q_dust', 'Dust Motes', 'Tiny specks catch the light.', 320, (g, W, H, s, u, i, t) => {
    const z = R(i, 1), x = frac(R(i) + t * s.speed * .008 * (R(i, 3) - .5) * 4 + Math.sin(t * .7 + i) * .006) * W, y = frac(R(i, 2) + t * s.speed * .006 * (z - .3)) * H, k = .3 + .7 * Math.pow(Math.abs(Math.sin(t * (1 + z) + i)), 3);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,240,200,${k * .8})`; g.beginPath(); g.arc(x, y, (1 + z * z * 3.5) * s.size * u, 0, 7); g.fill();
  });
  p('q_speedlines', 'Speed Lines', 'Comic action lines rushing toward the middle.', 110, (g, W, H, s, u, i, t) => {
    const n = Math.floor(t * 14 * s.speed), a = R(i + n * 131) * Math.PI * 2, r0 = Math.hypot(W, H) * (.26 + R(i + n * 17, 1) * .2), r1 = Math.hypot(W, H) * .75, wd = (.004 + R(i + n, 2) * .012) * s.size;
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a - wd) * r1, H / 2 + Math.sin(a - wd) * r1); g.lineTo(W / 2 + Math.cos(a + wd) * r1, H / 2 + Math.sin(a + wd) * r1); g.fill();
  });
  p('q_burst', 'Beat Fireworks', 'A burst of sparks on every beat.', 260, (g, W, H, s, u, i, t, ctx) => {
    const age = ctx.beatAge < 90 ? ctx.beatAge : frac(t * 1.2) / 1.2, n = ctx.beatAge < 90 ? Math.floor((t - age) * 10) : Math.floor(t * 1.2);
    const k = i % 3, cx = (.18 + R(n * 7 + k) * .64) * W, cy = (.15 + R(n * 11 + k, 1) * .45) * H, a = R(i, 2) * Math.PI * 2, v = (.35 + R(i, 3) * .65) * 420 * u * s.speed;
    const d = v * (1 - Math.exp(-age * 4)), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d + age * age * 240 * u, f = Math.max(0, 1 - age * 1.5);
    if (f <= 0) return;
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = hsl(R(n + k * 3, 4), 100, 68, f); g.lineWidth = 4 * s.size * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * 26 * u * f, y - Math.sin(a) * 26 * u * f); g.stroke();
  });
  p('q_warp', 'Warp Stars', 'Stars fly past, like jumping to light speed.', 320, (g, W, H, s, u, i, t) => {
    const z = frac(R(i, 2) - t * s.speed * .35), a = R(i) * Math.PI * 2, rr = .05 + R(i, 1) * .5, k = rr / (z + .06), k2 = rr / (z + .1), m = Math.min(W, H) * .5;
    g.strokeStyle = `rgba(${200 + R(i, 3) * 55},${215 + R(i, 4) * 40},255,${Math.min(1, (1 - z) * 1.4)})`; g.lineWidth = Math.max(.8, (1 - z) * 4 * s.size * u); g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * k * m, H / 2 + Math.sin(a) * k * m); g.lineTo(W / 2 + Math.cos(a) * k2 * m, H / 2 + Math.sin(a) * k2 * m); g.stroke();
  });
  p('q_sparkfall', 'Spark Shower', 'Welding sparks pour from above.', 200, (g, W, H, s, u, i, t) => {
    const life = frac(R(i, 2) + t * s.speed * (.5 + R(i, 1) * .5)), ox = W * (.2 + .6 * R(Math.floor(i / 70), 5)), vx = (R(i, 3) - .5) * W * .7, x = ox + vx * life, y = -H * .02 + (R(i, 4) * .25 * life + life * life * .75) * H;
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,${190 - life * 110},${90 - life * 80},${1 - life * life})`; g.lineWidth = Math.max(1, 3 * s.size * u * (1 - life)); g.beginPath(); g.moveTo(x, y); g.lineTo(x - vx * .035, y - (life * life * .1 + .012) * H); g.stroke();
  });
  p('q_leaves', 'Autumn Leaves', 'Orange leaves tumble past.', 60, (g, W, H, s, u, i, t) => {
    const z = .5 + R(i, 1) * .5, x = frac(R(i) + Math.sin(t * .9 + i) * .05) * W, y = frac(R(i, 2) + t * s.speed * .09 * z) * (H + 80) - 40, a = Math.sin(t * 1.5 + i) + i, r = 26 * z * s.size * u;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(Math.max(.2, Math.abs(Math.cos(t * 1.3 + i))), 1); g.fillStyle = hsl(.02 + R(i, 3) * .11, 85, 40 + R(i, 4) * 20); g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * .9, -r * .55, r * .75, r * .45, 0, r); g.bezierCurveTo(-r * .75, r * .45, -r * .9, -r * .55, 0, -r); g.fill(); g.strokeStyle = 'rgba(70,25,0,.7)'; g.lineWidth = Math.max(1, r * .09); g.beginPath(); g.moveTo(0, -r * .7); g.lineTo(0, r * 1.35); g.stroke(); g.restore();
  });

  /* weather made with shaders */
  fx('q_smoke', 'Rolling Smoke', C, 'Thick smoke creeps across the bottom.', [['amount', 'Thickness', .85], ['speed', 'Speed', .5, 0, 2], ['height', 'Height', .5, .1, 1]],
    `vec2 p=uv*vec2(asp(),1.)*3.; float t=time*speed; float n=fbm(p+vec2(-t*.7,0.)+fbm(p*1.3+vec2(t*.3,t*.5))*1.4); float fog=smoothstep(.35,.85,n)*smoothstep(1.-height-.25,1.,uv.y); o=vec4(mix(src.rgb,vec3(.82,.84,.88)*(.55+.45*n),clamp(fog*amount*1.4,0.,1.)),src.a);`);
  fx('q_fire', 'Flames', C, 'Fire licks up from the bottom.', [['height', 'Height', .42, .1, 1], ['speed', 'Speed', 1.3, 0, 3], ['amount', 'Amount', 1, 0, 2]],
    `vec2 p=vec2(uv.x*asp()*5.,uv.y*4.); float t=time*speed; float n=fbm(p+vec2(0.,t*3.)+fbm(p*2.+vec2(0.,t*4.))*.9); float base=(uv.y-(1.-height))/height; float f=clamp(base*.85+(n-.6)*3.1,0.,1.)*smoothstep(-.1,.35,base); vec3 c=ramp4(f,vec3(0.),vec3(.62,.04,0.),vec3(1.,.42,.01),vec3(1.,.8,.3)); o=vec4(screen(src.rgb,c*amount*smoothstep(.02,.3,f)),src.a);`);
  fx('q_fog', 'Ground Fog', C, 'A soft mist that hides the distance.', [['amount', 'Amount', .75], ['speed', 'Speed', .35, 0, 2], ['hue', 'Tint', .6]],
    `float t=time*speed; float n=fbm(vec2(uv.x*asp()*1.4-t*.4,uv.y*3.2+t*.1))*.7+fbm(vec2(uv.x*asp()*3.+t*.25,uv.y*6.))*.3; vec3 tint=mix(vec3(.8),hsv(vec3(hue,.35,.95)),.5); vec3 c=mix(vec3(lum(src.rgb)),src.rgb,1.-amount*.3); o=vec4(mix(c,tint,clamp(smoothstep(.25,.8,n)*amount,0.,1.)),src.a);`);

  C = 'Frames';
  const f = (id, name, help, params, draw, extra) => fx2d(id, name, C, help, params, draw, extra);
  const mono = (g, px) => { g.font = `bold ${px}px "Courier New",monospace`; g.textBaseline = 'middle'; };
  const stamp = t => { const s = Math.floor(t), fr = Math.floor((t % 1) * 30); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, fr].map(n => String(n).padStart(2, '0')).join(':'); };
  f('f_letterbox', 'Cinema Bars', 'Black bars at the top and bottom.', [['bar', 'Bar size', .12, 0, .4]], (g, W, H, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H * s.bar); g.fillRect(0, H * (1 - s.bar), W, H * s.bar + 1); });
  f('f_barsin', 'Bars Slide In', 'Black bars close in over the block.', [['bar', 'Bar size', .16, 0, .45], ['length', 'Slide time', .35, .02, 1]], (g, W, H, s, ctx) => {
    const k = Math.min(1, (ctx.prog ?? 0) / s.length), e = 1 - Math.pow(1 - k, 3), h = H * s.bar * e; g.fillStyle = '#000'; g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h + 1);
  });
  f('f_sidebars', 'Side Bars', 'A tall phone-shaped window in the middle.', [['bar', 'Bar size', .2, 0, .45], ['soft', 'Soft edge', .3]], (g, W, H, s) => {
    for (const side of [0, 1]) { const w = W * s.bar, x = side ? W - w : 0; const gr = g.createLinearGradient(side ? x : x + w, 0, side ? x + w * s.soft + 1 : x + w * (1 - s.soft) - 1, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(x, 0, w, H); }
  });
  f('f_rec', 'Camcorder REC', 'Recording dot, timecode, battery and corner marks.', [['size', 'Size', 1, .5, 2.5]], (g, W, H, s, ctx) => {
    const u = Math.min(W, H) / 1080 * s.size * big(ctx), m = 60 * u, L = 90 * u;
    g.strokeStyle = '#fff'; g.lineWidth = 6 * u;
    for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * L, y); g.lineTo(x, y); g.lineTo(x, y + dy * L); g.stroke(); }
    mono(g, 46 * u); g.fillStyle = '#fff'; g.textAlign = 'left'; g.shadowColor = '#000'; g.shadowBlur = 6 * u;
    if (Math.floor(ctx.time * 2) % 2 === 0) { g.fillStyle = '#ff2b2b'; g.beginPath(); g.arc(m + 46 * u, m + 62 * u, 16 * u, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.fillText('REC', m + 76 * u, m + 62 * u); g.textAlign = 'right'; g.fillText(stamp(ctx.time), W - m - 30 * u, m + 62 * u);
    g.lineWidth = 4 * u; g.strokeRect(W - m - 150 * u, H - m - 80 * u, 110 * u, 46 * u); g.fillRect(W - m - 38 * u, H - m - 68 * u, 10 * u, 22 * u); for (let i = 0; i < 3; i++) g.fillRect(W - m - 140 * u + i * 33 * u, H - m - 72 * u, 26 * u, 30 * u);
  });
  f('f_viewfinder', 'Photo Viewfinder', 'Focus box, thirds grid and camera settings.', [['size', 'Size', 1, .5, 2.5], ['grid', 'Grid', .35]], (g, W, H, s, ctx) => {
    const u = Math.min(W, H) / 1080 * s.size * big(ctx);
    g.strokeStyle = `rgba(255,255,255,${s.grid})`; g.lineWidth = 2 * u; g.beginPath(); for (const k of [1 / 3, 2 / 3]) { g.moveTo(W * k, 0); g.lineTo(W * k, H); g.moveTo(0, H * k); g.lineTo(W, H * k); } g.stroke();
    const lock = frac(ctx.time * .5) > .35, r = (lock ? 90 : 120) * u; g.strokeStyle = lock ? '#5dff7a' : '#fff'; g.lineWidth = 5 * u;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(W / 2 + dx * r, H * .45 + dy * r * .55); g.lineTo(W / 2 + dx * r, H * .45 + dy * r); g.lineTo(W / 2 + dx * r * .55, H * .45 + dy * r); g.stroke(); }
    mono(g, 40 * u); g.fillStyle = '#fff'; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 8 * u; g.fillText('F2.8   1/125   ISO 800   ±0.0', W / 2, H - 60 * u);
  });
  f('f_vhsosd', 'VHS On Screen Text', 'PLAY arrow and tape counter in old VCR letters.', [['size', 'Size', 1, .5, 2.5]], (g, W, H, s, ctx) => {
    const u = Math.min(W, H) / 1080 * s.size * big(ctx); mono(g, 66 * u); g.textAlign = 'left';
    const put = (t, x, y) => { g.fillStyle = 'rgba(0,200,255,.7)'; g.fillText(t, x - 4 * u, y); g.fillStyle = 'rgba(255,0,110,.7)'; g.fillText(t, x + 4 * u, y); g.fillStyle = '#fff'; g.fillText(t, x, y); };
    put('PLAY ▶', 70 * u, 100 * u); put('SP ' + stamp(ctx.time).slice(0, 8), 70 * u, H - 90 * u);
  });
  f('f_datestamp', 'Old Camera Date', 'Orange date stamp like a point-and-shoot camera.', [['year', 'Year', 99, 0, 99, 'Two digit year shown on the stamp.'], ['month', 'Month', 7, 1, 12], ['day', 'Day', 14, 1, 31], ['size', 'Size', 1, .5, 2.5]], (g, W, H, s, ctx) => {
    const u = Math.min(W, H) / 1080 * s.size * big(ctx); mono(g, 58 * u); g.textAlign = 'right'; g.fillStyle = '#ffa31a'; g.shadowColor = '#ff6a00'; g.shadowBlur = 12 * u;
    g.fillText(`'${String(Math.round(s.year)).padStart(2, '0')} ${String(Math.round(s.month)).padStart(2, ' ')} ${String(Math.round(s.day)).padStart(2, ' ')}`, W - 70 * u, H - 90 * u);
  });
  f('f_polaroid', 'Instant Photo Frame', 'The video inside a white instant-photo card.', [['tilt', 'Tilt', -.04, -.3, .3], ['scale', 'Card size', .82, .4, 1], ['back', 'Background blur', .8]], (g, W, H, s, ctx, src) => {
    g.filter = `blur(${24 * Math.min(W, H) / 1080}px) brightness(${1 - s.back * .5})`; g.drawImage(src, -W * .06, -H * .06, W * 1.12, H * 1.12); g.filter = 'none';
    const cw = W * s.scale * .92, ch = H * s.scale * .92, m = Math.min(cw, ch) * .055, bottom = m * 3.6;
    g.translate(W / 2, H / 2); g.rotate(s.tilt); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = m; g.shadowOffsetY = m * .4; g.fillStyle = '#f7f4ec'; g.fillRect(-cw / 2, -ch / 2, cw, ch); g.shadowColor = 'transparent';
    const iw = cw - m * 2, ih = ch - m - bottom, k = Math.max(iw / W, ih / H); g.drawImage(src, (W - iw / k) / 2, (H - ih / k) / 2, iw / k, ih / k, -cw / 2 + m, -ch / 2 + m, iw, ih);
  });
  f('f_sprocket', 'Film Gate', 'Sprocket holes down the sides and a frame counter.', [['size', 'Strip width', .085, .04, .18], ['speed', 'Scroll', 1, 0, 3]], (g, W, H, s, ctx) => {
    const w = W * s.size; g.fillStyle = '#0b0a09'; g.fillRect(0, 0, w, H); g.fillRect(W - w, 0, w, H);
    const step = w * .95, off = frac(ctx.time * s.speed * 1.5) * step;
    g.fillStyle = '#e8e2d4'; for (let y = -step + off; y < H + step; y += step) for (const x of [w * .22, W - w * .78]) { g.beginPath(); g.roundRect(x, y, w * .56, step * .55, w * .1); g.fill(); }
    g.save(); g.fillStyle = '#e0a03a'; g.translate(w * .1, H * .7); g.rotate(-Math.PI / 2); mono(g, w * .15); g.fillText('GLITCH 400  ' + String(Math.floor(ctx.time * 24) % 1000).padStart(3, '0'), 0, 0); g.restore();
  });
  f('f_neonborder', 'Neon Border', 'A glowing tube around the frame that changes color.', [['inset', 'Inset', .04, .01, .15], ['speed', 'Color speed', .3, 0, 2], ['width', 'Line width', 10, 2, 30]], (g, W, H, s, ctx) => {
    const u = Math.min(W, H) / 1080 * big(ctx), m = Math.min(W, H) * s.inset, beat = ctx.beatAge < 90 ? Math.exp(-ctx.beatAge * 6) : 0;
    const col = hsl(ctx.time * s.speed + .9, 100, 62); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = (30 + beat * 50) * u; g.lineWidth = s.width * u * (1 + beat * .6);
    g.beginPath(); g.roundRect(m, m, W - m * 2, H - m * 2, m * 1.2); g.stroke(); g.stroke(); g.shadowBlur = 0; g.lineWidth = s.width * u * .3; g.strokeStyle = '#fff'; g.stroke();
  });
  f('f_glitchborder', 'Broken Border', 'A frame of jumping color bars around the edges.', [['size', 'Thickness', .05, .01, .2], ['speed', 'Change rate', 12, 1, 30]], (g, W, H, s, ctx) => {
    const n = Math.floor(ctx.time * s.speed), th = Math.min(W, H) * s.size, cols = ['#00e5ff', '#ff1f6b', '#ffffff', '#111111', '#f5ff3b'];
    for (let i = 0; i < 90; i++) {
      const r = k => R(i + n * 57, k), side = i % 4, len = (.04 + r(1) * .22), t = th * (.2 + r(2));
      g.fillStyle = cols[Math.floor(r(3) * cols.length)];
      if (side < 2) g.fillRect(r(4) * W, side ? H - t : 0, len * W, t * (r(5) > .7 ? 1.8 : 1)); else g.fillRect(side === 2 ? 0 : W - t, r(4) * H, t, len * H * .6);
    }
  });
  f('f_rounded', 'Floating Card', 'The video floats as a rounded card over a blurred copy of itself.', [['scale', 'Card size', .84, .4, 1], ['round', 'Corner roundness', .06, 0, .2], ['float', 'Float', .4]], (g, W, H, s, ctx, src) => {
    g.filter = `blur(${40 * Math.min(W, H) / 1080}px) saturate(1.5) brightness(.6)`; g.drawImage(src, -W * .1, -H * .1, W * 1.2, H * 1.2); g.filter = 'none';
    const w = W * s.scale, h = H * s.scale, x = (W - w) / 2, y = (H - h) / 2 + Math.sin(ctx.time * 1.4) * H * .012 * s.float, r = Math.min(W, H) * s.round;
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 50 * Math.min(W, H) / 1080; g.fillStyle = '#000'; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.shadowBlur = 0; g.clip(); g.drawImage(src, x, y, w, h);
  });
  f('f_torn', 'Torn Paper Edge', 'Ripped paper around the top and bottom.', [['size', 'Size', .1, .03, .3], ['tone', 'Paper shade', .93, 0, 1]], (g, W, H, s) => {
    const v = Math.round(s.tone * 255);
    for (const bottom of [0, 1]) {
      for (const layer of [0, 1]) {
        g.fillStyle = layer ? `rgb(${v},${v - 3},${v - 10})` : 'rgba(0,0,0,.35)';
        g.beginPath(); g.moveTo(0, bottom ? H : 0);
        for (let i = 0; i <= 90; i++) { const x = i / 90 * W, j = (R(i, bottom) - .5) * .035 + Math.sin(i * .31 + bottom * 2) * .018 + (R(i, 7 + bottom) - .5) * .012; const y = H * (s.size + j) * (layer ? 1 : 1.09); g.lineTo(x, bottom ? H - y : y); }
        g.lineTo(W, bottom ? H : 0); g.fill();
      }
    }
  });
  f('f_oldtv', 'Retro TV Set', 'The video on the screen of a wooden television.', [['scale', 'Screen size', .8, .5, .95]], (g, W, H, s, ctx, src) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#6d4224'); bg.addColorStop(.5, '#8a5a31'); bg.addColorStop(1, '#4d2d17'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = Math.max(1, H / 500); for (let i = 0; i < 70; i++) { g.beginPath(); const y = R(i) * H; g.moveTo(0, y); g.bezierCurveTo(W * .3, y + (R(i, 1) - .5) * H * .05, W * .6, y - (R(i, 2) - .5) * H * .05, W, y + (R(i, 3) - .5) * H * .03); g.stroke(); }
    const w = W * s.scale, h = H * s.scale * .9, x = (W - w) / 2, y = H * .05, r = Math.min(w, h) * .09;
    g.fillStyle = '#17120e'; g.beginPath(); g.roundRect(x - r * .35, y - r * .35, w + r * .7, h + r * .7, r * 1.2); g.fill();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.drawImage(src, x, y, w, h); const shine = g.createRadialGradient(W / 2, y + h * .3, 0, W / 2, y + h / 2, Math.max(w, h) * .7); shine.addColorStop(0, 'rgba(255,255,255,.08)'); shine.addColorStop(.7, 'rgba(0,0,0,0)'); shine.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = shine; g.fillRect(x, y, w, h); g.restore();
    for (let i = 0; i < 2; i++) { const cx = W * (.68 + i * .16), cy = H - (H - y - h) * .45, rr = Math.min(W, H) * .03; g.fillStyle = '#d8cfc0'; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); g.strokeStyle = '#3a332b'; g.lineWidth = rr * .25; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(i * 2 + 1) * rr, cy + Math.sin(i * 2 + 1) * rr); g.stroke(); }
    g.fillStyle = '#21180f'; for (let i = 0; i < 9; i++) g.fillRect(W * .1, H - (H - y - h) * .7 + i * (H - y - h) * .055, W * .34, Math.max(1, H * .004));
  });
  const windowShape = (id, name, help, path) => f(id, name, help, [['size', 'Size', .72, .1, 1.6], ['cx', 'Position X', .5], ['cy', 'Position Y', .45], ['pulse', 'Beat pulse', .4], ['shade', 'Outside darkness', 1]], (g, W, H, s, ctx) => {
    const r = Math.min(W, H) * s.size * .5 * (1 + (ctx.beatAge < 90 ? Math.exp(-ctx.beatAge * 7) : 0) * s.pulse * .2);
    g.fillStyle = `rgba(0,0,0,${s.shade})`; g.beginPath(); g.rect(0, 0, W, H); path(g, s.cx * W, s.cy * H, r); g.fill('evenodd');
  }, { handles: ['cx,cy'] });
  windowShape('f_circle', 'Circle Window', 'See the video through a circle.', (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); });
  windowShape('f_heart', 'Heart Window', 'See the video through a heart.', (g, x, y, r) => { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .8, y - r * 1.3, x, y - r * .45); g.bezierCurveTo(x + r * .8, y - r * 1.3, x + r * 1.7, y - r * .1, x, y + r); });
  windowShape('f_star', 'Star Window', 'See the video through a star.', (g, x, y, r) => { for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, q = (k % 2 ? r * .52 : r * 1.15); k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); });
  f('f_binoculars', 'Binoculars', 'Two round lenses in the dark.', [['size', 'Lens size', .46, .2, .8]], (g, W, H, s, ctx) => {
    const r = Math.min(W, H) * s.size * .62, sway = Math.sin(ctx.time * 1.1) * W * .015;
    const hole = g.createRadialGradient(0, 0, 0, 0, 0, 1); g.fillStyle = '#000';
    const c = FX.buffer('binoc', W, H), x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
    for (const d of [-1, 1]) { const cx = W / 2 + d * r * .68 + sway, cy = H / 2; const gr = x.createRadialGradient(cx, cy, r * .86, cx, cy, r); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
    g.drawImage(c, 0, 0);
  });
  f('f_chapter', 'Progress Stripe', 'A thin bar that fills as the effect block plays.', [['height', 'Thickness', 14, 4, 40], ['hue', 'Color', .96], ['top', 'At the top', 0]], (g, W, H, s, ctx) => {
    const h = s.height * Math.min(W, H) / 1080 * big(ctx), y = s.top > .5 ? h : H - h * 2.5; g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(W * .06, y, W * .88, h); g.fillStyle = hsl(s.hue, 90, 58); g.fillRect(W * .06, y, W * .88 * (ctx.prog ?? 0), h); g.beginPath(); g.arc(W * .06 + W * .88 * (ctx.prog ?? 0), y + h / 2, h, 0, 7); g.fillStyle = '#fff'; g.fill();
  });
  f('f_spectrum', 'Beat Bars', 'Equalizer bars that jump on the beat.', [['count', 'Bars', 36, 8, 90], ['height', 'Height', .16, .04, .4], ['hue', 'Color', .5]], (g, W, H, s, ctx) => {
    const n = Math.round(s.count), age = ctx.beatAge < 90 ? ctx.beatAge : frac(ctx.time * 2) / 2, hit = Math.exp(-age * 5);
    for (let i = 0; i < n; i++) { const wave = .25 + .75 * Math.abs(Math.sin(ctx.time * (3 + R(i) * 5) + i)), h = H * s.height * wave * (.4 + .6 * hit + (i < n * .25 ? hit * .35 : 0)); g.fillStyle = hsl(s.hue + i / n * .35, 90, 62, .92); g.fillRect(W * .05 + i * W * .9 / n, H * .94 - h, W * .9 / n * .68, h); }
  });

  C = 'Cut-out';
  fx('k_greenscreen', 'Green Screen', C, 'Makes a green (or blue) background see-through so the layer below shows.', [['hue', 'Key color', .33], ['tol', 'Tolerance', .1, .01, .3], ['soft', 'Edge softness', .05, 0, .2], ['spill', 'Spill removal', .6]],
    `vec3 h=rgb2hsv(src.rgb); float d=abs(fract(h.x-hue+.5)-.5); float m=smoothstep(tol,tol+soft+.001,d+(1.-smoothstep(.15,.35,h.y))*.3+(1.-smoothstep(.08,.2,h.z))*.3); vec3 c=src.rgb; if(d<tol*2.) c=mix(c,vec3(lum(c)),spill*(1.-smoothstep(tol,tol*2.,d))); o=vec4(mix(vec3(0.),c,m),src.a*m);`);
  fx('k_backdrop', 'Backdrop Swap', C, 'Recolors a plain background behind the person (works best on simple walls).', [['hue', 'New color', .62], ['sens', 'Cut-out sensitivity', .14, .02, .5], ['pattern', 'Pattern', 0, 0, 2, '0 flat, 1 gradient, 2 stripes.']],
    `float m=matte(uv,sens); for(int k=0;k<6;k++){ float a=float(k)*1.047; m=max(m,matte(uv+vec2(cos(a),sin(a))*14.*unit/res,sens)*.9); } vec3 bg=hsv(vec3(hue,.8,.85)); if(pattern>.5&&pattern<1.5) bg=mix(hsv(vec3(hue,.85,.95)),hsv(vec3(fract(hue+.22),.85,.25)),uv.y); if(pattern>1.5) bg=hsv(vec3(fract(hue+.12*step(.5,fract(uv.x*9.+time*.3))),.75,.85)); o=vec4(mix(bg,src.rgb,m),src.a);`);
})();

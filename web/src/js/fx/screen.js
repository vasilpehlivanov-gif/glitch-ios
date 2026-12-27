'use strict';
/* Cameras, screens, hand-drawn stickers and weather, drawn with Canvas 2D from the time alone. */
(() => {
  const R = (i, k = 0) => Track.rand(i * 12.9898 + k * 78.233 + .5);
  const frac = v => v - Math.floor(v);
  const TAU = Math.PI * 2;
  const unitOf = (W, H, ctx) => Math.min(W, H) / 1080 * (ctx.thumb ? 2.4 : 1);
  const beatOf = ctx => ctx.beatAge < 90 ? ctx.beatAge : frac(ctx.time * 2) / 2;
  const mono = px => `600 ${px}px Consolas,"Courier New",monospace`, sans = (px, w = 600) => `${w} ${px}px "Segoe UI",Arial,sans-serif`;
  const clock = t => [t / 3600, t / 60 % 60, t % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
  const text = (g, s, x, y, font, color, align = 'left', shadow = true) => { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; if (shadow) { g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 6; } g.fillText(s, x, y); g.shadowBlur = 0; };
  const box = (g, x, y, w, h, r, fill, stroke, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
  const line = (g, pts, color, lw) => { g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
  const corners = (g, x, y, w, h, len, color, lw) => { for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) line(g, [[cx + sx * len, cy], [cx, cy], [cx, cy + sy * len]], color, lw); };
  const tint = (g, W, H, color, mode = 'multiply') => { g.globalCompositeOperation = mode; g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; };
  const scan = (g, W, H, u, a) => { g.fillStyle = `rgba(0,0,0,${a})`; for (let y = 0; y < H; y += 6 * u) g.fillRect(0, y, W, 2.4 * u); };
  const S = ['size', 'Size', 1, .5, 2];
  let C = 'Screen';
  const hud = (id, name, help, params, draw) => fx2d(id, name, C, help, params, (g, W, H, p, ctx, src) => draw(g, W, H, p, unitOf(W, H, ctx) * (p.size || 1), ctx.time, ctx, src));

  hud('sc_cctv', 'Security Camera', 'Gray security footage with camera name and clock.', [S, ['dim', 'Darkness', .35]], (g, W, H, p, u, t) => {
    g.filter = 'grayscale(1) contrast(1.15)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none'; tint(g, W, H, `rgba(20,40,30,${p.dim})`, 'source-over'); scan(g, W, H, u, .22);
    const y = (t * 90 * u) % (H * 1.4); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y - H * .2, W, 40 * u);
    text(g, 'CAM 03  ENTRANCE', 40 * u, 60 * u, mono(34 * u), '#e8fff0'); text(g, 'DEC 27  ' + clock(t + 82940), 40 * u, H - 60 * u, mono(34 * u), '#e8fff0');
    if (frac(t) < .6) disc(g, W - 130 * u, 60 * u, 11 * u, '#ff3b30'); text(g, 'REC', W - 105 * u, 60 * u, mono(34 * u), '#e8fff0');
  });
  hud('sc_bodycam', 'Body Camera', 'Wide lens frame with unit number and timestamp.', [S], (g, W, H, p, u, t) => {
    const r = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .55); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.92)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    text(g, '2026-12-27 T' + clock(t + 82940) + 'Z', W - 36 * u, 56 * u, mono(30 * u), '#fff', 'right'); text(g, 'BODYCAM X81  UNIT 27', W - 36 * u, 96 * u, mono(30 * u), '#fff', 'right');
    box(g, 34 * u, 36 * u, 64 * u, 64 * u, 8 * u, '#ffd400'); g.fillStyle = '#000'; g.beginPath(); g.moveTo(66 * u, 48 * u); g.lineTo(88 * u, 88 * u); g.lineTo(44 * u, 88 * u); g.fill();
  });
  hud('sc_drone', 'Drone View', 'Flight readout with horizon, height and speed.', [S], (g, W, H, p, u, t) => {
    const c = '#dff', cx = W / 2, cy = H / 2, tilt = Math.sin(t * .8) * .06;
    g.save(); g.translate(cx, cy); g.rotate(tilt); for (let k = -2; k <= 2; k++) { const w = (k ? 70 : 190) * u; line(g, [[-w - 40 * u, k * 90 * u], [-40 * u, k * 90 * u]], c, 5 * u); line(g, [[40 * u, k * 90 * u], [w + 40 * u, k * 90 * u]], c, 5 * u); } g.restore();
    disc(g, cx, cy, 5 * u, c); corners(g, 40 * u, 40 * u, W - 80 * u, H - 80 * u, 70 * u, c, 3 * u);
    text(g, 'ALT ' + (84 + Math.sin(t * .7) * 6).toFixed(1) + ' m', 64 * u, H - 120 * u, mono(32 * u), c); text(g, 'SPD ' + (31 + Math.sin(t * 1.3) * 4).toFixed(1) + ' km/h', 64 * u, H - 78 * u, mono(32 * u), c);
    text(g, 'BAT 76%', W - 64 * u, H - 78 * u, mono(32 * u), c, 'right'); text(g, 'GPS 14', W - 64 * u, 80 * u, mono(32 * u), c, 'right'); text(g, clock(t), 64 * u, 80 * u, mono(32 * u), c);
  });
  hud('sc_live', 'Live Stream', 'Live badge, viewer count, rising hearts and chat.', [S, ['speed', 'Chat speed', 1, .2, 3]], (g, W, H, p, u, t) => {
    box(g, 30 * u, 34 * u, 120 * u, 56 * u, 10 * u, '#ff2e4d'); text(g, 'LIVE', 90 * u, 63 * u, sans(32 * u, 800), '#fff', 'center', false);
    box(g, 164 * u, 34 * u, 170 * u, 56 * u, 10 * u, 'rgba(0,0,0,.5)'); text(g, '👁 ' + (12.4 + frac(t / 40) * 3).toFixed(1) + 'K', 249 * u, 63 * u, sans(30 * u), '#fff', 'center');
    const names = ['maya', 'k1ro', 'niko', 'luna', 'deo', 'vex', 'sami', 'rin'], msgs = ['this goes hard', '🔥🔥🔥', 'what song is this', 'W edit', 'no way', 'run it back', 'the transition!!', 'first'];
    const base = Math.floor(t * 1.4 * p.speed), shift = frac(t * 1.4 * p.speed);
    for (let k = 0; k < 6; k++) { const i = base + k, y = H - (7 - k + shift) * 68 * u - 40 * u; g.globalAlpha = k === 0 ? 1 - shift : 1; disc(g, 58 * u, y, 22 * u, `hsl(${R(i, 1) * 360},70%,55%)`); text(g, names[i % 8], 94 * u, y - 15 * u, sans(24 * u), '#ddd'); text(g, msgs[Math.floor(R(i, 2) * 8)], 94 * u, y + 15 * u, sans(28 * u, 500), '#fff'); }
    g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const life = frac(R(i) + t * (.25 + R(i, 1) * .2)), x = W - 90 * u + Math.sin(life * 9 + i) * 30 * u, y = H - 60 * u - life * H * .4; g.globalAlpha = 1 - life; text(g, ['❤', '🔥', '👍'][i % 3], x, y, sans((34 + R(i, 2) * 26) * u), ['#ff4d6d', '#ffa12e', '#5cc8ff'][i % 3], 'center'); }
  });
  hud('sc_call', 'Video Call', 'Call screen with a small self view and buttons.', [S], (g, W, H, p, u, t, ctx, src) => {
    const w = W * .26, h = w * 1.35; g.save(); g.beginPath(); g.roundRect(W - w - 30 * u, 110 * u, w, h, 22 * u); g.clip(); g.translate(W - 30 * u, 110 * u); g.scale(-1, 1); g.drawImage(src, W * .2, 0, W * .6, H * .6, 0, 0, w, h); g.restore(); box(g, W - w - 30 * u, 110 * u, w, h, 22 * u, null, '#ffffffaa', 3 * u);
    text(g, 'Maya', W / 2, 60 * u, sans(40 * u, 700), '#fff', 'center'); text(g, clock(t).slice(3), W / 2, 104 * u, sans(28 * u, 500), '#eee', 'center');
    const y = H - 120 * u; ['#ffffff30', '#ffffff30', '#ff3b30', '#ffffff30'].forEach((c, i) => { const x = W / 2 + (i - 1.5) * 150 * u; disc(g, x, y, 56 * u, c); text(g, ['🎤', '📷', '✆', '↻'][i], x, y, sans(44 * u), '#fff', 'center', false); });
  });
  hud('sc_target', 'Target Lock', 'A tracking reticle that hunts and locks on.', [S, ['cx', 'Across', .5], ['cy', 'Down', .4], ['hue', 'Color', .0]], (g, W, H, p, u, t) => {
    const k = frac(t / 3), lock = Math.min(1, k * 1.8), s = (420 - 190 * lock) * u, x = W * p.cx + Math.sin(t * 7) * 60 * u * (1 - lock), y = H * p.cy + Math.cos(t * 5) * 45 * u * (1 - lock), c = `hsl(${p.hue * 360},100%,60%)`;
    corners(g, x - s / 2, y - s / 2, s, s, s * .22, c, 9 * u); line(g, [[x - s * .65, y], [x - s * .35, y]], c, 6 * u); line(g, [[x + s * .35, y], [x + s * .65, y]], c, 6 * u); line(g, [[x, y - s * .65], [x, y - s * .35]], c, 3 * u); line(g, [[x, y + s * .35], [x, y + s * .65]], c, 3 * u);
    if (lock < 1 || frac(t * 4) < .6) text(g, lock < 1 ? 'SEARCHING' : 'LOCKED', x, y + s / 2 + 40 * u, mono(34 * u), c, 'center'); line(g, [[0, y], [x - s * .8, y]], c, 1.5 * u); line(g, [[x + s * .8, y], [W, y]], c, 1.5 * u);
  });
  hud('sc_popups', 'Error Windows', 'Warning windows pile up across the screen.', [S, ['count', 'Windows', 7, 2, 18], ['speed', 'Speed', 1, .25, 3]], (g, W, H, p, u, t) => {
    const n = Math.round(p.count), step = Math.floor(t * 3 * p.speed) % (n + 3);
    for (let i = 0; i <= Math.min(step, n - 1); i++) { const w = 430 * u, h = 220 * u, x = R(i, 1) * Math.max(1, W - w), y = R(i, 2) * Math.max(1, H - h);
      box(g, x, y, w, h, 10 * u, '#e9e9ee', '#000', 2 * u); box(g, x, y, w, 46 * u, [10 * u, 10 * u, 0, 0], '#2233aa'); text(g, 'glitch.exe', x + 14 * u, y + 24 * u, sans(24 * u), '#fff', 'left', false); text(g, '✕', x + w - 24 * u, y + 24 * u, sans(26 * u), '#fff', 'center', false);
      disc(g, x + 56 * u, y + 106 * u, 30 * u, '#e0262f'); text(g, '!', x + 56 * u, y + 108 * u, sans(40 * u, 800), '#fff', 'center', false); text(g, ['Signal not found', 'Too much sauce', 'Beat overflow', 'Cannot stop'][i % 4], x + 104 * u, y + 106 * u, sans(28 * u, 500), '#111', 'left', false); box(g, x + w / 2 - 70 * u, y + 154 * u, 140 * u, 44 * u, 6 * u, '#d4d4dc', '#777', 2 * u); text(g, 'OK', x + w / 2, y + 177 * u, sans(26 * u), '#111', 'center', false); }
  });
  hud('sc_window', 'Desktop Window', 'Puts the video inside an app window on a colored desktop.', [['hue', 'Desktop color', .62], ['zoom', 'Window size', .84, .5, .96]], (g, W, H, p, u, t, ctx, src) => {
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, `hsl(${p.hue * 360},60%,35%)`); grd.addColorStop(1, `hsl(${p.hue * 360 + 70},65%,18%)`); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const w = W * p.zoom, h = H * p.zoom * .92, x = (W - w) / 2, y = (H - h) / 2 + Math.sin(t * 1.5) * 8 * u, bar = 56 * u;
    g.shadowColor = '#000a'; g.shadowBlur = 40 * u; box(g, x, y, w, h + bar, 18 * u, '#1d1d22'); g.shadowBlur = 0;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => disc(g, x + (34 + i * 34) * u, y + bar / 2, 11 * u, c)); text(g, 'my_video.mp4', x + w / 2, y + bar / 2, sans(24 * u), '#bbb', 'center', false);
    g.save(); g.beginPath(); g.roundRect(x + 4 * u, y + bar, w - 8 * u, h - 4 * u, [0, 0, 14 * u, 14 * u]); g.clip(); g.drawImage(src, x, y + bar, w, h); g.restore();
  });
  hud('sc_bounce', 'Bouncing Logo', 'The word bounces around like an old DVD player.', [S, ['speed', 'Speed', 1, .2, 3]], (g, W, H, p, u, t) => {
    const w = 320 * u, h = 130 * u, tri = (v, max) => { const m = v % (2 * max); return m < max ? m : 2 * max - m; }, vx = 260 * u * p.speed, vy = 190 * u * p.speed, rx = Math.max(1, W - w), ry = Math.max(1, H - h), x = tri(t * vx + rx * .3, rx), y = tri(t * vy + ry * .2, ry), hits = Math.floor((t * vx + rx * .3) / rx) + Math.floor((t * vy + ry * .2) / ry);
    const c = `hsl(${hits * 67 % 360},95%,62%)`; text(g, 'GLITCH', x + w / 2, y + h * .42, `400 ${84 * u}px "Rubik Glitch",Impact,sans-serif`, c, 'center'); g.fillStyle = c; g.beginPath(); g.ellipse(x + w / 2, y + h * .82, w * .4, h * .1, 0, 0, TAU); g.fill();
  });
  hud('sc_vcr', 'Tape Menu', 'Blue on-screen menu with PLAY and tape counter.', [S], (g, W, H, p, u, t) => {
    scan(g, W, H, u, .18); const f = `700 ${58 * u}px "VT323",Consolas,monospace`; text(g, 'PLAY ▶', 60 * u, 90 * u, f, '#fff'); text(g, 'SP  ' + clock(t + 754), 60 * u, H - 90 * u, f, '#fff'); text(g, 'CH 27', W - 60 * u, 90 * u, f, '#6f6', 'right');
    text(g, 'TRACKING', 60 * u, H - 190 * u, f, '#fff'); for (let i = 0; i < 18; i++) box(g, 60 * u + i * 26 * u, H - 154 * u, 16 * u, 30 * u, 0, i < 9 + Math.sin(t * 3) * 4 ? '#fff' : '#ffffff40');
  });
  hud('sc_ticker', 'News Ticker', 'A breaking news bar with scrolling headline.', [S, ['speed', 'Scroll speed', 1, .2, 3]], (g, W, H, p, u, t) => {
    const y = H - 210 * u; box(g, 0, y, W, 84 * u, 0, '#c4101c'); box(g, 30 * u, y - 52 * u, 290 * u, 52 * u, 0, '#fff'); text(g, 'BREAKING', 175 * u, y - 25 * u, sans(34 * u, 800), '#c4101c', 'center', false);
    box(g, 0, y + 84 * u, W, 56 * u, 0, '#111'); const msg = 'NEW MUSIC VIDEO OUT NOW     •     THE STREETS ARE TALKING     •     TURN IT UP     •     '; g.font = sans(36 * u, 700); const mw = g.measureText(msg).width, off = (t * 180 * p.speed * u) % mw;
    for (let x = -off; x < W; x += mw) text(g, msg, x, y + 43 * u, sans(36 * u, 700), '#fff', 'left', false); text(g, clock(t + 82940).slice(0, 5), W - 30 * u, y + 113 * u, sans(30 * u), '#fff', 'right', false);
  });
  hud('sc_player', 'Now Playing Card', 'A music player card with progress and bouncing bars.', [S, ['hue', 'Accent', .95]], (g, W, H, p, u, t, ctx, src) => {
    const w = Math.min(W - 60 * u, 820 * u), h = 230 * u, x = (W - w) / 2, y = H - h - 90 * u, c = `hsl(${p.hue * 360},90%,62%)`; box(g, x, y, w, h, 28 * u, 'rgba(14,14,18,.84)');
    g.save(); g.beginPath(); g.roundRect(x + 24 * u, y + 24 * u, 130 * u, 130 * u, 14 * u); g.clip(); g.drawImage(src, W * .2, H * .1, Math.min(W, H) * .6, Math.min(W, H) * .6, x + 24 * u, y + 24 * u, 130 * u, 130 * u); g.restore();
    text(g, 'Your Song Title', x + 178 * u, y + 62 * u, sans(38 * u, 700), '#fff', 'left', false); text(g, 'Artist Name', x + 178 * u, y + 112 * u, sans(28 * u, 500), '#a9a9b4', 'left', false);
    for (let i = 0; i < 5; i++) { const k = .25 + .75 * Math.abs(Math.sin(t * (5 + i) + i * 2)); box(g, x + w - (150 - i * 24) * u, y + 120 * u - 70 * k * u, 14 * u, 70 * k * u, 4 * u, c); }
    const prog = frac(t / 30 + .2); box(g, x + 24 * u, y + 184 * u, w - 48 * u, 8 * u, 4 * u, '#ffffff33'); box(g, x + 24 * u, y + 184 * u, (w - 48 * u) * prog, 8 * u, 4 * u, c); disc(g, x + 24 * u + (w - 48 * u) * prog, y + 188 * u, 14 * u, '#fff');
  });
  hud('sc_notify', 'Phone Notification', 'A message banner drops in from the top.', [S, ['speed', 'Repeat speed', 1, .25, 3]], (g, W, H, p, u, t) => {
    const k = frac(t * p.speed / 3), show = k < .12 ? 1 - Math.pow(1 - k / .12, 3) : k > .85 ? Math.max(0, 1 - (k - .85) / .12) : 1, w = Math.min(W - 40 * u, 900 * u), x = (W - w) / 2, y = -190 * u + show * 230 * u, n = Math.floor(t * p.speed / 3);
    box(g, x, y, w, 160 * u, 34 * u, 'rgba(245,245,248,.93)'); box(g, x + 28 * u, y + 34 * u, 92 * u, 92 * u, 22 * u, '#34c759'); text(g, '✉', x + 74 * u, y + 82 * u, sans(52 * u), '#fff', 'center', false);
    text(g, ['Mom', 'The group chat', 'Label A&R'][n % 3], x + 144 * u, y + 58 * u, sans(34 * u, 700), '#111', 'left', false); text(g, ['are you watching this??', '47 new messages', 'we need to talk'][n % 3], x + 144 * u, y + 106 * u, sans(32 * u, 400), '#333', 'left', false); text(g, 'now', x + w - 30 * u, y + 56 * u, sans(26 * u, 400), '#777', 'right', false);
  });
  hud('sc_health', 'Game Health Bars', 'Video game style health, score and lives.', [S], (g, W, H, p, u, t) => {
    const hp = .25 + .6 * Math.abs(Math.sin(t * .5)); box(g, 40 * u, 46 * u, 420 * u, 44 * u, 6 * u, '#000b', '#fff', 4 * u); box(g, 47 * u, 53 * u, 406 * u * hp, 30 * u, 3 * u, hp < .4 ? '#ff3b30' : '#35e06a'); box(g, 40 * u, 102 * u, 300 * u, 28 * u, 5 * u, '#000b', '#fff', 3 * u); box(g, 46 * u, 108 * u, 288 * u * frac(t * .25), 16 * u, 2 * u, '#3aa0ff');
    const f = `700 ${54 * u}px "VT323",Consolas,monospace`; text(g, 'SCORE ' + String(Math.floor(t * 1370) % 1000000).padStart(6, '0'), W - 40 * u, 68 * u, f, '#ffe14d', 'right'); text(g, '♥ ♥ ♥', 40 * u, H - 70 * u, sans(52 * u), '#ff3b5c'); text(g, 'STAGE 3', W - 40 * u, H - 70 * u, f, '#fff', 'right');
  });
  hud('sc_dialog', 'Game Dialogue', 'A retro text box that types out a line.', [S, ['speed', 'Typing speed', 1, .25, 3]], (g, W, H, p, u, t) => {
    const lines = ['You really pressed play...', 'Now the beat owns you.', 'Turn the volume up.'], k = t * p.speed / 2.6, msg = lines[Math.floor(k) % 3], shown = msg.slice(0, Math.floor(frac(k) * 1.7 * msg.length)), w = W - 80 * u, y = H - 340 * u;
    box(g, 40 * u, y, w, 250 * u, 12 * u, '#0a0a1c', '#fff', 8 * u); box(g, 56 * u, y + 16 * u, w - 32 * u, 218 * u, 6 * u, null, '#fff', 2 * u); const f = `${56 * u}px "VT323",Consolas,monospace`; text(g, shown, 90 * u, y + 90 * u, f, '#fff', 'left', false); if (frac(t * 2) < .55) text(g, '▼', W - 100 * u, y + 195 * u, sans(36 * u), '#fff', 'center', false);
  });
  hud('sc_grid4', 'Four Cameras', 'Splits the screen into a security monitor wall.', [S, ['zoom', 'Variation', 1.5, 1, 3]], (g, W, H, p, u, t, ctx, src) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = (i % 2) * W / 2, y = Math.floor(i / 2) * H / 2, z = i ? 1 + (p.zoom - 1) * R(i, 3) : 1, sw = W / z, sh = H / z; g.save(); g.filter = i ? 'grayscale(1) contrast(1.2)' : 'none'; g.drawImage(src, (W - sw) * R(i, 1), (H - sh) * R(i, 2), sw, sh, x + 3 * u, y + 3 * u, W / 2 - 6 * u, H / 2 - 6 * u); g.restore(); text(g, 'CAM 0' + (i + 1), x + 24 * u, y + 42 * u, mono(28 * u), '#fff'); }
  });
  hud('sc_loading', 'Buffering', 'A spinning wheel and a loading bar over the picture.', [S, ['speed', 'Speed', 1, .25, 3], ['dim', 'Darken', .4]], (g, W, H, p, u, t) => {
    tint(g, W, H, `rgba(0,0,0,${p.dim})`, 'source-over'); const x = W / 2, y = H / 2; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, k = frac(i / 12 - Math.floor(t * 12 * p.speed) / 12); line(g, [[x + Math.cos(a) * 50 * u, y + Math.sin(a) * 50 * u], [x + Math.cos(a) * 92 * u, y + Math.sin(a) * 92 * u]], `rgba(255,255,255,${.15 + k * .85})`, 13 * u); }
    const pct = Math.min(100, Math.floor(frac(t * p.speed / 4) * 112)); text(g, 'LOADING ' + pct + '%', x, y + 170 * u, mono(38 * u), '#fff', 'center'); box(g, x - 220 * u, y + 215 * u, 440 * u, 18 * u, 9 * u, '#ffffff33'); box(g, x - 220 * u, y + 215 * u, 440 * u * pct / 100, 18 * u, 9 * u, '#fff');
  });
  hud('sc_shutter', 'Photo Burst', 'Camera flashes and snapshot frames on the beat.', [S, ['amount', 'Flash', .7]], (g, W, H, p, u, t, ctx, src) => {
    const age = beatOf(ctx), n = Math.floor((t - age) * 8), a = (R(n) - .5) * .25, w = W * .6, h = H * .6;
    g.save(); g.translate(W / 2 + (R(n, 1) - .5) * W * .2, H / 2 + (R(n, 2) - .5) * H * .2); g.rotate(a); const s = 1 + Math.max(0, .12 - age) * 1.6; g.scale(s, s); g.shadowColor = '#000a'; g.shadowBlur = 30 * u; g.fillStyle = '#fff'; g.fillRect(-w / 2 - 16 * u, -h / 2 - 16 * u, w + 32 * u, h + 90 * u); g.shadowBlur = 0; g.drawImage(src, -w / 2, -h / 2, w, h); g.restore();
    g.fillStyle = `rgba(255,255,255,${Math.exp(-age * 16) * p.amount})`; g.fillRect(0, 0, W, H);
  });

  C = 'Stickers';
  const sketch = (g, pts, color, lw, t, seed) => { const j = Math.floor(t * 8); g.lineCap = g.lineJoin = 'round'; line(g, pts.map(([x, y], i) => [x + (R(i + seed + j * 31) - .5) * lw * 1.6, y + (R(i + seed + j * 57, 1) - .5) * lw * 1.6]), color, lw); };
  hud('st_scribble', 'Scribble Circle', 'A hand-drawn circle wobbles around the subject.', [S, ['cx', 'Across', .5], ['cy', 'Down', .38], ['hue', 'Color', .14]], (g, W, H, p, u, t) => {
    const c = `hsl(${p.hue * 360},95%,62%)`, k = Math.min(1, frac(t / 2.5) * 2.2), n = Math.max(2, Math.floor(90 * k)), pts = []; for (let i = 0; i < n; i++) { const a = i / 40 * TAU - 1.4; pts.push([W * p.cx + Math.cos(a) * (240 + 12 * Math.sin(i * .7)) * u, H * p.cy + Math.sin(a) * (290 + 16 * Math.cos(i * .4)) * u]); } sketch(g, pts, c, 10 * u, t, 3);
  });
  hud('st_doodles', 'Doodle Stars', 'Hand-drawn stars, hearts and swirls that jitter.', [S, ['count', 'Doodles', 14, 4, 40]], (g, W, H, p, u, t) => {
    for (let i = 0; i < p.count; i++) { const side = R(i, 1) < .5, x = (side ? R(i, 2) * .24 : .76 + R(i, 2) * .24) * W, y = R(i, 3) * H, r = (24 + R(i, 4) * 40) * u, c = ['#fff', '#ffe14d', '#ff6ec7', '#6ee7ff'][i % 4], kind = i % 3, pts = [];
      if (kind === 0) for (let k = 0; k <= 10; k++) { const a = k / 10 * TAU - Math.PI / 2, q = k % 2 ? r * .42 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
      else if (kind === 1) for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU; pts.push([x + 16 * Math.pow(Math.sin(a), 3) * r / 16, y - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * r / 16]); }
      else for (let k = 0; k <= 30; k++) { const a = k * .45; pts.push([x + Math.cos(a) * r * k / 30, y + Math.sin(a) * r * k / 30]); }
      sketch(g, pts, c, 6 * u, t, i * 7); }
  });
  hud('st_arrows', 'Pointing Arrows', 'Marker arrows bounce and point at the middle.', [S, ['count', 'Arrows', 4, 1, 8], ['hue', 'Color', .0]], (g, W, H, p, u, t) => {
    const c = `hsl(${p.hue * 360},95%,60%)`; for (let i = 0; i < p.count; i++) { const a = i / Math.round(p.count) * TAU - 2.3, b = 1 + Math.sin(t * 7 + i) * .07, r0 = Math.min(W, H) * .47 * b, r1 = Math.min(W, H) * .3 * b, x0 = W / 2 + Math.cos(a) * r0, y0 = H * .42 + Math.sin(a) * r0 * 1.3, x1 = W / 2 + Math.cos(a) * r1, y1 = H * .42 + Math.sin(a) * r1 * 1.3, d = Math.atan2(y1 - y0, x1 - x0);
      sketch(g, [[x0, y0], [(x0 + x1) / 2 + 20 * u, (y0 + y1) / 2 - 10 * u], [x1, y1]], c, 14 * u, t, i); sketch(g, [[x1 - Math.cos(d - .6) * 54 * u, y1 - Math.sin(d - .6) * 54 * u], [x1, y1], [x1 - Math.cos(d + .6) * 54 * u, y1 - Math.sin(d + .6) * 54 * u]], c, 14 * u, t, i + 40); }
  });
  hud('st_tape', 'Tape Corners', 'Strips of masking tape hold the video down.', [S], (g, W, H, p, u) => {
    for (const [x, y, a, i] of [[70, 60, -.75, 0], [W / u - 70, 60, .75, 1], [70, H / u - 60, .75, 2], [W / u - 70, H / u - 60, -.75, 3]]) { g.save(); g.translate(x * u, y * u); g.rotate(a + (R(i) - .5) * .2); g.fillStyle = 'rgba(232,214,160,.86)'; g.beginPath(); const w = 250 * u, h = 76 * u; g.moveTo(-w / 2, -h / 2); for (let k = 0; k <= 6; k++) g.lineTo(-w / 2 + (k % 2) * 12 * u, -h / 2 + k * h / 6); g.lineTo(w / 2, h / 2); for (let k = 6; k >= 0; k--) g.lineTo(w / 2 - (k % 2) * 12 * u, -h / 2 + k * h / 6); g.fill(); g.fillStyle = 'rgba(120,95,40,.14)'; for (let k = 0; k < 14; k++) g.fillRect(-w / 2 + R(i + k) * w, -h / 2, 3 * u, h); g.restore(); }
  });
  hud('st_sticker', 'Sticker Pack', 'Big die-cut stickers pop onto the video.', [S, ['count', 'Stickers', 6, 2, 12]], (g, W, H, p, u, t, ctx) => {
    const age = beatOf(ctx); for (let i = 0; i < p.count; i++) { const side = i % 2, x = (side ? .82 : .18) * W + (R(i, 1) - .5) * W * .16, y = (.1 + Math.floor(i / 2) / Math.ceil(p.count / 2) * .8 + R(i, 2) * .08) * H, r = 78 * u * (1 + Math.exp(-age * 9) * .18), kind = (i + Math.floor(R(i, 3) * 2)) % 4;
      g.save(); g.translate(x, y); g.rotate((R(i, 4) - .5) * .6 + Math.sin(t * 2 + i) * .08); g.lineJoin = 'round'; const shape = () => { g.beginPath(); if (kind === 0) { g.arc(0, 0, r, 0, TAU); } else if (kind === 1) { [[-.2, -1], [.75, -1], [.15, -.15], [.7, -.15], [-.45, 1], [-.05, .12], [-.65, .12]].forEach(([a, b], k) => k ? g.lineTo(a * r, b * r) : g.moveTo(a * r, b * r)); g.closePath(); } else if (kind === 2) { for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, q = k % 2 ? r * .68 : r * 1.08; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); } else { g.roundRect(-r, -r * .55, r * 2, r * 1.1, r * .5); } };
      shape(); g.lineWidth = 22 * u; g.strokeStyle = '#fff'; g.shadowColor = '#0009'; g.shadowBlur = 16 * u; g.stroke(); g.shadowBlur = 0; g.fillStyle = ['#ffd21f', '#ff3b6b', '#35d07f', '#4d8dff'][kind]; g.fill();
      if (kind === 0) { disc(g, -r * .32, -r * .2, r * .13, '#111'); disc(g, r * .32, -r * .2, r * .13, '#111'); g.strokeStyle = '#111'; g.lineWidth = r * .13; g.lineCap = 'round'; g.beginPath(); g.arc(0, r * .08, r * .5, .25, Math.PI - .25); g.stroke(); }
      if (kind === 2) text(g, 'NEW', 0, 0, sans(r * .46, 900), '#fff', 'center', false); if (kind === 3) text(g, 'WOW', 0, 0, sans(r * .62, 900), '#fff', 'center', false); g.restore(); }
  });
  hud('st_halo', 'Halo', 'A glowing gold ring floats above the head.', [S, ['cx', 'Across', .5], ['cy', 'Down', .2]], (g, W, H, p, u, t) => {
    const x = W * p.cx, y = H * p.cy + Math.sin(t * 2) * 14 * u; g.globalCompositeOperation = 'lighter'; for (const [lw, a] of [[46, .12], [26, .22], [12, .85], [4, 1]]) { g.strokeStyle = lw < 6 ? `rgba(255,255,230,${a})` : `rgba(255,190,40,${a})`; g.lineWidth = lw * u; g.beginPath(); g.ellipse(x, y, 190 * u, 52 * u, Math.sin(t) * .05, 0, TAU); g.stroke(); }
  });
  hud('st_crown', 'Crown', 'A gold crown sits above the head.', [S, ['cx', 'Across', .5], ['cy', 'Down', .2]], (g, W, H, p, u, t) => {
    g.translate(W * p.cx, H * p.cy + Math.sin(t * 2.5) * 10 * u); g.rotate(Math.sin(t * 1.3) * .06); const w = 300 * u, h = 170 * u, gold = g.createLinearGradient(0, -h / 2, 0, h / 2); gold.addColorStop(0, '#fff2a8'); gold.addColorStop(.5, '#ffc21f'); gold.addColorStop(1, '#b97a00');
    g.beginPath(); [[-.5, .5], [-.55, -.35], [-.27, 0], [0, -.55], [.27, 0], [.55, -.35], [.5, .5]].forEach(([a, b], i) => i ? g.lineTo(a * w, b * h) : g.moveTo(a * w, b * h)); g.closePath(); g.shadowColor = '#ffb300'; g.shadowBlur = 34 * u; g.fillStyle = gold; g.fill(); g.shadowBlur = 0; g.strokeStyle = '#5c3b00'; g.lineWidth = 6 * u; g.stroke();
    [[-.55, -.35], [0, -.55], [.55, -.35]].forEach(([a, b]) => disc(g, a * w, b * h, 17 * u, '#fff0a0')); [['#e8132f', -.25], ['#1f6bff', 0], ['#16b04a', .25]].forEach(([c, a]) => disc(g, a * w, h * .28, 18 * u, c));
  });
  hud('st_lasereyes', 'Laser Eyes', 'Red beams shoot from two points. Line them up with the eyes.', [S, ['cx', 'Across', .5], ['cy', 'Down', .4], ['width', 'Eye distance', .14, .03, .5], ['hue', 'Color', 0]], (g, W, H, p, u, t, ctx) => {
    const k = .75 + .25 * Math.sin(t * 40) + Math.exp(-beatOf(ctx) * 8) * .5, h = p.hue * 360; g.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) { const x = W * p.cx + s * W * p.width / 2, y = H * p.cy, ex = x + s * W * .9, ey = y + H * (.2 + Math.sin(t * 3) * .1); for (const [lw, a, l] of [[70, .14, 50], [34, .35, 52], [13, .9, 65], [5, 1, 92]]) line(g, [[x, y], [ex, ey]], `hsla(${h},100%,${l}%,${a})`, lw * u * k);
      const r = 90 * u * k, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, `hsla(${h},100%,60%,.9)`); gr.addColorStop(1, `hsla(${h},100%,50%,0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  const bolt = (g, x0, y0, x1, y1, seed, spread) => { const pts = [[x0, y0]]; for (let i = 1; i < 12; i++) { const k = i / 12; pts.push([x0 + (x1 - x0) * k + (R(seed + i) - .5) * spread, y0 + (y1 - y0) * k + (R(seed + i, 1) - .5) * spread]); } pts.push([x1, y1]); return pts; };
  hud('st_aura', 'Electric Aura', 'Crackling energy around the subject.', [S, ['cx', 'Across', .5], ['cy', 'Down', .5], ['hue', 'Color', .6], ['count', 'Bolts', 9, 3, 20]], (g, W, H, p, u, t) => {
    const j = Math.floor(t * 18), h = p.hue * 360, rx = Math.min(W, H) * .33, ry = H * .34; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (let i = 0; i < p.count; i++) { const a = R(i + j * 13) * TAU, b = a + .3 + R(i + j * 7, 1) * .6, pts = bolt(g, W * p.cx + Math.cos(a) * rx, H * p.cy + Math.sin(a) * ry, W * p.cx + Math.cos(b) * rx * 1.15, H * p.cy + Math.sin(b) * ry * 1.1, i * 100 + j, 90 * u); line(g, pts, `hsla(${h},100%,60%,.3)`, 18 * u); line(g, pts, `hsla(${h},100%,88%,.95)`, 3.5 * u); }
  });
  hud('st_checker', 'Race Flag Edges', 'Moving checkered strips at the top and bottom.', [S, ['speed', 'Speed', 1, 0, 4]], (g, W, H, p, u, t) => {
    const s = 56 * u, off = (t * p.speed * 140 * u) % (s * 2); for (let row = 0; row < 2; row++) for (let i = -2; i * s < W + s * 2; i++) { g.fillStyle = (i + row) % 2 ? '#fff' : '#000'; g.fillRect(i * s + off, row * s, s + 1, s + 1); g.fillRect(i * s - off, H - (2 - row) * s, s + 1, s + 1); }
  });
  hud('st_caution', 'Caution Tape', 'Yellow warning tape slides across the picture.', [S, ['speed', 'Speed', 1, 0, 4], ['angle', 'Tilt', .025, -.1, .1]], (g, W, H, p, u, t) => {
    [[.13, p.angle, 1], [.86, -p.angle, -1]].forEach(([y, a, dir]) => { g.save(); g.translate(W / 2, H * y); g.rotate(a * TAU); const w = Math.hypot(W, H) * 1.2, h = 92 * u; g.shadowColor = '#000a'; g.shadowBlur = 18 * u; g.fillStyle = '#ffd400'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowBlur = 0; const msg = 'CAUTION  ///  DO NOT CROSS  ///  '; g.font = sans(46 * u, 900); const mw = g.measureText(msg).width, off = (t * p.speed * 130 * u * dir % mw + mw) % mw; for (let x = -w / 2 - mw + off; x < w / 2; x += mw) text(g, msg, x, 2 * u, sans(46 * u, 900), '#111', 'left', false); g.restore(); });
  });
  hud('st_barcode', 'Label Stickers', 'Barcode and warning labels in the corners.', [S], (g, W, H, p, u, t) => {
    const bx = 36 * u, by = H - 210 * u; box(g, bx, by, 340 * u, 170 * u, 8 * u, '#fff'); let x = bx + 20 * u; for (let i = 0; x < bx + 320 * u; i++) { const w = (2 + Math.floor(R(i) * 4) * 2) * u; if (i % 2 === 0) { g.fillStyle = '#000'; g.fillRect(x, by + 18 * u, w, 104 * u); } x += w; } text(g, '8 27102 026012 7', bx + 170 * u, by + 146 * u, mono(26 * u), '#000', 'center', false);
    box(g, W - 320 * u, 40 * u, 280 * u, 200 * u, 6 * u, '#fff'); text(g, 'PARENTAL', W - 180 * u, 78 * u, sans(38 * u, 900), '#000', 'center', false); box(g, W - 306 * u, 106 * u, 252 * u, 76 * u, 0, '#000'); text(g, 'ADVISORY', W - 180 * u, 146 * u, sans(48 * u, 900), '#fff', 'center', false); text(g, 'LOUD CONTENT', W - 180 * u, 213 * u, sans(30 * u, 900), '#000', 'center', false);
  });
  hud('st_splatter', 'Paint Splatter', 'Splashes of paint burst onto the frame on the beat.', [S, ['count', 'Splashes', 5, 1, 12], ['hue', 'Color', .93]], (g, W, H, p, u, t, ctx) => {
    const age = beatOf(ctx), n = Math.floor((t - age) * 6); for (let i = 0; i < p.count; i++) { const s = n * 31 + i * 7, side = i % 2, x = (side ? .55 + R(s, 1) * .45 : R(s, 1) * .45) * W, y = R(s, 2) * H, r = (60 + R(s, 3) * 100) * u * Math.min(1, .5 + age * 6), c = `hsl(${p.hue * 360 + (i % 3) * 50},92%,58%)`; g.globalAlpha = .92;
      g.fillStyle = c; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * TAU, q = r * (.62 + R(s + k) * .55); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); for (let k = 0; k < 22; k++) { const a = R(s + k, 4) * TAU, d = r * (1.15 + R(s + k, 5) * 1.3); disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d, r * .09 * R(s + k, 6) + 3 * u, c); } if (R(s, 8) > .4) box(g, x - 7 * u, y, 14 * u, r * 2 * Math.min(1, age * 4), 7 * u, c); }
  });
  hud('st_soundrings', 'Sound Rings', 'A round music visualizer in the middle.', [S, ['cx', 'Across', .5], ['cy', 'Down', .5], ['hue', 'Color', .55]], (g, W, H, p, u, t, ctx) => {
    const x = W * p.cx, y = H * p.cy, hit = Math.exp(-beatOf(ctx) * 7), r = 250 * u * (1 + hit * .12); g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU - Math.PI / 2, m = Math.min(i, 90 - i), k = (.15 + Math.abs(Math.sin(t * 6 + m * .7) * Math.sin(t * 2.3 + m * .31))) * (.5 + hit) * 110 * u; line(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r + k), y + Math.sin(a) * (r + k)]], `hsl(${p.hue * 360 + m * 2},95%,65%)`, 9 * u); }
    g.strokeStyle = '#fff'; g.lineWidth = 4 * u; g.beginPath(); g.arc(x, y, r - 14 * u, 0, TAU); g.stroke();
  });
  hud('st_waveline', 'Sound Wave Line', 'A dancing waveform across the lower third.', [S, ['cy', 'Down', .74], ['hue', 'Color', .48]], (g, W, H, p, u, t, ctx) => {
    const hit = Math.exp(-beatOf(ctx) * 6); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const pts = []; for (let x = 0; x <= W; x += 8 * u) { const e = Math.sin(x / W * Math.PI), v = Math.sin(x / (38 + k * 17) / u + t * (9 - k * 2)) * Math.sin(x / 130 / u - t * 3 + k); pts.push([x, H * p.cy + v * e * (50 + 130 * hit) * u * (1 - k * .22)]); } line(g, pts, `hsla(${p.hue * 360 + k * 55},100%,62%,${.9 - k * .2})`, (7 - k * 2) * u); }
  });

  C = 'Weather';
  hud('w_storm', 'Night Storm', 'Dark sky, heavy rain and sudden lightning.', [S, ['dim', 'Darkness', .55], ['count', 'Rain', 260, 50, 600]], (g, W, H, p, u, t, ctx) => {
    tint(g, W, H, `rgb(${Math.round(255 - p.dim * 210)},${Math.round(255 - p.dim * 195)},${Math.round(255 - p.dim * 150)})`); const k = Math.floor(t * 1.7), flash = R(k) > .55 ? Math.exp(-frac(t * 1.7) * 9) : 0;
    if (flash > .05) { g.fillStyle = `rgba(200,215,255,${flash * .65})`; g.fillRect(0, 0, W, H); const pts = bolt(g, R(k, 1) * W, 0, R(k, 2) * W, H * .55, k * 50, 140 * u); line(g, pts, `rgba(190,200,255,${flash})`, 14 * u); line(g, pts, `rgba(255,255,255,${flash})`, 4 * u); }
    const n = ctx.thumb ? Math.min(p.count, 120) : p.count; for (let i = 0; i < n; i++) { const z = .4 + R(i, 1) * .6, y = frac(R(i, 2) + t * 1.5 * z) * H * 1.2 - H * .1, x = frac(R(i) - y / H * .18) * W * 1.2 - W * .1; line(g, [[x, y], [x - 24 * z * u, y + 120 * z * u]], `rgba(190,210,255,${.2 + z * .35})`, 2.6 * z * u); }
  });
  hud('w_blizzard', 'Blizzard', 'Snow driven sideways by a strong wind.', [S, ['count', 'Snow', 340, 60, 700], ['speed', 'Wind', 1, .2, 3]], (g, W, H, p, u, t, ctx) => {
    g.fillStyle = 'rgba(205,220,240,.22)'; g.fillRect(0, 0, W, H); const n = ctx.thumb ? Math.min(p.count, 130) : p.count; for (let i = 0; i < n; i++) { const z = R(i, 1), x = frac(R(i) + t * p.speed * (.35 + z * .5)) * W * 1.15 - W * .07, y = frac(R(i, 2) + t * p.speed * .12 + Math.sin(t * 3 + i) * .01) * H; line(g, [[x, y], [x + (8 + z * z * 44) * u, y + (3 + z * 9) * u]], `rgba(255,255,255,${.35 + z * .6})`, (2 + z * z * 8) * u); }
  });
  hud('w_sandstorm', 'Sandstorm', 'Orange dust clouds streak across the frame.', [S, ['amount', 'Thickness', .65], ['speed', 'Wind', 1, .2, 3]], (g, W, H, p, u, t) => {
    tint(g, W, H, `rgba(214,128,50,${p.amount * .55})`, 'source-over'); for (let i = 0; i < 16; i++) { const x = frac(R(i) + t * p.speed * (.12 + R(i, 1) * .2)) * (W * 1.6) - W * .3, y = R(i, 2) * H, r = (140 + R(i, 3) * 260) * u, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(235,170,90,${p.amount * .5})`); gr.addColorStop(1, 'rgba(235,170,90,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 200; i++) { const x = frac(R(i, 4) + t * p.speed * (.8 + R(i, 5))) * W, y = R(i, 6) * H; line(g, [[x, y], [x + 34 * u, y + 4 * u]], 'rgba(255,220,160,.5)', 2 * u); }
  });
  hud('w_aurora', 'Aurora', 'Green and violet northern lights across the top.', [S, ['amount', 'Brightness', .8], ['speed', 'Speed', 1, 0, 3]], (g, W, H, p, u, t) => {
    g.globalCompositeOperation = 'screen'; const n = 60; for (let band = 0; band < 3; band++) for (let i = 0; i < n; i++) { const x = i / n * W, ph = i * .16 + band * 2.1 + t * p.speed * (.5 + band * .2), y = H * (.08 + band * .07) + Math.sin(ph) * H * .06 + Math.sin(ph * 2.3) * H * .025, h = H * (.18 + .12 * Math.abs(Math.sin(ph * 1.7))), hue = [130, 170, 280][band]; const gr = g.createLinearGradient(0, y - h * .3, 0, y + h); gr.addColorStop(0, `hsla(${hue},95%,60%,0)`); gr.addColorStop(.3, `hsla(${hue},95%,60%,${p.amount * .34})`); gr.addColorStop(1, `hsla(${hue},95%,55%,0)`); g.fillStyle = gr; g.fillRect(x, y - h * .3, W / n + 1, h * 1.3); }
  });
  hud('w_rainbow', 'Rainbow', 'A soft rainbow arcs over the scene.', [S, ['amount', 'Brightness', .6], ['cy', 'Height', .55], ['width', 'Band width', .09, .03, .2]], (g, W, H, p, u, t) => {
    g.globalCompositeOperation = 'screen'; const R0 = Math.max(W, H) * .5, lw = R0 * p.width / 6, breathe = 1 + Math.sin(t) * .015; for (let i = 0; i < 7; i++) { g.strokeStyle = `hsla(${i * 44},100%,58%,${p.amount})`; g.lineWidth = lw * 1.15; g.beginPath(); g.arc(W * .5, H * p.cy, (R0 - i * lw) * breathe, Math.PI, TAU); g.stroke(); }
  });
  hud('w_meteors', 'Meteor Shower', 'Shooting stars streak down the sky.', [S, ['count', 'Meteors', 16, 3, 50], ['speed', 'Speed', 1, .2, 3], ['dim', 'Night tint', .35]], (g, W, H, p, u, t) => {
    tint(g, W, H, `rgba(8,10,50,${p.dim})`, 'source-over'); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < p.count; i++) { const k = frac(R(i, 1) + t * p.speed * (.35 + R(i, 2) * .4)), x = (R(i) * 1.4) * W - k * W * .55, y = R(i, 3) * H * .5 - H * .1 + k * H * .55, len = (130 + R(i, 4) * 200) * u, gr = g.createLinearGradient(x, y, x + len * .75, y - len * .65); gr.addColorStop(0, `rgba(255,255,255,${1 - k})`); gr.addColorStop(1, 'rgba(120,170,255,0)'); line(g, [[x, y], [x + len * .75, y - len * .65]], gr, 5 * u); disc(g, x, y, 5 * u * (1 - k), '#fff'); }
  });
  hud('w_clouds', 'Passing Clouds', 'Soft white clouds drift across.', [S, ['amount', 'Thickness', .55], ['speed', 'Speed', 1, 0, 4], ['cy', 'Height', .22]], (g, W, H, p, u, t) => {
    for (let c = 0; c < 7; c++) { const x = frac(R(c) + t * p.speed * (.02 + R(c, 1) * .03)) * (W + 800 * u) - 400 * u, y = H * p.cy + (R(c, 2) - .5) * H * .3; for (let i = 0; i < 9; i++) { const px = x + (R(c * 20 + i) - .5) * 360 * u, py = y + (R(c * 20 + i, 1) - .5) * 90 * u, r = (60 + R(c * 20 + i, 2) * 100) * u, gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(255,255,255,${p.amount * .6})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2); } }
  });
  hud('w_moon', 'Moonlight', 'A glowing moon and blue night light.', [S, ['cx', 'Across', .8], ['cy', 'Down', .14], ['dim', 'Night tint', .55]], (g, W, H, p, u, t) => {
    tint(g, W, H, `rgb(${Math.round(255 - p.dim * 200)},${Math.round(255 - p.dim * 170)},${Math.round(255 - p.dim * 70)})`); const x = W * p.cx, y = H * p.cy, r = 100 * u, gl = g.createRadialGradient(x, y, r * .6, x, y, r * 4.5); gl.addColorStop(0, 'rgba(210,225,255,.6)'); gl.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = gl; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
    disc(g, x, y, r, '#f4f2e6'); for (let i = 0; i < 9; i++) disc(g, x + (R(i) - .5) * r * 1.3, y + (R(i, 1) - .5) * r * 1.3, r * (.05 + R(i, 2) * .14), 'rgba(150,150,140,.35)');
    for (let i = 0; i < 40; i++) disc(g, R(i, 3) * W, R(i, 4) * H * .45, (1 + R(i, 5) * 2.5) * u, `rgba(255,255,255,${.3 + .7 * Math.abs(Math.sin(t * 2 + i))})`);
  });
  hud('w_sunrays', 'Warm Sun', 'Slow turning sun rays from a corner.', [S, ['amount', 'Brightness', .7], ['cx', 'Across', .85], ['cy', 'Down', .08]], (g, W, H, p, u, t) => {
    const x = W * p.cx, y = H * p.cy, len = Math.hypot(W, H); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .12, w = .05 + R(i) * .09, gr = g.createRadialGradient(x, y, 0, x, y, len); gr.addColorStop(0, `rgba(255,210,120,${p.amount * .65})`); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, a, a + w * 2); g.fill(); }
    const c = g.createRadialGradient(x, y, 0, x, y, 260 * u); c.addColorStop(0, `rgba(255,250,220,${p.amount})`); c.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = c; g.fillRect(0, 0, W, H);
  });
  hud('w_snowglobe', 'Snow Globe', 'Swirling snow inside a glass ball.', [S, ['count', 'Snow', 180, 40, 400]], (g, W, H, p, u, t) => {
    const x = W / 2, y = H * .45, r = Math.min(W, H) * .47; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.arc(x, y, r, 0, TAU); g.fillStyle = 'rgba(6,8,20,.88)'; g.fill('evenodd'); g.restore();
    for (let i = 0; i < p.count; i++) { const a = R(i) * TAU + t * (.4 + R(i, 1) * .5), d = Math.sqrt(R(i, 2)) * r * .94, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .9 + Math.sin(t * 2 + i) * 12 * u; disc(g, px, py, (2 + R(i, 3) * 6) * u, '#fffd'); }
    g.lineWidth = 12 * u; g.strokeStyle = 'rgba(200,225,255,.6)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineWidth = 20 * u; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * .86, 3.6, 4.4); g.stroke(); box(g, x - r * .72, y + r * .93, r * 1.44, r * .26, 14 * u, '#6b3f1d', '#2a1608', 5 * u);
  });
})();

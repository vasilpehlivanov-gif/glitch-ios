'use strict';
/* The 15 LAB effects, each matched by eye to the plugin demo the project owner shared.
   They are original code: nothing is taken from that plugin. */
const LAB = 'LAB 15';
/* shared dot-matrix screen: color ramp, soft glow from the blurred picture, optional sparkles */
const dotLook = (c0, c1, c2, c3, extra = '') => `
  vec2 dc=dotCell(uv,size,.0,.92,.2,.58); float local=lum(blur3(uv,16.*unit)); float l=clamp(pow(dc.y,.68)+(lum(T(uv))-local)*.7,0.,1.); vec3 c=ramp4(l,${c0},${c1},${c2},${c3});
  vec3 under=ramp4(pow(lum(T(uv)),.68),${c0},${c1},${c2},${c3});
  vec3 col=mix(under*.3,c*1.2,dc.x);
  float g=smoothstep(.25,1.,lum(disc(uv,22.))); col=screen(col,${c2}*g*g*glow*.75);
  ${extra}
  col=screen(col,vec3(sparkles(uv,30.,sparkle*.35,.55)));
  o=vec4(col,src.a);`;

fx('lab_nightvision', 'Night Vision', LAB, 'Bright green night-camera picture.',
  [['gain', 'Brightness', 1.55, .6, 3], ['noise', 'Grain', .1, 0, .5], ['scan', 'Scanlines', .35, 0, 1]],
  `float l=lum(src.rgb)*gain; l+=(hash(floor(uv*res/unit/1.5)+fract(time*31.))-.5)*noise; l=clamp(l,0.,1.3);
   vec3 c=ramp3(pow(l,.85),vec3(.015,.09,.02),vec3(.2,.66,.16),vec3(.82,1.,.74)); c*=1.-scan*.22*step(.5,fract(uv.y*res.y/(4.*unit)));
   c=screen(c,vec3(.05,.3,.04)*lum(disc(uv,18.))); c*=1.-.55*dot(uv-.5,uv-.5); o=vec4(c,src.a);`);

fx2d('lab_blobtrack', 'Blob Track', LAB, 'Red tracking boxes lock onto the busiest parts of the picture, with zoomed crops and link lines.',
  [['count', 'Boxes', 11, 3, 24], ['size', 'Box size', 1, .4, 2.2], ['zoomc', 'Zoomed crops', .45, 0, 1], ['lines', 'Link lines', 1, 0, 1], ['jitter', 'Jitter', .25, 0, 1]],
  (g, W, H, p, ctx, src) => {
    const blobs = Track.blobs(src, Math.round(p.count)), u = Math.min(W, H) / 1080, t = Math.floor(ctx.time * 8);
    const boxes = blobs.map((b, i) => {
      const r = k => Track.rand(b.id * 7 + k), j = p.jitter * 14 * u;
      const s = (70 + r(1) * r(2) * 260) * u * p.size * (ctx.thumb ? 2.4 : 1);
      return { x: b.x * W + (Track.rand(b.id + t * 3.7) - .5) * j, y: b.y * H + (Track.rand(b.id * 2 + t * 5.1) - .5) * j, w: s, h: s * (.7 + r(3) * .6), crop: r(4) < p.zoomc, inv: r(5), score: b.score, i };
    });
    g.lineWidth = Math.max(1.25, 2.4 * u); g.strokeStyle = '#e8234a';
    if (p.lines > .01) {
      g.globalAlpha = p.lines * .8; g.beginPath();
      const byX = [...boxes].sort((a, b) => a.x - b.x);
      byX.forEach((b, i) => { if (i) { g.moveTo(byX[i - 1].x, byX[i - 1].y); g.lineTo(b.x, b.y); } if (i % 3 === 0 && byX[i + 3]) { g.moveTo(b.x, b.y); g.lineTo(byX[i + 3].x, byX[i + 3].y); } });
      g.stroke(); g.globalAlpha = 1;
    }
    for (const b of boxes) {
      const x = b.x - b.w / 2, y = b.y - b.h / 2;
      if (b.crop) {
        g.drawImage(src, b.x - b.w * .2, b.y - b.h * .2, b.w * .4, b.h * .4, x, y, b.w, b.h);
        g.globalCompositeOperation = b.inv > .6 ? 'difference' : 'screen'; g.fillStyle = b.inv > .6 ? '#e9fffb' : 'rgba(40,200,190,.45)'; g.fillRect(x, y, b.w, b.h);
        g.globalCompositeOperation = 'source-over';
      }
      g.strokeRect(x, y, b.w, b.h);
      g.fillStyle = '#ff3b60'; g.font = `bold ${Math.max(7, 13 * u * (ctx.thumb ? 2 : 1))}px monospace`; g.textBaseline = 'bottom';
      g.fillText((b.score * 1.9).toFixed(3) + (b.i % 3 === 0 ? ' BX' : ''), x, y - 2 * u);
    }
  });

fx('lab_heat', 'Heat Map', LAB, 'Thermal colors built out of tiny glowing dots: purple, magenta, orange and yellow.',
  [['size', 'Dot spacing', 9, 4, 24], ['glow', 'Glow', .8, 0, 2], ['shift', 'Heat shift', 0, -.4, .4], ['sparkle', 'Sparkle', .12, 0, 1]],
  `vec2 dc=dotCell(uv,size,.0,.95,.3,.56); float l=clamp(pow(dc.y,.74)+(lum(T(uv))-lum(blur3(uv,16.*unit)))*.6+shift,0.,1.);
   vec3 c=l<.25?mix(vec3(.03,0.,.09),vec3(.3,0.,.45),l*4.):l<.5?mix(vec3(.3,0.,.45),vec3(.85,.05,.35),(l-.25)*4.):l<.75?mix(vec3(.85,.05,.35),vec3(1.,.55,0.),(l-.5)*4.):mix(vec3(1.,.55,0.),vec3(1.,.98,.45),(l-.75)*4.);
   vec3 col=c*(.28+.95*dc.x); float gl=smoothstep(.4,1.,lum(disc(uv,26.))+shift); col=screen(col,vec3(1.,.62,.05)*gl*gl*glow*.6); col=screen(col,vec3(sparkles(uv,34.,sparkle*.4,.6))); o=vec4(col,src.a);`);

fx('lab_clonetrail', 'Clone Trail', LAB, 'Copies of the person trail off to one side, behind them. Works best against a plain, lighter background.',
  [['spread', 'Spacing', .1, .02, .25], ['count', 'Copies', 3, 1, 6], ['side', 'Side', 0, 0, 2, '0 trails left, 1 trails right, 2 both sides.'], ['pick', 'What gets copied', 0, 0, 2, '0 darker than the background, 1 lighter than it, 2 anything with a different color.'],
    ['sens', 'Cut-out sensitivity', .12, .02, .5, 'Raise it if background shows up in the copies, lower it if parts of the person go missing.'], ['guard', 'Protect middle', .9, 0, 1, 'Stops copies from covering the person in the middle of the frame.'], ['swing', 'Swing', .25, 0, 1]],
  `vec3 c=src.rgb; vec2 gp=(uv-vec2(.5,.35))/vec2(.21,.25); float head=1.-smoothstep(.85,1.15,length(gp));
   vec2 bp=(uv-vec2(.5,.86))/vec2(.3,.34); float body=1.-smoothstep(.85,1.15,length(bp)); float me=max(head,body)*guard;
   for(int i=6;i>=1;i--){ if(float(i)>count+.5) continue; float off=float(i)*spread*(1.+sin(time*2.4-float(i)*.5)*swing*.35);
     for(int s=0;s<2;s++){ if((side<.5&&s==1)||(side>.5&&side<1.5&&s==0)) continue; vec2 q=uv+vec2(s==0?off:-off,0.); if(q.x<0.||q.x>1.) continue;
       vec3 v=blur3(q,1.5*unit); float m=pick<.5?smoothstep(sens,sens+.16,lum(c)-lum(v)):pick<1.5?smoothstep(sens,sens+.16,lum(v)-lum(c)):matte(q,sens);
       c=mix(c,T(q)*(1.-float(i)*.06),m*(1.-me)*(1.-float(i-1)*.08)); } }
   o=vec4(c,src.a);`);

fx('lab_phantom', 'Phantom', LAB, 'Cold blue-gray figure made of fine dots, with deep blacks and icy highlights.',
  [['size', 'Dot spacing', 8, 4, 22], ['glow', 'Glow', .55, 0, 2], ['sparkle', 'Sparkle', .18, 0, 1]],
  dotLook('vec3(.0,.004,.012)', 'vec3(.07,.1,.16)', 'vec3(.45,.55,.68)', 'vec3(.96,.98,1.)', 'col=screen(col,vec3(.5,.65,.85)*smoothstep(.25,.9,edge(uv,2.5))*.5);'));

fx('lab_acidmelt', 'Acid Melt', LAB, 'The picture drips into long streaks while faces bend like liquid.',
  [['amount', 'Melt', .7, 0, 1], ['speed', 'Speed', 1, 0, 3], ['streak', 'Streaks', .7, 0, 1], ['boost', 'Color boost', .4, 0, 1]],
  `float t=time*speed; vec2 q=uv;
   q.x+=(fbm(vec2(uv.y*4.2,t*.55))-.5)*.16*amount+sin(uv.y*17.+t*2.1)*.008*amount;
   q.y+=(fbm(vec2(uv.x*3.6+4.,uv.y*2.4-t*.45))-.5)*.2*amount;
   float col=vnoise(vec2(uv.x*46.,t*.35)); float pull=pow(col,2.)*streak*amount;
   vec3 c=TM(q); vec3 m=vec3(0.); float w=0.; for(int i=1;i<=14;i++){ float k=float(i)/14.; vec3 v=TM(q-vec2(0.,pull*.22*k)); float wi=(1.-k)*(.2+lum(v)*2.); m+=v*wi; w+=wi; }
   float outer=smoothstep(.12,.42,abs(uv.x-.5)); c=mix(c,m/w,clamp(pull*2.,0.,1.)*(.35+.65*outer));
   c=mix(vec3(lum(c)),c,1.+boost*.9); c=(c-.5)*(1.+boost*.25)+.5; o=vec4(clamp(c,0.,1.),src.a);`);

fx('lab_coderain', 'Code Rain', LAB, 'Your picture rebuilt out of falling green code.',
  [['size', 'Character size', 13, 6, 34], ['speed', 'Fall speed', 1, 0, 3], ['bright', 'Brightness', 1.25, .5, 2.5], ['hue', 'Color', .35, 0, 1]],
  `vec2 cell=vec2(size*.68,size)*unit; vec2 gp=vec2(uv.x*res.x,uv.y*res.y)/cell; vec2 id=floor(gp); float cs=hash(vec2(id.x,3.)); float rows=res.y/cell.y;
   float head=fract(time*speed*(.1+cs*.28)+hash(vec2(id.x,9.)))*(rows+18.); float d=head-id.y; float tail=d>0.?clamp(1.-d/16.,0.,1.):0.;
   float ch=10.+floor(hash(id+floor(time*(1.5+cs*6.)+hash(id)*9.))*22.); float ink=glyph(ch,fract(gp));
   vec3 s=T((id+.5)*cell/res); float l=smoothstep(.02,.95,pow(lum(s),.66));
   vec3 green=hsv(vec3(hue,.9,1.)); vec3 c=green*ink*(l*bright+tail*.45*(.4+l)); c+=vec3(.75,1.,.8)*ink*step(0.,d)*step(d,1.)*.85;
   c+=green*l*l*.16; o=vec4(c,src.a);`);

fx('lab_glitter', 'Glitter', LAB, 'Rose and cream dot screen covered in twinkling star sparkles.',
  [['size', 'Dot spacing', 8, 4, 22], ['glow', 'Glow', .7, 0, 2], ['sparkle', 'Sparkle', .9, 0, 1]],
  dotLook('vec3(.04,.012,.012)', 'vec3(.38,.16,.17)', 'vec3(.86,.62,.58)', 'vec3(1.,.95,.9)', 'col=screen(col,vec3(1.,.92,.9)*sparkles(uv,17.,sparkle*.45,.45)*.8);'));

fx('lab_ghostice', 'Ghost Ice', LAB, 'A dark figure lit only along its edges in pale icy blue.',
  [['size', 'Dot spacing', 6, 3, 18], ['rim', 'Edge light', 1, 0, 2.5], ['fringe', 'Color fringe', 6, 0, 24], ['glow', 'Glow', .4, 0, 2]],
  `vec2 d=vec2(fringe*unit/res.x,0.); vec2 dc=dotCell(uv,size,.08,.95,.2,.6);
   vec3 ch=vec3(lum(T(uv-d)),lum(T(uv)),lum(T(uv+d))); float l=smoothstep(.02,.95,pow(ch.g,.8));
   vec3 c=ramp3(pow(l,1.35),vec3(.004,.02,.028),vec3(.1,.27,.32),vec3(.76,.92,.94)); c.r*=.6+.8*smoothstep(.2,1.,ch.r); c.b*=.6+.7*smoothstep(.2,1.,ch.b);
   c*=.42+.82*dc.x; float e=smoothstep(.22,1.1,edge(uv,3.)); c=screen(c,vec3(.55,.86,.95)*e*rim*(.45+.55*dc.x));
   c=screen(c,vec3(.35,.7,.8)*pow(lum(disc(uv,20.)),3.)*glow); o=vec4(c,src.a);`);

fx('lab_void', 'Void', LAB, 'Crimson and magenta dot texture with split colors, like a picture from a red room.',
  [['size', 'Dot spacing', 7, 3, 20], ['glow', 'Glow', .7, 0, 2], ['fringe', 'Color fringe', 7, 0, 30], ['sparkle', 'Sparkle', .2, 0, 1]],
  dotLook('vec3(.03,0.,.012)', 'vec3(.42,0.,.1)', 'vec3(.96,.08,.32)', 'vec3(1.,.78,.84)',
    `vec2 d=vec2(fringe*unit/res.x,0.); col.r=mix(col.r,max(col.r,lum(T(uv+d))*1.05),.55); col.b=mix(col.b,lum(T(uv-d))*.75,.45);
     col*=.88+.24*vnoise(vec2(uv.x*res.x/unit/9.,time*3.));`));

fx2d('lab_handframe', 'Hand Frame', LAB, 'A white-edged window that shows a second look inside it. Drag its four corners onto a person\'s hands (it does not track hands by itself; add keyframes to move it).',
  [['look', 'Inside look', 0, 0, 3, '0 green, 1 negative, 2 black and white, 3 thermal.'], ['x1', 'Top-left X', .3], ['y1', 'Top-left Y', .34], ['x2', 'Top-right X', .72], ['y2', 'Top-right Y', .36],
    ['x3', 'Bottom-right X', .66], ['y3', 'Bottom-right Y', .58], ['x4', 'Bottom-left X', .36], ['y4', 'Bottom-left Y', .55], ['line', 'Outline', 3, 0, 12]],
  (g, W, H, p, ctx, src) => {
    const q = [[p.x1, p.y1], [p.x2, p.y2], [p.x3, p.y3], [p.x4, p.y4]].map(a => [a[0] * W, a[1] * H]);
    const path = () => { g.beginPath(); q.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); };
    const look = Math.round(p.look);
    g.save(); path(); g.clip();
    g.filter = look === 1 ? 'invert(1)' : look === 2 ? 'grayscale(1) contrast(1.35)' : look === 3 ? 'grayscale(1) sepia(1) saturate(6) hue-rotate(-35deg) contrast(1.3)' : 'grayscale(1) brightness(1.25) contrast(1.15)';
    g.drawImage(src, 0, 0); g.filter = 'none';
    if (look === 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#48e86a'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(20,110,40,.25)'; g.fillRect(0, 0, W, H); }
    g.restore();
    const u = Math.min(W, H) / 1080;
    if (p.line > .1) { path(); g.lineWidth = p.line * u * (ctx.thumb ? 2.4 : 1); g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 10 * u; g.stroke(); }
  }, { handles: ['x1,y1', 'x2,y2', 'x3,y3', 'x4,y4'] });

fx('lab_asciifire', 'ASCII Fire', LAB, 'Text characters burning from deep red to yellow.',
  [['size', 'Character size', 12, 6, 34], ['glow', 'Glow', .9, 0, 2], ['flicker', 'Flicker', .25, 0, 1]],
  `vec2 cell=vec2(size*.72,size)*unit; vec2 gp=uv*res/cell; vec2 id=floor(gp); vec2 cu=(id+.5)*cell/res; float l=smoothstep(.0,.93,pow(lum(T(cu)),.66)+(lum(T(cu))-lum(blur3(cu,18.*unit)))*.6);
   l*=1.+(vnoise(vec2(id.x*.6,id.y*.35+time*7.))-.5)*flicker*1.4;
   float g=floor(clamp(l,0.,.999)*9.)+1.; if(l>.55&&hash(id)>.6) g=32.+floor(hash(id+3.)*6.); float ink=glyph(g,fract(gp));
   vec3 col=ramp4(l,vec3(.16,.0,.0),vec3(.72,.05,.02),vec3(1.,.45,.02),vec3(1.,.95,.4));
   vec3 c=col*ink*1.35+col*.13; float gl=lum(disc(uv,24.)); c=screen(c,vec3(1.,.5,.04)*gl*gl*glow*.8); c=screen(c,vec3(sparkles(uv,44.,.08,.6))*.7); o=vec4(c,src.a);`);

fx('lab_stardust', 'Stardust', LAB, 'Luminous blue dots with a soft glow and drifting star glints.',
  [['size', 'Dot spacing', 8, 4, 22], ['glow', 'Glow', 1.1, 0, 2], ['sparkle', 'Sparkle', .55, 0, 1]],
  dotLook('vec3(.0,.006,.03)', 'vec3(.015,.1,.38)', 'vec3(.22,.62,.98)', 'vec3(.93,.99,1.)', 'col=screen(col,vec3(.25,.6,1.)*smoothstep(.3,1.,edge(uv,2.))*.35);'));

fx('lab_datamosh', 'Datamosh', LAB, 'Broken-video smearing: blocks of the previous frames drag across the new one. The drift builds up while the video plays.',
  [['amount', 'Damage', .65, 0, 1], ['block', 'Block size', 18, 6, 72], ['drift', 'Drift', 1, 0, 3], ['boost', 'Color burn', .45, 0, 1]],
  `float bs=block*unit; vec2 b=floor(uv*res/bs); vec2 big=floor(uv*res/(bs*5.)); float t=floor(time*7.);
   float on=step(1.-amount*.62,hash(big+t*1.31)*.72+hash(b+t*.7)*.28);
   float stay=step(1.-amount*.88,hash(big*1.7+floor(time*2.3)));
   vec2 mv=vec2(vnoise(big*.7+t*.9)-.5,vnoise(big*.7+31.+t*.6)-.35)*.05*drift*vec2(1.,1.6);
   vec3 cur=src.rgb; vec3 c=cur;
   if(on>.5||stay>.5){ vec2 q=uv+mv; if(hash(b+t)>.86) q.y=(b.y+.5)*bs/res.y; vec3 old=hasPrev>.5?texture(other,clamp(q,0.,1.)).rgb:TM(uv+mv*4.);
     float diff=distance(old,cur); c=mix(old,cur,hasPrev>.5?smoothstep(.55,1.1,diff)*.5:0.); if(on>.5) c=mix(c,TM(uv+mv*2.),.25); }
   if(on>.5){ c=floor(c*9.+.5)/9.; c=mix(vec3(lum(c)),c,1.+boost*.8); c+=(hash(b*3.+t)-.5)*.16*boost; if(hash(b+7.+t)>.93) c=c.brg; }
   vec2 eb=abs(sobel(uv,2.)); c+=vec3(eb.x,0.,eb.y)*.12*boost*on; o=vec4(clamp(c,0.,1.),src.a);`, { history: true });

fx2d('lab_worldwide', 'Worldwide', LAB, 'The head bursts into a crown of sharp glass shards over a crunchy low-resolution body.',
  [['burst', 'Burst size', 1, .3, 2.2], ['spikes', 'Shards', 110, 20, 220], ['follow', 'Find face', 1, 0, 1, '1 estimates where the face is from skin color. 0 uses the position below.'], ['cx', 'Position X', .5], ['cy', 'Position Y', .3],
    ['crunch', 'Low-res body', .8, 0, 1], ['dark', 'Black backdrop', 0, 0, 1, 'Fades the background to black around the middle of the frame.'], ['speed', 'Jitter', 9, 0, 24]],
  (g, W, H, p, ctx, src) => {
    const u = Math.min(W, H) / 1080, m = Math.min(W, H);
    let cx = p.cx * W, cy = p.cy * H;
    if (p.follow > .5) { const f = Track.face(src); if (f) { cx = f.x * W; cy = f.y * H; } }
    if (p.crunch > .01) {
      const k = 1 + p.crunch * 6 * Math.max(u, .2), sw = Math.max(16, Math.round(W / k)), sh = Math.max(16, Math.round(H / k));
      const small = FX.buffer('wwsmall', sw, sh), s = small.getContext('2d'); s.filter = 'contrast(1.35) saturate(.55) brightness(.92)'; s.drawImage(src, 0, 0, sw, sh); s.filter = 'none';
      const rnd = Math.floor(ctx.time * 12); for (let i = 0; i < sw * sh * .06; i++) { s.fillStyle = Track.rand(i + rnd * 13) > .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.18)'; s.fillRect(Track.rand(i * 3 + rnd) * sw, Track.rand(i * 5 + rnd * 2) * sh, 1, 1); }
      g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H); g.imageSmoothingEnabled = true;
    }
    if (p.dark > .01) { const gr = g.createRadialGradient(cx, cy + m * .3, m * .28, cx, cy + m * .3, m * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${p.dark})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.save(); g.filter = 'brightness(1.5) saturate(.5)'; g.beginPath(); g.ellipse(cx, cy + m * .02, m * .15 * p.burst, m * .19 * p.burst, 0, 0, 7); g.clip(); g.drawImage(src, -W * .02, H * .015, W * 1.04, H); g.restore();
    const t = Math.floor(ctx.time * p.speed), R = m * .3 * p.burst, n = Math.round(p.spikes);
    const tones = ['#ffffff', '#fff4e6', '#f3dfc4', '#d9b48c', '#a8744a', '#5b3a26', '#e9e4de', '#fffaf2'];
    for (let i = 0; i < n; i++) {
      const r = k => Track.rand(i * 17.3 + k * 3.1 + t * 101.7), fixed = k => Track.rand(i * 5.7 + k);
      const a = fixed(1) * Math.PI * 2 + (r(1) - .5) * .5, long = fixed(2) > .78;
      const len = R * (long ? 1.25 + r(2) * 1.1 : .4 + r(2) * .8), wid = R * (.16 + fixed(3) * .42) * (long ? .42 : 1), base = R * fixed(4) * .62;
      const oa = fixed(8) * Math.PI * 2, ox = cx + Math.cos(oa) * base * .8, oy = cy + Math.sin(oa) * base;
      g.beginPath(); g.moveTo(ox + Math.cos(a) * len, oy + Math.sin(a) * len); g.lineTo(ox + Math.cos(a + 1.57) * wid, oy + Math.sin(a + 1.57) * wid); g.lineTo(ox - Math.cos(a - .4) * wid * .9, oy - Math.sin(a - .4) * wid * .9); g.closePath();
      if (fixed(5) < .28) { g.save(); g.clip(); const z = 1.6; g.drawImage(src, cx - W / (2 * z) + (r(3) - .5) * R, cy - H / (2 * z) + (r(4) - .5) * R, W / z, H / z, 0, 0, W, H); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(255,236,215,.45)'; g.fillRect(0, 0, W, H); g.restore(); }
      else { const gr = g.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len); gr.addColorStop(0, tones[Math.floor(fixed(6) * tones.length)]); gr.addColorStop(1, tones[Math.floor(fixed(7) * tones.length)]); g.fillStyle = gr; g.fill(); }
    }
  }, { handles: ['cx,cy'] });

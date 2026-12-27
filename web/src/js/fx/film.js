'use strict';
/* Film stocks and loud color looks. */
(() => {
  let C = 'Film';
  const A = (d = 1) => ['amount', 'Amount', d];
  const G = d => ['grain', 'Grain', d];
  const GR = 'c+=(hash(floor(uv*res/(1.6*unit))+fract(time*13.)*97.)-.5)*grain*.3; ';
  const film = (id, name, help, params, body) => fx(id, name, C, help, params, 'vec3 c=src.rgb; float l=lum(c); ' + body);
  film('fm_dust', 'Dust and Scratches', 'Hairs, specks and scratches on old film.', [A(.8), G(.25)],
    `float t=floor(time*16.); for(int i=0;i<3;i++){ float fi=float(i); float x=hash(vec2(fi,floor(t/3.)))+sin(uv.y*7.+t)*.002; c+=smoothstep(1.6*unit/res.x,0.,abs(uv.x-x))*step(.4,hash(vec2(t,fi)))*.55*amount; }
     vec2 g=uv*res/(46.*unit); vec2 id=floor(g); float h=hash(id+t*3.1); if(h>1.-.035*amount){ float d=length((fract(g)-.5)*vec2(1.,.4+hash(id))); c*=1.-smoothstep(.34,.2,d)*.9; }
     float hair=abs(uv.y-(hash1(t)+sin(uv.x*40.+t)*.01)); c*=1.-smoothstep(2.*unit/res.y,0.,hair)*step(hash1(t*7.),uv.x)*step(uv.x,hash1(t*7.)+.16)*amount; ${GR} o=vec4(c,src.a);`);
  film('fm_weave', 'Gate Weave', 'The frame wanders and flickers in an old projector.', [A(.6), G(.3)],
    `float t=floor(time*18.); vec2 q=uv+(vec2(hash1(t),hash1(t+9.))-.5)*.014*amount+vec2(sin(time*2.1),cos(time*1.7))*.006*amount; c=TM(q); c*=1.+(hash1(t+4.)-.5)*.35*amount; c*=1.-.5*amount*pow(length(uv-.5)*1.35,3.); c=mix(c,c*vec3(1.08,.99,.86),amount); ${GR} o=vec4(c,src.a);`);
  film('fm_halation', 'Halation', 'Bright lights bleed a warm red halo, like night film.', [A(.9), ['thresh', 'Threshold', .6], ['size', 'Spread', 26, 5, 80]],
    `float h=0.; for(int i=0;i<32;i++){ float fi=float(i)+.5; float a=fi*2.39996; vec2 q=uv+vec2(cos(a),sin(a))*sqrt(fi/32.)*size*2.2*unit/res; h+=smoothstep(thresh,1.,lum(T(q))); } h/=32.; c=screen(c,vec3(1.,.27,.08)*h*1.9*amount); c=mix(c,c*vec3(.94,.99,1.1),amount*(1.-l)*.8); o=vec4(c,src.a);`);
  film('fm_heavygrain', 'Pushed Film', 'Very grainy, high contrast, like film pushed two stops.', [A(), G(.85)],
    `vec3 k=smoothstep(vec3(.08),vec3(.88),c); k=mix(k,vec3(lum(k)),.28); c=mix(c,k,amount); float n=vnoise(uv*res/(2.6*unit)+floor(time*24.)*37.)-.5; c+=n*grain*.55*(1.-abs(l-.45)); ${GR} o=vec4(c,src.a);`);
  film('fm_twostrip', 'Two Strip Color', '1920s color: only red-orange and teal.', [A(), G(.2)],
    `vec3 k=vec3(c.r,(c.g+c.b)*.5,(c.g+c.b)*.5); k=vec3(k.r*1.08,mix(k.g,k.r,.14),k.b*.94); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_warmstock', 'Warm Portrait Stock', 'Soft contrast, creamy skin, gentle greens.', [A(), G(.18)],
    `vec3 k=c*vec3(1.06,1.,.9)+vec3(.035,.02,.012); k=mix(k,k*k*(3.-2.*k),.3); k.g=mix(k.g,(k.r+k.b)*.5,.14); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_greenstock', 'Cool Green Stock', 'Green shadows and crisp highlights.', [A(), G(.2)],
    `vec3 k=c; k.g+=.065*(1.-l); k.r-=.045*(1.-l); k.b+=.02*(1.-l); k=smoothstep(vec3(-.02),vec3(.98),k); k=mix(vec3(lum(k)),k,.86); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_slide', 'Slide Film', 'Deep, punchy color like a projected slide.', [A(), G(.1)],
    `vec3 k=mix(vec3(l),c,1.55); k=smoothstep(vec3(.06),vec3(.95),k); k*=1.-.45*pow(length(uv-.5)*1.3,4.); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_daynight', 'Day for Night', 'Turns daylight into a blue movie night.', [A(), G(.2)],
    `vec3 k=vec3(l*.3,l*.45,l*.78); k*=smoothstep(-.1,.9,l)*1.05; k+=vec3(.35,.45,.6)*smoothstep(.75,1.,l)*.6; k*=1.-.5*pow(length(uv-.5)*1.3,2.); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_projector', 'Projector Flicker', 'A hot center and nervous light from a home projector.', [A(.8), G(.35)],
    `float t=floor(time*14.); float f=1.-amount*.34*hash1(t)-amount*.12*sin(time*47.); vec2 q=centered(uv)-vec2((hash1(floor(time*3.))-.5)*.08,0.); float hot=exp(-dot(q,q)*3.2); c=c*(.45+.85*hot)*f+vec3(.22,.14,.05)*hot*amount*f; ${GR} o=vec4(c,src.a);`);
  film('fm_edgeburn', 'Edge Burn', 'Orange fire licks in from the sides of the frame.', [A(.85), ['speed', 'Speed', 1, 0, 4]],
    `float t=time*speed; float left=smoothstep(.42,0.,uv.x+fbm(vec2(uv.y*4.,t*1.3))*.28-.12); float right=smoothstep(.36,0.,1.-uv.x+fbm(vec2(uv.y*3.+9.,t))*.3-.13); float k=max(left,right*(.5+.5*sin(t*1.7))); vec3 fire=ramp3(k,vec3(.8,.08,0.),vec3(1.,.55,.05),vec3(1.,.97,.8)); c=screen(c,fire*smoothstep(0.,.6,k)*amount*1.2); o=vec4(c,src.a);`);
  film('fm_overexposed', 'Blown Highlights', 'Washed, glowing daylight like a disposable camera.', [A(.85), ['thresh', 'Threshold', .45]],
    `vec3 g=disc(uv,30.); c=screen(c,smoothstep(thresh,1.,g)*.85*amount); c=mix(c,pow(c,vec3(.72))+.04,amount); c*=mix(vec3(1.),vec3(1.05,1.02,.93),amount); o=vec4(c,src.a);`);
  film('fm_crushed', 'Crushed Blacks', 'Deep black shadows, the dark music video grade.', [A(), G(.15)],
    `vec3 k=max(c-.14,0.)*1.3; k=mix(vec3(lum(k)),k,.72); k*=mix(vec3(.9,1.,1.08),vec3(1.06,1.,.95),l); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_lofi', 'Lofi Gold', 'Lifted shadows and a golden haze.', [A(), G(.3)],
    `vec3 k=c*.82+vec3(.12,.085,.045); k=mix(k,vec3(1.,.72,.32)*lum(k)*1.15,.34); k=screen(k,vec3(.22,.12,0.)*smoothstep(1.1,.1,length(uv-vec2(.85,.12)))); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_bwsilver', 'Silver Screen', 'Glowing black and white, old studio portrait.', [A(), G(.3)],
    `float g=lum(disc(uv,16.)); float k=dot(c,vec3(.45,.42,.13)); k=smoothstep(.02,.94,k); k=1.-(1.-k)*(1.-smoothstep(.55,1.,g)*.55); k*=1.-.6*pow(length(centered(uv)),2.2); c=mix(c,vec3(k)*vec3(1.02,1.,.97),amount); ${GR} o=vec4(c,src.a);`);
  film('fm_redfilter', 'Red Filter Mono', 'Black skies and bright skin, dramatic black and white.', [A(), G(.3)],
    `float k=clamp(c.r*1.25-c.b*.25,0.,1.); k=smoothstep(.1,.9,k); c=mix(c,vec3(k),amount); ${GR} o=vec4(c,src.a);`);
  film('fm_expired', 'Expired Roll', 'Color shifts and magenta blotches from old film.', [A(.9), G(.45)],
    `vec3 k=c*.84+vec3(.1,.04,.11); k.g*=.93; float n=fbm(uv*2.4+floor(time*1.2)*3.7); k=screen(k,vec3(.55,.08,.3)*smoothstep(.55,.85,n)); k=mix(k,k*vec3(.82,1.06,.9),smoothstep(.5,.9,fbm(uv*1.7+11.))); c=mix(c,k,amount); ${GR} o=vec4(c,src.a);`);
  film('fm_countdown', 'Film Leader', 'A sweeping countdown circle like the start of a reel.', [A(.9), ['speed', 'Speed', 1, .25, 3]],
    `vec2 q=centered(uv); float r=length(q); float a=fract(atan(q.x,-q.y)/TAU); float sweep=step(a,fract(time*speed)); vec3 k=vec3(l)*vec3(1.05,1.,.9); k*=1.-.35*sweep; float line=smoothstep(2.5*unit/res.y,0.,abs(r-.27))+smoothstep(2.5*unit/res.y,0.,abs(r-.22))+smoothstep(1.5*unit/res.y,0.,abs(q.x))+smoothstep(1.5*unit/res.y,0.,abs(q.y)); c=mix(c,k*(1.-clamp(line,0.,1.)*.85),amount); o=vec4(c,src.a);`);

  C = 'Color';
  const map = (id, name, help, stops, body = '') => fx(id, name, C, help, [A(), ['shift', 'Brightness', .5]],
    `float l=clamp(lum(src.rgb)+(shift-.5),0.,1.); l=smoothstep(.02,.96,l); ${body} vec3 c=ramp4(l,${stops.map(s => `vec3(${[1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255).toFixed(3)).join(',')})`).join(',')}); o=vec4(mix(src.rgb,c,amount),src.a);`);
  map('cp_miami', 'Miami Night', 'Purple shadows, hot pink and aqua light.', ['#12063a', '#7a1e8c', '#ff4fa3', '#7ff6ee']);
  map('cp_lava', 'Lava', 'Black rock and molten orange.', ['#050000', '#5e0a00', '#ff4a00', '#ffe66b']);
  map('cp_mint', 'Mint Ice', 'Fresh mint over deep teal.', ['#04211f', '#0f6b5c', '#62e6b5', '#f0fff6']);
  map('cp_royal', 'Royal Gold', 'Deep blue shadows and gold highlights.', ['#05072b', '#1d2b8f', '#c8962e', '#fff0b0']);
  map('cp_blood', 'Blood Moon', 'Red and black with a pale edge.', ['#000000', '#3d0007', '#d4101f', '#ffd9cf']);
  map('cp_cotton', 'Cotton Candy', 'Soft baby blue and pink.', ['#3b3f78', '#7fa8f0', '#f7a8d4', '#fff4fb']);
  map('cp_lime', 'Lime Soda', 'Acid lime against dark green.', ['#021204', '#0b4a1c', '#8fe000', '#f6ffb8']);
  map('cp_grape', 'Grape', 'Violet all the way up.', ['#0d0221', '#4a148c', '#9d4edd', '#f3d9ff']);

  const look = (id, name, help, params, body) => fx(id, name, C, help, params, 'vec3 c=src.rgb; float l=lum(c); ' + body);
  look('cp_holo', 'Holographic Foil', 'Shiny rainbow foil that follows the light.', [A(.85), ['speed', 'Speed', 1, 0, 4], ['scale', 'Band size', 1, .3, 4]],
    `float h=fract((uv.x*.8+uv.y*.6)*scale+l*1.4+time*.22*speed+fbm(uv*3.)*.35); vec3 foil=hsv(vec3(h,.62,1.)); vec3 k=overlayB(vec3(l),foil); k=screen(k,vec3(pow(.5+.5*sin((uv.x-uv.y)*14.*scale+time*3.*speed),14.))*.4); o=vec4(mix(c,k,amount),src.a);`);
  look('cp_splithalf', 'Two Color Split', 'Two bold tints with a moving diagonal divide.', [A(.95), ['hue', 'First color', .96], ['angle', 'Angle', .08], ['speed', 'Sway', .6, 0, 3]],
    `vec2 d=vec2(cos(angle*TAU),sin(angle*TAU)); float side=step(0.,dot(centered(uv),d)+sin(time*speed*2.)*.12*step(.01,speed)); vec3 a=hsv(vec3(hue,.92,1.)), b=hsv(vec3(fract(hue+.55),.92,1.)); vec3 tint=mix(a,b,side); vec3 k=ramp3(smoothstep(.02,.95,l),vec3(0.),tint,vec3(1.)); o=vec4(mix(c,k,amount),src.a);`);
  look('cp_splash', 'Color Spot', 'Only a circle keeps its color. The rest goes black and white.', [A(1), ['cx', 'Center across', .5], ['cy', 'Center down', .42], ['size', 'Spot size', .28, .08, .8]],
    `float r=length(centered(uv)-centered(vec2(cx,cy))); float in_=smoothstep(size+.03,size-.03,r); vec3 mono=vec3(smoothstep(.04,.96,l)); vec3 k=mix(mono,mix(vec3(l),c,1.45),in_); k+=smoothstep(.008,0.,abs(r-size))*.8; o=vec4(mix(c,k,amount),src.a);`);
  look('cp_bands', 'Rolling Color Bars', 'Wide color stripes scroll over the picture.', [A(.8), ['count', 'Stripes', 5, 2, 20], ['speed', 'Speed', .6, 0, 3]],
    `float b=floor(uv.y*count+time*speed*2.); vec3 tint=hsv(vec3(fract(b*.19),.85,1.)); o=vec4(mix(c,overlayB(vec3(l*.9+.05),tint),amount),src.a);`);
  look('cp_contours', 'Psychedelic Contours', 'Brightness becomes flowing rings of color.', [A(.9), ['count', 'Rings', 6, 2, 16], ['speed', 'Speed', .8, 0, 4]],
    `float g=lum(blur3(uv,3.)); float h=fract(g*count*.5-time*speed*.3); vec3 k=hsv(vec3(h,.9,.35+.65*smoothstep(0.,.5,abs(fract(g*count)-.5)*2.))); o=vec4(mix(c,k,amount),src.a);`);
  look('cp_candy', 'Candy Gloss', 'Saturated, glossy, sticker-bright color.', [A(.9), ['glow', 'Glow', .5]],
    `vec3 g=disc(uv,18.); vec3 k=mix(vec3(l),c,1.9); k=clamp(k*1.06,0.,1.); k=screen(k,smoothstep(.55,1.,g)*glow); o=vec4(mix(c,k,amount),src.a);`);
  look('cp_seventies', 'Seventies Print', 'Mustard, rust and faded olive.', [A(), G(.3)],
    `vec3 k=ramp4(smoothstep(.04,.95,l),vec3(.14,.08,.05),vec3(.55,.2,.08),vec3(.86,.62,.14),vec3(.97,.92,.72)); k=mix(k,k*(c+.55),.3); ${GR.replace('c+=', 'k+=')} o=vec4(mix(c,k,amount),src.a);`);
  look('cp_riso', 'Two Ink Print', 'Grainy pink and blue ink on paper.', [A(), ['size', 'Grain size', 3, 1, 10]],
    `vec2 g=floor(uv*res/(size*unit)); float n=hash(g); float pink=step(n*.85+.08,1.-c.g); float blue=step(hash(g+31.)*.85+.08,1.-c.r); vec3 paper=vec3(.96,.93,.86); vec3 k=paper*mix(vec3(1.),vec3(1.,.22,.55),pink)*mix(vec3(1.),vec3(.14,.33,.85),blue); o=vec4(mix(c,k,amount),src.a);`);
  look('cp_neonlift', 'Neon Shadows', 'Fills the dark parts with glowing color.', [A(.85), ['hue', 'Shadow color', .72], ['speed', 'Color drift', .4, 0, 3]],
    `float dark=1.-smoothstep(.08,.6,l); vec3 tint=hsv(vec3(fract(hue+uv.y*.22+time*speed*.1),.9,1.)); o=vec4(mix(c,screen(c,tint*dark*.75),amount),src.a);`);
  look('cp_gradientsky', 'Gradient Wash', 'A smooth two-color wash from top to bottom.', [A(.8), ['hue', 'Top color', .62], ['width', 'Color distance', .35, .1, .6]],
    `vec3 top=hsv(vec3(hue,.8,1.)), bot=hsv(vec3(fract(hue+width),.85,1.)); vec3 t=mix(top,bot,smoothstep(.05,.95,uv.y)); o=vec4(mix(c,overlayB(c,t),amount),src.a);`);
})();

'use strict';
/* Music video effects. They hit on your beat markers, or at a steady 120 BPM without them. */
(() => {
  const C = 'Music Video';
  const A = (d = .7) => ['amount', 'Amount', d];
  const D = ['decay', 'Hit length', 7, 2, 20, 'Bigger numbers make each hit shorter.'];
  /* p: strength of the current hit, bi: which beat this is */
  const B = 'float p=pulse(2.,decay); float bi=beatAge<90.?floor((time-beatAge)*9.+.5):floor(time*2.); ';
  const mv = (id, name, help, params, body, extra) => fx(id, name, C, help, [...params, D], B + body, extra);
  mv('mv_kickpunch', 'Kick Punch', 'Zooms in and splits the colors on every beat.', [A()],
    `vec2 d=uv-.5; float z=1.-.16*amount*p; vec3 c; c.r=TM(.5+d*(z-.035*amount*p)).r; c.g=TM(.5+d*z).g; c.b=TM(.5+d*(z+.035*amount*p)).b; o=vec4(c+.12*p*amount,src.a);`);
  mv('mv_speaker', 'Speaker Thump', 'The middle pushes out like a speaker cone.', [A(), ['size', 'Cone size', .55, .2, 1]],
    `vec2 q=centered(uv); float r=length(q)/size; float k=amount*p*.75*max(0.,1.-r*r); o=vec4(TM(uncentered(q*(1.-k))),src.a); o.rgb+=.25*p*amount*smoothstep(.06,0.,abs(r-1.+p*.6));`);
  mv('mv_shockwave', 'Shockwave', 'A ring bursts from the middle on each beat.', [A(.8), ['width', 'Ring width', .11, .03, .3], ['cx', 'Center across', .5], ['cy', 'Center down', .42]],
    `vec2 q=centered(uv)-centered(vec2(cx,cy)); float r=length(q); float front=(beatAge<90.?beatAge:fract(time*2.)*.5)*2.4; float band=smoothstep(width,0.,abs(r-front))*(1.-smoothstep(.2,1.2,front)); vec2 off=normalize(q+1e-4)*band*.09*amount; vec3 c=vec3(TM(uv-off/vec2(asp(),1.)*1.25).r,TM(uv-off/vec2(asp(),1.)).g,TM(uv-off/vec2(asp(),1.)*.75).b); o=vec4(c+band*.35*amount,src.a);`);
  mv('mv_invert', 'Beat Invert', 'Flips to negative for a moment on every other beat.', [A(1), ['every', 'Every Nth beat', 2, 1, 4]],
    `float on=step(mod(bi,floor(every+.5)),.5)*step(.35,p); o=vec4(mix(src.rgb,1.-src.rgb,on*amount),src.a);`);
  mv('mv_huejump', 'Hue Jump', 'Every beat throws the colors somewhere new.', [A(1), ['hue', 'Jump size', .31]],
    `vec3 h=rgb2hsv(src.rgb); h.x=fract(h.x+hue*bi); h.y=min(1.,h.y*1.25+.12); o=vec4(mix(src.rgb,hsv(h),amount)+p*.1,src.a);`);
  mv('mv_mirrorflip', 'Mirror Flip', 'The picture mirrors a different way on each beat.', [A(1)],
    `float m=mod(bi,4.); vec2 q=uv; if(m<.5) q.x=min(q.x,1.-q.x); else if(m<1.5) q.x=max(q.x,1.-q.x); else if(m<2.5) q.y=max(q.y,1.-q.y); else q=vec2(1.-q.x,q.y); vec3 c=T(mix(uv,q,amount)); o=vec4(c+p*.14,src.a);`);
  mv('mv_slice', 'Beat Slices', 'Cuts the picture into strips that jump apart on the hit.', [A(), ['count', 'Strips', 9, 3, 30]],
    `float r=floor(uv.y*count); float dir=mod(r,2.)*2.-1.; float x=uv.x+dir*p*amount*.28*(.4+hash(vec2(r,bi))); vec3 c=TM(vec2(x,uv.y)); c*=1.-step(fract(uv.y*count),.07)*p; o=vec4(c,src.a);`);
  mv('mv_mosaicdrop', 'Pixel Drop', 'Breaks into big squares on the beat, then sharpens.', [A(), ['size', 'Square size', 90, 20, 200]],
    `float s=max(1.,size*unit*p*amount); vec2 id=floor(uv*res/s); vec3 c=s<2.?src.rgb:T((id+.5)*s/res); o=vec4(c*(1.+.25*p),src.a);`);
  mv('mv_kaleido', 'Kaleido Drop', 'Each beat folds the picture into a new kaleidoscope.', [A(1), ['count', 'Slices', 6, 3, 12]],
    `vec2 q=centered(uv); float n=count+mod(bi,3.)*2.; float a=atan(q.y,q.x)+bi*.7+time*.25; float s=TAU/n; a=abs(mod(a,s)-s*.5); float r=length(q)*(1.-.2*p); vec3 c=TM(uncentered(vec2(cos(a),sin(a))*r)+vec2(0.,-.05)); o=vec4(mix(src.rgb,c,amount)+p*.12,src.a);`);
  mv('mv_grid', 'Beat Grid', 'Multiplies the picture into a grid that changes each beat.', [A(1)],
    `float m=mod(bi,4.); float n=m<.5?1.:m<1.5?2.:m<2.5?3.:2.; vec2 g=uv*n; vec2 f=fract(g); if(m>2.5&&mod(floor(g.x)+floor(g.y),2.)>.5) f.x=1.-f.x; vec3 c=T(f); float line=step(min(min(f.x,1.-f.x)*res.x,min(f.y,1.-f.y)*res.y)/n,2.*unit)*step(1.5,n); o=vec4(mix(src.rgb,c*(1.-line),amount),src.a);`);
  mv('mv_flood', 'Color Flood', 'A hard color wash slams in on every beat.', [A(.8), ['hue', 'First color', .98]],
    `vec3 tint=hsv(vec3(fract(hue+bi*.27),.95,1.)); float l=lum(src.rgb); vec3 c=ramp3(l,vec3(0.),tint,vec3(1.)); o=vec4(mix(src.rgb,c,clamp(p*1.4,0.,1.)*amount),src.a);`);
  mv('mv_rings', 'Bass Rings', 'Colored circles pulse outward with the bass.', [A(), ['count', 'Rings', 7, 3, 20]],
    `vec2 q=centered(uv)+vec2(0.,.05); float r=length(q); float w=fract(r*count-time*2.); float ring=smoothstep(.16,0.,abs(w-.5))*smoothstep(.15,.4,r); vec3 tint=hsv(vec3(fract(r*.8-time*.3),.9,1.)); o=vec4(screen(src.rgb,tint*ring*amount*(.25+1.1*p)),src.a);`);
  mv('mv_wobble', 'Bass Wobble', 'The whole picture bends like low bass.', [A(.6), ['count', 'Waves', 3, 1, 12]],
    `float k=amount*(.012+.07*p); vec2 q=uv+vec2(sin(uv.y*count*TAU+time*14.),cos(uv.x*count*TAU*.5+time*9.)*.35)*k; o=vec4(TM(q).r,TM(q+vec2(k*.25,0.)).g,TM(q+vec2(k*.5,0.)).b,src.a);`);
  mv('mv_snare', 'Snare Lines', 'Bright horizontal flashes on each hit.', [A(.8), ['count', 'Lines', 14, 3, 60]],
    `float y=floor(uv.y*count*3.); float pick=step(.66,hash(vec2(y,bi))); float fall=smoothstep(0.,1.,1.-abs(uv.x-.5)*1.4*(1.-p)); o=vec4(screen(src.rgb,vec3(1.,.97,.9)*pick*p*amount*fall*1.2),src.a); o.rgb=mix(o.rgb,T(uv+vec2(.05*p*amount,0.)),pick*step(.2,p)*.6);`);
  mv('mv_pump', 'Sidechain Pump', 'Darkens and squeezes, then breathes back, like a pumping mix.', [A(.8)],
    `vec2 q=(uv-.5)*vec2(1.+.12*amount*p,1.-.05*amount*p)+.5; vec3 c=TM(q); float v=smoothstep(.95,.2,length(centered(uv))); c*=mix(1.,v*.8,p*amount); c=mix(c,vec3(lum(c)),p*amount*.55); o=vec4(c,src.a);`);
  mv('mv_tunnelhit', 'Tunnel Hit', 'Copies of the picture rush toward you on the beat.', [A(), ['count', 'Copies', 6, 2, 10]],
    `vec3 c=src.rgb; vec2 q=uv-.5; for(int i=1;i<=10;i++){ if(float(i)>count) break; float k=float(i)/count; float s=1.+k*.7*p*amount; vec3 h=hsv(vec3(fract(bi*.21+k*.4),.7,1.)); c=max(c,TM(.5+q/s)*h*(1.-k*.55)*p*amount*1.15); } o=vec4(c,src.a);`);
  mv('mv_rgbkick', 'RGB Kick', 'The three colors fly apart in different directions and snap back.', [A()],
    `float k=p*amount*.075; float a=bi*2.4; vec2 d1=vec2(cos(a),sin(a))*k, d2=vec2(cos(a+2.09),sin(a+2.09))*k, d3=vec2(cos(a+4.18),sin(a+4.18))*k; o=vec4(TM(uv+d1).r,TM(uv+d2).g,TM(uv+d3).b,src.a);`);
  mv('mv_spinhit', 'Spin Hit', 'Twists and snaps straight again on each beat.', [A()],
    `vec2 q=centered(uv); float dir=mod(bi,2.)*2.-1.; q=rot(p*p*amount*1.1*dir)*q*(1.-.18*p*amount); vec3 c=vec3(0.); for(int i=0;i<6;i++){ c+=TM(uncentered(rot(dir*float(i)*.025*p*amount)*q)); } o=vec4(c/6.,src.a);`);
  mv('mv_edgepop', 'Outline Pop', 'Glowing outlines appear on every beat.', [A(.9), ['hue', 'Line color', .52]],
    `float e=smoothstep(.12,.6,edge(uv,2.+3.*p)); vec3 tint=hsv(vec3(fract(hue+bi*.17),.85,1.)); o=vec4(mix(src.rgb,src.rgb*(1.-.7*p)+tint*e*1.4,amount*clamp(p*1.5+.12,0.,1.)),src.a);`);
  mv('mv_checker', 'Checker Flip', 'A checkerboard of negative squares swaps on the beat.', [A(.9), ['size', 'Square size', 180, 40, 400]],
    `vec2 id=floor(uv*res/(size*unit)); float on=mod(id.x+id.y+bi,2.); float grow=smoothstep(0.,.25,1.-p); vec2 f=abs(fract(uv*res/(size*unit))-.5); on*=step(max(f.x,f.y),.5*grow+.02); o=vec4(mix(src.rgb,1.-src.rgb.bgr,on*amount*step(.04,p)),src.a);`);
  mv('mv_stutterzoom', 'Stutter Zoom', 'Steps in closer three times on each beat.', [A()],
    `float t=beatAge<90.?beatAge:fract(time*2.)*.5; float st=min(floor(t/.085),3.); float z=st<3.?1./(1.+(st+1.)*.16*amount):1.; vec2 c0=vec2(.5,.4); vec3 c=TM(c0+(uv-c0)*z); if(st<3.) c=c*1.08+.03*st; o=vec4(c,src.a);`);
  mv('mv_halo', 'Star Burst', 'Light rays explode from the middle on the beat.', [A(.85), ['count', 'Rays', 18, 6, 48]],
    `vec2 q=centered(uv)-vec2(0.,-.08); float a=atan(q.y,q.x); float r=length(q); float ray=pow(.5+.5*cos(a*floor(count)+bi*1.7+time*2.),5.); vec3 tint=hsv(vec3(fract(bi*.13+.08),.6,1.)); o=vec4(screen(src.rgb,tint*ray*smoothstep(.05,.55,r)*(.12+p)*amount),src.a);`);
  mv('mv_doubleup', 'Double Take', 'A big ghost copy jumps out on each beat.', [A(.8), ['zoom', 'Ghost size', 1.6, 1.1, 3]],
    `float s=1.+(zoom-1.)*(1.-p*.6); vec2 q=vec2(.5,.42)+(uv-vec2(.5,.42))/s; vec3 g=TM(q)*hsv(vec3(fract(bi*.37),.55,1.)); o=vec4(mix(src.rgb,screen(src.rgb,g),p*amount),src.a);`);
  mv('mv_echostep', 'Beat Echo', 'Holds the picture from each beat as a fading ghost.', [A(.85), ['hue', 'Ghost tint', .85]],
    `vec3 old=hasPrev>.5?texture(other,uv).rgb:src.rgb; vec3 h=rgb2hsv(old); h.x=fract(h.x+hue*.03); old=hsv(h)*.93; vec3 c=max(src.rgb,old*amount); if(p>.5) c=screen(src.rgb,T(.5+(uv-.5)*.86)*amount*.55); o=vec4(c,src.a);`, { history: true });
})();

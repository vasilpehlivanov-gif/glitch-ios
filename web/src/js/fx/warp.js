'use strict';
/* 3D, warps and a second set of digital glitches. */
(() => {
  let C = '3D & Warp';
  const A = (d = .7) => ['amount', 'Amount', d];
  const S = ['speed', 'Speed', 1, 0, 4];
  const w = (id, name, help, params, body, extra) => fx(id, name, C, help, params, body, extra);
  w('wp_cube', 'Spinning Cube', 'The video wraps around a turning cube.', [S, ['size', 'Cube size', .62, .3, .9]],
    `vec2 q=centered(uv); vec3 ro=vec3(0.,0.,-3.2), rd=normalize(vec3(q.x,q.y,.0)*1.0+vec3(0.,0.,1.6)*1.0); rd=normalize(vec3(q*1.25,1.6)); float a=time*speed*.8, b=.32+sin(time*speed*.5)*.18; mat2 ry=rot(a), rx=rot(b);
     vec3 o2=ro, d2=rd; o2.yz=rx*o2.yz; d2.yz=rx*d2.yz; o2.xz=ry*o2.xz; d2.xz=ry*d2.xz; vec3 half_=vec3(size*min(asp(),1.), size, size*min(asp(),1.));
     vec3 m=1./d2, n=m*o2, k=abs(m)*half_; vec3 t1=-n-k, t2=-n+k; float tn=max(max(t1.x,t1.y),t1.z), tf=min(min(t2.x,t2.y),t2.z);
     vec3 c=TM((uv-.5)*.6+.5)*.18; if(tn<tf&&tf>0.){ vec3 h=o2+d2*tn; vec3 nn=step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz); vec2 fuv=nn.x>.5?vec2(-h.z*sign(h.x)/half_.z,h.y/half_.y):nn.y>.5?vec2(h.x/half_.x,h.z*sign(h.y)/half_.z):vec2(h.x*-sign(h.z)/half_.x,h.y/half_.y); fuv.x*=nn.z>.5?-1.:1.; c=T(fuv*.5+.5)*(nn.x>.5?.68:nn.y>.5?.85:1.); vec2 ed=1.-abs(fuv); c+=.35*step(min(ed.x,ed.y),.012); } o=vec4(c,src.a);`);
  w('wp_pagecurl', 'Page Curl', 'A corner of the picture peels like paper.', [S, ['size', 'Curl size', .55, .15, 1]],
    `float k=size*(.55+.45*sin(time*speed*1.6)); vec2 q=vec2((1.-uv.x)*asp(),uv.y>.5?1.-uv.y:1.); q=vec2((1.-uv.x)*asp(),1.-uv.y); float d=(q.x+q.y)/1.4142-k*.6; vec3 c=src.rgb;
     if(d<0.){ c=TM(uv.yx*.7+.15)*.12+vec3(.02); } else if(d<.17){ float roll=d/.17; vec2 n=vec2(-1.,1.)*.707; vec2 back=uv+vec2(-1.,1.)*d/vec2(asp(),1.); vec3 paper=mix(vec3(.93),T(mir(back)),.14); c=paper*(.55+.45*sin(roll*PI*.9+.25)); } else { c*=1.-.45*exp(-(d-.17)*22.); } o=vec4(c,src.a);`);
  w('wp_floor', 'Mirror Floor', 'A glossy floor reflects the video.', [['cy', 'Floor line', .72, .4, .95], A(.55), S],
    `vec3 c; if(uv.y<cy){ c=T(vec2(uv.x,uv.y/cy*.98)); } else { float d=uv.y-cy; float y=(cy-d*1.5)/cy; vec2 q=vec2(uv.x+sin(d*120.-time*speed*4.)*.004*d*8.,y); c=(TM(q)+TM(q+vec2(.004,0.))+TM(q-vec2(.004,0.)))/3.*amount*(1.-d/(1.-cy)*.85); c+=vec3(.01,.015,.03); } o=vec4(c,src.a);`);
  w('wp_cylinder', 'Cylinder Wrap', 'Wraps the picture around a turning drum.', [S, ['amount', 'Curve', .85, .1, 1]],
    `float x=(uv.x-.5)*2.; float shade=sqrt(max(0.,1.-x*x*amount)); float ang=asin(clamp(x*amount,-1.,1.))/asin(amount); float u=(ang*.5+.5)+time*speed*.12; vec2 q=vec2(u,.5+(uv.y-.5)/(.82+.18*shade)); vec3 c=TM(q)*mix(1.,shade,amount*.9); if(q.y<0.||q.y>1.) c*=.15; o=vec4(c,src.a);`);
  w('wp_roll', 'Rolling Ball Tiles', 'Every tile is a little turning sphere.', [['count', 'Tiles across', 6, 2, 16], S],
    `vec2 g=uv*vec2(count,count/asp()); vec2 id=floor(g), f=fract(g)*2.-1.; float r=length(f); vec3 c=vec3(0.); if(r<1.){ float z=sqrt(1.-r*r); vec2 bend=f*(1.-z*.35); bend.x+=sin(time*speed*1.5+id.x*.7+id.y*.4)*.55*z; vec2 q=(id+bend*.5+.5)/vec2(count,count/asp()); c=TM(q)*(.35+.65*z)+pow(max(0.,1.-length(f+vec2(.4,.4))),6.)*.5; } o=vec4(c,src.a);`);
  w('wp_fold', 'Accordion Fold', 'Folds the picture like a paper fan.', [['count', 'Folds', 6, 2, 16], A(.6), S],
    `float open=.5+.5*sin(time*speed*1.8); float k=amount*(.4+.6*open); float s=uv.x*count; float f=fract(s); float side=mod(floor(s),2.)*2.-1.; float y=.5+(uv.y-.5)*(1.+k*.28*(side>0.?f:1.-f)); vec3 c=TM(vec2(uv.x,y)); if(y<0.||y>1.) c=vec3(0.); c*=1.-k*.6*(side>0.?f:1.-f); c+=smoothstep(.05,0.,f)*.12*k; o=vec4(c,src.a);`);
  w('wp_anaglyph', '3D Glasses', 'Red and cyan offsets that grow away from the middle.', [['dist', 'Depth', 30, 0, 100], S],
    `vec2 d=(uv-vec2(.5,.45)); float z=length(d*vec2(asp(),1.)); vec2 off=vec2(dist*unit/res.x*(.35+z*1.6)*(1.+.25*sin(time*speed*3.)),0.); vec3 l=T(uv-off), r=T(uv+off); o=vec4(dot(l,vec3(.7,.2,.1)),r.g,r.b,src.a);`);
  w('wp_parallax', 'Depth Wobble', 'A fake 3D sway: the middle moves more than the edges.', [A(.6), S],
    `vec2 q=centered(uv); float depth=exp(-dot(q,q)*3.2); vec2 sway=vec2(sin(time*speed*2.),cos(time*speed*1.3)*.5)*.05*amount; vec2 p=.5+(uv-.5)*.93; o=vec4(TM(p+sway*depth-sway*.35),src.a);`);
  w('wp_vortex', 'Vortex Pull', 'Spirals the edges into a whirlpool.', [A(.6), S, ['cx', 'Center across', .5], ['cy', 'Center down', .45]],
    `vec2 ce=centered(vec2(cx,cy)); vec2 q=centered(uv)-ce; float r=length(q); float a=atan(q.y,q.x); a+=amount*4.*smoothstep(.0,.8,r)*sin(time*speed*.9); r=pow(r,1.+amount*.18*sin(time*speed*1.7)); o=vec4(TM(uncentered(vec2(cos(a),sin(a))*r+ce)),src.a);`);
  w('wp_polar', 'Polar World', 'Bends the whole frame into a circle.', [A(1), S],
    `vec2 q=centered(uv); float a=atan(q.x,q.y)/TAU+.5+time*speed*.06; float r=length(q)*1.55; vec2 p=vec2(abs(fract(a)*2.-1.),clamp(r,0.,1.)); vec3 c=TM(mix(uv,p,amount)); o=vec4(c,src.a);`);
  w('wp_sqtunnel', 'Square Tunnel', 'Fly down a corridor made of the video.', [S, ['count', 'Repeat', 1.4, .5, 4]],
    `vec2 q=centered(uv); q.x/=max(asp(),.6); float r=max(abs(q.x),abs(q.y)); float u=abs(q.x)>abs(q.y)?q.y/q.x:q.x/q.y; float z=count*.28/max(r,.001)+time*speed*.7; vec3 c=TM(vec2(u*.5+.5,z)); c*=smoothstep(.02,.3,r); float wall=abs(q.x)>abs(q.y)?.75:1.; o=vec4(c*wall,src.a);`);
  w('wp_prismfold', 'Diamond Fold', 'Folds the frame into a diamond mirror.', [['angle', 'Turn', .125], S, ['zoom', 'Zoom', 1.2, .6, 2.5]],
    `vec2 q=rot(angle*TAU+time*speed*.15)*centered(uv); q=abs(q); if(q.x+q.y>.55) q=q-2.*(q.x+q.y-.55)*vec2(.5); q=abs(q); o=vec4(TM(uncentered(rot(-angle*TAU)*q/zoom)+vec2(-.04,-.06)),src.a);`);
  w('wp_twirltiles', 'Twirl Tiles', 'Small squares rotate in a wave.', [['count', 'Tiles across', 8, 3, 30], A(.8), S],
    `vec2 n=vec2(count,count/asp()); vec2 g=uv*n; vec2 id=floor(g), f=fract(g)-.5; float a=sin(time*speed*2.-(id.x+id.y)*.45); a=a*a*a*amount*PI*.5; vec2 r=rot(a)*f; vec3 c=max(abs(r.x),abs(r.y))<=.5?T((id+r+.5)/n):vec3(0.); o=vec4(c,src.a);`);
  w('wp_cardflip', 'Card Wall', 'A wall of cards flips over in a wave.', [['count', 'Cards across', 5, 2, 12], S],
    `vec2 n=vec2(count,floor(count/asp()*.7+.5)); vec2 id=floor(uv*n), f=fract(uv*n)-.5; float t=time*speed*1.6-(id.x+id.y)*.5; float c_=cos(t); float ww=max(abs(c_),.02); float x=f.x/ww; vec3 c=vec3(0.); if(abs(x)<.485&&abs(f.y)<.485){ bool back=c_<0.; vec2 q=(id+vec2(back?-x:x,f.y)+.5)/n; c=T(q); if(back) c=hsv(vec3(fract((id.x+id.y)*.09),.65,1.))*lum(c)*1.3; c*=.45+.55*ww; } o=vec4(c,src.a);`);
  w('wp_billboard', 'Floating Screen', 'The video floats as a tilted screen over a blurred copy.', [['zoom', 'Screen size', .72, .4, .95], A(.6), S],
    `vec2 q=centered(uv); float t=time*speed; float ty=sin(t*1.1)*.5*amount, tx=cos(t*.8)*.3*amount; float z=1./(1.-q.x*ty-q.y*tx); vec2 p=q*z/zoom; vec2 s=uncentered(p); vec3 bg=disc(clamp(uv,0.,1.),60.)*.35; vec3 c=bg; vec2 d=abs(s-.5); if(d.x<.5&&d.y<.5) c=T(s)*(1.-q.x*ty*.35); else c*=1.-.6*exp(-max(d.x-.5,d.y-.5)*18.); float rim=max(d.x,d.y); if(rim<.5&&rim>.5-3.*unit/res.x) c=mix(c,vec3(1.),.6); o=vec4(c,src.a);`);
  w('wp_lensbulge', 'Barrel Pulse', 'The lens bows in and out.', [A(.5), S],
    `vec2 q=centered(uv); float k=amount*sin(time*speed*3.)*.9; q*=1.+k*(dot(q,q)-.22); vec3 c=TM(uncentered(q)); o=vec4(c,src.a);`);
  w('wp_waterline', 'Flooded', 'Water rises and ripples over the lower half.', [['cy', 'Water level', .6, .1, .95], A(.6), S],
    `float t=time*speed; float level=cy+sin(uv.x*14.+t*2.2)*.008+sin(uv.x*31.-t*3.)*.004; vec3 c=src.rgb; if(uv.y>level){ float d=uv.y-level; vec2 q=uv+vec2(sin(uv.y*60.+t*4.)*.012,sin(uv.x*30.+t*3.)*.008)*amount; c=TM(q); c=mix(c,c*vec3(.35,.72,1.)+vec3(0.,.05,.12),amount); c+=smoothstep(.006,0.,d)*.7; c+=pow(vnoise(vec2(uv.x*28.,uv.y*40.-t*2.)),7.)*.6*amount; } o=vec4(c,src.a);`);
  w('wp_ribbon', 'Ribbon Twist', 'The picture twists like a ribbon.', [A(.7), S],
    `float a=sin(uv.y*3.2+time*speed*2.)*amount*1.45; float wd=cos(a); float x=(uv.x-.5)/max(abs(wd),.04); vec3 c=vec3(0.); if(abs(x)<.5){ c=T(vec2((wd<0.?-x:x)+.5,uv.y))*(.35+.65*abs(wd)); } else c=TM(uv.yx)*.08; o=vec4(c,src.a);`);
  w('wp_hexcells', 'Honeycomb Zoom', 'Each hexagon cell magnifies its own piece.', [['size', 'Cell size', 120, 40, 300], ['zoom', 'Zoom', 1.8, 1, 4], S],
    `vec2 p=uv*res/(size*unit); vec2 r=vec2(1.,1.732); vec2 a=mod(p,r)-r*.5, b=mod(p-r*.5,r)-r*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 ce=(p-g)*size*unit/res; float z=zoom*(1.+.18*sin(time*speed*2.+(ce.x+ce.y)*14.)); vec3 c=TM(ce+(uv-ce)/z); float hx=max(abs(g.x),dot(abs(g),vec2(.5,.866))); c*=1.-smoothstep(.46,.5,hx)*.8; o=vec4(c,src.a);`);

  C = 'Glitch';
  const gl = (id, name, help, params, body, extra) => fx(id, name, C, help, params, body, extra);
  gl('g_xor', 'Bit Shift', 'Scrambles color numbers into harsh digital bands.', [A(.8), ['levels', 'Strength', 5, 1, 7], S],
    `ivec3 v=ivec3(src.rgb*255.); int row=int(uv.y*res.y/(40.*unit)); int t=int(floor(time*speed*8.)); int k=int(exp2(floor(levels))); float on=step(1.-amount,hash(vec2(float(row/2),float(t)))); ivec3 x=v ^ ivec3(k*(1+row%3), k*((t+row)%4), k*2); o=vec4(mix(src.rgb,vec3(x&255)/255.,on),src.a);`);
  gl('g_deadpix', 'Dead Pixels', 'Stuck bright squares like a damaged screen.', [A(.4), ['size', 'Pixel size', 9, 2, 40], S],
    `vec2 id=floor(uv*res/(size*unit)); float h=hash(id); vec3 c=src.rgb; if(h>1.-amount*.07){ float k=hash(id*3.7); c=k<.25?vec3(1.,0.,0.):k<.5?vec3(0.,1.,0.):k<.75?vec3(0.,.2,1.):vec3(1.); if(fract(time*speed*1.5+k*5.)>.85) c=vec3(0.); } float col=step(.996-amount*.008,hash(vec2(floor(uv.x*res.x/(3.*unit)),4.))); c=mix(c,vec3(.1,1.,.9),col*.85); o=vec4(c,src.a);`);
  gl('g_wavesync', 'Wave Sync', 'Big rolling sine distortion with color lag.', [A(.6), ['count', 'Waves', 4, 1, 14], S],
    `float ph=uv.y*count*TAU+time*speed*6.; float k=amount*.07*(.6+.4*sin(time*speed*1.7)); o=vec4(TM(uv+vec2(sin(ph)*k,0.)).r,TM(uv+vec2(sin(ph+.6)*k,0.)).g,TM(uv+vec2(sin(ph+1.2)*k,0.)).b,src.a);`);
  gl('g_stripecopy', 'Stripe Copy', 'Thick bands repeat a slice from somewhere else.', [A(.55), ['size', 'Band height', 110, 20, 400], S],
    `float t=floor(time*speed*7.); float band=floor(uv.y*res.y/(size*unit)+hash1(t)*3.); vec2 q=uv; if(hash(vec2(band,t))<amount){ float src_=hash(vec2(t,band)); q=vec2(fract(uv.x*(.5+hash(vec2(band,t+4.)))+src_),fract(src_+fract(uv.y*res.y/(size*unit))*size*unit/res.y)); } o=vec4(T(q),src.a);`);
  gl('g_deepfry', 'Deep Fried', 'Overcooked color, noise and halos.', [A(.8), ['glow', 'Halo', .6]],
    `vec3 b=blur3(uv,7.); vec3 c=src.rgb+(src.rgb-b)*4.5*amount; float l=lum(c); c=mix(vec3(l),c,1.+2.2*amount); c=mix(c,c*vec3(1.35,1.03,.6),amount); c=(c-.5)*(1.+1.1*amount)+.5; c+=(hash(floor(uv*res/(2.*unit)))-.5)*.3*amount; c+=glow*.3*smoothstep(.7,1.,lum(b)); o=vec4(clamp(c,0.,1.),src.a);`);
  gl('g_mosh', 'Motion Melt', 'Old frames smear along in blocks, like a broken video.', [A(.9), ['size', 'Block size', 48, 16, 160], S],
    `vec2 b=floor(uv*res/(size*unit)); float t=floor(time*speed*6.); vec2 v=(vec2(hash(b+t),hash(b-t))-.5)*.03; float stuck=step(hash(b*1.7+floor(time*speed*1.5)),amount*.85); vec3 c=src.rgb; if(stuck>.5){ c=hasPrev>.5?texture(other,clamp(uv+v,0.,1.)).rgb:T(clamp(uv+v*4.,0.,1.)); c=mix(c,src.rgb,.04); } o=vec4(c,src.a);`, { history: true });
  gl('g_zoomtrail', 'Zoom Melt', 'Frames keep zooming into each other.', [A(.82), ['zoom', 'Zoom speed', .03, .005, .12], ['hue', 'Color change', .03, 0, .3]],
    `vec2 q=.5+(uv-.5)*(1.-zoom); vec3 old=hasPrev>.5?texture(other,q).rgb:T(.5+(uv-.5)*(1.-zoom*5.)); vec3 h=rgb2hsv(old); h.x=fract(h.x+hue); old=hsv(h); float key=smoothstep(.2,.65,distance(src.rgb,old)); o=vec4(mix(src.rgb,old,amount*(1.-key*.7)),src.a);`, { history: true });
  gl('g_rgbtrail', 'Color Lag', 'Red, green and blue arrive at different times.', [A(.9), ['dist', 'Drift', 6, 0, 30]],
    `vec3 old=hasPrev>.5?texture(other,uv+vec2(dist*unit/res.x,0.)).rgb:T(uv+vec2(dist*4.*unit/res.x,0.)); vec3 old2=hasPrev>.5?texture(other,uv-vec2(dist*unit/res.x,0.)).rgb:T(uv-vec2(dist*4.*unit/res.x,0.)); o=vec4(src.r,mix(src.g,old.g,amount*.82),mix(src.b,old2.b,amount*.93),src.a);`, { history: true });
  gl('g_phase', 'Phase Lines', 'Alternate columns slide up and down.', [A(.5), ['size', 'Column width', 14, 2, 80], S],
    `float col=floor(uv.x*res.x/(size*unit)); float dir=mod(col,2.)*2.-1.; float k=amount*.09*(.5+.5*sin(time*speed*4.+col*.12)); o=vec4(TM(uv+vec2(0.,dir*k)),src.a);`);
  gl('g_scramble', 'Scrambled Channel', 'Every line is shifted like a locked TV channel.', [A(.75), ['size', 'Line height', 22, 4, 90], S],
    `float row=floor(uv.y*res.y/(size*unit)); float t=floor(time*speed*3.); float sh=(vnoise(vec2(row*.35,t*5.3))-.5)*amount*.8; vec3 c=T(vec2(fract(uv.x+sh),uv.y)); if(hash(vec2(row,t))<amount*.3) c=1.-c.brg; c*=1.-.25*step(.5,fract(uv.y*res.y/(6.*unit))); o=vec4(c,src.a);`);
  gl('g_edgeburst', 'Edge Tear', 'Only the outlines rip sideways in color.', [A(.8), ['dist', 'Tear distance', 46, 5, 150], S],
    `float t=floor(time*speed*12.); float row=floor(uv.y*res.y/(12.*unit)); float j=(hash(vec2(row,t))-.3)*dist*unit/res.x; float a=smoothstep(.15,.6,edge(uv+vec2(j,0.),2.)), b=smoothstep(.15,.6,edge(uv-vec2(j,0.),2.)); o=vec4(src.rgb+vec3(a,b*.1,b)*amount-vec3(0.,a*.5,0.)*amount,src.a);`);
  gl('g_flicker', 'Frame Flicker', 'Jumps between normal, zoomed and tinted frames.', [A(.8), S],
    `float t=floor(time*speed*11.); float k=hash1(t); vec3 c=src.rgb; if(k<amount*.22) c=TM(.5+(uv-.5)*.82); else if(k<amount*.36) c=c.brg; else if(k<amount*.46) c=vec3(lum(c))*1.35; else if(k<amount*.55) c=T(vec2(1.-uv.x,uv.y)); else if(k<amount*.62) c=c*.25; o=vec4(c,src.a);`);
})();

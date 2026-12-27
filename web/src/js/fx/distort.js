'use strict';
/* Warps, lenses and camera moves. */
(() => {
  let C = 'Distort';
  fx('d_melt', 'Hot Drip', C, 'The picture drips and stretches like hot plastic.', [['amount', 'Amount', .75], ['speed', 'Speed', 1, 0, 4], ['scale', 'Wave size', 3, 1, 12]],
    `vec2 q=uv; float t=time*speed; q+=(vec2(vnoise(uv*scale+vec2(t,0.)),vnoise(uv*scale+vec2(7.,t*.8)))-.5)*.1*amount; q.y-=pow(vnoise(vec2(uv.x*scale*7.,t*.5)),3.)*amount*.32*smoothstep(0.,.8,uv.y); o=texture(tex,clamp(q,0.,1.));`);
  fx('d_ripple', 'Ripple', C, 'Waves move through the picture.', [['amount', 'Amount', .5], ['count', 'Waves', 18, 2, 80], ['speed', 'Speed', 5, 0, 20], ['circle', 'Circular', 0]],
    `vec2 p=uv-.5; float d=length(p); vec2 q=uv+mix(vec2(sin(uv.y*count+time*speed),cos(uv.x*count*.7+time*speed)*.4),normalize(p+1e-4)*sin(d*count*4.-time*speed),circle)*.04*amount; o=vec4(TM(q),src.a);`);
  fx('d_swirl', 'Swirl', C, 'Twists the middle of the picture.', [['twist', 'Twist', 3, -8, 8], ['radius', 'Radius', .6, .1, 1], ['speed', 'Wobble', 1, 0, 4]],
    `vec2 p=centered(uv); float a=twist*(1.+.25*sin(time*speed))*pow(max(1.-length(p)/radius,0.),2.); o=vec4(TM(uncentered(p*rot(a))),src.a);`);
  fx('d_fisheye', 'Fisheye Lens', C, 'Bulges like a very wide camera lens.', [['bend', 'Bend', 1, -1, 1.8], ['zoom', 'Zoom', 1, .6, 2], ['border', 'Round black edge', .8], ['fringe', 'Color fringe', .5]],
    `vec2 p=centered(uv); float r2=dot(p,p); float corner=(asp()*asp()+1.)*.25; float f=(1.+bend*r2*2.)/(1.+max(bend,0.)*corner*1.1)/zoom; vec2 s=uncentered(p*f); vec2 d=(s-.5)*fringe*r2*.05; vec4 c=texture(tex,s); c.r=T(s+d).r; c.b=T(s-d).b; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) c=vec4(0,0,0,src.a); c.rgb*=1.-border*smoothstep(.44,.52,length(p/vec2(min(asp(),1.35),1.))); o=c;`);
  fx('d_bulge', 'Big Head Bulge', C, 'Magnifies one spot like a bubble.', [['amount', 'Strength', .7], ['cx', 'Position X', .5], ['cy', 'Position Y', .34], ['radius', 'Radius', .28, .05, .7]],
    `vec2 c=vec2(cx,cy); vec2 p=(uv-c)*vec2(asp(),1.); float d=length(p)/radius; float k=d<1.?mix(1.,d*d*.7+.3,amount*(1.-d*d)):1.; o=texture(tex,c+(uv-c)*k);`);
  fx('d_pinch', 'Pinch', C, 'Sucks the picture into one spot.', [['amount', 'Strength', .75], ['cx', 'Position X', .5], ['cy', 'Position Y', .42], ['radius', 'Radius', .65, .1, 1]],
    `vec2 c=vec2(cx,cy); vec2 p=(uv-c)*vec2(asp(),1.); float d=clamp(length(p)/radius,0.,1.); float k=1.+amount*1.6*pow(1.-d,2.); o=vec4(TM(c+(uv-c)*k),src.a);`);
  fx('d_tiles', 'Glass Blocks', C, 'Seen through a wall of thick glass tiles.', [['size', 'Tile size', 90, 30, 250], ['amount', 'Refraction', .7], ['lines', 'Seams', .5]],
    `vec2 s=vec2(size*unit); vec2 f=fract(uv*res/s)-.5; vec2 q=uv+f*f*f*amount*4.5*s/res; vec3 c=TM(q); float seam=smoothstep(.42,.5,max(abs(f.x),abs(f.y))); c=mix(c,c*.55+.3,seam*lines); c+=smoothstep(.25,0.,length(f+vec2(.22,.22)))*.16*lines; o=vec4(c,src.a);`);
  fx('d_frosted', 'Frosted Glass', C, 'A grainy, scattered window.', [['dist', 'Scatter', 40, 2, 140], ['size', 'Grain', 3, 1, 14]],
    `vec2 id=floor(uv*res/(size*unit)); vec2 j=hash2(id)-.5; o=vec4(TM(uv+j*dist*unit/res),src.a);`);
  fx('d_heat', 'Heat Haze', C, 'Shimmering air rising from hot ground.', [['amount', 'Amount', .65], ['speed', 'Speed', 1.6, 0, 5]],
    `float t=time*speed; vec2 p=uv*vec2(18.*asp(),34.); float n=vnoise(p+vec2(0.,t*6.))-.5; float n2=vnoise(p*1.7+vec2(5.,t*9.))-.5; float low=smoothstep(.1,1.,uv.y); vec2 q=uv+vec2(n,n2*.6)*.022*amount*(.35+low); vec3 c=TM(q); c=mix(c,c*vec3(1.07,1.,.9),low*amount); o=vec4(c,src.a);`);
  fx('d_liquid', 'Liquid Mirror', C, 'Slow, deep liquid warping.', [['amount', 'Amount', .75], ['speed', 'Speed', .5, 0, 3], ['scale', 'Scale', 2.4, .5, 8]],
    `vec2 p=uv*vec2(asp(),1.)*scale; float t=time*speed; vec2 w=vec2(fbm(p+vec2(t,0.)),fbm(p+vec2(5.2,t))); vec2 w2=vec2(fbm(p+3.*w+t*.3),fbm(p+3.*w-t*.2)); o=vec4(TM(uv+(w2-.5)*.32*amount),src.a);`);
  fx('d_drops', 'Rain On Glass', C, 'Drops on the lens bend the picture.', [['count', 'Drops', 52, 6, 70], ['size', 'Drop size', 56, 12, 130], ['speed', 'Slide speed', .4, 0, 2]],
    `vec2 p=uv*res/unit; vec2 r=res/unit; vec3 c=disc(uv,5.); float shade=0.; vec2 off=vec2(0.); float inside=0.; for(int i=0;i<70;i++){ if(float(i)>=count) break; float fi=float(i); float rad=size*(.25+hash1(fi)*hash1(fi+4.)*1.4); vec2 d=p-vec2(hash1(fi+1.),fract(hash1(fi+2.)+time*speed*.05*step(.6,hash1(fi+3.))*(1.+hash1(fi))))*r; d.y*=.86; float l=length(d)/rad; if(l<1.){ inside=1.; off=-d*(1.-l*l)*1.5; shade=smoothstep(.65,1.,l)*.4-smoothstep(.3,.0,length(d/rad+vec2(.35,.35)))*.5; } } if(inside>.5) c=T(uv+off*unit/res)*(1.-shade); o=vec4(c,src.a);`);
  fx('d_squeeze', 'Beat Squeeze', C, 'The frame squashes on every beat.', [['amount', 'Amount', .7], ['rate', 'Beats per second', 2, .5, 6]],
    `float e=pulse(rate,6.); vec2 p=uv-.5; p.x/=1.+e*amount*.45; p.y*=1.+e*amount*.35; p.x*=1.+sin(uv.y*PI)*-e*amount*.2; o=vec4(TM(p+.5),src.a);`);
  fx('d_stretch', 'Edge Stretch', C, 'The middle stays; the sides pull into streaks.', [['width', 'Sharp middle', .42, .05, .95], ['vert', 'Top and bottom', 0], ['wave', 'Wave', .3]],
    `vec2 q=uv; float h=width*.5; vec2 p=uv-.5; if(vert<.5){ float over=abs(p.x)-h; if(over>0.) q.x=.5+sign(p.x)*(h+over*.04+sin(uv.y*60.+time*4.)*.004*wave); } else { float over=abs(p.y)-h; if(over>0.) q.y=.5+sign(p.y)*(h+over*.04+sin(uv.x*60.+time*4.)*.004*wave); } o=texture(tex,q);`);
  fx('d_planet', 'Tiny Planet', C, 'Wraps the picture into a little round world.', [['zoom', 'Size', 1, .4, 2.5], ['spin', 'Spin', .25, -2, 2]],
    `vec2 p=centered(uv)/zoom; float r=length(p); float a=atan(p.y,p.x)/TAU+.25+time*spin*.1; o=vec4(TM(vec2(a*2.,1.-clamp(r*1.55,0.,1.))),src.a);`);
  fx('d_tunnel', 'Endless Tunnel', C, 'Flies down a tube made of your picture.', [['speed', 'Speed', .6, -3, 3], ['count', 'Repeats', 2, 1, 6], ['dark', 'Dark center', .6]],
    `vec2 p=centered(uv); float r=max(length(p),.02); float a=atan(p.y,p.x)/TAU; vec2 q=vec2(a*count,.28/r+time*speed); vec3 c=TM(q); c*=mix(1.,smoothstep(0.,.4,r),dark); o=vec4(c,src.a);`);
  fx('d_sphere', 'Crystal Ball', C, 'The picture inside a glass sphere.', [['size', 'Ball size', .42, .15, .7], ['blur', 'Blur outside', 24, 0, 60], ['spin', 'Spin', 0, -2, 2]],
    `vec2 p=centered(uv); float R=size*min(asp(),1.); float d=length(p)/R; vec3 bg=disc(uv,blur)*.55; if(d<1.){ float z=sqrt(1.-d*d); vec2 n=p/R; vec2 q=vec2(.5)-n/(1.+z*1.4)*.62; q.x=q.x+time*spin*.1; vec3 c=TM(q); c+=pow(max(0.,dot(normalize(vec3(n,z)),normalize(vec3(-.5,-.6,.6)))),24.)*.6; c*=.55+.45*pow(z,.4); c+=vec3(.2,.3,.4)*pow(d,6.); o=vec4(mix(c,bg,smoothstep(.985,1.,d)),src.a); } else o=vec4(bg,src.a);`);
  fx('d_droste', 'Picture In Picture', C, 'A frame inside a frame inside a frame.', [['zoom', 'Inner size', .62, .3, .9], ['speed', 'Speed', .4, -2, 2], ['twist', 'Twist', 0, -.5, .5]],
    `vec2 p=uv-.5; float m=max(abs(p.x),abs(p.y))*2.; float lv=log(max(m,.001))/log(zoom); float k=floor(lv+fract(time*speed)); float s=pow(zoom,k-fract(time*speed)); vec2 q=p/s; q=rot(twist*k)*q; vec3 c=TM(q+.5); float edge_=smoothstep(.0,.015,max(abs(q.x),abs(q.y))-zoom*.5); c*=mix(.75,1.,smoothstep(.0,.04,.5-max(abs(q.x),abs(q.y)))); o=vec4(c,src.a);`);
  fx('d_jelly', 'Jelly Wobble', C, 'Bouncy, elastic wobble.', [['amount', 'Amount', .65], ['speed', 'Speed', 7, 1, 16]],
    `float t=time*speed; vec2 p=uv-.5; float k=amount*.11; vec2 q=vec2(p.x*(1.+sin(t)*k*cos(p.y*PI)*1.6),p.y*(1.-sin(t)*k*cos(p.x*PI)*1.6)); q.x+=sin(p.y*9.+t*1.3)*k*.25; o=vec4(TM(q+.5),src.a);`);
  fx('d_shatter', 'Shattered Mirror', C, 'Cracked glass where every shard shows a shifted view.', [['amount', 'Shift', .5], ['scale', 'Shard count', 6, 2, 18], ['lines', 'Crack lines', .7]],
    `vec2 p=uv*vec2(asp(),1.)*scale; vec2 ip=floor(p), fp=fract(p); float d1=9.,d2=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 pt=g+hash2(ip+g); float d=length(pt-fp); if(d<d1){d2=d1;d1=d;id=ip+g;} else if(d<d2) d2=d; } vec2 j=hash2(id*3.1)-.5; vec2 q=(uv-.5)*(1.+j.x*.2*amount)+.5+j*.14*amount; vec3 c=TM(q)*(1.+(j.y)*.45*amount); float crack=1.-smoothstep(.0,.035,d2-d1); c=mix(c,vec3(.92,.96,1.),crack*lines); o=vec4(c,src.a);`);
  fx('d_crumple', 'Crumpled Paper', C, 'Printed on a creased sheet.', [['amount', 'Creases', .8], ['scale', 'Fold size', 4, 1, 10]],
    `vec2 p=uv*vec2(asp(),1.)*scale; float n=fbm(p+3.1); float e=.04; float dx=fbm(p+vec2(e,0.)+3.1)-n, dy=fbm(p+vec2(0.,e)+3.1)-n; vec2 q=uv+vec2(dx,dy)*amount*.35; float light=1.+(dx+dy)*amount*7.; float crease=smoothstep(.04,0.,abs(vnoise(p*1.7)-.5))*.22*amount; vec3 c=TM(q)*light+crease; c=mix(c,c*vec3(1.02,.99,.93)+.04,amount); o=vec4(clamp(c,0.,1.),src.a);`);
  fx('d_blinds', 'Venetian Slats', C, 'Slats of the picture tilt back and forth.', [['count', 'Slats', 16, 4, 50], ['amount', 'Tilt', .7], ['speed', 'Speed', 2, 0, 8], ['vert', 'Vertical', 0]],
    `vec2 u=vert>.5?uv.yx:uv; float n=floor(count); float i=floor(u.y*n); float f=fract(u.y*n)-.5; float a=sin(time*speed+i*.5)*amount*1.25; float c=cos(a); float g=f/max(c,.05); vec2 q=vec2(u.x+f*sin(a)*.18, (i+.5+g)/n); vec3 col=abs(g)<.5?T(vert>.5?q.yx:q)*(.45+.55*c)+max(0.,sin(a))*.16*(.5-f):vec3(0.); o=vec4(col,src.a);`);
  fx('d_flip3d', 'Card Spin', C, 'The frame turns in 3D like a card.', [['speed', 'Speed', .7, 0, 3], ['amount', 'Turn', .7], ['vert', 'Flip up and down', 0]],
    `float a=sin(time*speed*2.)*amount*1.35; vec2 p=uv-.5; if(vert>.5) p=p.yx; float persp=1.+p.x*sin(a)*.9; float c=cos(a); vec2 q=vec2(p.x/max(c,.08)/max(persp,.3),p.y/max(persp,.3)); if(vert>.5) q=q.yx; q+=.5; vec3 col=vec3(.02,.02,.03); if(q.x>=0.&&q.x<=1.&&q.y>=0.&&q.y<=1.) col=T(q)*(.55+.45*c)+max(0.,sin(a)*p.x)*.25; o=vec4(col,src.a);`);
  fx('d_flag', 'Waving Flag', C, 'The picture ripples like cloth in wind.', [['amount', 'Amount', .65], ['speed', 'Speed', 4, 0, 12], ['count', 'Folds', 3, 1, 9]],
    `float ph=uv.x*count*TAU-time*speed; float w=sin(ph+uv.y*3.); float k=amount*(.25+uv.x*.75); vec2 q=(uv-.5)*1.08+.5+vec2(cos(ph)*.012*k,w*.045*k); vec3 c=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?vec3(0.):T(q)*(1.+cos(ph+uv.y*3.)*.4*k); o=vec4(c,src.a);`);
  fx('d_drain', 'Black Hole', C, 'Everything spirals into a dark center.', [['amount', 'Strength', .7], ['cx', 'Position X', .5], ['cy', 'Position Y', .4], ['speed', 'Speed', 1, 0, 4]],
    `vec2 c=vec2(cx,cy); vec2 p=(uv-c)*vec2(asp(),1.); float d=length(p); float pull=amount*.09/(d+.06); p=p*rot(pull*3.+time*speed*pull*.6)*(1.+pull); vec3 col=TM(c+p/vec2(asp(),1.)); float hole=smoothstep(.05*amount,.11*amount,d); float ring=exp(-pow((d-.12*amount)*30.,2.)); o=vec4(col*hole+vec3(1.,.62,.25)*ring*amount*.8,src.a);`);
  fx('d_hexlens', 'Bee Eye', C, 'Hundreds of little lenses in a honeycomb.', [['size', 'Cell size', 60, 20, 180], ['amount', 'Lens strength', .8]],
    `vec2 p=uv*res/(size*unit); vec2 r=vec2(1.,1.732); vec2 h=r*.5; vec2 a=mod(p,r)-h, b=mod(p-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; float d=length(g); vec2 q=uv+g*(d*d*3.-.5)*amount*size*unit*1.6/res; vec3 c=TM(q); float bord=smoothstep(.45,.5,max(abs(g.x),dot(abs(g),normalize(r)))); c*=1.-bord*.6; c+=smoothstep(.2,0.,length(g+vec2(.15,.18)))*.12; o=vec4(c,src.a);`);
  fx('d_zigzag', 'Zigzag', C, 'Sharp sawtooth bends.', [['amount', 'Amount', .55], ['count', 'Teeth', 9, 2, 40], ['speed', 'Speed', .7, -4, 4]],
    `float s=abs(fract(uv.y*count+time*speed)-.5)*4.-1.; float s2=abs(fract(uv.x*count*.5-time*speed)-.5)*4.-1.; o=vec4(TM(uv+vec2(s*.05,s2*.012)*amount),src.a);`);
  fx('d_slicescale', 'Stacked Zoom', C, 'Horizontal bands each zoom by a different amount.', [['count', 'Bands', 7, 2, 24], ['amount', 'Amount', .6], ['speed', 'Speed', 1.4, 0, 6]],
    `float i=floor(uv.y*count); float z=1.+amount*.9*(.5+.5*sin(time*speed*2.+i*1.9)); float cy_=(i+.5)/count; vec2 q=vec2((uv.x-.5)/z+.5,cy_+(uv.y-cy_)/z); vec3 c=TM(q); float f=fract(uv.y*count); c*=1.-.5*step(f,.012*count/7.); o=vec4(c,src.a);`);
  fx('d_wavefold', 'Mirror Waves', C, 'The bottom becomes a rippling water reflection.', [['level', 'Water line', .62, .3, .95], ['amount', 'Ripple', .7], ['speed', 'Speed', 2, 0, 8]],
    `vec3 c=src.rgb; if(uv.y>level){ float d=uv.y-level; vec2 q=vec2(uv.x+sin(d*220./(1.+d*6.)-time*speed*3.)*.012*amount*(.3+d*4.),level-d*.9+sin(d*120.-time*speed*2.)*.006*amount); c=TM(q)*vec3(.6,.72,.88)*(1.-d*.7)+vec3(.0,.02,.05); c+=smoothstep(.006,0.,d)*.25; } o=vec4(c,src.a);`);

  C = 'Camera';
  fx('m_shake', 'Camera Shake', C, 'Handheld shake.', [['amount', 'Amount', .6], ['speed', 'Speed', 14, 1, 30], ['spin', 'Tilt', .4]],
    `float t=time*speed; vec2 off=(vec2(vnoise(vec2(t,1.)),vnoise(vec2(3.,t)))-.5)*.09*amount; float a=(vnoise(vec2(t,9.))-.5)*.2*spin*amount; o=vec4(TM(uncentered(centered(uv)*rot(a)/(1.+.1*amount))+off),src.a);`);
  fx('m_bass', 'Bass Hit Shake', C, 'A hard shake and zoom on every beat.', [['amount', 'Amount', .7], ['rate', 'Beats per second', 2, .5, 6]],
    `float e=pulse(rate,8.); float t=time*40.; vec2 off=(vec2(vnoise(vec2(t,1.)),vnoise(vec2(3.,t)))-.5)*.14*amount*e; vec2 p=(uv-.5)/(1.+e*amount*.18); vec3 c=TM(p+.5+off); c.r=TM(p+.5+off*1.6).r; c.b=TM(p+.5+off*.4).b; o=vec4(c,src.a);`);
  fx('m_punch', 'Zoom Punch', C, 'Snaps closer on each beat, then eases back.', [['amount', 'Amount', .65], ['rate', 'Beats per second', 2, .5, 6], ['decay', 'Settle speed', 6, 1, 20]],
    `float z=1.+amount*.4*pulse(rate,decay); o=texture(tex,(uv-.5)/z+.5);`);
  fx('m_zoomin', 'Slow Push In', C, 'A steady zoom in over the whole block.', [['amount', 'Zoom', .4], ['cx', 'Toward X', .5], ['cy', 'Toward Y', .4]],
    `float z=1.+amount*.9*prog; vec2 c=vec2(cx,cy); o=texture(tex,c+(uv-c)/z);`);
  fx('m_zoomout', 'Slow Pull Out', C, 'Starts close and pulls back.', [['amount', 'Zoom', .45], ['spin', 'Turn', .2, -1, 1]],
    `float k=1.-prog; float z=1.+amount*.9*k; o=vec4(TM(uncentered(centered(uv)*rot(spin*k*.5)/z)),src.a);`);
  fx('m_crash', 'Crash Zoom', C, 'Slams in fast, then settles.', [['amount', 'Zoom', .7], ['time_', 'Hit length', .22, .05, .8]],
    `float k=clamp(prog/time_,0.,1.); float e=1.-pow(1.-k,4.); float z=1.+amount*1.3*e*(1.-.25*smoothstep(0.,1.,(prog-time_)*2.)); vec2 p=uv-.5; float bl=(1.-k)*amount*.22; vec3 s=vec3(0.); for(int i=0;i<12;i++){ s+=TM(p/(z*(1.+bl*float(i)/11.))+.5);} o=vec4(s/12.,src.a);`);
  fx('m_spin', 'Slow Rotate', C, 'The frame turns steadily.', [['speed', 'Speed', .25, -2, 2], ['zoom', 'Zoom', 1.25, 1, 2.5]],
    `o=vec4(TM(uncentered(centered(uv)*rot(time*speed)/zoom)),src.a);`);
  fx('m_bounce', 'Head Nod', C, 'Bounces down and up with the beat.', [['amount', 'Amount', .6], ['rate', 'Beats per second', 2, .5, 6]],
    `float ph=beatAge<90.?min(beatAge*rate,1.):fract(time*rate); float b=sin(ph*PI)*(1.-ph*.3); vec2 p=(uv-.5)/1.12; p.y-=b*amount*.09; o=vec4(TM(p+.5),src.a);`);
  fx('m_pan', 'Side Pan', C, 'Drifts slowly from one side to the other.', [['amount', 'Distance', .6], ['dir', 'Right to left', 0], ['vert', 'Up and down', 0]],
    `float k=(prog-.5)*amount*.3*(dir>.5?-1.:1.); vec2 p=(uv-.5)/(1.+amount*.32)+.5; p+=vert>.5?vec2(0.,k):vec2(k,0.); o=texture(tex,p);`);
  fx('m_dutch', 'Beat Tilt', C, 'Flips to a new tilted angle on each beat.', [['amount', 'Tilt', .6], ['rate', 'Beats per second', 1.5, .5, 6], ['zoom', 'Zoom', 1.3, 1, 2]],
    `float n=floor(time*rate+.001); float a=(mod(n,2.)*2.-1.)*amount*.3*(.6+.4*hash1(n)); float e=pulse(rate,10.); o=vec4(TM(uncentered(centered(uv)*rot(a)/(zoom+e*.08))),src.a);`);
  fx('m_whip', 'Whip Pan', C, 'Sudden smeared swings, like a fast camera flick.', [['rate', 'Flicks per second', 1.4, .3, 4], ['amount', 'Strength', .8]],
    `float ph=fract(time*rate); float k=exp(-pow((ph-.12)*11.,2.)); float off=sin(ph*40.)*.0+ (ph<.12?ph/.12:-(1.-clamp((ph-.12)/.12,0.,1.)))*.16*amount*step(ph,.24); vec3 s=vec3(0.); for(int i=0;i<20;i++){ float f=float(i)/19.-.5; s+=TM(uv+vec2(off+f*k*.3*amount,0.)); } o=vec4(s/20.,src.a);`);
  fx('m_drift', 'Floating Camera', C, 'Soft, slow drifting, like filming from a boat.', [['amount', 'Amount', .7], ['speed', 'Speed', .8, 0, 3]],
    `float t=time*speed; vec2 off=vec2(sin(t*1.1)+sin(t*2.3)*.4,cos(t*.9)+sin(t*1.7)*.3)*.03*amount; float a=sin(t*.7)*.06*amount; o=vec4(TM(uncentered(centered(uv)*rot(a)/(1.+.14*amount))+off),src.a);`);
  fx('m_dolly', 'Vertigo Zoom', C, 'The background stretches while the middle stays put.', [['amount', 'Amount', .7], ['speed', 'Speed', .8, 0, 3]],
    `vec2 p=uv-.5; float d=length(centered(uv)); float z=1.+sin(time*speed*2.)*amount*.55*smoothstep(.08,.6,d); o=vec4(TM(p/z+.5),src.a);`);
  fx('m_step', 'Jump Cut Zoom', C, 'Jumps between close and wide framings.', [['rate', 'Cuts per second', 1.6, .3, 6], ['amount', 'Zoom', .6]],
    `float n=floor(time*rate+.001); float z=1.+amount*1.1*hash1(n*7.3); vec2 c=vec2(.5)+(hash2(vec2(n,3.))-.5)*.35*(1.-1./z); o=texture(tex,c+(uv-.5)/z);`);
})();

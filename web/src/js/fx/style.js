'use strict';
/* Blur, art styles, pixel art, text rasters and mirrored layouts. */
(() => {
  let C = 'Blur';
  fx('b_soft', 'Soft Blur', C, 'Out of focus.', [['radius', 'Radius', 22, 0, 70], ['keep', 'Keep middle sharp', 0]],
    `vec3 s=vec3(0.); for(int i=0;i<64;i++){ float fi=float(i)+.5; float a=fi*2.39996; s+=T(uv+vec2(cos(a),sin(a))*sqrt(fi/64.)*radius*unit/res);} s/=64.; o=vec4(mix(s,src.rgb,keep*(1.-smoothstep(.15,.45,length(uv-.5)))),src.a);`);
  fx('b_zoom', 'Zoom Blur', C, 'Rushing out from the middle.', [['amount', 'Amount', .65], ['spin', 'Spin instead', 0]],
    `vec3 s=vec3(0.); vec2 p=uv-.5; for(int i=0;i<32;i++){ float k=float(i)/31.*amount*.3; float a=k*spin*1.3; vec2 q=rot(a)*p*(1.-k*(1.-spin)); s+=TM(q+.5);} o=vec4(s/32.,src.a);`);
  fx('b_motion', 'Motion Smear', C, 'Drags the picture in one direction.', [['dist', 'Length', 110, 0, 400], ['angle', 'Direction', 0], ['lights', 'Light trails', .3]],
    `vec2 d=vec2(cos(angle*TAU),sin(angle*TAU))*dist*unit/res; vec3 s=vec3(0.), m=vec3(0.); for(int i=0;i<32;i++){ float k=float(i)/31.; vec3 v=TM(uv-d*k); s+=v; m=max(m,v*(1.-k*.6)); } s/=32.; o=vec4(mix(s,m,lights),src.a);`);
  fx('b_tiltshift', 'Toy Model', C, 'Sharp band in the middle, blurred above and below.', [['cy', 'Focus height', .48], ['width', 'Sharp band', .12, .01, .5], ['radius', 'Blur', 26, 4, 70]],
    `float k=smoothstep(width,width+.22,abs(uv.y-cy)); vec3 c=disc(uv,radius*k); vec3 h=rgb2hsv(c); h.y=clamp(h.y*1.35,0.,1.); o=vec4(clamp((hsv(h)-.5)*1.1+.51,0.,1.),src.a);`);
  fx('b_focuspulse', 'Focus Pulse', C, 'Blurs and snaps back on each beat.', [['radius', 'Blur', 40, 4, 90], ['rate', 'Beats per second', 2, .5, 6]],
    `float e=pulse(rate,5.); o=vec4(disc(.5+(uv-.5)/(1.+.07*e),radius*e),src.a);`);
  fx('b_hexbokeh', 'Lens Bokeh', C, 'Defocus where lights become six-sided shapes.', [['radius', 'Radius', 30, 4, 80], ['pop', 'Light pop', 1.4, 0, 3]],
    `vec3 s=vec3(0.); float w=0.; for(int i=0;i<91;i++){ float fi=float(i)+.5; float a=fi*2.39996; float r=sqrt(fi/91.); float hexr=.866/cos(mod(a,1.0472)-.5236); vec3 v=T(uv+vec2(cos(a),sin(a))*r*hexr*radius*unit/res); float k=1.+pow(lum(v),4.)*pop*14.; s+=v*k; w+=k; } o=vec4(s/w,src.a);`);
  fx('b_double', 'Double Vision', C, 'Seeing two of everything, swaying.', [['dist', 'Distance', 60, 0, 220], ['speed', 'Sway', 1.4, 0, 5], ['amount', 'Amount', .9]],
    `float t=time*speed; vec2 d=vec2(cos(t),sin(t*1.7)*.4)*dist*unit/res; vec3 c=(disc(uv+d,3.)+disc(uv-d,3.))*.5; o=vec4(mix(src.rgb,c,amount),src.a);`);
  fx('b_diffuse', 'Pixel Scatter', C, 'Fine grainy blur made of jumping pixels.', [['dist', 'Scatter', 34, 0, 120]],
    `vec2 n=vec2(hash(uv*res+fract(time*7.)),hash(uv*res+37.+fract(time*11.))); float r=sqrt(n.x)*dist*unit; o=vec4(TM(uv+vec2(cos(n.y*TAU),sin(n.y*TAU))*r/res),src.a);`);
  fx('b_rack', 'Focus In', C, 'Starts blurred and pulls into focus over the block.', [['radius', 'Blur', 60, 4, 120], ['reverse', 'Go out of focus', 0]],
    `float k=reverse>.5?prog:1.-prog; o=vec4(disc(uv,radius*k*k),src.a);`);
  fx('b_radialedge', 'Speed Blur', C, 'Only the edges rush; the middle stays clear.', [['amount', 'Amount', .8], ['safe', 'Clear middle', .28, 0, .6]],
    `vec2 p=uv-.5; float k=smoothstep(safe,safe+.3,length(p)); vec3 s=vec3(0.); for(int i=0;i<24;i++){ float f=float(i)/23.*amount*.22*k; s+=TM(.5+p*(1.-f)); } o=vec4(s/24.,src.a);`);
  fx('b_trails', 'Ghost Trails', C, 'Movement leaves fading copies. Builds up while playing.', [['amount', 'Length', .86, 0, .97]],
    `vec3 c=src.rgb; if(hasPrev>.5) c=mix(c,texture(other,uv).rgb,amount); else c=(c+T(uv-vec2(.02,0.))+T(uv+vec2(.02,0.)))/3.; o=vec4(c,src.a);`, { history: true });
  fx('b_lighttrails', 'Light Painting', C, 'Bright things paint streaks that fade. Builds up while playing.', [['amount', 'Length', .93, 0, .985], ['thresh', 'Threshold', .55], ['hue', 'Color drift', .02, 0, .2]],
    `vec3 old=hasPrev>.5?texture(other,uv+vec2(0.,1.5*unit/res.y)).rgb:vec3(0.); if(hasPrev<.5){ for(int i=1;i<14;i++){ vec3 v=T(uv-vec2(float(i)*7.*unit/res.x,0.)); old=max(old,v*step(thresh,lum(v))*(1.-float(i)/14.)); } } vec3 h=rgb2hsv(old); h.x=fract(h.x+hue); old=hsv(h); vec3 trail=old*amount*step(.04,lum(old)); o=vec4(max(src.rgb,trail*step(thresh*.6,max(old.r,max(old.g,old.b)))),src.a);`, { history: true });

  C = 'Art';
  fx('s_cartoon', 'Cartoon', C, 'Flat bright colors with dark outlines.', [['levels', 'Color steps', 4, 2, 9], ['ink', 'Line strength', 1.3, 0, 3]],
    `vec3 b=blur3(uv,2.5*unit); vec3 h=rgb2hsv(b); h.y=clamp(h.y*1.5,0.,1.); h.z=floor(h.z*levels+.6)/levels; vec3 c=hsv(h)*(1.-clamp(smoothstep(.15,.8,edge(uv,1.6))*ink,0.,1.)); o=vec4(c,src.a);`);
  fx('s_sketch', 'Pencil Sketch', C, 'Only the edges, drawn in pencil on paper.', [['weight', 'Line weight', 1.5, .5, 6], ['dark', 'Dark paper', 0]],
    `float e=smoothstep(.06,.5,edge(uv,weight)+(hash(floor(uv*res/(2.*unit))+floor(time*8.))-.5)*.08); float v=mix(.95-e,e,dark); float grain=(vnoise(uv*res/(3.*unit))-.5)*.1; o=vec4(vec3(v+grain*(1.-dark))*mix(vec3(1.,.98,.94),vec3(1.),dark),src.a);`);
  fx('s_poster', 'Screen Print', C, 'A few flat shades, like a printed poster.', [['levels', 'Levels', 4, 2, 10], ['punch', 'Punch', 1.35, .5, 2.5]],
    `vec3 c=clamp((blur3(uv,2.*unit)-.5)*punch+.5,0.,1.); c=floor(c*(levels-.001))/max(levels-1.,1.); o=vec4(c,src.a);`);
  fx('s_stamp', 'Rubber Stamp', C, 'Every pixel becomes one of two inks.', [['cut', 'Cut point', .42, .05, .95], ['grit', 'Grit', .22, 0, .6], ['hue', 'Ink color', .99]],
    `float l=lum(blur3(uv,1.2*unit))+(hash(floor(uv*res/(1.5*unit)))-.5)*grit+(fbm(uv*9.)-.5)*grit; vec3 ink=hsv(vec3(hue,.82,.72)); o=vec4(mix(ink,vec3(.96,.93,.85),step(cut,l)),src.a);`);
  fx('s_oil', 'Oil Paint', C, 'Thick painterly strokes.', [['size', 'Brush size', 8, 2, 18]],
    `vec2 d=vec2(size*unit)/res*.5; vec3 best=src.rgb; float bv=1e9; for(int q=0;q<4;q++){ vec2 dir=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.); vec3 m=vec3(0.), s=vec3(0.); for(int x=0;x<4;x++)for(int y=0;y<4;y++){ vec3 v=T(uv+dir*vec2(x,y)*d); m+=v; s+=v*v; } m/=16.; s=abs(s/16.-m*m); float var_=s.r+s.g+s.b; if(var_<bv){bv=var_;best=m;} } vec3 c=mix(vec3(lum(best)),best,1.25); o=vec4(c,src.a);`);
  fx('s_watercolor', 'Watercolor', C, 'Soft bleeding washes on rough paper.', [['bleed', 'Bleed', 18, 2, 50], ['paper', 'Paper texture', .8]],
    `vec2 j=(vec2(fbm(uv*14.),fbm(uv*14.+9.))-.5)*bleed*2.2*unit/res; vec3 c=disc(uv+j,bleed*.55); float e=edge(uv+j,5.); c=mix(c,c*c*.9,smoothstep(.1,.7,e)); c=screen(c,vec3(.14)); c=mix(vec3(lum(c)),c,1.12); float g=fbm(uv*res/(7.*unit)); c*=1.-paper*.3*(g-.35); o=vec4(clamp(c,0.,1.),src.a);`);
  fx('s_emboss', 'Embossed Stone', C, 'Raised relief carved in gray.', [['depth', 'Depth', 2.2, .3, 5], ['size', 'Width', 3, 1, 10], ['color', 'Keep color', .12]],
    `vec2 d=vec2(size*unit)/res; float v=.5+(lum(T(uv-d))-lum(T(uv+d)))*depth; vec3 c=mix(vec3(v),src.rgb+(v-.5),color); o=vec4(clamp(c,0.,1.),src.a);`);
  fx('s_metal', 'Liquid Chrome', C, 'Turns shapes into polished metal.', [['bands', 'Reflections', 3.2, 1, 8], ['speed', 'Flow', .25, 0, 2], ['hue', 'Tint', .58]],
    `float l=lum(disc(uv,9.)); vec2 g=sobel(uv,6.); float k=l*bands+g.x*.6-g.y*.4+time*speed; float v=.5+.5*cos(k*TAU); v=pow(v,1.6); vec3 c=mix(vec3(.03,.04,.06),vec3(.93,.96,1.),v); c+=(hsv(vec3(fract(hue+k*.07),.55,1.))-.5)*.3*(1.-v*.5); c+=pow(v,14.)*.4; o=vec4(clamp(c,0.,1.),src.a);`);
  fx('s_hatch', 'Cross Hatching', C, 'Shaded with layers of pen lines.', [['size', 'Line spacing', 10, 4, 28], ['color', 'Ink from video', .15]],
    `float l=smoothstep(.02,.9,lum(blur3(uv,2.*unit))); vec2 p=uv*res/unit+(vnoise(uv*res/(26.*unit))-.5)*5.; float s=size; float ink=0.; float w=s*.2; if(l<.82) ink=max(ink,smoothstep(w+.8,w-.8,abs(mod(p.x+p.y,s)-s*.5))); if(l<.6) ink=max(ink,smoothstep(w+.8,w-.8,abs(mod(p.x-p.y,s)-s*.5))); if(l<.4) ink=max(ink,smoothstep(w+.8,w-.8,abs(mod(p.y,s*.7)-s*.35))); if(l<.2) ink=max(ink,smoothstep(w*1.6,w*.6,abs(mod(p.x,s*.6)-s*.3))); vec3 col=mix(vec3(.08,.07,.1),src.rgb*.5,color); o=vec4(mix(vec3(.96,.94,.88),col,max(ink,smoothstep(.2,.7,edge(uv,1.4)))),src.a);`);
  fx('s_stipple', 'Stippling', C, 'Thousands of pen dots.', [['size', 'Dot grain', 4, 2, 12], ['hue', 'Ink', .63], ['color', 'Color strength', .5]],
    `vec2 id=floor(uv*res/(size*unit)); vec2 cu=(id+.5)*size*unit/res; float l=smoothstep(.05,.92,lum(T(cu))); float on=step(l,hash(id)*.96+.02); vec2 f=fract(uv*res/(size*unit))-.5; on*=smoothstep(.75,.4,length(f)); vec3 ink=mix(vec3(.05),hsv(vec3(hue,.85,.4)),color); o=vec4(mix(vec3(.97,.95,.9),ink,on),src.a);`);
  fx('s_stained', 'Stained Glass', C, 'Irregular colored panes with lead lines.', [['scale', 'Pane size', 40, 14, 120], ['lines', 'Lead width', 1, 0, 2]],
    `vec2 p=uv*res/(scale*unit); vec2 ip=floor(p), fp=fract(p); float d1=9.,d2=9.; vec2 site=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 pt=g+hash2(ip+g); float d=length(pt-fp); if(d<d1){d2=d1;d1=d;site=ip+pt;} else if(d<d2) d2=d; } vec3 c=T(site*scale*unit/res); c=mix(vec3(lum(c)),c,1.6); c*=1.08+.3*(1.-d1)-.14*hash(floor(site)); float lead=1.-smoothstep(.02,.07,d2-d1); o=vec4(mix(c,vec3(.03),lead*lines),src.a);`);
  fx('s_lowpoly', 'Low Poly', C, 'Rebuilt from flat triangles.', [['size', 'Triangle size', 46, 14, 130], ['shade', 'Facet shading', .5]],
    `vec2 p=uv*res/(size*unit); p.x+=floor(p.y)*.5; vec2 id=floor(p), f=fract(p); float up=step(f.x,f.y); vec2 cen=id+(up>.5?vec2(.33,.66):vec2(.66,.33)); cen.x-=floor(cen.y)*.5; vec3 c=T(cen*size*unit/res); c*=1.+(hash(id*2.+up)-.5)*shade*.45; o=vec4(c,src.a);`);
  fx('s_comic', 'Comic Book', C, 'Halftone color dots and heavy black lines.', [['size', 'Dot size', 9, 4, 22], ['ink', 'Ink lines', 1.2, 0, 3]],
    `vec3 b=blur3(uv,2.*unit); vec3 h=rgb2hsv(b); h.y=clamp(h.y*1.4,0.,1.); h.z=floor(h.z*3.+.7)/3.; vec3 c=hsv(h); vec2 p=rot(.5)*(uv*res)/(size*unit); float d=length(fract(p)-.5); float shadow=1.-smoothstep(.22,.62,lum(b)); c=mix(c,c*.45,smoothstep(shadow*.62,shadow*.62-.12,d)); float high=smoothstep(.6,.9,lum(b)); c=mix(c,vec3(1.),high*smoothstep(.3,.2,d)*.6); c*=1.-clamp(smoothstep(.2,.75,edge(uv,1.8))*ink,0.,1.); o=vec4(c,src.a);`);
  fx('s_warhol', 'Pop Art Panels', C, 'Four panels, each in its own bold colors.', [['speed', 'Color change', 0, 0, 4], ['levels', 'Flatness', 3, 2, 6]],
    `vec2 q=fract(uv*2.); vec2 id=floor(uv*2.); float k=id.x+id.y*2.+floor(time*speed); float l=floor(smoothstep(.05,.9,lum(T(q)))*(levels-.01))/(levels-1.); vec3 a=hsv(vec3(fract(k*.29+.62),.85,.45)); vec3 m=hsv(vec3(fract(k*.29+.95),.8,1.)); vec3 b=hsv(vec3(fract(k*.29+.14),.55,1.)); o=vec4(ramp3(l,a,m,b),src.a);`);
  fx('s_neonsketch', 'Neon Sketch', C, 'Glowing pastel lines on deep blue.', [['weight', 'Line weight', 2, 1, 6], ['amount', 'Glow', 1.2, 0, 3]],
    `vec2 g=sobel(uv,weight); float e=smoothstep(.1,.9,length(g)); vec3 col=hsv(vec3(fract(atan(g.y,g.x)/TAU+.55),.65,1.)); float halo=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; halo+=smoothstep(.2,1.,edge(uv+vec2(cos(a),sin(a))*8.*unit/res,weight)); } o=vec4(vec3(.02,.02,.09)+col*(e*1.2+halo/8.*amount*.55),src.a);`);
  fx('s_blueprint', 'Blueprint', C, 'White technical lines on blue grid paper.', [['size', 'Grid size', 60, 20, 160], ['weight', 'Line weight', 1.4, .5, 5]],
    `float e=smoothstep(.08,.55,edge(uv,weight)); vec2 p=uv*res/(size*unit); vec2 f=abs(fract(p)-.5); float grid=smoothstep(.5-1.4/size,.5,max(f.x,f.y))*.32; vec2 f5=abs(fract(p*5.)-.5); grid+=smoothstep(.5-4./size,.5,max(f5.x,f5.y))*.1; vec3 paper=vec3(.04,.22,.52)+(vnoise(uv*res/(4.*unit))-.5)*.05+lum(src.rgb)*.1; o=vec4(mix(paper,vec3(.9,.95,1.),clamp(e+grid,0.,1.)),src.a);`);
  fx('s_chalk', 'Chalkboard', C, 'Dusty chalk drawing on a green board.', [['weight', 'Line weight', 2.4, 1, 6]],
    `float e=smoothstep(.06,.5,edge(uv,weight)); float dust=vnoise(uv*res/(2.2*unit)); float chalk=e*smoothstep(.2,.65,dust)*1.35+smoothstep(.45,.95,lum(src.rgb))*smoothstep(.55,.9,vnoise(vec2(uv.x*res.x+uv.y*res.y,uv.x*res.x-uv.y*res.y)/vec2(2.,26.)/unit))*.55; vec3 board=vec3(.09,.19,.15)+(fbm(uv*5.)-.5)*.09; o=vec4(mix(board,vec3(.93,.94,.9),clamp(chalk,0.,1.)),src.a);`);
  fx('s_contour', 'Topographic Lines', C, 'Map contour lines that follow brightness.', [['count', 'Levels', 12, 4, 30], ['speed', 'Flow', .2, -2, 2], ['hue', 'Color', .47]],
    `float l=lum(disc(uv,10.))*count+time*speed; float l2=lum(disc(uv+vec2(2.*unit)/res,10.))*count+time*speed; float line=step(.5,abs(floor(l)-floor(l2))); float l3=lum(disc(uv+vec2(2.*unit,-2.*unit)/res,10.))*count+time*speed; line=max(line,step(.5,abs(floor(l)-floor(l3)))); vec3 col=hsv(vec3(fract(hue+floor(l)/count*.25),.7,1.)); o=vec4(vec3(.015,.03,.045)+col*line+col*floor(l)/count*.12,src.a);`);
  fx('s_engrave', 'Bank Note Engraving', C, 'Wavy lines that thicken in the shadows.', [['size', 'Line spacing', 9, 4, 22], ['hue', 'Ink color', .42]],
    `float l=smoothstep(.02,.95,lum(blur3(uv,1.5*unit))); float p=(uv.y*res.y/unit+sin(uv.x*res.x/unit/22.)*4.+lum(disc(uv,14.))*size*1.6)/size; float d=abs(fract(p)-.5)*2.; float ink=smoothstep((1.-l)+.12,(1.-l)-.12,d); o=vec4(mix(vec3(.94,.93,.84),hsv(vec3(hue,.75,.24)),ink),src.a);`);
  fx('s_charcoal', 'Charcoal', C, 'Smudged charcoal drawing.', [['smear', 'Smudge', 30, 0, 90], ['amount', 'Darkness', 1.2, .3, 2.5]],
    `vec2 d=vec2(.8,.6)*unit/res; float e=0., sh=0.; for(int i=-6;i<=6;i++){ float k=float(i)/6.; vec2 q=uv+d*k*smear; q+=(vnoise(q*res/(5.*unit))-.5)*9.*unit/res; e+=smoothstep(.08,.7,edge(q,3.)); sh+=1.-lum(T(q)); } e/=13.; sh/=13.; float grain=vnoise(uv*res/(2.5*unit)); float ink=clamp((e*1.6+pow(sh,2.6)*.75)*amount*(.55+.9*grain),0.,1.); o=vec4(mix(vec3(.9,.88,.83),vec3(.07,.065,.06),ink),src.a);`);
  fx('s_inkwash', 'Ink Wash', C, 'Sumi-e ink brush on rice paper.', [['spread', 'Ink spread', 22, 4, 60]],
    `vec2 j=(vec2(fbm(uv*22.),fbm(uv*22.+4.))-.5)*spread*unit*1.6/res; float l=lum(disc(uv+j,spread*.35)); float tone=l<.22?.92:l<.42?.6:l<.62?.26:0.; float brush=smoothstep(.2,.8,edge(uv+j*1.4,4.)); float ink=clamp(tone*(.8+.4*fbm(uv*6.))+brush*.7,0.,1.); vec3 paper=vec3(.95,.92,.85)-vnoise(uv*res/(3.*unit))*.06; float seal=step(length((uv-vec2(.86,.9))*vec2(asp(),1.)),.022); o=vec4(mix(mix(paper,vec3(.06,.07,.09),ink),vec3(.72,.1,.07),seal),src.a);`);
  fx('s_swirlpaint', 'Starry Strokes', C, 'Swirling brush strokes that follow the light.', [['len', 'Stroke length', 28, 6, 70], ['swirl', 'Swirl', 1.4, 0, 4]],
    `vec2 q=uv; vec3 acc=vec3(0.); for(int i=0;i<14;i++){ float n=vnoise(q*vec2(asp(),1.)*7.+floor(time*2.)*.17); vec2 g=sobel(q,5.); float a=n*TAU*swirl+atan(g.y,g.x+1e-4)*.3; q+=vec2(cos(a),sin(a))*len/14.*unit/res; acc+=TM(q); } vec3 c=acc/14.; c=mix(vec3(lum(c)),c,1.45); float stroke=vnoise(q*res/(4.*unit)); c*=.86+.32*stroke; o=vec4(clamp(c,0.,1.),src.a);`);
  fx('s_outline', 'Line Art', C, 'The video with a thick cartoon outline and nothing else.', [['weight', 'Line weight', 3.5, 1, 10], ['hue', 'Fill color', .12], ['fill', 'Fill', 1]],
    `float e=smoothstep(.18,.5,edge(uv,weight)); float l=lum(disc(uv,7.)); vec3 paper=mix(vec3(1.),hsv(vec3(hue,.55,1.)),fill*step(l,.5)); paper=mix(paper,hsv(vec3(fract(hue+.5),.6,.55)),fill*step(l,.2)); o=vec4(mix(paper,vec3(.04),e),src.a);`);

  C = 'Pixel & Text';
  fx('p_pixelate', 'Big Pixels', C, 'Large square mosaic.', [['size', 'Block size', 26, 4, 100]],
    `vec2 s=vec2(size*unit); o=texture(tex,(floor(uv*res/s)+.5)*s/res);`);
  fx('p_ascii', 'Color ASCII', C, 'Rebuilt out of text characters in the video\'s own colors.', [['size', 'Character size', 14, 6, 40], ['back', 'Background video', .1]],
    `vec2 cell=vec2(size*.65,size)*unit; vec2 id=floor(uv*res/cell); vec3 s=T((id+.5)*cell/res); float l=clamp(lum(s)*1.3,0.,1.); float ink=glyph(floor(l*9.99),fract(uv*res/cell)); o=vec4(s*1.55*ink+src.rgb*back,src.a);`);
  fx('p_greenascii', 'Terminal ASCII', C, 'Green text on black.', [['size', 'Character size', 13, 6, 40], ['hue', 'Color', .34]],
    `vec2 cell=vec2(size*.65,size)*unit; vec2 id=floor(uv*res/cell); float l=clamp(lum(T((id+.5)*cell/res))*1.25,0.,1.); float ink=glyph(floor(l*9.99),fract(uv*res/cell)); vec3 col=hsv(vec3(hue,.85,1.)); o=vec4(col*ink*(l*.85+.3)+col*.035,src.a);`);
  fx('p_inverseascii', 'Paper Typewriter', C, 'Black typed characters on cream paper.', [['size', 'Character size', 14, 7, 36]],
    `vec2 cell=vec2(size*.62,size)*unit; vec2 id=floor(uv*res/cell); float l=clamp(lum(T((id+.5)*cell/res))*1.1,0.,1.); vec2 f=fract(uv*res/cell)+(hash2(id)-.5)*.12; float ink=glyph(floor((1.-l)*9.99),f)*(.75+.25*hash(id+2.)); o=vec4(mix(vec3(.95,.92,.83),vec3(.1,.08,.1),ink),src.a);`);
  fx('p_symbols', 'Symbol Mosaic', C, 'Hearts, stars and shapes paint the picture.', [['size', 'Symbol size', 24, 10, 60], ['speed', 'Shuffle speed', 2, 0, 12]],
    `vec2 cell=vec2(size*unit); vec2 id=floor(uv*res/cell); vec3 s=T((id+.5)*cell/res); float g=38.+floor(hash(id+floor(time*speed))*10.); vec2 f=(fract(uv*res/cell)-.5)/(.55+.55*lum(s))+.5; float ink=(f.x>0.&&f.x<1.)?glyph(g,vec2(f.x,f.y)):0.; o=vec4(s*.2+s*1.5*ink,src.a);`);
  fx('p_matrix', 'Matrix Columns', C, 'Bright falling letters in front of the real video.', [['size', 'Character size', 22, 10, 50], ['speed', 'Fall speed', 1.2, 0, 4], ['hue', 'Color', .52]],
    `vec2 cell=vec2(size*.65,size)*unit; vec2 gp=uv*res/cell; vec2 id=floor(gp); float cs=hash(vec2(id.x,5.)); float head=fract(time*speed*(.12+cs*.3)+cs*7.)*(res.y/cell.y+22.); float d=head-id.y; float tail=d>0.?clamp(1.-d/13.,0.,1.):0.; tail*=step(.45,hash(vec2(id.x,floor(time*speed*.2+cs*3.)))); float ink=glyph(10.+floor(hash(id+floor(time*9.*cs))*22.),fract(gp)); vec3 col=hsv(vec3(hue,.75,1.)); o=vec4(screen(src.rgb*.62,col*ink*tail*1.4+vec3(1.)*ink*step(0.,d)*step(d,1.)*tail),src.a);`);
  fx('p_stardots', 'Dot Grid', C, 'A clean grid of colored dots on black.', [['size', 'Dot spacing', 18, 6, 50], ['twinkle', 'Twinkle', .35]],
    `float s=size*unit; vec2 id=floor(uv*res/s); vec3 v=T((id+.5)*s/res); float l=lum(v); float d=length(fract(uv*res/s)-.5); float r=.08+l*.46; float k=smoothstep(r,r-.14,d); float tw=1.-twinkle*step(.8,hash(id+floor(time*12.)))*.85; o=vec4(v*1.45*k*tw,src.a);`);
  fx('p_led', 'LED Wall', C, 'Giant video wall up close.', [['size', 'LED size', 22, 8, 60], ['glow', 'Glow', .7, 0, 2]],
    `float s=size*unit; vec2 id=floor(uv*res/s); vec3 v=T((id+.5)*s/res); vec2 f=fract(uv*res/s); float sub=floor(f.x*3.); vec3 m=vec3(sub==0.?1.:0.,sub==1.?1.:0.,sub==2.?1.:0.); float shape=smoothstep(.0,.12,f.y)*smoothstep(1.,.88,f.y)*smoothstep(0.,.12,fract(f.x*3.))*smoothstep(1.,.88,fract(f.x*3.)); o=vec4(v*m*shape*2.6+v*glow*.32,src.a);`);
  fx('p_hex', 'Hex Pixels', C, 'Honeycomb mosaic.', [['size', 'Cell size', 26, 8, 90], ['gap', 'Gaps', .12, 0, .4]],
    `vec2 p=uv*res/(size*unit); vec2 r=vec2(1.,1.732); vec2 h=r*.5; vec2 a=mod(p,r)-h, b=mod(p-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; vec3 c=T((p-g)*size*unit/res); float d=max(abs(g.x),dot(abs(g),normalize(r)))*2.; o=vec4(c*smoothstep(1.,1.-.08,d/(1.-gap)),src.a);`);
  fx('p_bricks', 'Toy Bricks', C, 'Built from plastic studded bricks.', [['size', 'Brick size', 30, 12, 80]],
    `float s=size*unit; vec2 id=floor(uv*res/s); vec3 v=T((id+.5)*s/res); v=floor(v*6.+.5)/6.; vec2 f=fract(uv*res/s)-.5; float d=length(f); float stud=smoothstep(.33,.29,d); float light=dot(normalize(f+1e-4),vec2(-.6,-.8)); vec3 c=v; c*=1.+stud*.12; c+=light*.28*smoothstep(.06,0.,abs(d-.31)); c-=smoothstep(.44,.5,max(abs(f.x),abs(f.y)))*.28; o=vec4(c,src.a);`);
  fx('p_stitch', 'Cross Stitch', C, 'Embroidered in colored thread.', [['size', 'Stitch size', 18, 8, 44]],
    `float s=size*unit; vec2 id=floor(uv*res/s); vec3 v=T((id+.5)*s/res); vec2 f=fract(uv*res/s)-.5; float a=smoothstep(.2,.1,abs(f.x-f.y)), b=smoothstep(.2,.1,abs(f.x+f.y)); float inb=step(max(abs(f.x),abs(f.y)),.45); float thread=max(a,b)*inb; vec3 cloth=vec3(.86,.83,.74)*(.93+.07*step(.0,f.x*f.y)); float sh=1.-.3*abs(f.x+(b>a?-f.y:f.y)); o=vec4(mix(cloth*(.55+.45*v),v*sh*1.12,thread),src.a);`);
  fx('p_diamond', 'Diamond Pixels', C, 'Tilted square mosaic with facets.', [['size', 'Size', 30, 8, 90]],
    `mat2 m=rot(.7854); vec2 p=m*(uv*res)/(size*unit); vec2 id=floor(p); vec3 c=T(transpose(m)*(id+.5)*size*unit/res); vec2 f=fract(p)-.5; c*=1.+(f.x+f.y)*.45; c+=smoothstep(.12,0.,length(f+.18))*.3*lum(c); o=vec4(c,src.a);`);
  fx('p_weave', 'Woven Fabric', C, 'The picture woven from strips.', [['size', 'Strip width', 28, 10, 70]],
    `float s=size*unit; vec2 p=uv*res/s; vec2 id=floor(p), f=fract(p); float over=mod(id.x+id.y,2.); vec3 h=T(vec2(uv.x,(id.y+.5)*s/res.y)); vec3 v=T(vec2((id.x+.5)*s/res.x,uv.y)); vec3 c=over<.5?h:v; float w=over<.5?f.y:f.x; float along=over<.5?f.x:f.y; c*=.55+.55*sin(w*PI); c*=.78+.22*sin(along*PI); o=vec4(c,src.a);`);
  fx('p_blocksort', 'Barcode Bars', C, 'Vertical bars whose width follows brightness.', [['size', 'Bar spacing', 20, 8, 60], ['color', 'Keep color', 1]],
    `float s=size*unit; float i=floor(uv.x*res.x/s); vec3 v=T(vec2((i+.5)*s/res.x,uv.y)); float w=clamp(lum(v)*1.15,.04,1.); float f=abs(fract(uv.x*res.x/s)-.5)*2.; float on=smoothstep(w+.08,w-.08,f); vec3 ink=mix(vec3(1.),v*1.35,color); o=vec4(ink*on,src.a);`);
  fx('p_linescreen', 'Line Screen', C, 'Horizontal lines that swell with light.', [['size', 'Line spacing', 14, 6, 40], ['hue', 'Color', .14], ['color', 'Single color', .0]],
    `float s=size*unit; float i=floor(uv.y*res.y/s); vec3 v=T(vec2(uv.x,(i+.5)*s/res.y)); float w=clamp(lum(v)*1.1,.03,1.); float f=abs(fract(uv.y*res.y/s)-.5)*2.; float on=smoothstep(w+.12,w-.12,f); vec3 ink=mix(v*1.4,hsv(vec3(hue,.75,1.)),color); o=vec4(ink*on,src.a);`);
  fx('p_rings', 'Ring Screen', C, 'Concentric circles that swell with light.', [['size', 'Ring spacing', 16, 6, 44], ['cx', 'Center X', .5], ['cy', 'Center Y', .4], ['speed', 'Speed', .5, -3, 3]],
    `vec2 p=(uv-vec2(cx,cy))*res/unit; float r=length(p)/size-time*speed; vec3 v=src.rgb; float w=clamp(lum(blur3(uv,4.*unit))*1.1,.04,1.); float f=abs(fract(r)-.5)*2.; o=vec4(v*1.4*smoothstep(w+.12,w-.12,f),src.a);`);

  C = 'Mirror & Split';
  fx('n_mirror', 'Mirror', C, 'One side reflects onto the other.', [['mode', 'Mirror type', 0, 0, 3, '0 left onto right, 1 top onto bottom, 2 four ways, 3 right onto left.'], ['center', 'Fold line', .5, .1, .9]],
    `vec2 q=uv; float m=floor(mode+.5); if(m==0.||m==2.) q.x=center-abs(uv.x-center); if(m==1.||m==2.) q.y=center-abs(uv.y-center); if(m==3.) q.x=center+abs(uv.x-center); o=vec4(TM(q),src.a);`);
  fx('n_kaleido', 'Kaleidoscope', C, 'Slices repeat in a star pattern.', [['count', 'Slices', 8, 2, 24], ['speed', 'Spin', .2, -2, 2], ['zoom', 'Zoom', 1, .4, 3]],
    `vec2 p=centered(uv); float a=atan(p.y,p.x)+time*speed; float w=TAU/floor(count); a=abs(mod(a,w)-w*.5); vec2 q=vec2(cos(a),sin(a))*length(p)/zoom; o=vec4(TM(uncentered(q)),src.a);`);
  fx('n_tile', 'Repeat Tiles', C, 'A wall of copies.', [['across', 'Across', 3, 1, 8], ['down', 'Down', 3, 1, 8], ['speed', 'Scroll', .2, -2, 2]],
    `vec2 n=vec2(floor(across+.5),floor(down+.5)); vec2 g=uv*n; float row=floor(g.y); g.x+=time*speed*(mod(row,2.)*2.-1.); vec2 q=fract(g); float m=max(n.x,n.y); vec2 c=(q-.5)*m/n+.5; o=texture(tex,clamp(c,0.,1.));`);
  fx('n_split3', 'Triple Stack', C, 'Three horizontal copies, each tinted.', [['color', 'Tint', .7], ['speed', 'Slide', .25, -2, 2]],
    `float i=floor(uv.y*3.); float f=fract(uv.y*3.); vec2 q=vec2(fract(uv.x+time*speed*(i-1.)*.3),(f-.5)/3.+.42); vec3 c=T(q); vec3 tint=i<.5?vec3(1.3,.55,.6):i<1.5?vec3(1.):vec3(.55,.8,1.35); c=mix(c,c*tint,color); c*=1.-step(f,.008); o=vec4(c,src.a);`);
  fx('n_columns', 'Three Columns', C, 'Three tall portraits side by side with different delays of zoom.', [['gap', 'Gap', .012, 0, .04], ['amount', 'Zoom difference', .5]],
    `float i=floor(uv.x*3.); float f=fract(uv.x*3.); float z=1.+amount*(i==1.?.0:.35)+.04*sin(time*2.+i*2.); vec2 q=vec2((f-.5)/3./z+.5,(uv.y-.5)/z+.5+(i==1.?0.:(i-1.)*.03)); vec3 c=T(q); if(i!=1.) c=mix(vec3(lum(c)),c,1.-amount); float g=gap*3.; c*=step(g,f)*step(f,1.-g); o=vec4(c,src.a);`);
  fx('n_quad', 'Four Way Mirror', C, 'A symmetric bloom from the center.', [['zoom', 'Zoom', 1.2, .5, 3], ['speed', 'Drift', .4, 0, 2]],
    `vec2 p=abs(uv-.5)/zoom; vec2 q=vec2(.5)-p+vec2(sin(time*speed),cos(time*speed*.8))*.08; o=vec4(TM(q),src.a);`);
  fx('n_rotsym', 'Pinwheel', C, 'The picture repeated around a circle.', [['count', 'Copies', 5, 2, 12], ['speed', 'Spin', .3, -2, 2]],
    `vec2 p=centered(uv); float a=atan(p.y,p.x)-time*speed; float w=TAU/floor(count); a=mod(a,w)-w*.5-1.5708; o=vec4(TM(uncentered(vec2(cos(a),sin(a))*length(p))),src.a);`);
  fx('n_clones', 'Side Clones', C, 'See-through copies trail off both sides.', [['amount', 'Amount', .85], ['spread', 'Spacing', .14, 0, .45], ['count', 'Copies', 3, 1, 5], ['swing', 'Swing', .5]],
    `vec3 c=src.rgb; for(int i=5;i>=1;i--){ if(float(i)>count) continue; float off=float(i)*spread*(1.+sin(time*3.)*swing*.5); float k=amount*(1.-float(i-1)/(count+1.))*.75; for(int s=-1;s<2;s+=2){ vec2 q=uv+vec2(off*float(s),0.); if(q.x<0.||q.x>1.) continue; vec3 v=T(q); c=mix(c,v,k*(1.-smoothstep(.15,.7,lum(v)))); } } o=vec4(c,src.a);`);
  fx('n_diagonal', 'Diagonal Split', C, 'Two differently colored halves along a slant.', [['angle', 'Slant', .08], ['shift', 'Shift', 60, 0, 200], ['hue', 'Second color', .62]],
    `vec2 d=vec2(cos(angle*TAU),sin(angle*TAU)); float side=dot(centered(uv),d); vec2 q=uv; if(side>0.) q+=vec2(-d.y,d.x)*shift*unit/res; vec3 c=TM(q); if(side>0.) c=mix(vec3(lum(c)),c*hsv(vec3(hue,.7,1.))*1.5,.85); c=mix(c,vec3(1.),smoothstep(4.*unit/res.y,0.,abs(side))); o=vec4(c,src.a);`);
  fx('n_panels', 'Comic Panels', C, 'The frame cut into offset panels with white gutters.', [['gap', 'Gutter', .014, 0, .05], ['speed', 'Change rate', 1, 0, 6]],
    `float t=floor(time*speed); float ysplit=.42+.16*hash1(t); float top=step(uv.y,ysplit); float xs=top>.5?.35+.3*hash1(t+1.):.35+.3*hash1(t+2.); float left=step(uv.x,xs); vec2 id=vec2(left,top); float z=1.+.45*hash(id+t); vec2 c=vec2(.5)+(hash2(id+t+3.)-.5)*.2; vec3 col=TM(c+(uv-vec2(left>.5?xs*.5:(1.+xs)*.5, top>.5?ysplit*.5:(1.+ysplit)*.5))/z); float g=max(step(abs(uv.y-ysplit),gap*.6),step(abs(uv.x-xs),gap*.6*res.y/res.x)); g=max(g,step(min(min(uv.x,1.-uv.x)*asp(),min(uv.y,1.-uv.y)),gap)); o=vec4(mix(col,vec3(.97),g),src.a);`);
  fx('n_filmstrip', 'Contact Sheet', C, 'Scrolling strips of film frames.', [['cols', 'Strips', 3, 1, 6], ['speed', 'Scroll', .2, -1.5, 1.5]],
    `float n=floor(cols); float i=floor(uv.x*n); float fx_=fract(uv.x*n); float y=uv.y*n+time*speed*n*(mod(i,2.)*2.-1.)+i*.37; float fy=fract(y); vec3 c=vec3(.025); float inx=step(.12,fx_)*step(fx_,.88), iny=step(.05,fy)*step(fy,.95); if(inx*iny>.5) c=T(vec2((fx_-.12)/.76,(fy-.05)/.9)); else if(fx_<.09||fx_>.91){ float h=step(.3,fract(y*6.))*step(fract(y*6.),.7)*step(.025,min(fx_,1.-fx_))*step(min(fx_,1.-fx_),.07); c=mix(c,vec3(.85),h); } o=vec4(c,src.a);`);
  fx('n_shutter', 'Offset Stripes', C, 'Vertical stripes slide to show neighboring parts of the picture.', [['count', 'Stripes', 12, 3, 40], ['amount', 'Offset', .5], ['speed', 'Speed', 1.5, 0, 6]],
    `float i=floor(uv.x*count); float off=sin(time*speed+i*.8)*amount*.16; vec2 q=vec2(uv.x,uv.y+off*(mod(i,2.)*2.-1.)); vec3 c=TM(q); c*=.86+.14*smoothstep(0.,.12,fract(uv.x*count)); o=vec4(c,src.a);`);
})();

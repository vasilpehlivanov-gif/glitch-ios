'use strict';
/* Color grades and color tricks. */
(() => {
  const C = 'Color';
  const A = ['amount', 'Amount', 1];
  const grade = (id, name, help, body, extra = []) => fx(id, name, C, help, [A, ...extra], `vec3 c=src.rgb; float l=lum(c); ${body} o=vec4(mix(src.rgb,clamp(c,0.,1.),amount),src.a);`);
  fx('c_adjust', 'Adjust Picture', C, 'Brightness, contrast, color strength and warmth.', [['bright', 'Brightness', .06, -1, 1], ['contrast', 'Contrast', 1.15, 0, 2.5], ['sat', 'Saturation', 1.15, 0, 2.5], ['temp', 'Temperature', 0, -1, 1], ['tint', 'Tint', 0, -1, 1], ['lift', 'Fade', 0, 0, 1]],
    `vec3 c=src.rgb; c+=bright*.5; c=(c-.5)*contrast+.5; c=mix(vec3(lum(c)),c,sat); c+=vec3(temp,0.,-temp)*.18+vec3(tint*.5,-tint,tint*.5)*.12; c=mix(c,c*.75+.16,lift); o=vec4(clamp(c,0.,1.),src.a);`);
  fx('c_duotone', 'Duotone', C, 'Repaints everything with two colors.', [A, ['hueA', 'Shadow color', .66], ['hueB', 'Light color', 0], ['punch', 'Punch', 1.3, .5, 3]],
    `float l=clamp((lum(src.rgb)-.5)*punch+.5,0.,1.); vec3 a=hsv(vec3(hueA,.85,.3)), b=hsv(vec3(hueB,.55,1.)); vec3 c=mix(mix(vec3(0),a,smoothstep(0.,.5,l)),b,smoothstep(.4,1.,l)); o=vec4(mix(src.rgb,c,amount),src.a);`);
  fx('c_negative', 'Negative', C, 'Flips light and dark.', [A, ['mono', 'Black and white', 0]], `vec3 c=1.-src.rgb; c=mix(c,vec3(lum(c)),mono); o=vec4(mix(src.rgb,c,amount),src.a);`);
  fx('c_onecolor', 'Keep One Color', C, 'Black and white except for one color.', [A, ['hue', 'Color to keep', 0], ['range', 'Range', .07, .01, .3], ['boost', 'Boost', 1.4, .5, 2.5]],
    `vec3 h=rgb2hsv(src.rgb); float d=abs(fract(h.x-hue+.5)-.5); float k=(1.-smoothstep(range,range*1.6,d))*smoothstep(.25,.45,h.y)*smoothstep(.08,.2,h.z); vec3 g=vec3(clamp((lum(src.rgb)-.5)*1.25+.5,0.,1.)); vec3 c=mix(g,clamp(hsv(vec3(h.x,h.y*boost,h.z)),0.,1.),k); o=vec4(mix(src.rgb,c,amount),src.a);`);
  grade('c_tealorange', 'Teal and Orange', 'The blockbuster look: cool shadows, warm skin.', `c=mix(c,mix(vec3(0.,.33,.42),vec3(1.,.62,.28),smoothstep(.15,.85,l))*(l*1.45+.08),.62); c=(c-.5)*1.12+.5;`);
  grade('c_noir', 'Film Noir', 'Deep, hard black and white.', `l=dot(c,vec3(.5,.4,.1)); l=smoothstep(.12,.82,l); l*=1.-.75*dot(uv-.5,uv-.5)*2.2; c=vec3(l);`);
  grade('c_bleach', 'Bleach Bypass', 'Silvery, gritty and low in color.', `vec3 b=vec3(l); c=overlayB(c,b); c=mix(c,vec3(lum(c)),.45); c=(c-.5)*1.2+.52;`);
  grade('c_cross', 'Cross Process', 'Wrong-chemistry film: green-yellow lights, blue shadows.', `c.r=smoothstep(.04,.96,c.r); c.g=smoothstep(.0,.9,c.g)*1.04; c.b=c.b*.62+.19; c=mix(vec3(lum(c)),c,1.3);`);
  grade('c_sunkissed', 'Sun Kissed', 'Warm afternoon light with soft contrast.', `c=c*vec3(1.16,1.02,.82)+vec3(.06,.03,0.); c=screen(c,vec3(.35,.2,.05)*smoothstep(1.1,0.,length(uv-vec2(.85,.1))));`);
  grade('c_winter', 'Cold Winter', 'Blue, pale and crisp.', `c=mix(vec3(l),c,.55)*vec3(.84,.97,1.2)+vec3(0.,.02,.07); c=(c-.5)*1.14+.53;`);
  grade('c_golden', 'Golden Hour', 'Everything bathed in gold.', `vec3 g=ramp3(l,vec3(.12,.05,.02),vec3(.82,.45,.12),vec3(1.,.93,.66)); c=mix(c,g,.7);`);
  grade('c_moodygreen', 'Moody Green', 'Underlit, green and cinematic.', `c=mix(vec3(l),c,.68); c=c*vec3(.82,1.0,.83); c=pow(c,vec3(1.22,1.08,1.25)); c+=vec3(.0,.035,.03)*(1.-l);`);
  grade('c_pinkdream', 'Pink Dream', 'Soft rose highlights and purple shadows.', `vec3 soft=disc(uv,20.); c=screen(c,soft*.3); c=mix(c,c*vec3(1.15,.82,1.08)+vec3(.14,.02,.13),.8);`);
  grade('c_cyber', 'Cyber Neon', 'Magenta lights against electric blue shadows.', `vec3 g=mix(vec3(.02,.05,.55),vec3(1.,.1,.75),smoothstep(.1,.75,l)); g=mix(g,vec3(.5,1.,1.),smoothstep(.72,1.,l)); c=mix(c,g*(l*.9+.35),.82);`);
  grade('c_infrared', 'Infrared Film', 'Plants turn pink and skies turn deep.', `vec3 h=rgb2hsv(c); float veg=1.-smoothstep(.08,.18,abs(h.x-.28)); h.x=mix(h.x,.93,veg); h.y=mix(h.y,h.y*.6+.25,veg); h.z=mix(h.z,clamp(h.z*1.35,0.,1.),veg); h.z*=1.-.45*(1.-smoothstep(.05,.14,abs(h.x-.6))); c=hsv(h); c=c.rgb*vec3(1.08,.96,1.02);`);
  grade('c_solarize', 'Solarize', 'Highlights flip into strange metallic colors.', `c=mix(c,1.-c,smoothstep(.42,.62,c)); c=(c-.3)*1.7+.3; c=mix(vec3(lum(c)),c,1.5);`);
  grade('c_sunset', 'Sunset Map', 'Paints brightness with sunset colors.', `c=ramp4(l,vec3(.09,0.,.2),vec3(.6,.05,.35),vec3(1.,.42,.1),vec3(1.,.93,.55));`);
  grade('c_ocean', 'Deep Ocean', 'Underwater blues and aqua.', `c=ramp4(l,vec3(0.,.02,.09),vec3(0.,.2,.38),vec3(.05,.65,.62),vec3(.85,1.,.95));`);
  grade('c_vapor', 'Vaporwave', 'Purple, pink and mint gradient.', `c=ramp4(l,vec3(.16,.02,.35),vec3(.7,.2,.7),vec3(1.,.5,.72),vec3(.6,1.,.93)); c=mix(c,c*(.7+.6*uv.y),.5);`);
  grade('c_toxic', 'Toxic', 'Black, acid green and yellow.', `c=ramp4(smoothstep(.05,.95,l),vec3(0.),vec3(.03,.24,.02),vec3(.45,.95,0.),vec3(.98,1.,.62));`);
  fx('c_acidcycle', 'Color Cycle', C, 'Brightness bands that keep changing color.', [A, ['speed', 'Speed', .35, 0, 3], ['count', 'Color bands', 1.6, .5, 6]],
    `float l=lum(src.rgb); vec3 c=hsv(vec3(fract(l*count+time*speed),.85,smoothstep(0.,.35,l))); o=vec4(mix(src.rgb,c,amount),src.a);`);
  fx('c_rainbow', 'Rainbow Sweep', C, 'A moving rainbow tints the picture.', [A, ['speed', 'Speed', .25, 0, 2], ['angle', 'Direction', .12], ['scale', 'Repeats', 1.2, .2, 5]],
    `float k=dot(uv-.5,vec2(cos(angle*TAU),sin(angle*TAU)))*scale+time*speed; vec3 h=hsv(vec3(fract(k),.75,1.)); vec3 c=mix(src.rgb,overlayB(src.rgb,h),.9); o=vec4(mix(src.rgb,c,amount),src.a);`);
  grade('c_technicolor', 'Three Strip', 'Rich old-Hollywood color.', `float r=c.r-(c.g+c.b)*.5*.55+(c.g+c.b)*.5*.55; vec3 m=vec3(c.r-(c.g+c.b)*.35+.3*c.r, c.g-(c.r+c.b)*.3+.3*c.g, c.b-(c.r+c.g)*.3+.3*c.b); c=mix(c,clamp(m*1.12+.06,0.,1.),.85); c=mix(vec3(lum(c)),c,1.25);`);
  grade('c_matrix', 'Digital Green', 'The green-tinted hacker grade.', `c=vec3(pow(l,1.45)*.75,pow(l,.9)*1.08,pow(l,1.35)*.72);`);
  fx('c_beatpop', 'Beat Color Pop', C, 'Color drains away, then bursts back on every beat.', [['rate', 'Beats per second', 2, .5, 6], ['boost', 'Boost', 1.8, 1, 3]],
    `float e=pulse(rate,5.); float l=lum(src.rgb); vec3 c=mix(vec3(l)*.8,mix(vec3(l),src.rgb,boost),e); o=vec4(clamp(c,0.,1.),src.a);`);
  grade('c_pastel', 'Pastel', 'Light, soft candy colors.', `vec3 h=rgb2hsv(c); h.y=min(h.y*.75+.06,.55); h.z=h.z*.55+.45; c=hsv(h); c+=vec3(.04,.0,.05);`);
  grade('c_hicontrast', 'Stark Mono', 'Almost pure black and white with a little gray.', `l=smoothstep(.34,.6,dot(c,vec3(.3,.6,.1))); c=vec3(l);`);
  fx('c_clarity', 'Crunchy Detail', C, 'Makes textures and edges jump out.', [['amount', 'Amount', 1.6, 0, 4], ['size', 'Detail size', 10, 2, 40]],
    `vec3 b=disc(uv,size); vec3 c=src.rgb+(src.rgb-b)*amount; c=mix(vec3(lum(c)),c,1.08); o=vec4(clamp(c,0.,1.),src.a);`);
  grade('c_faded', 'Washed Memory', 'Lifted blacks and quiet color.', `c=mix(vec3(l),c,.62); c=c*.66+vec3(.2,.19,.22);`);
  fx('c_splittone', 'Split Tone', C, 'Different colors for shadows and highlights.', [A, ['hueA', 'Shadow color', .58], ['hueB', 'Light color', .09], ['strength', 'Strength', .55]],
    `float l=lum(src.rgb); vec3 c=src.rgb; c+=(hsv(vec3(hueA,1.,1.))-.5)*strength*(1.-l)*.5; c+=(hsv(vec3(hueB,1.,1.))-.5)*strength*l*.5; o=vec4(mix(src.rgb,clamp(c,0.,1.),amount),src.a);`);
  grade('c_xray', 'X-Ray', 'Glowing blue-white see-through look.', `float v=pow(1.-l,2.2)*.8+smoothstep(.1,.7,edge(uv,1.8)); c=vec3(.55,.83,1.)*v*1.1+vec3(.0,.015,.05);`);
  fx('c_huespin', 'Hue Spin', C, 'Rotates every color around the wheel.', [A, ['hue', 'Start color', .33], ['speed', 'Spin speed', 0, 0, 2]],
    `vec3 h=rgb2hsv(src.rgb); h.x=fract(h.x+hue+time*speed); o=vec4(mix(src.rgb,hsv(h),amount),src.a);`);
  grade('c_redroom', 'Red Room', 'Only red light survives.', `l=smoothstep(.02,.9,l); c=vec3(l*1.25,pow(l,3.)*.35,pow(l,3.)*.3);`);
  grade('c_tritone', 'Poster Tritone', 'Navy, coral and cream.', `l=smoothstep(.08,.85,l); c=l<.33?vec3(.05,.07,.25):l<.68?vec3(.95,.3,.27):vec3(.99,.93,.76);`);
  fx('c_quadtint', 'Four Corner Tint', C, 'A different color glows in from each corner.', [A, ['speed', 'Turn speed', .2, 0, 2]],
    `float t=time*speed; vec3 a=hsv(vec3(fract(t),.8,1.)),b=hsv(vec3(fract(t+.25),.8,1.)),d=hsv(vec3(fract(t+.5),.8,1.)),e=hsv(vec3(fract(t+.75),.8,1.)); vec3 g=mix(mix(a,b,uv.x),mix(d,e,uv.x),uv.y); vec3 c=mix(src.rgb*g*1.35,screen(src.rgb,g*.25),.35); o=vec4(mix(src.rgb,c,amount),src.a);`);
})();

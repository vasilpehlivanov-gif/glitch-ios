'use strict';
/* Moving pictures drawn by the graphics card for the startup animation and the start page. */
class Shade {
  constructor(canvas, frag, opts = {}) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, ...opts });
    if (!gl) throw new Error('no WebGL2');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 o;uniform vec2 R;uniform float T;uniform vec3 C;' + SHADE_LIB + frag)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray()); this.loc = {};
  }
  texture(src) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  size(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  draw(t, u = {}) {
    const gl = this.gl, at = n => this.loc[n] ?? (this.loc[n] = gl.getUniformLocation(this.p, n));
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.uniform2f(at('R'), this.cv.width, this.cv.height); gl.uniform1f(at('T'), t); gl.uniform3fv(at('C'), accentRGB());
    for (const k in u) { const v = u[k]; typeof v === 'number' ? gl.uniform1f(at(k), v) : gl['uniform' + v.length + 'fv'](at(k), v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  kill() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
const accentRGB = () => { const h = (ACCENTS[opt('accent')] || ACCENTS.red)[1]; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const SHADE_LIB = `
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
float easeOut(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,4.);}
`;

/* The logo is a texture: red channel plain letters, green channel broken letters.
   A line of light opens, slices of the word fly in, they slam together and the word breaks. */
const SPLASH_FRAG = `
uniform sampler2D L;uniform float W,K;
const float HIT=1.42;
vec2 logo(vec2 p,float lod){vec2 u=vec2(p.x*.5+.5,p.y*K*.5+.5);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec2(0);return textureLod(L,u,lod).rg;}
float pulse(float t,float c,float d){return step(c,t)*step(t,c+d);}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),p=(f-.5*R)/W*2.;float t=T,hit=t-HIT,on=step(0.,hit),k=on*exp(-hit*6.5),ft=floor(t*30.);
  vec2 q=p;
  p+=k*.045*vec2(sin(hit*95.),cos(hit*81.));
  p*=1.+on*-.16*exp(-hit*7.)+.02*(1.-smoothstep(0.,2.7,t));
  float d=length(p*vec2(1.,1.3)),ring=on*exp(-pow((d-hit*3.6)*6.,2.))*exp(-hit*2.);
  p-=normalize(p+1e-4)*ring*.16;
  float g=pulse(t,1.92,.13)+pulse(t,2.3,.1)*1.3+pulse(t,2.46,.05);
  float row=floor(p.y*16.+h1(ft)*4.),sl=(h1(row+ft*7.3)-.5)*step(.5,h1(row*3.1+ft));p.x+=g*sl*.4;
  float band=floor((p.y+3.)*(13.+9.*h1(floor(p.y*3.)))),s=h1(band*1.71),tb=.48+s*.5,e=easeOut((t-tb)/.4),dir=h1(band*9.13)>.5?1.:-1.;
  float off=(1.-e)*dir*2.6*(1.-on),vis=max(step(tb,t),on),run=(1.-e)*(1.-on);
  float split=.0015+run*.09+k*.05+g*.03;
  vec3 a=vec3(0);float wsum=0.;
  for(int i=0;i<13;i++){float j=float(i)/12.-.5,w=1.-abs(j)*.8;vec2 z=vec2(p.x-off+j*run*.7,p.y);vec2 r=logo(z+vec2(split,0),run*4.5),m=logo(z,run*4.5),b=logo(z-vec2(split,0),run*4.5);a+=w*vec3(mix(r.x,r.y,on),mix(m.x,m.y,on),mix(b.x,b.y,on));wsum+=w;}
  a=a/wsum*vis;
  float hot=on*exp(-hit*3.4);
  vec3 base=mix(vec3(.93,.95,1.),mix(C,vec3(1),clamp(hot*1.5,0.,1.)),on);
  vec3 col=base*a.g+vec3(1.,.1,.25)*max(a.r-a.g,0.)+vec3(.05,.75,1.)*max(a.b-a.g,0.);
  col*=1.+run*.8+.5*hot;
  float gl=0.;for(int i=0;i<7;i++){float j=float(i)/6.-.5;gl+=dot(logo(p+vec2(j*.5,0),5.),vec2(1.-on,on))*(1.-abs(j)*1.4);}
  float sweep=exp(-pow((p.x+p.y*.4-(t-2.02)*5.+1.2)*7.,2.));col+=a.g*sweep*.75*on;
  col+=C*gl*(.05*vis*step(.6,t)*(1.-on)+on*(.055+.3*hot+g*.05));
  float lw=2.6*easeOut((t-.1)/.42),amp=step(.1,t)*(1.-smoothstep(.55,1.05,t))*(.72+.28*h1(ft));
  float line=(exp(-abs(q.y)*150.)*1.6+exp(-abs(q.y)*17.)*.35)*smoothstep(lw,lw-.35,abs(q.x))*amp;col+=line*mix(vec3(1),C,.35);
  col+=on*exp(-hit*3.)*(exp(-abs(q.y)*26.)*1.1+exp(-abs(q.y)*5.)*.3)*mix(C,vec3(1),.3*hot);
  float ang=atan(p.y,p.x)*34.,id=floor(ang),sp=.7+2.9*h1(id*3.3),rr=hit*sp*exp(-hit*.55)+.12,len=.05+.16*h1(id*5.7);
  float spark=on*step(.42,h1(id*7.7))*smoothstep(.5,.1,abs(fract(ang)-.5)*(.4+d))*smoothstep(len,0.,abs(d-rr))*exp(-hit*2.4);col+=spark*mix(C,vec3(1.,.85,.8),.55)*1.5;
  float bands=pow(vn(vec2(q.x*.7+t*.35,floor(q.y*46.)*.37+floor(t*9.)*.03)),3.);
  col+=on*C*bands*.34*exp(-abs(q.y)*1.5)*exp(-hit*.9);
  col+=ring*C*.28;col+=k*k*.62*mix(C*C,C,.5);
  col+=step(.965,h2(vec2(floor(q.y*70.),ft)))*(run*vis*.12+g*.09);
  col*=.94+.06*sin(f.y*3.14159*.5);col+=(h2(f+ft)-.5)*.035*smoothstep(.05,.3,t);
  col*=1.-smoothstep(2.72,2.86,t);
  col=col/(1.+max(max(col.r,col.g),col.b)*.12)*1.1;
  o=vec4(col,1);
}`;

/* Start page banner: long smears of light, like a frozen signal. The pointer tears them. */
const BANNER_FRAG = `
uniform vec2 M;uniform float P,Q;
vec3 ramp(float x){vec3 a=C*.55,b=mix(C,vec3(1.,.25,.55),.25)*1.05,c=vec3(.55,.14,.95),d=vec3(.1,.2,1.),e=vec3(.03,.03,.16);
  x=clamp(x,0.,1.)*4.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):mix(d,e,x-3.);}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),u=f/R.y;float asp=R.x/R.y,t=T*.12;vec2 m=vec2(M.x*asp,M.y);
  float rowH=1./(34.),r=floor(u.y/rowH),jit=h1(r*1.37+floor(T*1.5+h1(r)*9.)*.11);
  float near=exp(-pow((u.y-m.y)*3.4,2.))*exp(-pow((u.x-m.x)*.85,2.))*P;
  float tear=(near*1.1+Q*exp(-pow((u.y-.5)*3.,2.)))*(jit-.5);
  vec2 v=vec2(u.x+tear*1.1,u.y);
  float seg=mix(.05,.9,pow(h1(r*2.9),2.)),cut=smoothstep(.45,.8,vn(vec2(v.x*.5-t*1.4,r*.21+t))) ;
  float hx=mix(v.x,floor(v.x/seg+h1(r)*3.)*seg,cut*.85);
  float w=fbm(vec2(hx*.75-t,v.y*1.3+t*.7)),w2=fbm(vec2(hx*1.1+w*2.2+t*.6,v.y*.9-w*1.5));
  float x=hx/asp*.78+w2*.62-.2;
  vec3 col=ramp(x);
  float silk=pow(abs(sin((w2*3.2+v.y*1.1-hx*.35+t)*3.14159)),7.);col+=silk*mix(vec3(1.,.55,.6),vec3(.5,.6,1.),clamp(x,0.,1.))*.42*(1.-cut*.4);
  float thin=pow(vn(vec2(hx*.6-t*3.,f.y*.42)),6.);col+=thin*.55*cut;
  col=mix(col,col.gbr*1.1,near*step(.72,jit)*.8);
  col*=.82+.25*w;col*=1.-.32*smoothstep(.55,1.1,abs(u.y-.5)*2.);
  col+=(h2(f+fract(T))-.5)*.03;
  o=vec4(pow(max(col,0.),vec3(.92)),1);
}`;

/* A chrome star that turns slowly. The start page runs it through the LAB effects. */
const STAR_FRAG = `
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float map(vec3 p){
  p.xy*=rot(.3*sin(T*.5));p.xz*=rot(T*.75);vec3 a=abs(p);
  float s=pow(pow(a.x*1.06+.0008,.52)+pow(a.y*.7+.0008,.52),1./.52)-1.06,l=length(p.xy);
  float star=max(s*.24,a.z-.3*exp(-l*2.6)-.012);
  vec3 q=p;q.yz*=rot(1.15);q.xz*=rot(.4);float r1=length(vec2(length(q.xy)-.86,q.z))-.03;
  return min(star,r1)*.72;}
vec3 env(vec3 r){float y=r.y,x=r.x;vec3 sky=mix(vec3(.75,.8,1.),mix(C,vec3(.2,.1,.9),.6),smoothstep(0.,.85,y)),ground=mix(vec3(.01,.0,.03),mix(C,vec3(.35,.1,.9),.35)*.9,smoothstep(0.,-.9,y));
  vec3 c=y>.03*sin(x*5.)?sky:ground;
  c+=vec3(1)*smoothstep(.06,.0,abs(y-.42-.12*x))*1.1;c+=vec3(1.,.95,.9)*smoothstep(.05,.0,abs(y+.38+.2*x))*.9;c+=C*1.5*smoothstep(.12,.0,abs(x+.62));c+=vec3(.3,.6,1.)*smoothstep(.1,.0,abs(x-.7));return c;}
void main(){
  vec2 u=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);u.y-=.1;vec3 ro=vec3(0,0,4.0),rd=normalize(vec3(u*.98,-1.35));float t=1.9,d=0.;bool ok=false;
  for(int i=0;i<72;i++){d=map(ro+rd*t);if(d<.0015){ok=true;break;}t+=d;if(t>6.5)break;}
  float gr=length(u);vec3 col=mix(C*.42+vec3(.05,.0,.2),vec3(.015,.008,.045),smoothstep(0.,.8,gr));
  if(ok){vec3 p=ro+rd*t;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
    vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(-rd,n),0.),3.);col=env(r)*(.75+.7*fr)+.04;}
  o=vec4(pow(min(col,1.),vec3(.85)),1);
}`;

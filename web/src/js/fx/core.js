'use strict';
/* GLITCH effects runtime.
   Every effect is either a WebGL2 fragment program (fx) or a Canvas 2D routine (fx2d).
   Preview and export call the same FX.render(), so an effect looks the same in both. */
const EFFECTS = [];
const FX_HELP = {
  amount: 'How strong this part of the effect is.', speed: 'How fast it moves or changes.', size: 'How big the pieces are.', hue: 'Picks the color. 0 is red, 0.33 green, 0.66 blue.',
  angle: 'The direction it points, in turns of a circle.', count: 'How many there are.', glow: 'Soft light around bright parts.', zoom: 'Zooms the picture or pattern.', density: 'How crowded it is.',
  cx: 'Left to right position of the center.', cy: 'Up and down position of the center.', soft: 'How gentle the edges are.', scale: 'Size of the waves or pattern.', mix: 'How much of the original picture shows through.',
  beat: 'React to your beat markers. 0 is off.', width: 'How wide it is.', height: 'How tall it is.', levels: 'Fewer levels look bolder.', dist: 'How far things are pushed apart.', thresh: 'Only parts brighter than this are used.'
};
/* params: [key, label, default, min, max] (help comes from FX_HELP or the optional 6th entry) */
const fxDefine = (id, name, cat, help, params, extra) => {
  if (EFFECTS.some(e => e.id === id)) throw new Error('Two effects share the id ' + id);
  EFFECTS.push({ id, name, cat, help, params: params.map(p => [p[0], p[1], p[2], p[3] ?? 0, p[4] ?? 1, p[5] || FX_HELP[p[0]] || `Changes the ${p[1].toLowerCase()}.`]), ...extra });
};
const fx = (id, name, cat, help, params, glsl, extra = {}) => fxDefine(id, name, cat, help, params, { glsl, ...extra });
const fx2d = (id, name, cat, help, params, draw, extra = {}) => fxDefine(id, name, cat, help, params, { draw, ...extra });

const FX_PRELUDE = `
#define PI 3.14159265
#define TAU 6.2831853
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21)+.1);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hash1(float n){return hash(vec2(n,n*.37+3.1));}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+17.17));}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 hsv(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 T(vec2 u){return texture(tex,u).rgb;}
vec2 mir(vec2 u){return 1.-abs(1.-mod(u,2.));}
vec3 TM(vec2 u){return texture(tex,mir(u)).rgb;}
vec2 px(){return vec2(unit)/res;}
float asp(){return res.x/res.y;}
vec2 centered(vec2 u){return (u-.5)*vec2(asp(),1.);}
vec2 uncentered(vec2 p){return p/vec2(asp(),1.)+.5;}
vec3 disc(vec2 u,float r){vec3 s=vec3(0.);for(int i=0;i<24;i++){float fi=float(i)+.5;float a=fi*2.39996;s+=texture(tex,u+vec2(cos(a),sin(a))*sqrt(fi/24.)*r*unit/res).rgb;}return s/24.;}
vec3 blur3(vec2 u,float r){vec3 s=vec3(0.);for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)s+=texture(tex,u+vec2(x,y)*r*.5/res).rgb;return s/25.;}
vec2 sobel(vec2 u,float r){vec2 d=r*unit/res;float a=lum(T(u-d)),b=lum(T(u+vec2(d.x,-d.y))),c=lum(T(u+vec2(-d.x,d.y))),e=lum(T(u+d));
  float l=lum(T(u-vec2(d.x,0.))),rr=lum(T(u+vec2(d.x,0.))),t=lum(T(u-vec2(0.,d.y))),bt=lum(T(u+vec2(0.,d.y)));
  return vec2(b+2.*rr+e-a-2.*l-c, c+2.*bt+e-a-2.*t-b);}
float edge(vec2 u,float r){return length(sobel(u,r));}
float glyph(float g,vec2 f){return texture(atlas,vec2((floor(g)+clamp(f.x,.03,.97))/48.,f.y)).r;}
vec3 screen(vec3 a,vec3 b){return 1.-(1.-a)*(1.-clamp(b,0.,1.));}
vec3 overlayB(vec3 a,vec3 b){return mix(2.*a*b,1.-2.*(1.-a)*(1.-b),step(.5,a));}
vec3 ramp3(float t,vec3 a,vec3 b,vec3 c){return t<.5?mix(a,b,clamp(t*2.,0.,1.)):mix(b,c,clamp(t*2.-1.,0.,1.));}
vec3 ramp4(float t,vec3 a,vec3 b,vec3 c,vec3 d){t=clamp(t,0.,1.)*3.;return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):mix(c,d,t-2.);}
/* 1 right after a beat, fading out; uses your beat markers, otherwise a steady rate */
float pulse(float rate,float decay){return beatAge<90.?exp(-beatAge*decay):exp(-fract(time*rate)/max(rate,.01)*decay);}
/* four-point star used by sparkle overlays */
float star(vec2 d,float len,float thick){d=abs(d);float h=max(0.,1.-d.x/len)*max(0.,1.-d.y/thick);float v=max(0.,1.-d.y/len)*max(0.,1.-d.x/thick);float c=max(0.,1.-length(d)/(thick*2.5));return clamp(h+v+c,0.,1.);}
float sparkles(vec2 u,float cell,float density,float minL){float s=cell*unit;vec2 p=u*res;vec2 id=floor(p/s);float acc=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 c=id+vec2(x,y);float h=hash(c*1.31+7.);if(h<1.-density)continue;vec2 pos=(c+.2+.6*hash2(c))*s;float l=lum(texture(tex,pos/res).rgb);
    float tw=pow(.5+.5*sin(time*(3.+h*7.)+h*40.),3.);acc+=star(p-pos,s*(.5+h*.6),1.4*unit)*tw*smoothstep(minL,minL+.15,l);}
  return acc;}
/* progress of a soft shape used as a simple subject cut-out on plain backgrounds */
float matte(vec2 u,float sens){vec3 c=T(u);float d=9.;
  for(int i=0;i<4;i++){float o=.015+float(i)*.045;for(int j=-2;j<=2;j++){float y=clamp(min(u.y,.52)+float(j)*.09,0.,1.);
    d=min(d,min(distance(c,T(vec2(o,y))),distance(c,T(vec2(1.-o,y)))));}}
  float center=1.-smoothstep(.34,.52,abs(u.x-.5));return smoothstep(sens,sens+.1,d)*center;}
/* dot-matrix screen used by the LAB looks: returns dot coverage for the cell and its luminance */
vec2 dotCell(vec2 u,float spacing,float lo,float hi,float minR,float maxR){float s=spacing*unit;vec2 g=u*res/s;vec2 id=floor(g);
  float odd=mod(id.y,2.)*.5;g.x+=odd;id=floor(g);vec2 cu=(id+vec2(.5-odd,.5))*s/res;float l=smoothstep(lo,hi,lum(texture(tex,cu).rgb));
  float r=mix(minR,maxR,l);float aa=max(.12,1.2/s);return vec2(smoothstep(r+aa,r-aa,length(fract(g)-.5)),l);}
`;

const FX = {
  list: EFFECTS,
  get byId() { return this._byId || (this._byId = Object.fromEntries(EFFECTS.map(e => [e.id, e]))); },
  defaults(id) { return Object.fromEntries(FX.byId[id].params.map(p => [p[0], p[2]])); },
  gl: null, progs: {}, history: new Map(), buffers: {},
  init() {
    const cv = this.cv = document.createElement('canvas');
    const gl = this.gl = cv.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error('This computer has no WebGL2 support, so effects cannot run. Updating the graphics driver usually fixes it.');
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); });
    this.setup();
  },
  setup() {
    const gl = this.gl; this.progs = {}; this.history.clear(); this.w = this.h = 0;
    gl.bindVertexArray(gl.createVertexArray());
    this.src = this.texture(); this.other = this.texture();
    this.fbo = [0, 1].map(() => ({ t: this.texture(), f: gl.createFramebuffer() }));
    /* glyph atlas, 48 cells: 10 density ramp, 22 code, 16 extras */
    const chars = [...(' .:-=+*#%@' + '01<>{}[]$&;/\\=ｱｳｴｵｶｷｸ' + 'ｹｺｻｼｽｾABXZ♥★♪✦●○■▲◆✚').slice(0, 48)];
    const a = document.createElement('canvas'); a.width = 48 * 32; a.height = 48; const x = a.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, a.width, 48); x.fillStyle = '#fff'; x.font = 'bold 40px Consolas, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    chars.forEach((c, i) => x.fillText(c, i * 32 + 16, 26, 30));
    this.atlas = this.texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
  },
  texture() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  },
  size(w, h) {
    if (w === this.w && h === this.h) return;
    const gl = this.gl; this.w = this.cv.width = w; this.h = this.cv.height = h;
    for (const b of this.fbo) {
      gl.bindTexture(gl.TEXTURE_2D, b.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0);
    }
  },
  compile(key, body, uniforms) {
    if (this.progs[key]) return this.progs[key];
    const gl = this.gl;
    const vs = `#version 300 es
    void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
    const fs = `#version 300 es
    precision highp float; precision highp int; out vec4 o; uniform sampler2D tex,atlas,other; uniform vec2 res; uniform float time,unit,beatAge,prog,flipOut,hasPrev,seed;
    ${uniforms.map(u => `uniform float ${u};`).join('')}
    ${FX_PRELUDE}
    void main(){ vec2 uv=gl_FragCoord.xy/res; if(flipOut>.5) uv.y=1.-uv.y; vec4 src=texture(tex,uv); ${body} }`;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(key + ': ' + gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(key + ': ' + gl.getProgramInfoLog(p));
    return this.progs[key] = { p, loc: {} };
  },
  /* "length", "mix" and "step" are GLSL built-ins, so those parameter names get a suffix inside shaders */
  uname: k => ['length', 'mix', 'step', 'sin', 'distance'].includes(k) ? k + '_' : k,
  draw(prog, input, target, uni) {
    const gl = this.gl; gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, this.w, this.h);
    const L = n => n in prog.loc ? prog.loc[n] : (prog.loc[n] = gl.getUniformLocation(prog.p, n));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(L('atlas'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, uni.prevTex || this.other); gl.uniform1i(L('other'), 2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, input); gl.uniform1i(L('tex'), 0);
    gl.uniform2f(L('res'), this.w, this.h);
    for (const k in uni) if (k !== 'prevTex') gl.uniform1f(L(k), uni[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  },
  upload(tex, canvas) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); },
  present(input) {
    this.draw(this.compile('_copy', 'o=src;', []), input, null, { flipOut: 1 });
    return this.cv;
  },
  buffer(name, w, h) {
    let c = this.buffers[name]; if (!c) c = this.buffers[name] = document.createElement('canvas');
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c;
  },
  value(effect, def, key, frame) { return Core.value(effect.kf && effect.kf[key], effect.p[key] ?? def, frame); },
  /* Apply one effect to a canvas and return a canvas of the same size.
     ctx: {time, frame, beatAge, prog, key, thumb} */
  render(canvas, effect, ctx) {
    const d = this.byId[effect.op];
    if (!d) throw new Error('This project uses an effect this version does not have ("' + effect.op + '"). It was not silently removed.');
    const W = canvas.width, H = canvas.height, params = {};
    for (const p of d.params) params[p[0]] = this.value(effect, p[2], p[0], ctx.frame);
    const unit = ctx.thumb ? Math.min(W, H) / 430 : Math.min(W, H) / 1080;
    if (d.draw) {
      const out = this.buffer('out2d', W, H), g = out.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, W, H); g.drawImage(canvas, 0, 0);
      g.save(); d.draw(g, W, H, params, { ...ctx, unit }, canvas); g.restore();
      return out;
    }
    if (this.lost) return canvas;
    this.size(W, H); this.upload(this.src, canvas);
    const uni = { time: ctx.time, unit, beatAge: ctx.beatAge, prog: ctx.prog ?? 0, flipOut: 0, hasPrev: 0, seed: ctx.seed || 0 };
    for (const p of d.params) uni[this.uname(p[0])] = params[p[0]];
    /* Trail effects read the picture they produced one frame earlier. Two textures are kept so that
       repainting the same frame never feeds a picture into itself. */
    let hist = null;
    if (d.history && ctx.key && !ctx.thumb) {
      hist = this.history.get(ctx.key);
      if (!hist || hist.w !== W || hist.h !== H) {
        const gl = this.gl, make = () => { const t = this.texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; };
        if (hist) { gl.deleteTexture(hist.prev); gl.deleteTexture(hist.cur); }
        hist = { prev: make(), cur: make(), w: W, h: H, frame: -99, prevOk: false };
        this.history.set(ctx.key, hist);
      }
      const step = ctx.frame - hist.frame;
      if (step > 0 && step <= 4) { [hist.prev, hist.cur] = [hist.cur, hist.prev]; hist.prevOk = true; }
      else if (step !== 0) hist.prevOk = false;
      if (hist.prevOk) { uni.hasPrev = 1; uni.prevTex = hist.prev; }
      hist.frame = ctx.frame;
    }
    const names = d.params.map(p => this.uname(p[0]));
    this.draw(this.compile(d.id, d.glsl, names), this.src, this.fbo[0].f, uni);
    if (hist) {
      const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hist.cur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[0].f); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    }
    return this.present(this.fbo[0].t);
  },
  resetHistory() { for (const h of this.history.values()) h.frame = -99; },
  /* Transition between two composited canvases. */
  transition(a, b, type, t, k, dir) {
    this.size(a.width, a.height); this.upload(this.other, a); this.upload(this.src, b);
    const prog = this.compile('_tr_' + type, `vec4 A=texture(other,uv); vec4 B=src; ${TRANSITIONS[type].glsl}`, ['t', 'k', 'dir']);
    this.draw(prog, this.src, this.fbo[0].f, { t, k, dir, time: t * 2, unit: Math.min(this.w, this.h) / 1080, flipOut: 0 });
    return this.present(this.fbo[0].t);
  }
};

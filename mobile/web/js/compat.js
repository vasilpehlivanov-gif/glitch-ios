'use strict';
/* What the iPhone's web engine does differently from the PC one. Loaded before everything else. */
const Native = {
  on: !!window.webkit?.messageHandlers?.glitch,
  call(name, args = {}) { return this.on ? window.webkit.messageHandlers.glitch.postMessage({ name, args }) : Promise.resolve(null); },
  tap(style = 'light') { if (this.on) this.call('haptic', { style }).catch(() => {}); }
};

/* ---------- canvas filters ----------
   Safari may not have ctx.filter. This does the same with WebGL for drawImage, which is all GLITCH uses. */
window.NO_CANVAS_FILTER = !('filter' in CanvasRenderingContext2D.prototype) || !!window.FORCE_FILTER_POLYFILL;
const Filters = {
  parse(text) {
    let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], blur = 0; /* 3 rows of r g b offset */
    const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; };
    const lum = (s, k) => [k[0] + (1 - k[0]) * s, k[1] - k[1] * s, k[2] - k[2] * s, 0, k[0] - k[0] * s, k[1] + (1 - k[1]) * s, k[2] - k[2] * s, 0, k[0] - k[0] * s, k[1] - k[1] * s, k[2] + (1 - k[2]) * s, 0];
    for (const [, name, arg] of text.matchAll(/([a-z-]+)\(([^)]*)\)/g)) {
      const v = parseFloat(arg) / (/%/.test(arg) ? 100 : 1); let q = null;
      if (name === 'blur') blur = Math.max(blur, v);
      else if (name === 'brightness') q = [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
      else if (name === 'contrast') { const o = .5 - .5 * v; q = [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o]; }
      else if (name === 'saturate') q = lum(v, [.213, .715, .072]);
      else if (name === 'grayscale') q = lum(1 - Math.min(1, v), [.2126, .7152, .0722]);
      else if (name === 'invert') { const k = Math.min(1, v), a = 1 - 2 * k; q = [a, 0, 0, k, 0, a, 0, k, 0, 0, a, k]; }
      else if (name === 'sepia') { const k = 1 - Math.min(1, v); q = [.393 + .607 * k, .769 - .769 * k, .189 - .189 * k, 0, .349 - .349 * k, .686 + .314 * k, .168 - .168 * k, 0, .272 - .272 * k, .534 - .534 * k, .131 + .869 * k, 0]; }
      else if (name === 'hue-rotate') { const a = v * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); q = [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, 0, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, 0, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0]; }
      if (q) (this.steps = this.steps || []).push(q);
    }
    /* the browser clamps after every step, so the steps stay separate */
    const steps = this.steps || []; this.steps = null; return { steps, blur, m, mul };
  },
  init() {
    const cv = this.cv = document.createElement('canvas'), gl = this.gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); if (!gl) return false;
    const prog = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=a;gl_Position=vec4(a*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D T;' + fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); return p; };
    this.pc = prog('uniform mat4 M[8];uniform int N;uniform float F;void main(){vec4 c=texture(T,vec2(v.x,F>.5?1.-v.y:v.y));vec3 q=c.a>0.?c.rgb/c.a:vec3(0);for(int i=0;i<N;i++)q=clamp((vec4(q,1.)*M[i]).rgb,0.,1.);o=vec4(q*c.a,c.a);}');
    this.pb = prog('uniform vec2 D;uniform float S;uniform int R;void main(){vec4 s=texture(T,v);float w=1.;for(int i=1;i<=R;i++){float x=float(i),g=exp(-x*x/(2.*S*S));s+=(texture(T,v+D*x)+texture(T,v-D*x))*g;w+=2.*g;}o=s/w;}');
    gl.bindVertexArray(gl.createVertexArray()); this.tex = [0, 1, 2].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; }); this.fb = gl.createFramebuffer(); return true;
  },
  /* source canvas in, filtered canvas out. Blur works on a smaller copy: it is soft anyway. */
  run(src, w, h, text) {
    if (this.gl?.isContextLost()) this.gl = null; if (!this.gl && this.init() === false) return src;
    const { steps, blur } = this.parse(text), gl = this.gl, cv = this.cv, k = blur > 6 ? Math.min(1, 6 / blur) : 1, W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), s = blur * k; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[0]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const pass = (p, from, to, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to == null ? null : this.fb); if (to != null) { gl.bindTexture(gl.TEXTURE_2D, this.tex[to]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex[to], 0); } gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, this.tex[from]); set(n => gl.getUniformLocation(p, n)); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const color = (from, to, flip) => pass(this.pc, from, to, u => { const m = new Float32Array(128); steps.slice(0, 8).forEach((q, i) => { m.set([q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], 0, 0, 0, 1], i * 16); }); gl.uniformMatrix4fv(u('M[0]'), false, m); gl.uniform1i(u('N'), Math.min(8, steps.length)); gl.uniform1f(u('F'), flip); });
    if (s < .2) { color(0, null, 1); return cv; }
    color(0, 1, 0); const R = Math.min(24, Math.ceil(s * 2.6)), soft = (from, to, dx, dy) => pass(this.pb, from, to, u => { gl.uniform2f(u('D'), dx, dy); gl.uniform1f(u('S'), s); gl.uniform1i(u('R'), R); });
    soft(1, 2, 1 / W, 0); soft(2, 0, 0, 1 / H); const keep = steps.length; steps.length = 0; color(0, null, 1); steps.length = keep; return cv;
  }
};
if (window.NO_CANVAS_FILTER) {
  const P = CanvasRenderingContext2D.prototype, draw = P.drawImage, save = P.save, restore = P.restore, stack = new WeakMap(), now = new WeakMap();
  Object.defineProperty(P, 'filter', { configurable: true, get() { return now.get(this) || 'none'; }, set(v) { now.set(this, String(v)); } });
  P.save = function () { (stack.get(this) || stack.set(this, []).get(this)).push(this.filter); save.call(this); };
  P.restore = function () { const s = stack.get(this); if (s?.length) now.set(this, s.pop()); restore.call(this); };
  let hold = null;
  P.drawImage = function (src, ...a) {
    const f = this.filter; if (f === 'none' || !f) return draw.call(this, src, ...a);
    const full = a.length === 8, sw = full ? a[2] : src.videoWidth || src.naturalWidth || src.width, sh = full ? a[3] : src.videoHeight || src.naturalHeight || src.height, [dx, dy, dw, dh] = full ? a.slice(4) : [a[0], a[1], a[2] ?? sw, a[3] ?? sh]; if (!(dw && dh && sw && sh)) return;
    /* room around the picture so a blur can run over its edge */
    const pad = Math.ceil((parseFloat(/blur\(([\d.]+)/.exec(f)?.[1]) || 0) * 2.6), w = Math.max(1, Math.round(Math.abs(dw))), h = Math.max(1, Math.round(Math.abs(dh))); hold = hold || document.createElement('canvas'); hold.width = w + pad * 2; hold.height = h + pad * 2; const g = hold.getContext('2d'); draw.call(g, src, full ? a[0] : 0, full ? a[1] : 0, sw, sh, pad, pad, w, h);
    draw.call(this, Filters.run(hold, hold.width, hold.height, f), dx - pad, dy - pad, dw + pad * 2, dh + pad * 2);
  };
}

/* ---------- video elements ----------
   On the phone a video only decodes pictures once it has been told to play inline. */
{
  const make = Document.prototype.createElement;
  Document.prototype.createElement = function (tag, o) {
    const n = make.call(this, tag, o);
    if (tag === 'video') {
      n.playsInline = true; n.muted = true; n.crossOrigin = 'anonymous'; n.setAttribute('playsinline', ''); n.setAttribute('muted', ''); const play = n.play, pause = n.pause; let want = '', timer = 0;
      /* WebKit forgets a jump when the video is started or stopped before the jump has ended. So both wait for it. */
      const apply = () => { clearTimeout(timer); timer = 0; const w = want; want = ''; if (w === 'play') play.call(n).catch(() => {}); else if (w) pause.call(n); }, later = w => { want = w; if (!timer) timer = setTimeout(apply, 1500); };
      n.play = function () { if (n.seeking) { later('play'); return Promise.resolve(); } want = ''; return play.call(n); }; n.pause = function () { if (n.seeking) { if (want || !n.paused) later('pause'); return; } want = ''; pause.call(n); }; n.addEventListener('seeked', () => { if (want) apply(); });
      /* iOS shows no picture until a video has been started once. So it is started and stopped again right away, unless somebody really wants it to play. */
      let asked = false; const ask = n.play; n.play = function () { asked = true; return ask.call(n); }; n.addEventListener('loadstart', () => asked = false);
      n.addEventListener('loadedmetadata', () => { if (n.readyState < 2 && n.paused && !asked) play.call(n).then(() => { if (!asked) n.pause(); }, () => {}); });
    }
    return n;
  };
}

/* ---------- files that stay on the phone ----------
   Videos are not copied into the web view. A PhoneFile looks like a File but points at a file the app keeps. */
class PhoneFile {
  constructor(d) { Object.assign(this, { path: d.path, name: d.name, type: d.type || '', size: d.size || 0 }); this.phoneUrl = 'glitch://localhost/media/' + encodeURIComponent(d.path); }
  async arrayBuffer() { const r = await fetch(this.phoneUrl); if (!r.ok) throw new Error('The file could not be read.'); return r.arrayBuffer(); }
  async text() { return new TextDecoder().decode(await this.arrayBuffer()); }
  plain() { return { path: this.path, name: this.name, type: this.type, size: this.size }; }
}
{
  const make = URL.createObjectURL.bind(URL), drop = URL.revokeObjectURL.bind(URL);
  /* videos come from the small server in the app, everything else straight from the app */
  URL.createObjectURL = o => o instanceof PhoneFile ? (Native.media && o.type.startsWith('video') ? Native.media + encodeURIComponent(o.path) : o.phoneUrl) : make(o);
  URL.revokeObjectURL = u => { if (String(u).startsWith('blob:')) drop(u); };
}

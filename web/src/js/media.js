'use strict';
/* Import, analysis, audio engine, local storage. Nothing is ever uploaded. */
const DB = {
  h: null,
  open() {
    return this.h || (this.h = new Promise((res, rej) => {
      const r = indexedDB.open('glitch', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('media'); r.result.createObjectStore('kv'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
  },
  async run(store, mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => { const tx = db.transaction(store, mode), q = fn(tx.objectStore(store)); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error); });
  },
  put(store, k, v) { return this.run(store, 'readwrite', s => s.put(v, k)); },
  get(store, k) { return this.run(store, 'readonly', s => s.get(k)); },
  del(store, k) { return this.run(store, 'readwrite', s => s.delete(k)); },
  keys(store) { return this.run(store, 'readonly', s => s.getAllKeys()); }
};

const Audio_ = {
  ctx: null, nodes: [],
  context() { return this.ctx || (this.ctx = new AudioContext({ sampleRate: 48000 })); },
  async decode(blob) {
    try { return await this.context().decodeAudioData(await blob.arrayBuffer()); } catch (e) { return null; }
  },
  peaks(buf, per = 50) {
    const d = buf.getChannelData(0), n = Math.ceil(buf.duration * per), step = d.length / n, out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * step); j < Math.floor((i + 1) * step); j += 4) { const v = Math.abs(d[j] || 0); if (v > m) m = v; } out[i] = m; }
    return out;
  },
  /* Schedule every audible clip on ctx starting at timeline second `from`. Shared by playback and export. */
  schedule(ctx, p, from, when = 0, dest = ctx.destination) {
    const nodes = [];
    for (const c of p.clips) {
      if (c.kind !== 'media' || c.freeze) continue;
      const tr = Core.track(p, c.trackId), m = Media.get(c.assetId);
      if (!m || !m.audio || tr.muted || c.volume <= 0) continue;
      const start = c.start / p.fps, dur = c.dur / p.fps, end = start + dur;
      if (end <= from) continue;
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = m.audio; src.playbackRate.value = c.speed;
      const skip = Math.max(0, from - start), at = when + Math.max(0, start - from);
      const offset = c.in / p.fps + skip * c.speed, len = dur - skip;
      if (offset >= m.audio.duration) continue;
      const level = t => { let a = c.volume; if (c.fadeIn > 0) a *= clamp(t / c.fadeIn, 0, 1); if (c.fadeOut > 0) a *= clamp((dur - t) / c.fadeOut, 0, 1); return a; };
      const pts = [skip, c.fadeIn, dur - c.fadeOut, dur, ...(c.kf.volume || []).map(k => k.f / p.fps)].filter(t => t >= skip && t <= dur).sort((a, b) => a - b);
      const lv = t => level(t) * (c.kf.volume && c.kf.volume.length ? Core.value(c.kf.volume, c.volume, t * p.fps) / (c.volume || 1) : 1);
      gain.gain.setValueAtTime(lv(skip), at);
      pts.forEach(t => gain.gain.linearRampToValueAtTime(lv(t), at + t - skip));
      src.connect(gain).connect(dest); src.start(at, offset, len * c.speed); nodes.push(src);
    }
    return nodes;
  },
  stop() { this.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); this.nodes = []; },
  /* Tempo + beat grid from energy onsets. An assistant, not a source of truth. */
  beats(buf) {
    const sr = buf.sampleRate, hop = 512, d = buf.getChannelData(0), n = Math.floor(d.length / hop);
    if (n < 400) throw new Error(withKeys('The song is too short to find a tempo. Add markers with {marker} instead.'));
    const env = new Float32Array(n); let low = 0, prevL = 0, prevH = 0;
    const a = 1 - Math.exp(-2 * Math.PI * 160 / sr);
    for (let i = 0; i < n; i++) {
      let el = 0, eh = 0;
      for (let j = i * hop; j < (i + 1) * hop; j++) { low += a * (d[j] - low); el += low * low; const h = d[j] - low; eh += h * h; }
      const L = Math.log(1e-4 + el), H = Math.log(1e-4 + eh);
      env[i] = i ? Math.max(0, L - prevL) * 1.5 + Math.max(0, H - prevH) : 0; prevL = L; prevH = H;
    }
    const mean = env.reduce((s, v) => s + v, 0) / n;
    for (let i = 0; i < n; i++) env[i] = Math.max(0, env[i] - mean);
    const rate = sr / hop; let best = 0, bestLag = 0, total = 0, count = 0;
    const ac = lag => { let s = 0; for (let i = lag; i < n; i++) s += env[i] * env[i - lag]; return s / (n - lag); };
    for (let bpm = 70; bpm <= 180; bpm += .25) {
      const lag = rate * 60 / bpm, l = Math.floor(lag), f = lag - l;
      const v = ac(l) * (1 - f) + ac(l + 1) * f;
      const w = v * Math.exp(-.5 * Math.pow(Math.log2(bpm / 135) / .9, 2));
      total += v; count++; if (w > best) { best = w; bestLag = lag; }
    }
    if (!best) throw new Error(withKeys('No clear beat was found. Add markers with {marker} or type a tempo.'));
    let phase = 0, ps = -1;
    for (let o = 0; o < bestLag; o++) { let s = 0; for (let k = o; k < n; k += bestLag) s += env[Math.round(k)] || 0; if (s > ps) { ps = s; phase = o; } }
    const times = []; for (let k = phase; k < n; k += bestLag) times.push(k / rate);
    return { bpm: Math.round(600 * rate / bestLag) / 10, times, confidence: clamp((best / (total / count) - 1) / 1.5, 0, 1) };
  }
};

const Library = {
  kind(file) {
    const n = file.name.toLowerCase();
    if (file.type.startsWith('video') || /\.(mp4|mov|webm|mkv|m4v)$/.test(n)) return 'video';
    if (file.type.startsWith('audio') || /\.(mp3|wav|m4a|aac|ogg|flac)$/.test(n)) return 'audio';
    if (file.type.startsWith('image') || /\.(png|jpe?g|gif|webp|bmp)$/.test(n)) return 'image';
    return null;
  },
  /* Analyze a file and register it in Media. Throws a plain-language error. */
  async load(id, blob, name, type) {
    const url = URL.createObjectURL(blob), m = { blob, url, el: new Map(), audio: null, peaks: null, thumb: '', img: null };
    const step = f => Loading.file(name, f); step(.02);
    const info = { id, name, type, size: blob.size, duration: 0, width: 0, height: 0 };
    const thumb = (src, w, h) => { const c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'), k = Math.max(160 / w, 90 / h); g.drawImage(src, (160 - w * k) / 2, (90 - h * k) / 2, w * k, h * k); return c.toDataURL('image/jpeg', .7); };
    const still = (src, w, h) => { const c = document.createElement('canvas'), k = Math.min(1, 360 / Math.max(w, h)); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
    try {
      if (type === 'image') {
        const img = m.img = new Image(); img.src = url; await img.decode();
        info.width = img.naturalWidth; info.height = img.naturalHeight; m.thumb = thumb(img, info.width, info.height);
        const c = document.createElement('canvas'); c.height = 54; c.width = Math.max(2, Math.round(54 * info.width / info.height)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); m.strip = [c]; m.still = still(img, info.width, info.height);
      } else if (type === 'video') {
        const v = document.createElement('video'); v.muted = true; v.preload = 'auto';
        await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('codec')); v.src = url; setTimeout(() => rej(new Error('timeout')), 20000); });
        if (!v.videoWidth) throw new Error('codec'); step(.12);
        if (!isFinite(v.duration)) { await new Promise(r => { v.ontimeupdate = r; v.currentTime = 1e9; }); v.ontimeupdate = null; }
        info.duration = v.duration; info.width = v.videoWidth; info.height = v.videoHeight;
        await Render.seek(v, Math.min(1, v.duration / 3)); m.thumb = thumb(v, info.width, info.height); m.still = still(v, info.width, info.height);
        m.strip = [];
        const n = Math.min(24, Math.max(4, Math.ceil(v.duration)));
        for (let i = 0; i < n; i++) {
          try { await Render.seek(v, v.duration * (i + .5) / n); } catch (e) { break; }
          const c = document.createElement('canvas'); c.height = 54; c.width = Math.max(2, Math.round(54 * info.width / info.height)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); m.strip.push(c); step(.12 + .55 * (i + 1) / n);
        }
        v.removeAttribute('src'); v.load();
        m.audio = await Audio_.decode(blob);
      } else {
        m.audio = await Audio_.decode(blob);
        if (!m.audio) throw new Error('codec');
        info.duration = m.audio.duration;
      }
    } catch (e) {
      step(1); URL.revokeObjectURL(url);
      throw new Error(`"${name}" could not be read. The file may be damaged, or it uses a format this computer cannot play. Try converting it to MP4 (H.264) or WAV.`);
    }
    if (m.audio) m.peaks = Audio_.peaks(m.audio);
    Media.set(id, m); step(1);
    return info;
  }
};

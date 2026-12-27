'use strict';
/* Offline frame-accurate export: render every frame, encode with WebCodecs, write our own MP4. */
const MP4 = (() => {
  const u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], u16 = n => [(n >> 8) & 255, n & 255], str = s => [...s].map(c => c.charCodeAt(0));
  const box = (type, ...parts) => {
    const len = 8 + parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(len);
    out.set(u32(len)); out.set(str(type), 4); let o = 8; for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
  const matrix = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];
  const table = (type, rows, n) => full(type, 0, u32(n), new Uint8Array(rows.flat().flatMap(x => u32(x))));
  const desc = (tag, body) => [tag, body.length, ...body];
  function trak(t, id, movieScale) {
    const dur = t.samples.reduce((a, s) => a + s.dur, 0), movieDur = Math.round(dur / t.scale * movieScale);
    const runs = []; for (const s of t.samples) { const r = runs[runs.length - 1]; if (r && r[1] === s.dur) r[0]++; else runs.push([1, s.dur]); }
    let entry;
    if (t.video) {
      entry = box('avc1', new Uint8Array([0, 0, 0, 0, 0, 0, ...u16(1), ...u16(0), ...u16(0), ...u32(0), ...u32(0), ...u32(0), ...u16(t.width), ...u16(t.height), ...u32(0x480000), ...u32(0x480000), ...u32(0), ...u16(1), ...new Array(32).fill(0), ...u16(24), 255, 255]),
        box('avcC', t.description), box('colr', new Uint8Array([...str('nclx'), ...u16(1), ...u16(1), ...u16(1), 0])));
    } else {
      const head = new Uint8Array([0, 0, 0, 0, 0, 0, ...u16(1), ...u32(0), ...u32(0), ...u16(t.channels), ...u16(16), ...u32(0), ...u32(t.rate * 65536)]);
      if (t.codec === 'opus') entry = box('Opus', head, box('dOps', new Uint8Array([0, t.channels, ...u16(312), ...u32(t.rate), 0, 0, 0])));
      else {
        const dcd = [0x40, 0x15, 0, 0, 0, ...u32(t.bitrate), ...u32(t.bitrate), ...desc(5, [...t.description])];
        entry = box('mp4a', head, full('esds', 0, new Uint8Array(desc(3, [...u16(id), 0, ...desc(4, dcd), ...desc(6, [2])]))));
      }
    }
    const stbl = [full('stsd', 0, u32(1), entry), table('stts', runs, runs.length)];
    if (t.video) { const keys = t.samples.map((s, i) => s.key ? [i + 1] : null).filter(Boolean); stbl.push(table('stss', keys, keys.length)); }
    stbl.push(table('stsc', t.samples.map((s, i) => [i + 1, 1, 1]).slice(0, 1), 1), full('stsz', 0, u32(0), u32(t.samples.length), new Uint8Array(t.samples.flatMap(s => u32(s.data.length)))), table('stco', t.samples.map(s => [s.offset]), t.samples.length));
    return box('trak',
      full('tkhd', 3, u32(0), u32(0), u32(id), u32(0), u32(movieDur), u32(0), u32(0), u16(0), u16(0), u16(t.video ? 0 : 0x100), u16(0), matrix, u32(t.video ? t.width * 65536 : 0), u32(t.video ? t.height * 65536 : 0)),
      box('mdia', full('mdhd', 0, u32(0), u32(0), u32(t.scale), u32(dur), u16(0x55c4), u16(0)),
        full('hdlr', 0, u32(0), str(t.video ? 'vide' : 'soun'), u32(0), u32(0), u32(0), str('GLITCH\0')),
        box('minf', t.video ? full('vmhd', 1, u32(0), u32(0)) : full('smhd', 0, u32(0)), box('dinf', full('dref', 0, u32(1), full('url ', 1))), box('stbl', ...stbl))));
  }
  return function mux(tracks) {
    const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
    /* interleave samples by time so players stream smoothly */
    const all = tracks.flatMap(t => { let c = 0; return t.samples.map(s => { const time = c / t.scale; c += s.dur; return { s, time }; }); }).sort((a, b) => a.time - b.time);
    let offset = ftyp.length + 8;
    for (const { s } of all) { s.offset = offset; offset += s.data.length; }
    const size = offset - ftyp.length;
    const mdatHead = new Uint8Array([...u32(size), ...str('mdat')]);
    const scale = 1000, dur = Math.max(...tracks.map(t => Math.round(t.samples.reduce((a, s) => a + s.dur, 0) / t.scale * scale)));
    const moov = box('moov', full('mvhd', 0, u32(0), u32(0), u32(scale), u32(dur), u32(0x10000), u16(0x100), u16(0), u32(0), u32(0), matrix, ...new Array(6).fill(u32(0)), u32(tracks.length + 1)), ...tracks.map((t, i) => trak(t, i + 1, scale)));
    return new Blob([ftyp, mdatHead, ...all.map(a => a.s.data), moov], { type: 'video/mp4' });
  };
})();

const Exporter = {
  async support() {
    if (!window.VideoEncoder) return { video: null, audio: null };
    let video = null, audio = null;
    for (const codec of ['avc1.640034', 'avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
      if ((await VideoEncoder.isConfigSupported({ codec, width: 1280, height: 720, bitrate: 6e6, framerate: 30, avc: { format: 'avc' } })).supported) { video = codec; break; }
    }
    if (window.AudioEncoder) for (const codec of ['mp4a.40.2', 'opus']) if ((await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })).supported) { audio = codec; break; }
    return { video, audio };
  },
  /* opts: {width,height,fps,quality,audio,from,to,signal,onProgress} -> {blob, frames, seconds, audioCodec} */
  async run(p, opts) {
    const { width, height, fps, signal } = opts;
    const sup = await this.support();
    if (!sup.video) throw new Error('This PC cannot save H.264 video. Install the latest Windows updates and graphics driver, then try again.');
    const offline = p.clips.filter(c => c.kind === 'media' && !Media.get(c.assetId));
    if (offline.length) throw new Error(`${many(offline.length, "clip")} cannot be exported because the media file is missing. Locate it in the Media panel first.`);
    const from = opts.from || 0, to = opts.to ?? Core.duration(p);
    if (to <= from) throw new Error('There is nothing on the timeline to export yet.');
    const seconds = (to - from) / p.fps, total = Math.max(1, Math.round(seconds * fps));
    let failure = null;
    const vt = { video: true, width, height, scale: fps * 1000, samples: [], description: null };
    const venc = new VideoEncoder({
      output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (meta?.decoderConfig?.description) vt.description = new Uint8Array(meta.decoderConfig.description); vt.samples.push({ data: d, dur: 1000, key: chunk.type === 'key' }); },
      error: e => failure = e
    });
    const bpp = { small: .06, balanced: .13, best: .25 }[opts.quality] || .13;
    let cfg = { codec: sup.video, width, height, framerate: fps, bitrate: Math.round(width * height * fps * bpp), avc: { format: 'avc' }, latencyMode: 'quality' };
    if (!(await VideoEncoder.isConfigSupported(cfg)).supported) throw new Error(`This computer cannot encode ${width}×${height}. Choose a smaller export size.`);
    venc.configure(cfg);
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    FX.resetHistory();
    await Fonts.ensureProject(p);
    try {
      for (let i = 0; i < total; i++) {
        if (signal?.aborted) throw new DOMException('Export canceled', 'AbortError');
        if (failure) throw failure;
        const f = from + Math.floor(i * p.fps / fps + 1e-6);
        await Render.prepare(p, f);
        Render.frame(p, f, canvas);
        const vf = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
        venc.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
        const wait0 = performance.now(); while (venc.encodeQueueSize > 8) { await new Promise(r => setTimeout(r, 4)); if (failure) throw failure; if (performance.now() - wait0 > 30000) throw new Error('The video encoder stopped answering.'); }
        if (i % 3 === 0) { opts.onProgress?.(i / total * .9, i, total); await new Promise(r => setTimeout(r)); }
      }
      await venc.flush();
    } finally { if (venc.state !== 'closed') venc.close(); }
    if (failure) throw failure;
    if (vt.samples.length !== total) throw new Error(`The encoder returned ${vt.samples.length} of ${total} frames, so the file was not saved.`);
    const tracks = [vt]; let audioCodec = null;
    const hasAudio = p.clips.some(c => c.kind === 'media' && Media.get(c.assetId)?.audio && !Core.track(p, c.trackId).muted && c.volume > 0);
    if (opts.audio && hasAudio) {
      if (!sup.audio) throw new Error('This PC cannot save the sound. Turn "Include sound" off to export the video without it.');
      opts.onProgress?.(.92, total, total);
      const rate = 48000, off = new OfflineAudioContext(2, Math.ceil(total / fps * rate), rate);
      Audio_.schedule(off, p, from / p.fps);
      const mix = await off.startRendering();
      audioCodec = sup.audio;
      const at = { codec: audioCodec, rate, scale: rate, channels: 2, bitrate: 192000, samples: [], description: null };
      const aenc = new AudioEncoder({
        output: (chunk, meta) => { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (meta?.decoderConfig?.description) at.description = new Uint8Array(meta.decoderConfig.description); at.samples.push({ data: d, dur: Math.round((chunk.duration || (audioCodec === 'opus' ? 20000 : 21333)) * rate / 1e6), key: true }); },
        error: e => failure = e
      });
      aenc.configure({ codec: audioCodec, sampleRate: rate, numberOfChannels: 2, bitrate: at.bitrate });
      const L = mix.getChannelData(0), R = mix.getChannelData(1), step = 4800;
      for (let o = 0; o < mix.length; o += step) {
        if (signal?.aborted) { aenc.close(); throw new DOMException('Export canceled', 'AbortError'); }
        const n = Math.min(step, mix.length - o), data = new Float32Array(n * 2);
        data.set(L.subarray(o, o + n)); data.set(R.subarray(o, o + n), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / rate * 1e6), data });
        aenc.encode(ad); ad.close();
      }
      await aenc.flush(); aenc.close();
      if (failure) throw failure;
      tracks.push(at);
    }
    opts.onProgress?.(.97, total, total);
    const blob = MP4(tracks);
    await this.verify(blob, total / fps);
    opts.onProgress?.(1, total, total);
    return { blob, frames: total, seconds: total / fps, audioCodec };
  },
  /* Never report success for a file that does not open. */
  verify(blob, seconds) {
    return new Promise((res, rej) => {
      const v = document.createElement('video'), url = URL.createObjectURL(blob);
      const end = e => { clearTimeout(to); URL.revokeObjectURL(url); e ? rej(e) : res(); };
      const to = setTimeout(() => end(new Error('The exported file could not be checked, so it was not saved.')), 20000);
      v.onloadeddata = () => Math.abs(v.duration - seconds) < .25 ? end() : end(new Error(`The exported file has the wrong length (${v.duration.toFixed(2)}s instead of ${seconds.toFixed(2)}s).`));
      v.onerror = () => end(new Error('The exported file failed its playback check, so it was not saved.'));
      v.preload = 'auto'; v.src = url;
    });
  }
};

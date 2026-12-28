'use strict';
/* Media, sound and saving through the iPhone app. In a normal browser the usual web ways are used. */
{
  const put = DB.put.bind(DB), get = DB.get.bind(DB), del = DB.del.bind(DB);
  DB.put = (s, k, v) => put(s, k, s === 'media' && v?.blob instanceof PhoneFile ? { ...v, blob: null, phone: v.blob.plain() } : v);
  DB.get = async (s, k) => { const v = await get(s, k); return v?.phone ? { ...v, blob: new PhoneFile(v.phone) } : v; };
  DB.del = async (s, k) => { if (s === 'media' && Native.on) { const v = await get(s, k).catch(() => null); if (v?.phone) Native.call('deleteMedia', { path: v.phone.path }).catch(() => {}); } return del(s, k); };
  const decode = Audio_.decode.bind(Audio_);
  /* the app pulls the sound out of a video first, so a long video never has to fit in memory */
  Audio_.decode = async blob => {
    if (!(blob instanceof PhoneFile) || !blob.type.startsWith('video')) return decode(blob);
    const r = await Native.call('extractAudio', { path: blob.path }).catch(() => null); if (!r?.path) return null;
    const a = await decode(new PhoneFile({ path: r.path, type: 'audio/mp4' })); Native.call('deleteMedia', { path: r.path }).catch(() => {}); return a;
  };
}
/* kind: 'media' (videos and photos), 'audio', 'project'. Returns File-like objects. */
async function pickFiles(kind, many = true) {
  if (Native.on) { const l = await Native.call('pick', { kind, many }); return (l || []).map(d => new PhoneFile(d)); }
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.multiple = many; i.accept = { media: 'video/*,image/*', audio: 'audio/*', project: '.glitch,.json' }[kind]; i.onchange = () => res([...i.files]); i.oncancel = () => res([]); i.click(); });
}
/* hand a finished file to the app in pieces; returns its path */
async function toPhone(blob, name) {
  const { id } = await Native.call('saveStart', { name }), size = 768 * 1024;
  for (let o = 0; o < blob.size; o += size) { const b = new Uint8Array(await blob.slice(o, o + size).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); await Native.call('saveChunk', { id, data: btoa(s) }); }
  return (await Native.call('saveEnd', { id })).path;
}
function wavBlob(buf) {
  const n = buf.length, L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, sr = buf.sampleRate, d = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true); d.setInt16(46 + i * 4, clamp(R[i], -1, 1) * 32767, true); } return new Blob([d.buffer], { type: 'audio/wav' });
}
/* Does this phone's web view really write H.264? Some say yes and never answer. */
async function encoderWorks(codec) {
  if (!codec) return false; if (encoderWorks.known != null) return encoderWorks.known; let n = 0, bad = false, enc;
  try {
    enc = new VideoEncoder({ output: () => n++, error: () => bad = true }); enc.configure({ codec, width: 320, height: 240, framerate: 30, bitrate: 1e6, avc: { format: 'avc' }, latencyMode: 'quality' }); const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d');
    for (let i = 0; i < 14; i++) { g.fillStyle = `hsl(${i * 25} 90% 50%)`; g.fillRect(0, 0, 320, 240); const f = new VideoFrame(c, { timestamp: i * 33333 }); enc.encode(f, { keyFrame: !i }); f.close(); }
    await Promise.race([enc.flush(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]);
  } catch (e) { bad = true; } try { enc?.close(); } catch (e) {} return encoderWorks.known = !bad && n === 14;
}
/* The other way: every finished frame goes to the app, which writes the file with Apple's own encoder. */
async function filmNatively(p, o) {
  const { width, height, fps, signal } = o, total = Math.max(1, Math.round(Core.duration(p) / p.fps * fps)), bpp = { small: .06, balanced: .13, best: .25 }[o.quality] || .13, canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; const g = canvas.getContext('2d', { willReadFrequently: true });
  const { id } = await Native.call('filmStart', { width, height, fps, bitrate: Math.round(width * height * fps * bpp) }); FX.resetHistory(); await Fonts.ensureProject(p); let sent = Promise.resolve();
  try {
    for (let i = 0; i < total; i++) {
      if (signal?.aborted) throw new DOMException('Export canceled', 'AbortError'); const f = Math.floor(i * p.fps / fps + 1e-6); await Render.prepare(p, f); Render.frame(p, f, canvas); const px = g.getImageData(0, 0, width, height).data.buffer; await sent;
      sent = fetch(`glitch://localhost/frame/${id}`, { method: 'POST', body: px, headers: { 'content-type': 'application/octet-stream' } }).then(async r => { if (!r.ok) throw new Error(await r.text() || 'The video could not be written.'); }); sent.catch(() => {}); if (i % 3 === 0) o.onProgress?.(i / total * .95);
    }
    await sent; const r = await Native.call('filmEnd', { id, ok: true }); return { path: r.path, size: r.size, seconds: total / fps };
  } catch (e) { await sent.catch(() => {}); Native.call('filmEnd', { id, ok: false }).catch(() => {}); throw e; }
}
/* Render the video. Sound the web view cannot write as AAC is added by the app. */
async function exportVideo(o) {
  const sup = await Exporter.support(), p = S.p, sound = o.audio && p.clips.some(c => c.kind === 'media' && Media.get(c.assetId)?.audio && !Core.track(p, c.trackId).muted && c.volume > 0), name = safeName(p.name) + '.mp4'; if (!Native.on) return { ...await Exporter.run(p, o), name };
  Native.call('keepAwake', { on: true }).catch(() => {});
  try {
    let path, seconds, size, split = sound && sup.audio !== 'mp4a.40.2', film = o.native ?? !await encoderWorks(sup.video);
    if (!film) try { const r = await Exporter.run(p, { ...o, audio: o.audio && !split }); path = await toPhone(r.blob, name); seconds = r.seconds; size = r.blob.size; } catch (e) { if (e.name === 'AbortError') throw e; Native.call('log', { text: 'web encoder: ' + e.message }).catch(() => {}); encoderWorks.known = false; film = true; }
    if (film) { const r = await filmNatively(p, o); path = r.path; seconds = r.seconds; size = r.size; split = sound; }
    if (split) { const off = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000); Audio_.schedule(off, p, 0); const wav = await toPhone(wavBlob(await off.startRendering()), 'sound.wav'), r = await Native.call('mux', { video: path, audio: wav, name }); path = r.path; size = r.size; }
    else if (film) path = (await Native.call('rename', { path, name })).path;
    await Exporter.verify(new PhoneFile({ path, name, type: 'video/mp4', size }), seconds); return { seconds, blob: { size }, path, name, film };
  } finally { Native.call('keepAwake', { on: false }).catch(() => {}); }
}
/* A phone can only keep a few videos open. The ones far from the needle are let go and opened again later. */
function sparePlayers(p, f) {
  const l = []; for (const m of Media.values()) for (const [id, v] of m.el) { const c = Core.clip(p, id); l.push({ m, id, v, d: !c ? 1e9 : f < c.start ? c.start - f : Math.max(0, f - c.start - c.dur) }); }
  if (l.length > 6) for (const x of l.sort((a, b) => a.d - b.d).slice(6)) if (x.d > p.fps) { x.v.pause(); x.v.removeAttribute('src'); x.v.load(); x.m.el.delete(x.id); }
}
{ const prep = Render.prepare; Render.prepare = async function (p, f, ...a) { sparePlayers(p, f); if (FX.gl?.isContextLost()) await FX.recover(); return prep.call(this, p, f, ...a); }; }
/* files made here (a project copy) go to the share sheet */
function download(blob, name) { if (Native.on) return void toPhone(blob, name).then(path => Native.call('share', { path })).catch(fail); const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/* shown while the phone copies what was picked */
let busyNote = null;
window.glitchBusy = () => { if (!busyNote) busyNote = pushToast(el('div', { class: 'work' }, 'Getting your files'), 0); };
{ const pick = pickFiles; pickFiles = async (k, m) => { try { return await pick(k, m); } finally { if (busyNote) { dropToast(busyNote); busyNote = null; } } }; }

/* iOS can take the graphics memory away, for example in the background. Then everything is set up again. */
FX.recover = async function () { for (let i = 0; i < 12 && this.gl.isContextLost(); i++) await new Promise(r => setTimeout(r, 100)); if (this.gl.isContextLost()) { this.lost = false; this.init(); } if (S.p && !exporting) seekShow(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && FX.gl?.isContextLost()) FX.recover(); }); setInterval(() => { if (!document.hidden && !FX.busy && FX.gl?.isContextLost()) { FX.busy = true; FX.recover().finally(() => FX.busy = false); } }, 1500);

/* Moving inside a video. If iOS forgets to answer, ask again, then open the video again. */
Render.seek = async function (v, t) {
  const once = (at, ms) => new Promise((res, rej) => {
    const end = e => { clearTimeout(to); v.removeEventListener('seeked', ok); v.removeEventListener('loadedmetadata', again); v.removeEventListener('error', bad); e ? rej(e) : res(); }, to = setTimeout(() => setTimeout(() => end(new Error('slow')), 400), ms) /* a second look: the page itself may have been busy */, ok = () => { if (v.readyState >= 2) end(); }, bad = () => v.error && end(new Error('This video could not be decoded.')), again = () => { v.currentTime = at; };
    v.addEventListener('seeked', ok); v.addEventListener('error', bad); if (v.readyState < 1) v.addEventListener('loadedmetadata', again); else v.currentTime = at;
  });
  if (v.sync) v.sync.wait = false; if (!v.paused && !v.seeking) { v.pause(); await new Promise(r => setTimeout(r, 40)); } if (v.seeking) await new Promise(r => { const f = () => { clearTimeout(to); v.removeEventListener('seeked', f); r(); }, to = setTimeout(f, 1500); v.addEventListener('seeked', f); }); t = clamp(t, 0, Math.max(0, (v.duration || t) - .001)); if (v.readyState >= 2 && !v.seeking && Math.abs(v.currentTime - t) < .004) return; let last;
  for (const [i, ms] of [2500, 3000, 5000, 9000].entries()) try { if (i > 1) { const src = v.src; v.pause(); v.src = src; } return await once(i % 2 ? Math.max(0, t - .002) : t, ms); } catch (e) { last = e; if (e.message !== 'slow') throw e; Native.call('log', { text: `seek ${t.toFixed(2)} did not answer, try ${i + 2}, ready ${v.readyState} net ${v.networkState} at ${v.currentTime.toFixed(2)} ${v.seeking ? 'seeking' : ''} ${v.paused ? 'paused' : 'playing'}` }).catch(() => {}); }
  throw new Error('A video frame took too long to load. The file may be damaged or use an unsupported codec.');
};

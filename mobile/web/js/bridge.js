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
/* Render the video. If the web view cannot write AAC sound, the app adds the sound afterwards. */
async function exportVideo(o) {
  const sup = await Exporter.support(), p = S.p, sound = o.audio && p.clips.some(c => c.kind === 'media' && Media.get(c.assetId)?.audio && !Core.track(p, c.trackId).muted && c.volume > 0), split = Native.on && sound && sup.audio !== 'mp4a.40.2';
  Native.call('keepAwake', { on: true }).catch(() => {});
  try {
    const r = await Exporter.run(p, { ...o, audio: o.audio && !split }), name = safeName(p.name) + '.mp4'; if (!Native.on) return { ...r, name };
    let path = await toPhone(r.blob, name);
    if (split) { const off = new OfflineAudioContext(2, Math.ceil(r.seconds * 48000), 48000); Audio_.schedule(off, p, 0); const wav = await toPhone(wavBlob(await off.startRendering()), 'sound.wav'); path = (await Native.call('mux', { video: path, audio: wav, name })).path; }
    return { seconds: r.seconds, blob: { size: r.blob.size }, path, name };
  } finally { Native.call('keepAwake', { on: false }).catch(() => {}); }
}
/* files made here (a project copy) go to the share sheet */
function download(blob, name) { if (Native.on) return void toPhone(blob, name).then(path => Native.call('share', { path })).catch(fail); const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/* shown while the phone copies what was picked */
let busyNote = null;
window.glitchBusy = () => { if (!busyNote) busyNote = pushToast(el('div', { class: 'work' }, 'Getting your files'), 0); };
{ const pick = pickFiles; pickFiles = async (k, m) => { try { return await pick(k, m); } finally { if (busyNote) { dropToast(busyNote); busyNote = null; } } }; }

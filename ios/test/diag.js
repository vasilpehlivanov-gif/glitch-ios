/* One video, handed over in different ways: idle, and while the page is busy drawing. */
async function probe(label, url, log) {
  const w = ms => new Promise(r => setTimeout(r, ms)), T = performance.now(), seek = (v, t) => new Promise(r => { const a = performance.now(), e = () => { clearTimeout(x); r(Math.round(performance.now() - a)); }, x = setTimeout(() => { v.removeEventListener('seeked', e); r('STUCK'); }, 5000); v.addEventListener('seeked', e, { once: true }); v.currentTime = t; });
  const open = async u => { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = v.playsInline = true; v.preload = 'auto'; v.src = u; const a = performance.now(); await new Promise(r => { v.addEventListener('loadeddata', r, { once: true }); v.addEventListener('error', r, { once: true }); setTimeout(r, 8000); }); log(`  open ${Math.round(performance.now() - a)} ms ready ${v.readyState} ${v.error ? v.error.message : ''}`); return v; }, watch = async (v, n) => { const l = []; for (let i = 0; i < n; i++) { await w(300); l.push(v.currentTime.toFixed(2) + (v.seeking ? 's' : '') + (v.paused ? 'p' : '') + (v.readyState < 3 ? 'r' + v.readyState : '')); } return l.join(' '); };
  log('== ' + label + ' secure ' + isSecureContext); try {
    const v = await open(url), c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); g.drawImage(v, 0, 0, 640, 360); try { g.getImageData(0, 0, 1, 1); log('  pixels readable'); } catch (e) { log('  NO pixels ' + e.message); }
    const s = []; for (const t of [1, 2, .5, 3, .1]) s.push(await seek(v, t)); log('  seeks ' + s.join(' ')); v.play().catch(e => log('  play ' + e.message)); log('  idle ' + await watch(v, 9)); let go = true, n = 0; await seek(v, .1);
    const f = () => { if (!go) return; n++; const a = performance.now(); g.drawImage(v, 0, 0, 640, 360); while (performance.now() - a < 28); requestAnimationFrame(f); }; f(); log('  busy ' + await watch(v, 10) + ' frames ' + n); log('  seek while busy ' + await seek(v, .3)); log('  busy after it ' + await watch(v, 8)); const v2 = await open(url); v2.play().catch(() => {}); log('  second one while busy ' + await watch(v2, 8)); go = false; for (const x of [v, v2]) { x.pause(); x.removeAttribute('src'); x.load(); }
  } catch (e) { log('NO ' + e.stack); } log(`  took ${Math.round((performance.now() - T) / 1000)} s`);
}
(async () => {
  const log = t => Native.call('log', { text: t }), w = ms => new Promise(r => setTimeout(r, ms)); while (document.querySelector('#splash')) await w(300); Home.drop(); await w(2000); S.playing = true;
  await probe('own scheme', new PhoneFile({ path: 'm/a.mp4' }).phoneUrl, log); const base = await Native.call('mediaBase'); log('server ' + base); await probe('server in the app', base + 'm%2Fa.mp4', log);
  await Native.call('filePage');
})(); 0;

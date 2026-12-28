/* Looks only at how the web view handles video: seeking, playing, both together. */
(async () => {
  const log = t => Native.call('log', { text: t }), w = ms => new Promise(r => setTimeout(r, ms)), T0 = performance.now(), sec = () => ((performance.now() - T0) / 1000).toFixed(1);
  const url = n => new PhoneFile({ path: 'm/' + n, name: n, type: 'video/mp4' }).phoneUrl, open = async (n, attach) => { const v = document.createElement('video'); v.preload = 'auto'; v.src = url(n); if (attach) { v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;z-index:999'; document.body.append(v); } const t = performance.now(); await new Promise(r => { v.addEventListener('loadeddata', r, { once: true }); setTimeout(r, 8000); }); log(`  open ${Math.round(performance.now() - t)} ms ready ${v.readyState}`); return v; };
  const seek = (v, t) => new Promise(r => { const a = performance.now(), e = () => { clearTimeout(x); r(Math.round(performance.now() - a)); }, x = setTimeout(() => { v.removeEventListener('seeked', e); r('STUCK'); }, 6000); v.addEventListener('seeked', e, { once: true }); v.currentTime = t; });
  const watch = async (v, n = 12) => { const l = []; for (let i = 0; i < n; i++) { await w(250); l.push(v.currentTime.toFixed(2) + (v.seeking ? 's' : '') + (v.paused ? 'p' : '') + (v.readyState < 3 ? 'r' + v.readyState : '')); } return l.join(' '); }, close = v => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); };
  try {
    await w(6000); await until_(); async function until_() { while (document.querySelector('#splash')) await w(200); } Home.drop(); await w(1500);
    for (const attach of [false, true]) {
      log(`== ${attach ? 'in the page' : 'not in the page'} ${sec()}`); let v = await open('a.mp4', attach); const s = []; for (const t of [1, 2, .5, 3, 1.2, 1.25, 1.3]) s.push(await seek(v, t)); log('  seeks ' + s.join(' '));
      v.play().catch(e => log('  play ' + e.message)); log('  play after seek ' + await watch(v)); log('  seek while playing ' + await seek(v, .5)); log('  then ' + await watch(v)); v.pause(); await w(300);
      seek(v, 1); v.play().catch(e => log('  play ' + e.message)); log('  play while seeking ' + await watch(v)); v.pause(); await w(300); v.currentTime = 2; await w(20); v.currentTime = 2.2; await w(20); log('  third seek in a row ' + await seek(v, 2.4)); log('  after that ' + await seek(v, .3)); close(v);
      const a = await open('a.mp4', attach), b = await open('b.mp4', attach); a.play().catch(() => {}); b.play().catch(() => {}); log('  two: ' + await watch(a, 6) + ' | ' + await watch(b, 6)); close(a); close(b);
      v = await open('a.mp4', attach); const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); let go = true, n = 0; const f = () => { if (!go) return; n++; g.drawImage(v, 0, 0, 640, 360); requestAnimationFrame(f); }; f(); v.play().catch(() => {}); log('  drawn on a canvas ' + await watch(v) + ' frames ' + n); go = false; log('  seek after drawing ' + await seek(v, .4)); close(v);
      v = await open('a.mp4', attach); v.playbackRate = 1.1; v.play().catch(() => {}); log('  rate 1.1 ' + await watch(v, 8)); v.playbackRate = 1; log('  rate back ' + await watch(v, 5)); close(v);
    }
    log('== audio context running ' + sec()); const x = Audio_.context(); await x.resume(); const o = x.createOscillator(); o.connect(x.destination); o.start(); const v = await open('a.mp4'); v.play().catch(() => {}); log('  play with sound context ' + await watch(v) + ' ctx ' + x.currentTime.toFixed(2)); o.stop(); close(v);
  } catch (e) { log('NO ' + e.stack); }
  log('END');
})(); 0;

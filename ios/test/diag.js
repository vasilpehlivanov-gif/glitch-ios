/* Plays a real project and writes down where the videos are compared with the clock. */
(async () => {
  const log = t => Native.call('log', { text: t }), w = ms => new Promise(r => setTimeout(r, ms));
  const near = cv => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let a = 0; for (let i = 0; i < d.length; i++) if (i % 4 < 3) a += d[i]; return Math.round(a / 1728); };
  let frames = 0, slowest = 0, seen = performance.now(); { const f = () => { const n = performance.now(); slowest = Math.max(slowest, n - seen); seen = n; frames++; requestAnimationFrame(f); }; f(); }
  const run = async (from, ms) => { S.f = from; await seekShow(); await w(1200); const l = [], t0_ = performance.now(); play(); while (performance.now() - t0_ < ms) { await w(300); const c = clipUnder(S.f), v = c && Render.video(c); l.push(`${S.f}:${v ? (v.currentTime - Render.sourceTime(S.p, c, S.f)).toFixed(2) + (v.seeking ? 's' : '') + (v.paused ? 'p' : '') + (v.readyState < 3 ? 'r' + v.readyState : '') : '-'}:${near(view())}`); } log(`  page frames ${frames}, longest wait ${Math.round(slowest)} ms, hidden ${document.hidden}`); frames = slowest = 0; log('  sound ' + Audio_.ctx.state + ' ' + Audio_.ctx.currentTime.toFixed(2) + ' own clock ' + Clock.own); pause(); log('  ' + l.join(' ')); };
  try {
    while (document.querySelector('#splash')) await w(300); await w(1500); const files = ['a.mp4', 'b.mp4'].map(n => new PhoneFile({ path: 'm/' + n, name: n, type: 'video/mp4', size: 100000 })); const t5 = performance.now(); await Home.startMedia([...files, files[0]]); while (Loading.on || !document.querySelector('#loading').hidden) await w(300); await w(2000);
    log('import took ' + Math.round(performance.now() - t5) + ' ms ' + document.querySelector('#toast').textContent); log('clips ' + S.p.clips.map(c => c.start + '+' + c.dur).join(' ')); log('from the start, sound ' + (Audio_.ctx && Audio_.ctx.state)); await run(0, 9000); log('from the middle'); await run(60, 6000); applyFx('lab_heat'); await w(500); Sheets.close(); S.sel.clear(); refresh(); log('with an effect, q ' + S.q); await run(0, 5000); log('q ' + S.q);
    await Native.call('shot', { name: 'after' }); const t1 = performance.now(), r = await exportVideo({ width: 640, height: 360, fps: 24, quality: 'small', audio: true, onProgress() {} }); log('export ' + JSON.stringify(r) + ' ' + Math.round(performance.now() - t1));
  } catch (e) { log('NO ' + e.stack); }
  log('END');
})(); 0;

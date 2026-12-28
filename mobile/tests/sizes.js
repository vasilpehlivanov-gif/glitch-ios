const { start } = require('./phone'), OUT = process.argv[2], A = process.argv[3];
(async () => {
  const t = await start({}), { page, S, ok, tapId } = t, w = ms => page.waitForTimeout(ms);
  await t.pick('#nGo', [A]); await page.waitForFunction(() => S.p.clips.length && document.querySelector('#loading').hidden, null, { timeout: 60000 });
  for (const [n, W, H] of [['se', 375, 667], ['ipad', 820, 1180], ['wide', 1180, 820]]) {
    await page.setViewportSize({ width: W, height: H }); await S(() => { document.documentElement.style.setProperty('--ntop', '24px'); document.documentElement.style.setProperty('--nbottom', '0px'); }); await w(700); await page.screenshot({ path: `${OUT}/z_${n}1.png` }); await tapId('fx'); await w(900); await page.screenshot({ path: `${OUT}/z_${n}2.png` }); await page.tap('#sheetDone'); await w(400); await tapId('b-export'); await w(600); await page.screenshot({ path: `${OUT}/z_${n}3.png` }); const over = await S(() => { const f = document.querySelector('#xgo').getBoundingClientRect(); return f.bottom <= innerHeight && f.top > 0; }); ok(n + ' export button on screen', over); await page.tap('#exportView .exBar button'); await w(500); await tapId('b-close'); await w(700); await page.screenshot({ path: `${OUT}/z_${n}4.png` }); await page.locator('#home .proj .shot').first().tap(); await page.waitForFunction(() => !Home.open && document.querySelector('#loading').hidden, null, { timeout: 60000 }); await w(600);
  } await t.end();
})().catch(e => { console.error(e); process.exit(1); });

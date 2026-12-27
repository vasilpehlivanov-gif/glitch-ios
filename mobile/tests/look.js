const { start } = require('./phone'), OUT = process.argv[2], A = process.argv[3], B = process.argv[4], SONG = process.argv[5];
(async () => {
  const t = await start({ theme: process.argv[6] || 'dark' }), { page, S, ok, tapId } = t, shot = n => page.screenshot({ path: `${OUT}/${process.argv[6] || 'dark'}_${n}.png` });
  await shot('1home'); await tapId('t-explore'); await page.waitForTimeout(1800); await shot('2explore'); await tapId('t-prefs'); await page.waitForTimeout(500); await shot('3prefs'); await tapId('t-home');
  await t.pick('#nGo', [A, B]); await page.waitForFunction(() => S.p.clips.length === 2 && !Loading.on && document.querySelector('#loading').hidden, null, { timeout: 90000 }); await page.waitForTimeout(1200); await shot('4editor');
  await tapId('fx'); await page.waitForTimeout(2200); await shot('5fx'); await page.locator('#libBody .card').nth(9).tap(); await page.waitForTimeout(900); await shot('6fxadded'); ok('effect added', await S(() => S.p.clips.some(c => c.kind === 'fx')));
  await page.tap('#sheetDone'); await page.waitForTimeout(700); await shot('7fxsel'); await tapId('fxset'); await page.waitForTimeout(500); await shot('8fxset'); await page.tap('#sheetDone'); await page.waitForTimeout(500);
  await tapId('back'); await tapId('text'); await page.waitForTimeout(1500); await shot('9text'); await page.locator('#libBody .card').nth(2).tap(); await page.waitForTimeout(900); ok('title added', await S(() => S.p.clips.some(c => c.kind === 'text'))); await page.tap('#sheetDone'); await page.waitForTimeout(700); await shot('10title');
  await tapId('words'); await page.waitForTimeout(500); await shot('11words'); await page.tap('#sheetDone'); await page.waitForTimeout(400); await tapId('back'); await tapId('edit'); await page.waitForTimeout(400); await shot('12clip');
  await tapId('back'); await tapId('b-ratio'); await page.waitForTimeout(500); await shot('13ratio'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await tapId('b-export'); await page.waitForTimeout(700); await shot('14export');
  await t.end();
})().catch(e => { console.error(e); process.exit(1); });

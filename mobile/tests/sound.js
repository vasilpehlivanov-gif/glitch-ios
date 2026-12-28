/* What if the phone holds the sound back: the picture must still move, and the sound must join later. */
const { start } = require('./phone'), A = process.argv[3];
(async () => {
  const t = await start({}), { page, S, ok } = t; await t.pick('#nGo', [A]); await page.waitForFunction(() => S.p.clips.length && document.querySelector('#loading').hidden, null, { timeout: 60000 }); await page.waitForTimeout(500);
  const r = await S(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), P = AudioContext.prototype, resume = P.resume; await Audio_.context().suspend(); P.resume = () => new Promise(() => {}); const make = Audio_.context; S.f = 0; play(); await w(1200); const a = S.f, own = Clock.own; P.resume = resume; await Audio_.context().resume(); await w(1200); const b = S.f, own2 = Clock.own, nodes = Audio_.nodes.length; pause(); return { a, own, b, own2, nodes }; });
  ok('picture moves without sound', r.a > 20 && r.own, JSON.stringify(r)); ok('sound joins again', r.b > r.a + 20 && !r.own2); await t.end();
})();

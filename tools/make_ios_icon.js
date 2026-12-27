/* Draws the layers of the iPhone icon: a sliced G in cyan, red and white. iOS turns them into glass. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), font = fs.readFileSync(path.join(R, 'web/fonts', process.argv[2])).toString('base64');
  const out = await p.evaluate(async font => {
    const f = new FontFace('U', `url(data:font/ttf;base64,${font})`, { weight: '200 900' }); document.fonts.add(await f.load());
    const layer = (color, dx, cuts) => { const g0 = document.createElement('canvas'); g0.width = g0.height = 1024; const q = g0.getContext('2d'); q.font = '900 760px U'; const m = q.measureText('G'), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(610 / w, 560 / h); q.translate(512, 512); q.scale(k, k); q.fillStyle = color; q.fillText('G', -w / 2 + m.actualBoundingBoxLeft, h / 2 - m.actualBoundingBoxDescent); const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); let y = 0; for (const [to, s] of cuts) { g.drawImage(g0, 0, y, 1024, to - y, dx + s, y, 1024, to - y); y = to; } return c; };
    const cuts = [[352, 0], [420, -64], [600, 0], [676, 70], [1024, 0]], ls = { cyan: layer('#1ee6ff', -26, cuts), red: layer('#ff2e63', 26, cuts), white: layer('#fff', 0, cuts) }, r = {}; for (const k in ls) r[k] = ls[k].toDataURL().split(',')[1];
    const all = document.createElement('canvas'); all.width = all.height = 1024; const g = all.getContext('2d'); g.fillStyle = '#101018'; g.fillRect(0, 0, 1024, 1024); for (const k in ls) g.drawImage(ls[k], 0, 0); r.flat = all.toDataURL().split(',')[1]; return r;
  }, font);
  for (const k of ['cyan', 'red', 'white']) fs.writeFileSync(path.join(R, 'ios/GLITCH/AppIcon.icon/Assets', k + '.png'), Buffer.from(out[k], 'base64')); fs.writeFileSync(path.join(R, 'ios/icon-preview.png'), Buffer.from(out.flat, 'base64')); await b.close();
})();

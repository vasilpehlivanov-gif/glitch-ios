/* Compares our own canvas filters (for iPhones without ctx.filter) with the browser's. */
const { start } = require('./phone');
(async () => {
  const t = await start({ init: 'window.FORCE_FILTER_POLYFILL=true' }), { S, ok } = t; ok('polyfill is on', await S(() => NO_CANVAS_FILTER));
  const r = await S(() => { const src = document.createElement('canvas'); src.width = 320; src.height = 200; const g = src.getContext('2d'), l = g.createLinearGradient(0, 0, 320, 200); l.addColorStop(0, '#ff2040'); l.addColorStop(.5, '#20ffa0'); l.addColorStop(1, '#3040ff'); g.fillStyle = l; g.fillRect(20, 20, 280, 160); g.fillStyle = '#fff'; g.fillRect(100, 60, 50, 70); const img = new OffscreenCanvas(320, 200); img.getContext('2d').drawImage(src, 0, 0);
    const out = {}; for (const f of ['blur(5.9px)', 'blur(6px)', 'blur(3px)', 'blur(9px)', 'blur(12px)', 'blur(20px)', 'brightness(1.6)', 'saturate(2.2)', 'hue-rotate(90deg)', 'contrast(1.5)', 'grayscale(1)', 'brightness(1.3) saturate(.4) hue-rotate(200deg) blur(3px)']) { const a = document.createElement('canvas'), b = new OffscreenCanvas(320, 200); a.width = 320; a.height = 200; const ga = a.getContext('2d'), gb = b.getContext('2d'); ga.filter = f; ga.drawImage(src, 0, 0); gb.filter = f; gb.drawImage(img, 0, 0); const x = ga.getImageData(0, 0, 320, 200).data, y = gb.getImageData(0, 0, 320, 200).data; let d = 0; for (let i = 0; i < x.length; i++) d += Math.abs(x[i] - y[i]); out[f] = +(d / x.length).toFixed(2); } return out; });
  for (const [k, v] of Object.entries(r)) ok(k, v < 5, 'average difference ' + v); await t.end();
})();

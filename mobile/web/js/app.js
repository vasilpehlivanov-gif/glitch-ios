'use strict';
/* Start-up of the iPhone version. */
Object.assign(DEFAULTS, { theme: 'system', imageLen: 3, exFps: 'project', snap: true });
Splash.WIDE = .88;
{ const look = applyLook; applyLook = () => { look(); const t = opt('theme'), dark = t === 'dark' || t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }; matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyLook(); Chrome.update(); }); }
Splash.target = () => { const b = Home.open ? $('#home .brand') : Loading.on ? $('#loading .brand') : null; if (!b) return null; const r = b.getBoundingClientRect(), s = getComputedStyle(b), fs = parseFloat(s.fontSize), g = document.createElement('canvas').getContext('2d'); g.font = `${fs}px "Rubik Glitch"`; const m = g.measureText('GLITCH'), lh = parseFloat(s.lineHeight) || fs, base = r.top + parseFloat(s.paddingTop) + (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; return { node: b, x: r.left + parseFloat(s.paddingLeft) - m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, cy: base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 }; };
Motion.editor = () => { if (calm()) return; const go = (s, from, d) => $(s)?.animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: d, easing: SMOOTH, fill: 'backwards' }); go('#stageWrap', 'scale(.86)', 60); go('#transport', 'translateY(40px)', 140); go('#tl', 'translateY(90px)', 180); };
Motion.PRESS = 'button, .card, .proj, summary, .check, input.switch';
/* the PC code redraws its panels on every change; here only the open one is drawn */
function refresh() { drawTimeline(); if (Sheets.mode === 'insp') { if (S.sel.size) drawInspector(); else Sheets.close(); } libraryRefresh(); $('#bUndo').disabled = !S.h.undoS.length; $('#bRedo').disabled = !S.h.redoS.length; $('#empty').hidden = !!S.p.clips.length; seekShow(); Chrome.update(); }
{ const draw = drawInspector; drawInspector = () => { if (Sheets.mode === 'insp' && !Helper.active) draw(); }; }
function initTips() { addEventListener('click', e => { const n = e.target.closest?.('.i[data-tip]'); if (n) { e.preventDefault(); toast(withKeys(n.getAttribute('data-tip'))); } }, true); }
function initBars() {
  const b = (ic, name, fn, id) => el('button', { class: 'ib', id, 'aria-label': name, onclick: fn }, icon(ic));
  $('#transport').replaceChildren(el('div', { class: 'tcBox' }, el('b', { id: 'tc' }, '00:00'), el('span', { id: 'tcd' }, '00:00')), el('button', { id: 'bPlay', class: 'play', 'aria-label': 'Play', onclick: () => { Native.tap(); togglePlay(); } }, icon('play', true)), el('div', { class: 'viewBox' }, b('compare', 'Hold to see the video without effects', null, 'bCompare'), b('undo', 'Undo', () => { Native.tap(); undo(); }, 'bUndo'), b('redo', 'Redo', () => { Native.tap(); undo(true); }, 'bRedo')));
  const c = $('#bCompare'), set = on => { S.before = on; seekShow(); }; c.onpointerdown = () => set(true); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(x, () => S.before && set(false));
  $('#tlAdd').append(icon('plus')); $('#tlAdd').onclick = () => addMedia().catch(fail); $('#emptyImport').onclick = () => addMedia().catch(fail); $('#quality').append(el('option', { value: '0.5' }, 'x')); $('#aspect').append(...Object.keys(ASPECTS).map(a => el('option', { value: a }, a)));
}
/* two fingers on the picture: size and turn the selected thing; one finger moves it (from the PC code) */
function initPinch() {
  const v = view(); let p = null; v.addEventListener('touchstart', e => { const c = primary(); if (e.touches.length !== 2 || !c || c.kind === 'fx' || trackOf(c).type === 'audio') return; const [a, b] = e.touches; p = { c, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), r: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX), s: c.scale, q: c.rot }; }, { passive: true });
  v.addEventListener('touchmove', e => { e.preventDefault(); if (!p || e.touches.length !== 2) return; const [a, b] = e.touches, c = p.c; c.scale = clamp(p.s * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / p.d, .05, 10); let r = p.q + (Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) - p.r) * 180 / Math.PI; r = ((r + 540) % 360) - 180; c.rot = Math.abs(r) < 3 ? 0 : r; delete c.kf.scale; delete c.kf.rot; seekShow(); }, { passive: false });
  for (const x of ['touchend', 'touchcancel']) v.addEventListener(x, () => { if (p) { p = null; commit('Size and turn'); } });
  /* tap on the picture selects what is there */
  v.addEventListener('click', () => { const c = Render.visible(S.p, S.f).map(x => x.clip).pop(); if (S.sel.size) return; const t = Render.visible(S.p, S.f).map(x => x.clip).find(x => x.kind === 'text') || c; if (t) { S.sel = new Set([t.id]); refresh(); } });
}
function setProjectQuiet(p) { S.p = p; S.h = new History(p); resizePreview(); }
async function boot() {
  try {
    FX.init(); Fonts.init(); Fonts.onLoad = () => { if (S.p && !Home.open) seekShow(); }; initBars(); initTips(); Motion.init(); initStage(); initPinch(); initTimeline(); Sheets.init(); applyLook(); S.q = .5; S.snap = opt('snap'); S.loop = false; S.tab = 'fx'; S.ppf = 2.4;
    setProjectQuiet(Core.newProject('Untitled Project', '9:16', opt('fps')));
    new MutationObserver(() => Chrome.update()).observe($('#menu'), { attributes: true, attributeFilter: ['style'] }); new MutationObserver(() => Chrome.update()).observe($('#dlg'), { attributes: true, attributeFilter: ['open'] }); new MutationObserver(() => Chrome.update()).observe($('#loading'), { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', () => { layoutStage(); if (!Home.open) drawTimeline(); }); const vv = window.visualViewport; if (vv) { const fit = () => document.documentElement.style.setProperty('--kb', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px'); vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) Native.call('mediaBase').then(u => { if (u) Native.media = u; }).catch(() => {}); if (document.hidden) { pause(); if (hasWork()) autosave(); } }); document.addEventListener('gesturestart', e => e.preventDefault()); addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
    navigator.storage?.persist?.().catch(() => {}); await Projects.migrate().catch(() => {}); await Native.call('ready').then(r => { if (!r) return; Native.media = r.media || ''; window.glitchInsets(r); }).catch(() => {}); await Home.show(); document.body.dataset.ready = '1'; await Splash.play(); Chrome.update();
  } catch (e) { console.error(e); document.body.replaceChildren(el('div', { class: 'fatal' }, el('h2', {}, 'GLITCH could not start'), el('p', {}, e.message))); Native.call('failed', { text: String(e.stack || e) }).catch(() => {}); }
}
const typing = e => e.target.matches?.('textarea, select, input:not([type=range]):not([type=checkbox])');
addEventListener('error', e => /ResizeObserver/.test(e.message) || Native.call('log', { text: 'error: ' + (e.error?.stack || e.message) }).catch(() => {})); addEventListener('unhandledrejection', e => Native.call('log', { text: 'rejection: ' + (e.reason?.stack || e.reason) }).catch(() => {}));
boot();

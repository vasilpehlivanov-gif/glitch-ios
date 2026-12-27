'use strict';
/* Small DOM helpers, icons, tooltips, menus, dialogs. */
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k.startsWith('on')) n[k] = v; else if (k === 'value' && tag === 'textarea') n.value = v; else if (k === 'class') n.className = v; else if (k === 'style') n.style.cssText = v; else if (k === 'html') n.innerHTML = v; else if (k in n && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v); }
  kids.flat().forEach(c => c != null && c !== false && n.append(c)); return n;
};
const ICONS = {
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'm15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  split: 'M12 3v18M8 6H4v12h4M16 6h4v12h-4', delLeft: 'M12 3v18M15 6h5v12h-5M3 9l6 6M9 9l-6 6', delRight: 'M12 3v18M9 6H4v12h5M15 9l6 6M21 9l-6 6',
  dup: 'M9 9h11v11H9zM5 15H4V4h11v1', trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3', freeze: 'M12 2v20M4 7l16 10M20 7 4 17M9 4l3 3 3-3M9 20l3-3 3 3',
  marker: 'M12 21s7-6 7-12A7 7 0 0 0 5 9c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4', magnet: 'M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4',
  zoomIn: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6M11 8v6', zoomOut: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6',
  fit: 'M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M8 12h8', play: 'M7 4l13 8-13 8z', pause: 'M7 4h3v16H7zM14 4h3v16h-3z', stepB: 'M6 5v14M19 5 9 12l10 7z', stepF: 'M18 5v14M5 5l10 7-10 7z',
  loop: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', safe: 'M3 3h18v18H3zM7 7h10v10H7z', compare: 'M12 3v18M4 5h16v14H4z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', eyeOff: 'M3 3l18 18M10.6 5.1A11 11 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6.5 6.6C3.700 8.500 2 12 2 12s4 7 10 7c1.400 0 2.700-.400 3.800-.900',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7', mute: 'M4 9h4l5-4v14l-5-4H4zM16 9l6 6M22 9l-6 6', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', unlock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 7.5-2',
  media: 'M3 5h18v14H3zM10 9l5 3-5 3z', audio: 'M9 18V5l11-2v13M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', text: 'M4 7V4h16v3M12 4v16M8 20h8',
  fx: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z', lab: 'M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.400 2h11.200A1.500 1.500 0 0 0 19 19L14 9V3M7.500 15h9',
  trans: 'M3 5h6v14H3zM15 5h6v14h-6zM9 12h6M13 10l2 2-2 2', anim: 'M3 17c5 0 4-10 9-10s4 10 9 10M3 7h.01M21 7h.01', beats: 'M3 12h3l2-7 4 14 3-10 2 3h4',
  plus: 'M12 5v14M5 12h14', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5', help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 .900-1 1.700M12 17h.01',
  export: 'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5', menu: 'M4 6h16M4 12h16M4 18h16', star: 'M12 3l2.700 5.800 6.300.700-4.700 4.300 1.300 6.200L12 16.800 6.400 20l1.300-6.200L3 9.500l6.300-.700z',
  key: 'M12 5l7 7-7 7-7-7z', reset: 'M4 4v6h6M4.500 10a8 8 0 1 1-.200 5', close: 'M6 6l12 12M18 6 6 18', folder: 'M3 6h6l2 2h10v11H3z', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.700 1.700 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.700 1.700 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.700 1.700 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.700 1.700 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.5 1z', more: 'M5 12h.01M12 12h.01M19 12h.01', home: 'M3 11 12 3l9 8M5 10v10h14V10', image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.500 9.500h.01', layers: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5', font: 'M4 20 10 4h1l6 16M6.500 14h8M17 20h4M20 9v6M17 12h6', left: 'M15 5l-7 7 7 7', check: 'M4 12l5 5L20 6', down: 'M6 9l6 6 6-6'
};
const icon = (name, filled) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic i-' + name + (filled ? ' fill' : '')); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[name] || ''); p.setAttribute('pathLength', '100'); s.append(p); return s;
};
/* icon button with tooltip; label is read by screen readers */
const ib = (name, tip, onclick, extra = {}) => el('button', { class: 'ib ' + (extra.class || ''), 'data-tip': tip, 'aria-label': tip.split('.')[0].replace(/ ?\(\{\w+\}\)/, ''), onclick, id: extra.id }, icon(name, extra.filled), extra.label ? el('span', {}, extra.label) : null);
const info = text => el('span', { class: 'i', tabindex: '0', 'data-tip': text }, '?');

/* messages sit in the browser's top layer, so an open window never hides them */
const onTop = n => { try { if (n.matches(':popover-open')) n.hidePopover(); n.showPopover(); } catch (e) {} };
const dropToast = d => { if (!d.isConnected || d.dataset.bye) return; d.dataset.bye = 1; if (calm()) return d.remove(); d.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) scale(.94)', opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.then(() => d.remove(), () => d.remove()); };
const pushToast = (d, ms) => { const box = $('#toast'); box.append(d); onTop(box); if (ms) setTimeout(() => dropToast(d), ms); return d; };
const toast = (msg, bad) => { for (const o of $('#toast').children) if (o.textContent === msg) o.remove(); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); pushToast(el('div', { class: bad ? 'err' : '' }, msg), bad ? 9000 : 3200); };
const fail = e => { console.error(e); toast(e.message || String(e), true); };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('glitch.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('glitch.' + k, JSON.stringify(v)); } catch (e) {} } };

function drag(move, up) {
  const end = e => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); up && up(e); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

/* ---------- tooltips ---------- */
function initTips() {
  const tip = $('#tip'); let cur = null, timer = 0;
  const hide = () => { clearTimeout(timer); tip.style.display = 'none'; try { tip.hidePopover(); } catch (e) {} cur = null; };
  const show = (n, delay) => {
    if (n === cur) return; hide(); cur = n;
    timer = setTimeout(() => {
      if (!n.isConnected) return;
      tip.textContent = withKeys(n.getAttribute('data-tip')); tip.style.display = 'block'; onTop(tip);
      const r = n.getBoundingClientRect(), t = tip.getBoundingClientRect();
      tip.style.left = clamp(r.left + r.width / 2 - t.width / 2, 6, innerWidth - t.width - 6) + 'px';
      tip.style.top = (r.bottom + t.height + 10 > innerHeight ? r.top - t.height - 8 : r.bottom + 8) + 'px';
    }, delay);
  };
  addEventListener('pointerover', e => { const n = e.target.closest?.('[data-tip]'); n ? show(n, n.classList.contains('i') ? 80 : 450) : hide(); });
  addEventListener('focusin', e => { const n = e.target.closest?.('[data-tip]'); if (n && e.target.matches(':focus-visible')) show(n, 200); });
  addEventListener('pointerdown', hide, true); addEventListener('wheel', hide, { passive: true });
}

/* ---------- popup menu ---------- */
let popupOff = null;
function closePopup() { const m = $('#menu'); if (m.style.display !== 'block') return; m.style.display = 'none'; popupOff?.(); popupOff = null; m.dispatchEvent(new Event('popupclosed')); }
function popup(anchor, items, at) {
  const m = $('#menu'); popupOff?.(); popupOff = null;
  m.replaceChildren(...items.map(it => it === '-' ? el('hr') : el('button', { class: it[3]?.on ? 'tick' : '', disabled: !!it[3]?.off, onclick: () => { closePopup(); it[2](); } }, el('span', {}, it[0]), el('kbd', {}, it[1] || ''))));
  m.style.display = 'block';
  const r = at ? { left: at.x, bottom: at.y - 4 } : anchor.getBoundingClientRect(), t = { width: m.offsetWidth, height: m.offsetHeight };
  [...m.children].forEach((n, i) => n.style.setProperty('--i', i));
  m.style.left = Math.max(4, Math.min(r.left, innerWidth - t.width - 6)) + 'px'; m.style.top = Math.max(4, Math.min(r.bottom + 4, innerHeight - t.height - 6)) + 'px';
  const close = e => { if (!m.contains(e.target) && !e.target.closest('#menubar')) closePopup(); };
  const t0 = setTimeout(() => addEventListener('pointerdown', close, true));
  popupOff = () => { clearTimeout(t0); removeEventListener('pointerdown', close, true); };
}

/* ---------- dialog ---------- */
function dialog(title, ...kids) {
  const d = $('#dlg'), back = dialog.back; dialog.back = null; d.className = ''; delete d.dataset.keep;
  d.replaceChildren(el('div', { class: 'dlgHead' }, back ? ib('left', 'Back', back) : null, el('h2', {}, title), ib('close', 'Close', () => d.close(), { id: 'dlgClose' })), el('div', { class: 'dlgBody' }, ...kids.flat().filter(Boolean)));
  if (!d.open) d.showModal();
  /* a click outside closes the window, except while it holds work */
  d.onpointerdown = e => { if (e.target !== d || exporting || d.dataset.keep) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); };
  d.oncancel = e => { if (exporting) e.preventDefault(); };
  return d;
}
/* in-app question instead of the browser's prompt box */
function ask(title, value, done) {
  const i = el('input', { value, class: 'wide', onkeydown: e => e.key === 'Enter' && ok() }), ok = () => { $('#dlg').close(); done(i.value.trim()); };
  dialog(title, i, el('div', { class: 'btns end' }, el('button', { class: 'primary', onclick: ok }, 'OK'))); i.focus(); i.select();
}

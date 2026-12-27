'use strict';
/* Right panel: settings for whatever is selected. */
let inspTab = 'main';
const local = c => clamp(S.f - c.start, 0, c.dur - 1);
/* Slider with a typed value, optional keyframes and reset. owner = clip that stores the keyframes. */
function control(c, { label, help, value, min, max, step, kf, def, set }) {
  const keys = () => kf && c.kf[kf];
  const shown = kf ? Core.value(keys(), value, local(c)) : value;
  const st = step || (max - min > 20 ? 1 : .01);
  const fmt = v => st >= 1 ? String(Math.round(v)) : (+v).toFixed(2);
  const apply = v => {
    if (keys()?.length) { const f = local(c), k = keys().find(k => k.f === f); k ? k.v = v : keys().push({ f, v, e: keys()[0].e || 'smooth' }); }
    else set(v);
    seekShow();
  };
  const range = el('input', { type: 'range', min, max, step: st, 'aria-label': label, oninput: e => { num.value = fmt(+e.target.value); apply(+e.target.value); }, onchange: () => commit('Change ' + label) });
  range.value = shown; fillRange(range);
  const num = el('input', { type: 'number', class: 'num', min, max, step: st, value: fmt(shown), 'aria-label': label + ' value', onchange: e => { const v = +e.target.value; if (!isFinite(v)) return; apply(clamp(v, min, max)); commit('Change ' + label); } });
  const row = el('div', { class: 'ctl' },
    el('div', { class: 'ctlTop' }, el('label', {}, label, help ? info(help) : null), num,
      kf ? ib('key', 'Keyframe: saves the value at this moment. Add a second one later and it moves between them. Click again on the same frame to remove it.', () => {
        const f = local(c), list = c.kf[kf] || (c.kf[kf] = []), i = list.findIndex(k => k.f === f);
        if (i >= 0) { list.splice(i, 1); if (!list.length) delete c.kf[kf]; } else list.push({ f, v: +range.value, e: 'smooth' });
        commit('Keyframe');
      }, { class: 'sm' + (keys()?.length ? ' on' : ''), filled: !!keys()?.some(k => k.f === local(c)) }) : null,
      def !== undefined ? ib('reset', 'Back to the normal value.', () => { if (kf) delete c.kf[kf]; set(def); commit('Reset ' + label); }, { class: 'sm' }) : null),
    range);
  if (keys()?.length > 1) {
    const sel = el('select', { 'aria-label': label + ' keyframe easing', onchange: e => { keys().forEach(k => k.e = e.target.value); commit('Keyframe easing'); } },
      [['smooth', 'Keyframes: gentle both ends'], ['linear', 'Keyframes: even speed'], ['in', 'Keyframes: start slowly'], ['out', 'Keyframes: end gently'], ['bounce', 'Keyframes: bounce'], ['elastic', 'Keyframes: springy'], ['hold', 'Keyframes: jump']].map(([v, t]) => el('option', { value: v }, t)));
    sel.value = keys()[0].e || 'smooth'; row.append(sel);
  }
  return row;
}
const group = (title, ...kids) => el('div', { class: 'group' }, title ? el('h4', {}, title) : null, ...kids);
const pick = (label, help, value, options, onPick) => {
  const s = el('select', { 'aria-label': label, onchange: e => { onPick(e.target.value); commit(label); } }, options.map(([v, t]) => el('option', { value: v }, t))); s.value = value;
  return el('div', { class: 'row2' }, el('label', {}, label, help ? info(help) : null), s);
};
const check = (label, value, onSet, help) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: value, onchange: e => { onSet(e.target.checked); commit(label); } }), label, help ? info(help) : null);
const colorRow = (label, value, onSet) => el('div', { class: 'row2' }, el('label', {}, label), el('input', { type: 'color', value: value || '#000000', 'aria-label': label, oninput: e => { onSet(e.target.value); seekShow(); }, onchange: () => commit(label) }));
const tabsRow = list => el('div', { class: 'seg' }, list.map(([id, t]) => el('button', { class: inspTab === id ? 'on' : '', onclick: () => { inspTab = id; drawInspector(); } }, t)));

function drawInspector() {
  if (Helper.active) return;
  const box = $('#inspector'), top = box.scrollTop;
  /* never rebuild the panel under the user's cursor while they type */
  if (box.contains(document.activeElement) && document.activeElement.matches('textarea')) return;
  const sel = S.p.clips.filter(c => S.sel.has(c.id));
  let kids;
  if (!sel.length) kids = projectPanel();
  else if (sel.length > 1) kids = [el('h3', {}, `${sel.length} items selected`), el('div', { class: 'btns' }, el('button', { onclick: () => Cmd.dup() }, 'Duplicate'), el('button', { onclick: () => Cmd.del() }, 'Delete'))];
  else if (sel[0].kind === 'fx') kids = fxPanel(sel[0]);
  else if (sel[0].kind === 'text') kids = textPanel(sel[0]);
  else kids = trackOf(sel[0]).type === 'audio' ? audioPanel(sel[0]) : clipPanel(sel[0]);
  box.replaceChildren(...kids.flat().filter(Boolean)); box.scrollTop = top; Motion.inspector();
}
function projectPanel() {
  const p = S.p, n = k => p.clips.filter(c => c.kind === k).length;
  return [el('h3', {}, 'Project'),
    group(null, el('div', { class: 'facts' }, el('span', {}, 'Size'), el('b', {}, `${p.width} × ${p.height}`), el('span', {}, 'Frame rate'), el('b', {}, p.fps + ' fps'), el('span', {}, 'Length'), el('b', {}, tcode(Core.duration(p))), el('span', {}, 'Effect blocks'), el('b', {}, n('fx')), el('span', {}, 'Titles'), el('b', {}, n('text')))),
    group('How effects work', el('ol', { class: 'steps' }, el('li', {}, 'Move the playhead where the effect should start.'), el('li', {}, 'Click an effect. A block appears under the video.'), el('li', {}, 'Drag the block to move it. Drag its edges to make it longer or shorter.'), el('li', {}, 'Select it to set strength, fades and settings here.'))),
    group(null, el('p', { class: 'muted' }, 'Select anything on the timeline to see its settings.'))];
}
function fxPanel(c) {
  const d = FX.byId[c.op], fps = S.p.fps;
  if (!d) return [el('h3', {}, 'Missing effect'), el('p', { class: 'muted' }, `This project uses "${c.op}", which this version does not have.`), el('button', { onclick: () => Cmd.del() }, 'Delete block')];
  const num = (label, value, onSet, min = 0) => el('div', { class: 'timeBox' }, el('label', {}, label), el('input', { type: 'number', class: 'num', step: .1, min, value: value.toFixed(2), 'aria-label': label + ' in seconds', onchange: e => { const v = +e.target.value; if (isFinite(v)) { onSet(Math.round(v * fps)); commit('Effect timing'); } } }), el('span', {}, 's'));
  const move = (start, dur) => { c.start = Math.max(0, start); c.dur = Math.max(1, dur); if (!Core.free(S.p, c.trackId, c.start, c.dur, c.id)) c.trackId = Core.fxLane(S.p, c.start, c.dur, c.id).id; if (S.f < c.start || S.f >= c.start + c.dur) S.f = c.start; };
  const under = () => { const f = clamp(S.f, c.start, c.start + c.dur - 1); return clipUnder(f) || clipUnder(c.start); };
  const chips = [['1 s', 1], ['2 s', 2], ['3 s', 3], ['5 s', 5], ['10 s', 10]].map(([t, v]) => el('button', { class: c.dur === v * fps ? 'on' : '', onclick: () => { move(c.start, v * fps); commit('Effect length'); } }, t));
  const params = d.params.map(([k, label, def, min, max, help]) => control(c, { label, help, value: c.p[k] ?? def, min, max, def, kf: k, step: max - min > 20 ? 1 : (Number.isInteger(def) && Number.isInteger(min) && Number.isInteger(max) && max - min >= 2 ? 1 : .01), set: v => c.p[k] = v }));
  return [
    el('div', { class: 'fxTitle', style: `--c:${FX_COLORS[d.cat] || '#666'}` }, el('h3', {}, d.name), el('span', {}, d.cat)),
    el('p', { class: 'muted' }, d.help),
    group('How long',
      el('div', { class: 'times' }, num('Starts', c.start / fps, v => move(v, c.dur)), num('Length', c.dur / fps, v => move(c.start, v), .04)),
      el('div', { class: 'chips' }, chips),
      el('div', { class: 'btns' },
        el('button', { onclick: () => { const u = under(); if (!u) return toast('There is no video clip under this block.'); move(u.start, u.dur); commit('Fit effect to clip'); } }, 'Fit to clip'),
        el('button', { onclick: () => { move(0, Core.duration(S.p)); commit('Effect on whole video'); } }, 'Whole video'),
        el('button', { onclick: () => play([c.start, c.start + c.dur]) }, 'Play block'))),
    group('Strength',
      control(c, { label: 'Intensity', help: 'How much of the effect shows. 0 is the plain video.', value: c.intensity, min: 0, max: 1, def: 1, kf: 'intensity', set: v => c.intensity = v }),
      control(c, { label: 'Fade in', help: 'Seconds the effect takes to appear.', value: c.fadeIn, min: 0, max: Math.max(.5, c.dur / fps / 2), def: 0, set: v => c.fadeIn = v }),
      control(c, { label: 'Fade out', help: 'Seconds the effect takes to leave.', value: c.fadeOut, min: 0, max: Math.max(.5, c.dur / fps / 2), def: 0, set: v => c.fadeOut = v }),
      pick('Applies to', 'Titles can stay clean, or get the effect too.', c.scope || 'video', [['video', 'Video only'], ['all', 'Video and titles']], v => c.scope = v)),
    group('Settings', ...params, params.length ? null : el('p', { class: 'muted' }, 'This effect has no extra settings.')),
    group(null, el('div', { class: 'btns' },
      el('button', { onclick: () => { c.p = FX.defaults(c.op); c.kf = {}; commit('Reset effect'); } }, 'Reset settings'),
      el('button', { onclick: () => showTab(d.cat === 'LAB 15' ? 'lab' : 'fx') }, 'Change effect'),
      el('button', { onclick: () => Cmd.dup() }, 'Duplicate'),
      el('button', { class: 'danger', onclick: () => Cmd.del() }, 'Delete')))];
}
/* Effect blocks that overlap a clip, listed on the clip so nothing is hidden. */
function fxOnClip(c) {
  const list = S.p.clips.filter(k => k.kind === 'fx' && k.start < c.start + c.dur && k.start + k.dur > c.start).sort((a, b) => a.start - b.start);
  return group('Effects over this clip',
    ...list.map(k => el('div', { class: 'fxRow', style: `--c:${FX_COLORS[FX.byId[k.op]?.cat] || '#666'}` }, el('button', { onclick: () => { S.sel = new Set([k.id]); setFrame(clamp(S.f, k.start, k.start + k.dur - 1), true); refresh(); } }, el('b', {}, clipName(k)), el('em', {}, `${tcode(k.start)}, ${secs(k.dur)}`)), ib('trash', 'Delete this effect block.', () => { Core.remove(S.p, [k.id]); commit('Delete effect'); }, { class: 'sm' }))),
    list.length ? null : el('p', { class: 'muted' }, 'None yet.'),
    el('button', { onclick: () => showTab('fx') }, 'Browse effects'));
}
function animGroup(c, key, label) {
  const isText = c.kind === 'text', an = c.anim || {}, id = key === 'loop' ? an.loop : an[key]?.id, def = id && ANIM_BY_ID.get(id);
  const browse = () => { L.animTarget = isText ? 'text' : 'clip'; L.animKind = key === 'in' ? 'i' : key === 'out' ? 'o' : 'l'; L.cat.anim = 'All'; showTab('anim'); };
  const kids = [el('div', { class: 'animPick' }, el('b', {}, def ? def.name : 'None'), el('button', { onclick: browse }, def ? 'Change' : 'Choose'), def ? ib('close', 'Remove this animation.', () => { setAnim(c, key, ''); commit('Remove animation'); }, { class: 'sm' }) : null)];
  if (def && key !== 'loop') {
    const set = an[key], slide = (name, help, k, min, max, d) => control(c, { label: name, help, value: set[k] ?? d, min, max, def: d, step: .05, set: v => set[k] = v });
    kids.push(slide('Duration', 'Seconds the motion takes.', 'dur', .1, Math.max(4, c.dur / S.p.fps), def.dur), slide('Delay', key === 'in' ? 'Seconds to wait before it starts.' : 'Finish this many seconds before the end.', 'delay', 0, 3, 0), slide('Strength', 'How far or how hard it moves.', 'k', 0, 2, 1));
    if (isText && def.unit !== 'W') kids.push(slide('Stagger', 'How much each piece waits for the one before it.', 'stagger', 0, .95, def.stagger ?? .55));
    kids.push(pick('Easing', 'How the speed changes during the motion.', set.ease || 'auto', Object.entries(EASES), v => set.ease = v));
  }
  if (def && key === 'loop') kids.push(control(c, { label: 'Speed', value: an.loopSpeed ?? 1, min: .25, max: 3, def: 1, step: .05, set: v => an.loopSpeed = v }), control(c, { label: 'Strength', value: an.loopK ?? 1, min: 0, max: 2, def: 1, step: .05, set: v => an.loopK = v }));
  return group(label, ...kids);
}
const animPanel = c => [animGroup(c, 'in', 'In'), animGroup(c, 'loop', 'While shown'), animGroup(c, 'out', 'Out'), el('div', { class: 'btns' }, el('button', { onclick: () => play([c.start, c.start + c.dur]) }, 'Play clip'))];
function transformGroup(c) {
  const slide = (label, key, min, max, def, help) => control(c, { label, help, value: c[key], min, max, def, kf: key, step: .005, set: v => c[key] = v });
  return group('Position and size', slide('Size', 'scale', .05, 4, 1), slide('Left / right', 'x', -1, 1, 0), slide('Up / down', 'y', -1, 1, 0), slide('Rotation', 'rot', -180, 180, 0), slide('Opacity', 'opacity', 0, 1, 1),
    pick('Blend', 'How this layer mixes with the ones under it.', c.blend, Object.keys(BLEND).map(b => [b, b[0].toUpperCase() + b.slice(1)]), v => c.blend = v));
}
const fadeGroup = c => group('Fades', control(c, { label: 'Fade in', value: c.fadeIn, min: 0, max: 5, def: 0, step: .05, set: v => c.fadeIn = v }), control(c, { label: 'Fade out', value: c.fadeOut, min: 0, max: 5, def: 0, step: .05, set: v => c.fadeOut = v }));
function speedGroup(c, a) {
  const setSpeed = v => { const srcLen = c.dur * c.speed; c.speed = v; if (a.type === 'video' || a.type === 'audio') c.dur = Math.max(1, Math.min(Math.round(srcLen / v), Core.maxDur(S.p, c))); settle([c.id], 'r', c.id); };
  return group('Speed', el('div', { class: 'chips' }, [.25, .5, 1, 1.5, 2, 4].map(v => el('button', { class: c.speed === v ? 'on' : '', onclick: () => { setSpeed(v); commit('Speed'); } }, v + 'x'))), el('p', { class: 'muted' }, 'Sound speeds up and slows down with the picture.'));
}
function clipPanel(c) {
  const a = Core.asset(S.p, c.assetId);
  if (!['main', 'anim', 'audio'].includes(inspTab)) inspTab = 'main';
  const head = [el('h3', {}, a.name), tabsRow([['main', 'Picture'], ['anim', 'Animation'], ...(Media.get(a.id)?.audio ? [['audio', 'Sound']] : [])])];
  if (inspTab === 'anim') return [...head, ...animPanel(c)];
  if (inspTab === 'audio' && Media.get(a.id)?.audio) return [...head, group('Sound', control(c, { label: 'Volume', value: c.volume, min: 0, max: 2, def: 1, kf: 'volume', step: .01, set: v => c.volume = v })), fadeGroup(c)];
  const join = joined(c);
  return [...head, fxOnClip(c),
    group('Frame', pick('Fit', 'How the picture sits in the frame.', c.fit, [['fit', 'Show all of it'], ['fill', 'Fill the frame'], ['stretch', 'Stretch']], v => c.fit = v), check('Mirror', c.flipX, v => c.flipX = v)),
    transformGroup(c), a.type === 'video' && !c.freeze ? speedGroup(c, a) : null, fadeGroup(c),
    join ? group('Transition from the clip before', el('button', { onclick: () => Helper.open(c.id) }, c.trans ? `${TRANSITIONS[c.trans.type]?.name || 'Transition'}: change` : 'Help me transition'),
      c.trans ? control(c, { label: 'Length', value: c.trans.dur / S.p.fps, min: .1, max: 3, step: .05, set: v => c.trans.dur = Math.max(2, Math.round(v * S.p.fps)) }) : null,
      c.trans ? control(c, { label: 'Strength', value: c.trans.k ?? .5, min: 0, max: 1, def: .5, set: v => c.trans.k = v }) : null,
      c.trans ? check('Reverse direction', !!c.trans.dir, v => c.trans.dir = v ? 1 : 0) : null,
      c.trans ? el('button', { onclick: () => { c.trans = null; commit('Remove transition'); } }, 'Remove transition') : null) : null];
}
function audioPanel(c) {
  return [el('h3', {}, clipName(c)), group('Sound', control(c, { label: 'Volume', value: c.volume, min: 0, max: 2, def: 1, kf: 'volume', step: .01, set: v => c.volume = v })), fadeGroup(c), speedGroup(c, Core.asset(S.p, c.assetId))];
}
function textPanel(c) {
  if (!['main', 'style', 'anim'].includes(inspTab)) inspTab = 'main';
  const t = c.text, head = [el('h3', {}, 'Title'), tabsRow([['main', 'Text'], ['style', 'Style'], ['anim', 'Animation']])];
  if (inspTab === 'anim') return [...head, ...animPanel(c)];
  const slide = (label, key, min, max, def, step, help) => control(c, { label, help, value: t[key], min, max, def, step, set: v => t[key] = v });
  if (inspTab === 'style') return [...head,
    group('Color', colorRow('Text color', t.color, v => t.color = v), check('Gradient', !!t.color2, v => t.color2 = v ? '#ff2a3d' : ''), t.color2 ? colorRow('Bottom color', t.color2, v => t.color2 = v) : null),
    group('Outline and glow', slide('Outline', 'stroke', 0, 30, 0, 1), t.stroke ? colorRow('Outline color', t.strokeColor, v => t.strokeColor = v) : null, slide('Glow', 'glow', 0, 60, 0, 1), t.glow ? colorRow('Glow color', t.glowColor, v => t.glowColor = v) : null, slide('Shadow', 'shadow', 0, 40, 0, 1)),
    group('Background', check('Box behind text', !!t.bg, v => t.bg = v ? '#000000' : ''), t.bg ? colorRow('Box color', t.bg, v => t.bg = v) : null),
    transformGroup(c), fadeGroup(c)];
  return [...head,
    group(null, el('textarea', { rows: 3, value: t.content, 'aria-label': 'Words', oninput: e => { t.content = e.target.value; seekShow(); }, onchange: () => { document.activeElement?.blur(); commit('Edit text'); } }),
      el('div', { class: 'row2' }, el('label', {}, 'Font'), el('button', { class: 'fontBtn', style: `font-family:"${t.font}"`, onclick: () => { L.cat.text = 'All fonts'; showTab('text'); } }, t.font)),
      slide('Size', 'size', 16, 500, 160, 1), slide('Letter spacing', 'tracking', -10, 60, 0, 1), slide('Line spacing', 'leading', .7, 2, 1.05, .01),
      pick('Align', null, t.align, [['left', 'Left'], ['center', 'Center'], ['right', 'Right']], v => t.align = v),
      check('All capitals', t.upper, v => t.upper = v), check('Bold', t.bold, v => t.bold = v), check('Italic', t.italic, v => t.italic = v))];
}

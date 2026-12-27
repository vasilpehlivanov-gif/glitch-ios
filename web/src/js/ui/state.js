'use strict';
/* Editor state, history and autosave. */
const S = { p: null, h: null, sel: new Set(), f: 0, playing: false, ppf: 3, snap: true, loop: false, before: false, safe: false, tab: 'fx', q: .5, clip: null, dirtyFile: false };
const primary = () => S.p.clips.find(c => S.sel.has(c.id));
const trackOf = c => Core.track(S.p, c.trackId);
const editable = c => !trackOf(c).locked;
const tcode = f => { const fps = S.p.fps, s = Math.floor(f / fps); return [Math.floor(s / 60), s % 60, f % fps].map(n => String(n).padStart(2, '0')).join(':'); };
const secs = f => (f / S.p.fps).toFixed(1) + ' s';

let saveTimer = null;
function commit(label) {
  Core.tidy(S.p);
  if (!S.h.commit(S.p, label)) { refresh(); return; }
  S.dirtyFile = true; setSave('Saving…');
  clearTimeout(saveTimer); saveTimer = setTimeout(autosave, 500);
  refresh();
}
function setSave(t, bad) { $('#save').textContent = t; $('#save').className = bad ? 'bad' : t === 'Saving…' ? 'busy' : t ? 'done' : ''; }
async function autosave() {
  clearTimeout(saveTimer);
  try {
    await DB.put('kv', 'autosave', { at: Date.now(), project: S.p });
    if (S.p.clips.length || S.p.assets.length || (await Projects.index()).some(e => e.id === S.p.id)) await Projects.save(S.p, Projects.thumbnail());
    /* rotating snapshots so one bad save never destroys the only copy */
    const snaps = (await DB.get('kv', 'snapshots')) || [];
    if (S.p.clips.length && (!snaps.length || Date.now() - snaps[0].at > 120000)) { snaps.unshift({ at: Date.now(), project: clone(S.p) }); await DB.put('kv', 'snapshots', snaps.slice(0, 5)); }
    setSave('Saved on this PC');
  } catch (e) { setSave('Save failed', true); fail(new Error('Autosave failed. Save a project file now with File > Save project file. ' + (e && e.message || ''))); }
}
function setProject(p, keepHistory) {
  S.p = p; if (!keepHistory) S.h = new History(p);
  S.sel.forEach(id => { if (!Core.clip(p, id)) S.sel.delete(id); });
  $('#pname').value = p.name;
  const a = Object.entries(ASPECTS).find(([, v]) => v[0] === p.width && v[1] === p.height); $('#aspect').value = a ? a[0] : '';
  S.f = clamp(S.f, 0, Core.duration(p)); resizePreview(); refresh();
}
function undo(redo) { pause(); const p = redo ? S.h.redo() : S.h.undo(); if (!p) return; setProject(p, true); S.dirtyFile = true; autosave(); }
function refresh() {
  drawTimeline(); drawInspector(); libraryRefresh();
  $('#bUndo').disabled = !S.h.undoS.length; $('#bRedo').disabled = !S.h.redoS.length;
  $('#empty').hidden = !!S.p.clips.length;
  seekShow();
}

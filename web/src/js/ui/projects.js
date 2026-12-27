'use strict';
/* The project library kept on this PC. Index in kv "projects", each project in kv "project:<id>". */
const Projects = {
  chain: Promise.resolve(),
  /* writes run one after another so the index is never half updated */
  queue(fn) { const r = this.chain.then(fn); this.chain = r.catch(() => {}); return r; },
  async index() { return (await DB.get('kv', 'projects')) || []; },
  get: id => DB.get('kv', 'project:' + id),
  /* small picture of the current preview, or null when the frame is empty */
  thumbnail() {
    if (!S.p || S.playing || !Render.visible(S.p, S.f).length) return null;
    const v = $('#preview'), c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d');
    g.fillStyle = '#08080a'; g.fillRect(0, 0, 320, 200);
    const k = Math.min(320 / v.width, 200 / v.height); g.drawImage(v, (320 - v.width * k) / 2, (200 - v.height * k) / 2, v.width * k, v.height * k);
    return c.toDataURL('image/jpeg', .72);
  },
  entry(p, old, thumb) {
    return { id: p.id, name: p.name, at: Date.now(), created: old?.created || Date.now(), thumb: thumb || old?.thumb || '', w: p.width, h: p.height, seconds: Core.duration(p) / p.fps, items: p.clips.length };
  },
  save(p, thumb) {
    const copy = clone(p);
    return this.queue(async () => {
      const list = await this.index(), i = list.findIndex(e => e.id === copy.id), e = this.entry(copy, list[i], thumb);
      await DB.put('kv', 'project:' + copy.id, copy);
      if (i < 0) list.unshift(e); else list[i] = e;
      await DB.put('kv', 'projects', list);
    });
  },
  rename(id, name) {
    return this.queue(async () => {
      const list = await this.index(), e = list.find(e => e.id === id), p = await this.get(id);
      if (!e || !p) return; e.name = p.name = name; await DB.put('kv', 'project:' + id, p); await DB.put('kv', 'projects', list);
    });
  },
  duplicate(id) {
    return this.queue(async () => {
      const list = await this.index(), i = list.findIndex(e => e.id === id), p = await this.get(id);
      if (!p) return;
      p.id = uid(); p.name = p.name + ' copy';
      await DB.put('kv', 'project:' + p.id, p); list.splice(i, 0, { ...list[i], id: p.id, name: p.name, at: Date.now(), created: Date.now() }); await DB.put('kv', 'projects', list);
    });
  },
  remove(id) {
    return this.queue(async () => {
      await DB.put('kv', 'projects', (await this.index()).filter(e => e.id !== id)); await DB.del('kv', 'project:' + id);
      const snaps = (await DB.get('kv', 'snapshots')) || []; await DB.put('kv', 'snapshots', snaps.filter(s => s.project.id !== id));
      const auto = await DB.get('kv', 'autosave'); if (auto && auto.project.id === id) await DB.del('kv', 'autosave');
    });
  },
  /* delete stored media that no project, recovery copy or open edit refers to */
  cleanMedia() {
    return this.queue(async () => {
      const used = new Set(), see = p => p?.assets?.forEach(a => used.add(a.id));
      for (const e of await this.index()) see(await this.get(e.id));
      ((await DB.get('kv', 'snapshots')) || []).forEach(s => see(s.project)); see((await DB.get('kv', 'autosave'))?.project); see(S.p);
      if (S.h) [...S.h.undoS, ...S.h.redoS].forEach(x => see(JSON.parse(x.s)));
      let n = 0; for (const k of await DB.keys('media')) if (!used.has(k)) { await DB.del('media', k); n++; }
      return n;
    });
  },
  /* Work saved by version 1.0 had no library. Bring it in once, so nothing is lost. */
  async migrate() {
    if (await DB.get('kv', 'projects')) return;
    await DB.put('kv', 'projects', []);
    const found = [(await DB.get('kv', 'autosave')), ...((await DB.get('kv', 'snapshots')) || [])].filter(x => x && x.project && x.project.clips.length);
    const seen = new Set();
    for (const s of found) {
      const p = s.project, key = p.id || p.name; if (seen.has(key) || seen.has(p.name)) continue; seen.add(key); seen.add(p.name);
      if (!p.id) p.id = uid();
      await this.save(p);
      const list = await this.index(); list.find(e => e.id === p.id).at = s.at; await DB.put('kv', 'projects', list.sort((a, b) => b.at - a.at));
    }
  }
};

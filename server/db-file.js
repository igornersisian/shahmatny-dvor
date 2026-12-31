'use strict';
/* База в одном файле на своём сервере: SQLite, встроенный в Node. Те же команды, что у db.js. Записывает один процесс, каждая запись сразу попадает на диск. */
const { DatabaseSync } = require('node:sqlite');
module.exports = file => {
  const d = new DatabaseSync(file); d.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS main (id TEXT PRIMARY KEY, j TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS due (id TEXT PRIMARY KEY, j TEXT NOT NULL) WITHOUT ROWID;');
  const Q = {}; for (const t of ['main', 'due']) Q[t] = { get: d.prepare(`SELECT j FROM ${t} WHERE id = ?`), put: d.prepare(`INSERT INTO ${t} (id, j) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET j = excluded.j`), del: d.prepare(`DELETE FROM ${t} WHERE id = ?`), all: d.prepare(`SELECT j FROM ${t}`) };
  const read = (id, t) => { const r = Q[t].get.get(id); return r ? JSON.parse(r.j) : null; };
  return {
    get: async (id, t = 'main') => read(id, t),
    put: async (o, t = 'main') => { Q[t].put.run(o.id, JSON.stringify(o)); return {}; },
    /* Поменять часть полей, если поля из when сейчас именно такие */
    set: async (id, s, when, t = 'main') => {
      d.exec('BEGIN IMMEDIATE'); try { const o = read(id, t); let ok = !!o; if (o && when) for (const k in when) if ((o[k] ?? null) !== when[k] && !(when[k] === 0 && !o[k])) ok = false;
        if (ok) Q[t].put.run(id, JSON.stringify({ ...o, ...s, _v: (o._v || 0) + 1 })); d.exec('COMMIT'); return ok; } catch (e) { d.exec('ROLLBACK'); throw e; }
    },
    del: async (id, t = 'main') => { Q[t].del.run(id); return {}; },
    scan: async t => Q[t].all.all().map(r => JSON.parse(r.j)),
    make: async () => {},
    copy: to => { d.prepare('VACUUM INTO ?').run(to); }, // целая копия на ходу, пока база работает
    check: () => d.prepare('PRAGMA quick_check').get().quick_check === 'ok',
    close: () => d.close()
  };
};

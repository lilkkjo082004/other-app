// Runs the production D1 store's real SQL on Node's built-in SQLite.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { d1Store } from '../src/store-d1.js';

export function sqliteStore() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const prepare = (sql) => {
    const make = (args) => ({
      bind: (...a) => make(a),
      _run: () => { const st = db.prepare(sql); return /^\s*SELECT/i.test(sql) || /RETURNING/i.test(sql) ? { results: st.all(...args), meta: { changes: 0 } } : { results: [], meta: { changes: Number(st.run(...args).changes) } }; },
      async run() { return this._run(); },
      async all() { return this._run(); },
      async first() { return this._run().results[0] ?? null; },
    });
    return make([]);
  };
  const DB = {
    prepare,
    async batch(list) { db.exec('BEGIN'); try { const out = list.map((s) => s._run()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } },
  };
  return Object.assign(d1Store(DB), { _db: db, _d1: DB });
}

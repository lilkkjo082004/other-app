// Proves a D1 export can really be restored, before anything is released.
//
//   npx wrangler d1 export other --remote --output=../../other-backup.sql
//   node scripts/verify-backup.mjs ../../other-backup.sql
//
// Loads the file into a fresh database and checks it. Prints counts only, never
// content. Keep the file outside this folder: it holds people's private data,
// and this repository is public.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/verify-backup.mjs <export.sql>'); process.exit(2); }
if (resolve(file).startsWith(resolve(new URL('../..', import.meta.url).pathname))) { console.error('That file is inside the public repository folder. Move it somewhere private, then run this again.'); process.exit(2); }
const sql = readFileSync(file, 'utf8');
const db = new DatabaseSync(':memory:');
const problems = [];
try { db.exec(sql); } catch (e) { console.error('NOT RESTORABLE:', e.message); process.exit(1); }
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name);
for (const t of ['users', 'states', 'mood_events', 'push_subscriptions']) if (!tables.includes(t)) problems.push(`table missing: ${t}`);
if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') problems.push('database integrity check failed');
const count = (t) => (tables.includes(t) ? db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n : 0);
let messages = 0;
for (const t of ['states', 'states_v2']) {
  if (!tables.includes(t)) continue;
  let bad = 0;
  for (const r of db.prepare(`SELECT blob FROM ${t}`).iterate()) { try { messages += (JSON.parse(r.blob)?.messages || []).length; } catch (e) { bad++; } }
  if (bad) problems.push(`${bad} unreadable sessions in ${t}`);
}
console.log(`accounts ${count('users')}, sessions ${count('states')} original and ${count('states_v2')} upgraded, messages ${messages}`);
console.log(`file sha256 ${createHash('sha256').update(sql).digest('hex')}`);
if (problems.length) { console.error('PROBLEMS:\n- ' + problems.join('\n- ')); process.exit(1); }
if (!count('users')) console.log('Note: no accounts in this export. Check it came from the live database.');
console.log('OK: this backup restores.');

// Turns a D1 export into an encrypted backup that is proven to restore.
//
//   npx wrangler d1 export other --remote --output=../../other-export.sql
//   node scripts/backup.mjs seal  ../../other-export.sql ../../other-backup.enc
//   node scripts/backup.mjs check ../../other-backup.enc
//   node scripts/backup.mjs open  ../../other-backup.enc ../../restored.sql
//   node scripts/backup.mjs clean ../../other-backup.enc ../../other-backup-2.enc ../../erasures.json
//
// `seal` loads the export into a fresh database and checks it, encrypts it with
// your passphrase (scrypt + AES-256-GCM, from Node's own crypto), then opens the
// result again and checks that too. Prints counts only, never content.
// `clean` makes a new backup without the people who erased their data since; the
// list comes from the owner page. Always clean a backup before restoring it.
// Files must stay outside this folder: they hold people's private data, and this
// repository is public.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { createHash, scryptSync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { resolve } from 'node:path';

const [cmd, from, to, list] = process.argv.slice(2);
const stop = (msg, code = 1) => { console.error(msg); process.exit(code); };
if (!['seal', 'check', 'open', 'clean'].includes(cmd) || !from || (cmd !== 'check' && !to) || (cmd === 'clean' && !list)) stop('Usage: node scripts/backup.mjs seal <export.sql> <backup.enc> | check <backup.enc> | open <backup.enc> <out.sql> | clean <backup.enc> <new.enc> <erasures.json>', 2);
const repo = resolve(new URL('../..', import.meta.url).pathname) + '/';
for (const f of [from, to]) if (f && resolve(f).startsWith(repo)) stop('That file is inside the public repository folder. Use somewhere private.', 2);
if (to && existsSync(to)) stop(`${to} already exists. Choose another name.`, 2);

const MAGIC = Buffer.from('OTHERBK1'), KDF = { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 };
const fingerprint = (buf) => createHash('sha256').update(buf).digest('hex');

async function passphrase(twice) {
  if (process.env.BACKUP_PASSPHRASE) return process.env.BACKUP_PASSPHRASE;
  if (!process.stdin.isTTY) stop('Run this in a terminal, so you can type the passphrase.', 2);
  const ask = (q) => new Promise((done) => {
    process.stdout.write(q); process.stdin.setRawMode(true); process.stdin.resume(); let s = '';
    const on = (d) => { for (const c of d.toString()) { if (c === '\r' || c === '\n') { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', on); process.stdout.write('\n'); return done(s); } if (c === '\u0003') process.exit(130); s = c === '\u007f' ? s.slice(0, -1) : s + c; } };
    process.stdin.on('data', on);
  });
  const p = await ask('Backup passphrase (hidden): ');
  if (twice && p !== await ask('Again: ')) stop('Those didn’t match.');
  return p;
}
function encrypt(plain, pass) {
  const salt = randomBytes(16), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', scryptSync(pass, salt, 32, KDF), iv);
  c.setAAD(MAGIC);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), body]);
}
function decrypt(buf, pass) {
  if (!buf.subarray(0, 8).equals(MAGIC)) stop('That isn’t a backup made by this script.');
  const d = createDecipheriv('aes-256-gcm', scryptSync(pass, buf.subarray(8, 24), 32, KDF), buf.subarray(24, 36));
  d.setAAD(MAGIC); d.setAuthTag(buf.subarray(36, 52));
  try { return Buffer.concat([d.update(buf.subarray(52)), d.final()]); } catch (e) { return stop('Wrong passphrase, or the file is damaged.'); }
}
function verify(sql) {
  const db = new DatabaseSync(':memory:'), problems = [];
  try { db.exec(sql.toString('utf8')); } catch (e) { stop('NOT RESTORABLE: ' + e.message); }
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
  if (problems.length) stop('PROBLEMS:\n- ' + problems.join('\n- '));
  if (!count('users')) console.log('Note: no accounts in this export. Check it came from the live database.');
}

// Rebuild the export without what people have erased.
function clean(sql, erasures) {
  const db = new DatabaseSync(':memory:'); db.exec(sql.toString('utf8'));
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map((t) => t.name);
  const owned = tables.filter((t) => db.prepare(`PRAGMA table_info("${t}")`).all().some((c) => c.name === 'user_id'));
  const drop = { account: owned, session: ['states', 'states_v2', 'state_backups', 'mood_events', 'cal_tokens'], original: ['states', 'state_backups'] };
  let rows = 0; const people = new Set();
  for (const e of erasures) {
    if (!drop[e.what] || typeof e.user_id !== 'string') stop('That erasure list can’t be read.');
    let n = 0;
    if (e.what === 'account') { if (tables.includes('reminder_sends')) db.prepare('DELETE FROM reminder_sends WHERE endpoint IN (SELECT endpoint FROM push_subscriptions WHERE user_id = ?)').run(e.user_id); n += Number(db.prepare('DELETE FROM users WHERE id = ?').run(e.user_id).changes); }
    for (const t of drop[e.what]) if (owned.includes(t)) n += Number(db.prepare(`DELETE FROM "${t}" WHERE user_id = ?`).run(e.user_id).changes);
    if (n) { rows += n; people.add(e.user_id); }
  }
  const lit = (v) => (v === null ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : v instanceof Uint8Array ? `X'${Buffer.from(v).toString('hex')}'` : `'${String(v).replace(/'/g, "''")}'`);
  const out = ['PRAGMA defer_foreign_keys=TRUE;', ...db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map((x) => x.sql + ';')];
  for (const t of tables) { const cols = db.prepare(`PRAGMA table_info("${t}")`).all().map((c) => `"${c.name}"`).join(','); for (const r of db.prepare(`SELECT * FROM "${t}"`).iterate()) out.push(`INSERT INTO "${t}" (${cols}) VALUES(${Object.values(r).map(lit).join(',')});`); }
  out.push(...db.prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL").all().map((x) => x.sql + ';'));
  console.log(`removed ${rows} rows belonging to ${people.size} people`);
  return Buffer.from(out.join('\n') + '\n');
}

if (cmd === 'clean') {
  const pass = await passphrase(false), before = decrypt(readFileSync(from), pass);
  const after = clean(before, JSON.parse(readFileSync(list, 'utf8')).erasures || stop('That erasure list can’t be read.')); verify(after);
  writeFileSync(to, encrypt(after, pass), { mode: 0o600 });
  if (!decrypt(readFileSync(to), pass).equals(after)) { rmSync(to); stop('The encrypted copy didn’t match, so it was removed. Try again.'); }
  console.log(`\nOK: this backup restores.\nFingerprint: ${fingerprint(readFileSync(to))}\nNow delete ${from}, press "I deleted it" on the owner page, and add this one.`);
} else if (cmd === 'seal') {
  const plain = readFileSync(from); verify(plain);
  const pass = await passphrase(true);
  if (pass.length < 14) stop('Use a passphrase of at least 14 characters.');
  writeFileSync(to, encrypt(plain, pass), { mode: 0o600 });
  if (!decrypt(readFileSync(to), pass).equals(plain)) { rmSync(to); stop('The encrypted copy didn’t match, so it was removed. Try again.'); }
  rmSync(from);
  console.log(`\nOK: this backup restores.\nFingerprint: ${fingerprint(readFileSync(to))}\nThe readable export was removed. Keep ${to} and its passphrase in two different private places, and add it to the inventory on the owner page.`);
} else {
  const file = readFileSync(from), plain = decrypt(file, await passphrase(false)); verify(plain);
  if (cmd === 'open') { writeFileSync(to, plain, { mode: 0o600 }); console.log(`Wrote ${to}. It is readable: delete it when you're done.`); }
  console.log(`OK: this backup restores.\nFingerprint: ${fingerprint(file)}`);
}

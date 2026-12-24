// Pre-upgrade backups: each account's session as it was before private chats
// were separated. They exist for recovery only.
//
//  - Encrypted with AES-256-GCM (Web Crypto) under BACKUP_KEY, a secret that is
//    not in the database. The account id is authenticated, so a backup can't be
//    swapped onto another account.
//  - Only this file and the store touch the table. Nothing in ordinary sync,
//    prompts, reports or notifications reads it (test/state.mjs checks).
//  - Nothing here deletes backups because time has passed. The owner is told as
//    the 60 days run out and decides (docs/OWNER_DECISIONS.md).
import { migrateSession, verifyMigration, mergeSessions } from '../../src/lib/conversations.js';

export const RETENTION_DAYS = 60;
export const NOTICE_DAYS = [14, 7, 1, 0];
const DAY = 86_400_000, RECHECK = 7 * DAY;
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export const backupsReady = (env) => String(env.BACKUP_KEY || '').length >= 32;
async function keyOf(env) {
  const base = await crypto.subtle.importKey('raw', enc.encode(env.BACKUP_KEY), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('other-backups'), info: enc.encode('v1') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function seal(env, uid, blob) {
  if (!backupsReady(env)) throw new Error('BACKUP_KEY is not set');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await pipe(enc.encode(blob), new CompressionStream('gzip'));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(uid) }, await keyOf(env), body));
  const data = new Uint8Array(12 + ct.length); data.set(iv); data.set(ct, 12);
  return { data, sha: await sha(blob) };
}
// Throws unless the backup decrypts for this account and matches its fingerprint.
export async function open(env, row) {
  if (!backupsReady(env)) throw new Error('BACKUP_KEY is not set');
  const data = new Uint8Array(row.data);
  const body = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12), additionalData: enc.encode(row.user_id) }, await keyOf(env), data.slice(12));
  const blob = new TextDecoder().decode(await pipe(new Uint8Array(body), new DecompressionStream('gzip')));
  if (await sha(blob) !== row.sha) throw new Error('fingerprint mismatch');
  return blob;
}

// A backup is good only if it can really be used: decrypt it, read it, and run
// the same upgrade and completeness check a device would. Counts only.
export async function checkBackups(env, { limit = 10, before = Date.now() } = {}) {
  if (!backupsReady(env)) return { checked: 0, damaged: 0, more: false, error: 'BACKUP_KEY is not set, so backups can’t be opened.' };
  const rows = await env.store.backupsToCheck(before, limit);
  let damaged = 0;
  for (const r of rows) {
    let good = false;
    try { const old = JSON.parse(await open(env, r)); good = old === null || verifyMigration(old, migrateSession(old)); } catch (e) { /* damaged */ }
    if (!good) damaged++;
    await env.store.backupChecked(r.user_id, good, Date.now());
  }
  return { checked: rows.length, damaged, more: rows.length === limit };
}

// Put back anything the upgrade lost, without undoing what happened since.
// Things the person deleted stay deleted.
export async function restoreMissing(env, uid) {
  const row = await env.store.getBackup(uid), cur = await env.store.getState(uid);
  if (!row || !cur || cur.rev < 1) return null;
  const now = JSON.parse(cur.blob);
  if (!now) return null;                                   // they erased it: respect that
  const merged = mergeSessions(now, migrateSession(JSON.parse(await open(env, row))));
  const rev = await env.store.writeState(uid, JSON.stringify(merged), { schema: cur.schema, rev: cur.rev });
  return rev === null ? null : { messages_restored: merged.messages.length - (now.messages || []).length };
}

// For each database export still kept: how many people have erased data since it
// was made. Those copies need `backup.mjs clean` (docs/BACKUP_INVENTORY.md).
async function exportsAndErasures(env) {
  const gone = await env.store.listErasures();
  return { exports: (await env.store.inventory()).map((x) => ({ ...x, to_clean: x.deleted_at ? 0 : new Set(gone.filter((e) => e.at > x.made_at).map((e) => e.user_id)).size })) };
}

export async function retention(env, now = Date.now()) {
  const c = await env.store.getConfig();
  const start = Number(c.backup_retention_start) || 0;
  const end = start ? start + RETENTION_DAYS * DAY : 0;
  return {
    ...(await env.store.backupCounts()), encrypted: backupsReady(env),
    started_at: start, expires_at: end, days_left: start ? Math.ceil((end - now) / DAY) : null,
    // Kept unless the owner has recorded that legal review is finished.
    hold: c.backup_hold !== 'clear', ...(await exportsAndErasures(env)),
  };
}

// From the cron: re-check a few each time (each one weekly), and tell the owner
// as the retention period runs out. Never deletes anything.
export async function backupUpkeep(env, now = Date.now()) {
  if (backupsReady(env)) {
    const r = await checkBackups(env, { limit: 5, before: now - RECHECK });
    if (r.damaged) await env.store.alertClaim(`b:damaged:${new Date(now).toISOString().slice(0, 10)}`, 1, now, `${r.damaged} pre-upgrade backup(s) failed their check. Open the owner page and press Check backups.`);
  }
  const r = await retention(env, now);
  // Nobody's erased data should sit in an old export for more than a month.
  const month = new Date(now).toISOString().slice(0, 7);
  if (r.exports.some((x) => x.to_clean)) await env.store.alertClaim(`b:clean:${month}`, 1, now, 'A database export you keep still holds data that people have since erased. Clean or delete it: see the owner page.');
  for (const h of await env.store.listHolds()) if (h.review_at < now + 7 * DAY) await env.store.alertClaim(`b:hold:${h.placed_at}:${h.review_at}`, 1, now, 'A legal hold is due for review. Renew it with written authorization, or release it.');
  if (!r.started_at || !r.count) return;
  const due = NOTICE_DAYS.filter((d) => r.days_left <= d).pop();
  if (due === undefined) return;
  const what = r.hold ? 'Legal review is still marked as open, so keep them.' : 'Decide whether to delete them.';
  await env.store.alertClaim(`b:${r.started_at}`, due, now, `${r.days_left > 0 ? `The 60-day backup period ends in ${r.days_left} day${r.days_left === 1 ? '' : 's'}` : 'The 60-day backup period has ended'} (${r.count} pre-upgrade backups). Nothing is deleted automatically. ${what}`);
}

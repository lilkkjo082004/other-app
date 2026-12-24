// Synced sessions. Three rules protect private conversations:
//
//  1. A client says which schema it understands. One that doesn't understand the
//     stored schema is neither given the data nor allowed to write (426).
//  2. A write names the revision it was based on. If the stored copy has moved
//     on, nothing is written (409); the client reads, combines, and tries again.
//  3. Upgraded sessions live in their own table. The original row is frozen as a
//     backup and older server versions never see the new one.
//
// Apps from before schemas existed send none, and count as schema 1.
export const SCHEMA = 2;
export const MAX_STATE_BYTES = 1_900_000;      // D1 rows are limited to 2 MB

const OUTDATED = { status: 426, body: { error: 'Other has been updated. Close and reopen the app to load the new version. Your data is safe.', code: 'client_outdated' } };
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const parse = (blob) => { try { return JSON.parse(blob); } catch (e) { return null; } };
// A client may say whatever it likes about itself, so look at the data too:
// every message in a schema 2 session has a conversation.
const looksUpgraded = (s) => s === null || (s && Number(s.schema) >= 2 && (s.messages || []).every((m) => m && typeof m.conversationId === 'string'));

export async function readState(store, uid, schema, since) {
  const r = await store.getState(uid);
  if (r && r.schema > schema) return OUTDATED;
  if (schema < 2) return { status: 200, body: { state: r ? parse(r.blob) : null, updated_at: r?.updated_at || null } };
  if (r && r.rev > 0 && Number(since) === r.rev) return { status: 200, body: { unchanged: true, rev: r.rev, schema: r.schema } };
  return { status: 200, body: { state: r ? parse(r.blob) : null, rev: r?.rev || 0, legacy_at: r && r.rev === 0 ? r.updated_at : 0, schema: r?.schema || 0, updated_at: r?.updated_at || null } };
}

export async function saveState(store, uid, b) {
  if (!b || typeof b.state === 'undefined') return { status: 400, body: { error: 'state required' } };
  if ((await store.getConfig()).sync_paused === '1') return { status: 503, body: { error: 'Sync is paused. Your data is safe on this device.', code: 'sync_paused' } };
  const blob = JSON.stringify(b.state);
  if (new TextEncoder().encode(blob).length > MAX_STATE_BYTES) return { status: 413, body: { error: 'Too much to sync at once.', code: 'too_large' } };
  const schema = Number(b.schema) || 1;
  if (schema < 2) return await store.writeLegacyState(uid, blob) ? { status: 200, body: { ok: true } } : OUTDATED;
  if (schema > SCHEMA) return { status: 400, body: { error: 'Unknown schema.', code: 'server_outdated' } };
  if (!looksUpgraded(b.state)) return { status: 422, body: { error: 'This session wasn’t fully upgraded, so it wasn’t saved.', code: 'not_upgraded' } };
  const cur = await store.getState(uid);
  if (cur && cur.schema > schema) return OUTDATED;
  const rev = Math.max(0, Math.floor(Number(b.base?.rev)) || 0);
  // First save after the upgrade: fingerprint the original so the backup can be
  // checked later. The write only succeeds if that original hasn't changed.
  const legacy = rev === 0 ? await store.getLegacyState(uid) : null;
  const next = await store.writeState(uid, blob, { schema, rev, legacyAt: Number(b.base?.legacy_at) || 0, legacySha: legacy ? await sha(legacy.blob) : null });
  if (next === null) return { status: 409, body: { error: 'A newer copy exists.', code: 'conflict', rev: cur?.rev || 0 } };
  if (b.drop_backup) await store.dropLegacyState(uid);
  return { status: 200, body: { ok: true, rev: next } };
}

// Cron: change one thing without ever overwriting a newer save.
export async function patchState(store, uid, change) {
  const r = await store.getState(uid);
  const s = r && parse(r.blob);
  if (!s || !change(s)) return false;
  return r.rev > 0 ? (await store.writeState(uid, JSON.stringify(s), { schema: r.schema, rev: r.rev })) !== null : store.writeLegacyState(uid, JSON.stringify(s));
}

// Are the pre-upgrade backups intact? Counts only, never content.
export async function checkBackups(store) {
  let after = '', checked = 0, bad = 0;
  for (;;) {
    const rows = await store.legacyBackups(after, 25);
    if (!rows.length) return { checked, damaged: bad };
    for (const r of rows) { checked++; if (!parse(r.blob) || (r.legacy_sha && r.legacy_sha !== await sha(r.blob))) bad++; after = r.user_id; }
  }
}

// Synced sessions. Three rules protect private conversations:
//
//  1. A client says which schema it understands. One that doesn't understand the
//     stored schema is neither given the data nor allowed to write (426).
//  2. A write names the revision it was based on. If the stored copy has moved
//     on, nothing is written (409); the client reads, combines, and tries again.
//  3. Upgraded sessions live in their own table, which older server versions
//     never see. The original is encrypted as a backup (backups.js) and its
//     readable copy removed.
//
// Apps from before schemas existed send none, and count as schema 1.
import { seal, backupsReady } from './backups.js';
import { noteAge, ageNotes, noteMarks, saidIn } from './age.js';
import { beforeErasing } from './holds.js';
import { carryAge, withMarks, isMark, marksSince } from '../../src/lib/youth.js';
import { keepRooms, knowsRooms } from './space.js';

export const SCHEMA = 2;
export const MAX_STATE_BYTES = 1_900_000;      // D1 rows are limited to 2 MB

const OUTDATED = { status: 426, body: { error: 'Other has been updated. Close and reopen the app to load the new version. Your data is safe.', code: 'client_outdated' } };
const parse = (blob) => { try { return JSON.parse(blob); } catch (e) { return null; } };
// A client may say whatever it likes about itself, so look at the data too:
// every message in a schema 2 session has a conversation.
const looksUpgraded = (s) => s === null || (s && Number(s.schema) >= 2 && (s.messages || []).every((m) => m && typeof m.conversationId === 'string'));

export async function readState(store, uid, schema, since) {
  const r = await store.getState(uid);
  if (r && r.schema > schema) return OUTDATED;
  if (schema < 2) return { status: 200, body: { state: r ? parse(r.blob) : null, updated_at: r?.updated_at || null } };
  if (r && r.rev > 0 && Number(since) === r.rev) return { status: 200, body: { unchanged: true, rev: r.rev, schema: r.schema } };
  const notes = await ageNotes(store, uid);
  return { status: 200, body: { ...(notes.length ? { age_notes: notes } : {}), state: r ? parse(r.blob) : null, rev: r?.rev || 0, legacy_at: r && r.rev === 0 ? r.updated_at : 0, schema: r?.schema || 0, updated_at: r?.updated_at || null } };
}

export async function saveState(env, uid, b) {
  const { store } = env;
  if (!b || typeof b.state === 'undefined') return { status: 400, body: { error: 'state required' } };
  if ((await store.getConfig()).sync_paused === '1') return { status: 503, body: { error: 'Sync is paused. Your data is safe on this device.', code: 'sync_paused' } };
  let state = b.state, blob = JSON.stringify(state);
  if (new TextEncoder().encode(blob).length > MAX_STATE_BYTES) return { status: 413, body: { error: 'Too much to sync at once.', code: 'too_large' } };
  const schema = Number(b.schema) || 1;
  if (schema < 2) {
    // An app from before the upgrade, which may claim 18+: what is said counts all the same. Noted
    // before the save: if that fails the save fails too, and is sent again.
    await noteMarks(store, uid, saidIn(b.state)); return await store.writeLegacyState(uid, blob) ? { status: 200, body: { ok: true } } : OUTDATED;
  }
  if (schema > SCHEMA) return { status: 400, body: { error: 'Unknown schema.', code: 'server_outdated' } };
  if (!looksUpgraded(b.state)) return { status: 422, body: { error: 'This session wasn’t fully upgraded, so it wasn’t saved.', code: 'not_upgraded' } };
  const cur = await store.getState(uid);
  if (cur && cur.schema > schema) return OUTDATED;
  const rev = Math.max(0, Math.floor(Number(b.base?.rev)) || 0);
  const age = await noteAge(store, uid, b.state?.profile?.dob);
  if (age.tooYoung) return { status: 403, body: { error: 'Other is for people 13 and older.', code: 'under_age' } };
  // An older app leaves out rooms and paint it doesn't know. They are put back, never erased (space.js).
  // The write below only happens if `cur` is still what is stored.
  if (cur && b.state && !knowsRooms(b)) { if (cur.rev !== rev) return { status: 409, body: { error: 'A newer copy exists.', code: 'conflict', rev: cur.rev || 0 } }; const full = keepRooms(b.state, parse(cur.blob)); if (full !== b.state) { state = full; blob = JSON.stringify(full); if (new TextEncoder().encode(blob).length > MAX_STATE_BYTES) return { status: 413, body: { error: 'Too much to sync at once.', code: 'too_large' } }; } }
  // First save after the upgrade: the original becomes an encrypted backup. With
  // no key to encrypt it, wait rather than keep a readable copy.
  const legacy = rev === 0 ? await store.getLegacyState(uid) : null;
  if (legacy && !backupsReady(env)) { console.error('BACKUP_KEY is not set: upgrades are waiting'); return { status: 503, body: { error: 'Sync is paused. Your data is safe on this device.', code: 'sync_paused' } }; }
  // An older or stale app may not know the marks that keep the rules for under 18. They stay, in the
  // session if there is room, and always in the account's own list (age.js).
  const notes = await ageNotes(store, uid), sent = Array.isArray(b.state?.messages) ? b.state.messages : null, had = sent && cur ? parse(cur.blob)?.messages : null;
  let kept = blob; const all = sent && withMarks(Array.isArray(had) ? carryAge(had, sent) : sent, notes);
  if (all && all !== sent) { const more = JSON.stringify({ ...state, messages: all }); if (new TextEncoder().encode(more).length <= MAX_STATE_BYTES) kept = more; }
  // What is said about it is noted from the first save on, not only once it is deleted. An account
  // that has no list yet is read through once. Before the save itself: if noting fails, the save
  // fails too and is sent again, so it can't be lost in between.
  const first = !!sent && (await store.getAgeNotes(uid)) === null, list = all ? await noteMarks(store, uid, [...all.filter(isMark), ...marksSince(first ? [] : had, sent)], first) : notes;
  const next = await store.writeState(uid, kept, { schema, rev, legacyAt: Number(b.base?.legacy_at) || 0, backup: legacy ? await seal(env, uid, legacy.blob) : null });
  if (next === null) return { status: 409, body: { error: 'A newer copy exists.', code: 'conflict', rev: cur?.rev || 0 } };
  if (b.drop_backup) { await beforeErasing(env, uid); await store.dropLegacyState(uid); }
  return { status: 200, body: { ok: true, rev: next, ...(all !== sent && list.length ? { age_notes: list } : {}) } };
}

// Cron: change one thing without ever overwriting a newer save.
export async function patchState(store, uid, change) {
  const r = await store.getState(uid);
  const s = r && parse(r.blob);
  if (!s || !change(s)) return false;
  return r.rev > 0 ? (await store.writeState(uid, JSON.stringify(s), { schema: r.schema, rev: r.rev })) !== null : store.writeLegacyState(uid, JSON.stringify(s));
}

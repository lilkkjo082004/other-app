import { isGone } from './memoryrules.js';
import { migrateSession, stampLegacy, verifyMigration } from './conversations.js';

// Local-first persistence. The whole session is one JSON blob in localStorage,
// so the app resumes straight into chat on the next visit.
// Schema 2 (private conversations kept apart) has its own key. An older copy of
// the app, whether still open in a tab or put back by a rollback, only knows
// OLD_KEY: it can't show private chats to the wrong companion or overwrite them.
// The old key is left as it was, as the backup from before the upgrade.
const KEY = 'other_session_v2';
const OLD_KEY = 'other_session_v1';

// Most browsers cap localStorage near ~5M UTF-16 chars per origin. We warn well
// before that so a long history is never silently lost.
export const STORAGE_SOFT_LIMIT = 4_000_000;

// Long histories: once the transcript passes this many messages, the oldest
// overflow is moved into an IndexedDB archive (effectively unlimited) and the
// localStorage blob keeps only the recent window — so the ~5MB localStorage
// ceiling can never be hit by chat history. Archived messages remain on-device
// and are readable via loadArchivedMessages() (export/timeline use).
export const ARCHIVE_THRESHOLD = 600;
export const KEEP_RECENT = 400;

// Archive store v2 is keyed by message id, so archiving the same message twice
// is harmless. (v1 used auto-increment keys and re-archived the whole overflow
// on every save; its rows are still read, de-duplicated, and never rewritten.)
const ADB = 'other-archive', OLD_STORE = 'messages', ASTORE = 'by-id', ORIGINAL = '__original';
function openArchive() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no idb')); return; }
    const r = indexedDB.open(ADB, 2);
    r.onupgradeneeded = () => {
      const names = r.result.objectStoreNames;
      if (!names.contains(OLD_STORE)) r.result.createObjectStore(OLD_STORE, { autoIncrement: true });
      if (!names.contains(ASTORE)) r.result.createObjectStore(ASTORE, { keyPath: 'id' });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); resolve(r.result); };
    r.onerror = () => reject(r.error);
  });
}
const archived = new Set();   // ids already written this session
function archiveMessages(msgs) {
  const fresh = msgs.filter((m) => m.id && !archived.has(m.id));
  if (!fresh.length) return;
  for (const m of fresh) archived.add(m.id);
  openArchive().then((db) => new Promise((res, rej) => {
    const t = db.transaction(ASTORE, 'readwrite');
    for (const m of fresh) t.objectStore(ASTORE).put(m);
    t.oncomplete = () => { db.close(); res(); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  })).catch(() => { for (const m of fresh) archived.delete(m.id); });   // retried on the next save
}
export async function loadArchivedMessages() {
  try {
    const db = await openArchive();
    const all = (name) => new Promise((res, rej) => {
      const rq = db.transaction(name, 'readonly').objectStore(name).getAll();
      rq.onsuccess = () => res(rq.result || []);
      rq.onerror = () => rej(rq.error);
    });
    const [old, cur] = [await all(OLD_STORE), await all(ASTORE)];
    db.close();
    // v1 rows may repeat: collapse exact copies before giving them ids.
    const uniq = [...new Map(old.map((m) => [`${m.ts}|${m.role}|${m.companion?.id || ''}|${m.content}`, m])).values()];
    const byId = new Map(stampLegacy(uniq).map((m) => [m.id, m]));
    for (const m of cur) if (m.id !== ORIGINAL) byId.set(m.id, m);
    return [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));
  } catch (e) { return []; }
}
// The saved session with its archived messages put back, for exports.
export async function loadFullSession() {
  const s = loadSession() || {};
  const have = new Set((s.messages || []).map((m) => m.id));
  const gone = isGone(s.removed), erased = new Set((s.companions || []).filter((c) => c.status === 'deleted').map((c) => c.id));      // deleted, perhaps on another device
  const keep = (m) => !have.has(m.id) && !gone.has(m.id) && !erased.has(m.companionId || m.companion?.id) && !(String(m.conversationId).startsWith('dm:') && erased.has(m.conversationId.slice(3)));
  return { ...s, messages: [...(await loadArchivedMessages()).filter(keep), ...(s.messages || [])] };
}

// Returns { ok, bytes }. ok:false means the write failed (quota / private mode),
// so callers can warn the user to export a backup before anything is lost.
export function saveSession(session) {
  try {
    let toStore = session;
    const msgs = session?.messages;
    if (Array.isArray(msgs) && msgs.length > ARCHIVE_THRESHOLD) {
      const overflow = msgs.slice(0, msgs.length - KEEP_RECENT);
      archiveMessages(overflow);
      toStore = { ...session, messages: msgs.slice(msgs.length - KEEP_RECENT) };
    }
    const s = JSON.stringify(toStore);
    localStorage.setItem(KEY, s);
    return { ok: true, bytes: s.length };
  } catch (e) {
    return { ok: false, bytes: 0, error: e?.name || 'error' };
  }
}

// Approximate size of the stored session, in chars (~bytes for plain text).
export function sessionBytes() {
  try { const s = localStorage.getItem(KEY); return s ? s.length : 0; } catch (e) { return 0; }
}

// First open after the upgrade: convert, check nothing was lost, save, and read
// it back. If any step fails the original is still there and is tried again next
// time.
function upgradeFromOld() {
  const raw = localStorage.getItem(OLD_KEY);
  if (!raw) return null;
  const before = JSON.parse(raw), after = migrateSession(before);
  if (!verifyMigration(before, after)) { console.error('session upgrade check failed; keeping the original'); return after; }
  const text = JSON.stringify(after);
  try { localStorage.setItem(KEY, text); if (localStorage.getItem(KEY) !== text) throw new Error('readback'); }
  catch (e) { try { localStorage.removeItem(KEY); } catch (x) { /* nothing written */ } moveOriginal(raw); }
  return after;
}
// No room for both copies: move the original to the larger store, prove it is
// there, and only then free the space.
function moveOriginal(raw) {
  openArchive().then((db) => new Promise((res, rej) => {
    const st = db.transaction(ASTORE, 'readwrite').objectStore(ASTORE);
    st.put({ id: ORIGINAL, raw });
    const rq = st.get(ORIGINAL);
    rq.onsuccess = () => { if (rq.result?.raw === raw) { localStorage.removeItem(OLD_KEY); res(); } else rej(new Error('readback')); db.close(); };
    rq.onerror = () => { db.close(); rej(rq.error); };
  })).catch((e) => console.error('could not move the pre-upgrade copy', e));
}
// The user deleted something for good, so old copies that still hold it go too.
// `keepOriginal` leaves the pre-upgrade backup alone (deleting single messages
// doesn't end the backup period; anything deleted stays deleted if restored).
export async function dropOldCopies(isGone, { keepOriginal = false } = {}) {
  for (const k of keepOriginal ? [BACKUP] : [OLD_KEY, BACKUP]) localStorage.removeItem(k);
  if (typeof indexedDB === 'undefined') return;
  const db = await openArchive();
  await new Promise((res, rej) => {
    const t = db.transaction([ASTORE, OLD_STORE], 'readwrite');
    for (const name of [ASTORE, OLD_STORE]) { const c = t.objectStore(name).openCursor(); c.onsuccess = () => { const cur = c.result; if (!cur) return; if (cur.value.id === ORIGINAL ? !keepOriginal : isGone(cur.value)) cur.delete(); cur.continue(); }; }
    t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error);
  }).finally(() => db.close());
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrateSession(JSON.parse(raw)) : upgradeFromOld();
  } catch (e) {
    return null;
  }
}

// Safety copy of a session about to be replaced by one from another device.
const BACKUP = 'other_session_backup_v1';
export function backupSession(session) {
  // Never let the copy crowd out live saves: a big one keeps everything but chat.
  let raw = JSON.stringify({ at: Date.now(), session });
  if (raw.length > 1_000_000) raw = JSON.stringify({ at: Date.now(), session: { ...session, messages: [] } });
  try { localStorage.setItem(BACKUP, raw); return true; } catch (e) { return false; }
}

export function clearSession() {
  try { for (const k of [KEY, OLD_KEY, BACKUP]) localStorage.removeItem(k); } catch (e) { /* no-op */ }
}

export function hasSession() {
  try { return localStorage.getItem(KEY) != null || localStorage.getItem(OLD_KEY) != null; } catch (e) { return false; }
}

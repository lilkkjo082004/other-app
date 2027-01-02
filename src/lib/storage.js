import { recentOf } from './youth.js';
import { isGone } from './memoryrules.js';
import { migrateSession, stampLegacy, verifyMigration, isWiped } from './conversations.js';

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
const ADB = 'other-archive', OLD_STORE = 'messages', ASTORE = 'by-id', ORIGINAL = '__original', RESTORE = '__restore';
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
// What the archive has confirmed this session, and what is on its way there. Kept by
// what matters about each message, so "don't remember" or a change of who it is shared
// with is written to the archived copy too.
const archived = new Map(), asked = new Map(), mark = (m) => `${m.noMemory ? 1 : 0}|${m.sharedAt || 0}|${(m.sharedWith || []).join()}|${m.conversationId}|${m.content?.length || 0}|${m.did ? JSON.stringify(m.did).length : 0}`, isIn = (set, m) => set.get(m.id) === mark(m);
function archiveMessages(msgs) {
  const fresh = msgs.filter((m) => m.id && !isIn(archived, m) && !isIn(asked, m));
  if (!fresh.length) return;
  for (const m of fresh) asked.set(m.id, mark(m));
  openArchive().then((db) => new Promise((res, rej) => {
    // A backup was or is being put in place in another tab: nothing old goes in after it.
    if (held || restoring() || whoSaved() === 'gone') { db.close(); rej(new Error('replaced')); return; }
    const t = db.transaction(ASTORE, 'readwrite');
    for (const m of fresh) t.objectStore(ASTORE).put(m);
    t.oncomplete = () => { db.close(); for (const m of fresh) { archived.set(m.id, mark(m)); if (isIn(asked, m)) asked.delete(m.id); } res(); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  })).catch(() => { for (const m of fresh) if (isIn(asked, m)) asked.delete(m.id); });   // retried on the next save
}
// `strict`: fail instead of returning nothing, so a backup is never quietly incomplete.
export async function loadArchivedMessages({ strict = false } = {}) {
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
    for (const m of cur) if (m.id !== ORIGINAL && m.id !== RESTORE) byId.set(m.id, m);
    return [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0));
  } catch (e) { if (strict && typeof indexedDB !== 'undefined') throw e; return []; }
}
// The saved session with its archived messages put back, for exports.
export async function loadFullSession(o) {
  const s = loadSession() || {};
  const have = new Set((s.messages || []).map((m) => m.id));
  const gone = isGone(s.removed), erased = new Set((s.companions || []).filter((c) => c.status === 'deleted').map((c) => c.id));      // deleted, perhaps on another device
  const keep = (m) => !isWiped(s.wiped, m) && !have.has(m.id) && !gone.has(m.id) && !erased.has(m.companionId || m.companion?.id) && !(String(m.conversationId).startsWith('dm:') && erased.has(m.conversationId.slice(3)));
  return { ...s, messages: [...(await loadArchivedMessages(o)).filter(keep), ...(s.messages || [])] };
}

// Returns { ok, bytes }. ok:false means the write failed (quota / private mode),
// so callers can warn the user to export a backup before anything is lost.
// While a backup is being put in place nothing else may write (restoreSession).
let held = false, missed = false;
// Something wasn't saved while saving was held back: it is to be saved now.
export const wasMissed = () => { const m = missed; missed = false; return m; };
// ── Two tabs ──
// Each save leaves a small mark: which life this is (`era`, new after a restore, a reset
// or another account), and who wrote last. A tab that finds someone else's mark knows
// its own copy is behind before it writes over anything.
const MARK = 'other_saved_by', BUSY = 'other_restoring', PUT = 'other_put_back', me = Math.random().toString(36).slice(2, 10); let n = 0;
const markNow = () => { try { return localStorage.getItem(MARK); } catch (e) { return null; } };
// Which life this tab opened with is fixed when it opens, not at its first save.
let wrote = markNow(), era = wrote?.split('|')[0] || null;
// The saved copy also says which life it belongs to. The mark alone can't show that: another tab
// may put its old copy under a new mark, a moment after a backup was put in place.
const lifeOf = (raw) => { try { return raw ? JSON.parse(raw).savedIn || null : null; } catch (e) { return null; } };
const written = (session) => { era = era || Math.random().toString(36).slice(2, 10); return JSON.stringify({ ...session, savedIn: era }); };
function leaveMark() {
  era = era || Math.random().toString(36).slice(2, 10); const next = `${era}|${me}|${++n}`;
  // No room for even this: then there is no mark to go by, and that must not look like
  // "erased somewhere else".
  try { localStorage.setItem(MARK, next); wrote = next; } catch (e) { wrote = markNow(); }
}
// A backup was just put in place, and what is stored isn't it: nothing is saved until
// finishRestore() has looked, or the old copy would pass for the new one.
try { const put = localStorage.getItem(PUT); if (put && lifeOf(localStorage.getItem(KEY)) !== put) held = true; } catch (e) { /* no storage at all */ }
// 'mine', 'other' (another tab saved since: combine first), or 'gone' (erased, restored or
// replaced in another tab: nothing here may be saved, start again).
export function whoSaved() { const m = markNow(); if (m === wrote) return 'mine'; if (m === null) return 'gone'; const e = m.split('|')[0]; if (era === null) return 'other'; return e === era ? 'other' : 'gone'; }
export const isMark = (key) => key === MARK || key === null;
export const seen = () => { wrote = markNow(); era = wrote?.split('|')[0] || era; };
export const newEra = () => { era = Math.random().toString(36).slice(2, 10); leaveMark(); };
// Another tab is putting a backup in place right now. Forgotten after a minute, in case
// it was closed.
export const restoring = () => { try { return Date.now() - (Number(localStorage.getItem(BUSY)) || 0) < 6e4; } catch (e) { return false; } };
const setBusy = (on) => { try { on ? localStorage.setItem(BUSY, String(Date.now())) : localStorage.removeItem(BUSY); } catch (e) { /* the restore says so itself */ } };
export const holdSaves = (on) => { held = on; };
// Asked again right before writing: turning a long chat into text takes a moment, and in that moment
// another tab may have started, or finished, putting a backup in place. Then this copy is the old one.
const late = () => held || restoring() || whoSaved() === 'gone';
export function saveSession(session) {
  if (held || restoring()) { missed = true; return { ok: true, bytes: 0 }; }
  try {
    let toStore = session;
    const msgs = session?.messages;
    if (Array.isArray(msgs) && msgs.length > ARCHIVE_THRESHOLD) {
      const overflow = msgs.slice(0, msgs.length - KEEP_RECENT);
      archiveMessages(overflow);
      // Older messages leave this copy only once the archive has confirmed them. Until
      // then both are kept, unless there is no room.
      const trimmed = { ...session, messages: recentOf(msgs, KEEP_RECENT) };
      if (overflow.every((m) => isIn(archived, m))) toStore = trimmed;
      else { try { const all = written(session); if (late()) { missed = true; return { ok: true, bytes: 0 }; } localStorage.setItem(KEY, all); leaveMark(); return { ok: true, bytes: all.length }; } catch (e) { toStore = trimmed; } }
    }
    const s = written(toStore); if (late()) { missed = true; return { ok: true, bytes: 0 }; }
    localStorage.setItem(KEY, s); leaveMark();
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
    if (!raw) return upgradeFromOld();
    const s = migrateSession(JSON.parse(raw)); delete s.savedIn; return s;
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

// ── Putting a backup in place ──
// All of it or none of it. `next`: { session, extra } with extra = other keys to set, a
// null meaning "remove". In this order:
//   1. try whether it fits, and put the old copy straight back
//   2. one database transaction: a note of what is happening, with everything needed to
//      finish or to go back, and the archive replaced
//   3. the session and the other keys, read back
//   4. the note is removed
// If the app is closed in between, finishRestore() completes it at the next start.
const tx = (db, fn) => new Promise((res, rej) => { const t = db.transaction([ASTORE, OLD_STORE], 'readwrite'); let out; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error || new Error('not written')); fn(t, (v) => { out = v; }); });
const setAll = (o) => { for (const [k, v] of Object.entries(o)) { if (v === null || v === undefined) localStorage.removeItem(k); else { localStorage.setItem(k, v); if (localStorage.getItem(k) !== v) throw new Error('readback'); } } };
function putRows(t, rows) {
  const st = t.objectStore(ASTORE); t.objectStore(OLD_STORE).clear();
  const c = st.openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { if (cur.value.id !== ORIGINAL && cur.value.id !== RESTORE) cur.delete(); cur.continue(); } else for (const m of rows) st.put(m); };
}
export async function restoreSession({ session, extra = {} }) {
  const all = session.messages || [], cut = all.length > ARCHIVE_THRESHOLD ? all.length - KEEP_RECENT : 0, old = all.slice(0, cut), life = Math.random().toString(36).slice(2, 10), text = JSON.stringify({ ...session, savedIn: life, messages: cut ? recentOf(all, KEEP_RECENT) : all });      // what was said about being under 18 stays in reach
  const next = { [BACKUP]: null, [KEY]: text, ...extra, [PUT]: life }, mark = `${life}|restore|1`, left = lifeOf(localStorage.getItem(KEY)) || era, was = Object.fromEntries(Object.keys(next).map((k) => [k, localStorage.getItem(k)]));
  const noRoom = () => Object.assign(new Error('This backup is too big for this browser, so nothing was changed.'), { kept: true });
  held = true; setBusy(true);
  try {
    // Is there room? Tried under a key of its own, so the real chats aren't touched before the
    // note below can finish or undo it, however suddenly the app is closed.
    { const size = (o) => Object.entries(o).reduce((a, [k, v]) => a + (v === null || v === undefined ? 0 : k.length + String(v).length), 0), more = size({ ...next, [MARK]: mark }) - size(was), TRY = 'other_room'; try { if (more > 0) localStorage.setItem(TRY, 'x'.repeat(more + 64)); } catch (e) { throw noRoom(); } finally { localStorage.removeItem(TRY); } }
    if (typeof indexedDB === 'undefined') { if (cut) throw Object.assign(new Error('This browser can’t store that much history, so nothing was changed.'), { kept: true }); setAll({ ...next, [MARK]: mark }); return; }
    let db; try { db = await openArchive(); } catch (e) { throw Object.assign(new Error('This browser’s storage couldn’t be opened, so nothing was changed. Close other tabs with Other open and try again.'), { kept: true }); }
    try {
      let last = null; const rows = await new Promise((res, rej) => { const r = db.transaction(ASTORE, 'readonly').objectStore(ASTORE).getAll(); r.onsuccess = () => { last = r.result.find((m) => m.id === RESTORE); res(r.result.filter((m) => m.id !== ORIGINAL && m.id !== RESTORE)); }; r.onerror = () => rej(r.error); });
      const v1 = await loadArchivedMessages({ strict: true }), seen = new Set(rows.map((m) => m.id)), before = [...rows, ...v1.filter((m) => !seen.has(m.id))];
      // `left`: the life before, and the ones before that if backups are put in place within seconds.
      const note = { id: RESTORE, next: { ...next, [MARK]: mark }, life, left: [left, ...(last?.left || [])], was, rows: before }, ids = new Set(all.map((m) => m.id));
      let mine = []; try { mine = JSON.parse(was[KEY] || '{}').messages || []; } catch (e) { /* nothing readable there */ }
      const old2 = [...new Set([...[...before, ...mine].map((m) => m.id), ...(last?.old || [])])].filter((id) => id && !ids.has(id));      // what must not come back into the archive
      try { await tx(db, (t) => { t.objectStore(ASTORE).put(note); putRows(t, old); }); }
      catch (e) { throw noRoom(); }
      const n = await new Promise((res, rej) => { const r = db.transaction(ASTORE, 'readonly').objectStore(ASTORE).getAllKeys(); r.onsuccess = () => res(new Set(r.result)); r.onerror = () => rej(r.error); });
      try { if (old.some((m) => !n.has(m.id))) throw new Error('readback'); setAll({ ...next, [MARK]: mark }); }
      catch (e) { for (const k of Object.keys(next)) localStorage.removeItem(k); setAll(was); await tx(db, (t) => { t.objectStore(ASTORE).delete(RESTORE); putRows(t, before); }); throw Object.assign(new Error('The backup couldn’t be written, so everything was put back as it was.'), { kept: true }); }
      // The note stays until a start has seen, and seen again some seconds later, that this is still
      // what is stored: another tab, typing at this very moment, may put its old copy back.
      await tx(db, (t) => { t.objectStore(ASTORE).put({ ...note, was: null, rows: [], old: old2, done: true }); });
    } finally { db.close(); }
  } catch (e) { held = false; throw e; } finally { setBusy(false); }      // on success it stays held: the app reloads now
}
// Closed in the middle of a restore: the archive is already the new one, so finish it.
// If that isn't possible, everything goes back. Returns true if the app should reload.
// Asked twice: at the start, and with `sure` some seconds later. 'full': the other tab's copy
// can't be replaced any more, for want of room; the person is told that saving is in trouble.
export async function finishRestore(sure = false) {
  if (sure && (restoring() || typeof indexedDB === 'undefined')) return false;
  // The filler that tries whether a backup fits, left behind if the app was closed just then.
  try { localStorage.removeItem('other_room'); } catch (e) { /* no storage at all */ }
  if (typeof indexedDB === 'undefined') { held = false; return false; }
  let db; try { db = await openArchive(); } catch (e) { held = false; return false; }
  try {
    const r = await new Promise((res, rej) => { const q = db.transaction(ASTORE, 'readonly').objectStore(ASTORE).get(RESTORE); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    const sweep = (t) => { for (const id of r?.old || []) t.objectStore(ASTORE).delete(id); }, forget = async () => { await tx(db, (t) => { sweep(t); t.objectStore(ASTORE).delete(RESTORE); }); localStorage.removeItem(PUT); };
    if (!r) { localStorage.removeItem(PUT); held = false; return false; }
    if (r.done) {
      const now = lifeOf(localStorage.getItem(KEY));
      if (now === r.life) { if (r.left.includes(markNow()?.split('|')[0])) setAll({ [MARK]: r.next[MARK] }); held = false; if (sure) await forget(); return false; }      // as it should be
      if (now && !r.left.includes(now)) { r.old = []; await forget(); held = false; return false; }      // a newer life: another backup, another account, a new start
    }
    held = true;
    // Kept until the second look, if it was the other tab.
    try { setAll(r.next); await tx(db, (t) => { if (r.done) sweep(t); else t.objectStore(ASTORE).delete(RESTORE); }); }
    catch (e) { if (r.done) { r.old = []; await forget().catch(() => {}); held = false; return 'full'; } for (const k of Object.keys(r.next)) localStorage.removeItem(k); setAll(r.was); await tx(db, (t) => { t.objectStore(ASTORE).delete(RESTORE); putRows(t, r.rows); }); }
    return true;
  } catch (e) { held = false; return false; } finally { db.close(); setBusy(false); }
}

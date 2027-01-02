import { keepAge, isMark, withMarks, saysYoung, marksSince, NOTAGE } from '../../src/lib/youth.js';
import { stampLegacy } from '../../src/lib/conversations.js';
// Age rules the server enforces itself. It keeps only the date someone turns 18,
// worked out from the birth date in their synced profile, and that date is
// locked: changing the birth date later can add protection but never remove it.
const years = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + n); return d.toISOString().slice(0, 10); };
const day = (now) => new Date(now).toISOString().slice(0, 10);

export function adultOn(dob, now = Date.now()) {
  if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const t = Date.parse(dob + 'T00:00:00Z');
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== dob || t > now || now - t > 130 * 365.25 * 86_400_000) return null;
  return years(dob, 18);
}
const status = (on, now) => ({ known: !!on, adult: !!on && on <= day(now), tooYoung: !!on && years(on, -5) > day(now) });

export async function noteAge(store, uid, dob, now = Date.now()) {
  const next = adultOn(dob, now), cur = await store.getAdultOn(uid);
  if (!next) return status(cur, now);
  // A correction between two adult dates is harmless. Anything else keeps the
  // later (stricter) date.
  const keep = cur && !(cur <= day(now) && next <= day(now)) && cur > next ? cur : next;
  if (keep !== cur) await store.setAdultOn(uid, keep);
  return status(keep, now);
}

// Unknown counts as not adult. Accounts from before this existed are worked out
// once, from their stored profile.
export async function ageOf(store, uid, now = Date.now()) {
  const on = await store.getAdultOn(uid);
  if (on) return status(on, now);
  let dob = null;
  try { dob = JSON.parse((await store.getState(uid))?.blob || 'null')?.profile?.dob; } catch (e) { /* unknown */ }
  return dob ? noteAge(store, uid, dob, now) : status(null, now);
}

// ── What was said in a chat (owner, 2026-12-27, 11:43 pm) ──
// The account's own list of the marks from src/lib/youth.js: said or a hint, whether it was put
// right, and the day. No words, no companion, no age, and never a date of birth made up from them.
// It stays when the session is trimmed, replaced by an older app, or erased in a full reset, and is
// erased with the account. A mark only ever goes when a hint is put right.
const MOST = 60, slim = ({ id, kept, notAge, ts }) => ({ id, role: 'system', kind: 'age', content: '', ts: Math.floor(Math.max(0, Number(ts) || 0) / 864e5) * 864e5, conversationId: 'age', kept, ...(NOTAGE.includes(notAge) ? { notAge } : {}) });
export async function ageNotes(store, uid) { try { return JSON.parse(await store.getAgeNotes(uid) || '[]').filter(isMark); } catch (e) { return []; } }
export async function noteMarks(store, uid, marks, first = false) {
  const had = await ageNotes(store, uid), all = withMarks(had, (Array.isArray(marks) ? marks : []).filter(isMark).map(slim)); if (all === had && !first) return had;
  const plain = all.filter((m) => m.kept === 'said'), rest = all.filter((m) => m.kept !== 'said'), keep = [...plain.slice(0, MOST / 2), ...rest.slice(0, MOST / 2)];
  await store.setAgeNotes(uid, JSON.stringify(keep)); return keep;
}
// Everything a session says about it, as marks: before the session is erased.
export const marksOf = (messages) => { const l = Array.isArray(messages) ? messages.filter(Boolean) : []; return [...l.filter(isMark), ...keepAge(l.filter((m) => m.kind !== 'age'), []).filter(isMark)]; };
// Before a full reset, or before the synced copy is erased. The account stays, and with it that
// somebody said they are under 18. `sent`: what the device hadn't synced yet.
export async function keepNotes(store, uid, sent) {
  let had = []; try { had = JSON.parse((await store.getState(uid))?.blob || 'null')?.messages; } catch (e) { /* unreadable */ }
  return noteMarks(store, uid, [...marksOf(had), ...(Array.isArray(sent) ? sent.slice(0, 100) : [])]);
}
// What a whole session says, as marks, also one from before messages had ids.
export const saidIn = (session) => { const l = Array.isArray(session?.messages) ? session.messages.filter((m) => m && typeof m === 'object') : []; try { return [...l.filter(isMark), ...marksSince([], stampLegacy(l))]; } catch (e) { return []; } };
// What the AI route goes by: the birthday, and what the account knows was said. An app that is
// older, or says otherwise, changes nothing about it.
export async function rulesFor(store, uid, now = Date.now()) {
  const age = await ageOf(store, uid, now); if (!age.adult) return age;
  // An account nobody has saved since the list exists is read through once.
  let notes; if (await store.getAgeNotes(uid) === null) { let old = null; try { old = JSON.parse((await store.getState(uid))?.blob || 'null'); } catch (e) { /* unknown */ } if (!old) return age; notes = await noteMarks(store, uid, saidIn(old), true); } else notes = await ageNotes(store, uid);
  if (!notes.length) return age;
  let profile = null; try { profile = JSON.parse((await store.getState(uid))?.blob || 'null')?.profile; } catch (e) { /* unknown */ }
  return saysYoung(notes, profile) ? { ...age, adult: false } : age;
}

// ── Adults only ──
// The first beta is for adults (owner, 2027-01-02). ADULTS_ONLY: anything but "0" or empty turns it on, and worker.js
// takes a missing one as on. A new account or guest pass needs the person's word; after that the AI and voices go by what
// the account knows: the birthday, what was said in a chat, and what the app itself reports. The safety checks stay open to
// everyone, and so do signing in, syncing, downloading and deleting. The rules for under 18 are still there underneath.
export const adultsOnly = (env) => !['', '0', 'false', 'no', 'off'].includes(String(env.ADULTS_ONLY ?? '').trim().toLowerCase());
export const ADULTS_ONLY = { error: 'This beta of Other is only for people 18 and older.', code: 'adults_only' };
export async function grownUp(store, uid, claimed) {
  if (claimed === 'under18') return false;
  if (!uid) return claimed === '18+';
  const age = await rulesFor(store, uid); if (age.known) return age.adult;
  return claimed === '18+' && !saysYoung(await ageNotes(store, uid), null);
}

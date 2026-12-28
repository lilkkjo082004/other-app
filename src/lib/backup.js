// Backups: what is in one, whether a file is one, and what restoring it means here.
//
// A backup is the whole session, as before, plus `other_backup` with what is kept beside
// it: habits, values and the intention. Never the private vault, the sign-in, or
// anything that could open either: `leftOut` says so, and so does the screen.
//
// Restoring respects what was decided since. Anything forgotten, deleted or marked
// "don't remember" after the backup was made stays that way (docs/OWNER_DECISIONS.md),
// and so does the stricter age. That is only possible while this device or the account
// still knows about it: after "Erase everything" there is nothing left to know.
import { migrateSession, verifyMigration, mergeSessions, SCHEMA_VERSION, dmCompanion, isDm, sameLife } from './conversations.js';
import { loadFullSession, restoreSession } from './storage.js';
import { SETTINGS } from './choices.js';
import { adultDate, withAgeVerification } from './age.js';
import { goneHabits } from './habits.js';
import { keepAge } from './youth.js';

const BESIDE = { habits: 'other_habits_v1', values: 'other_values_v1' };
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

// A checksum (CRC-32), so a file that was damaged on the way is noticed: one changed letter
// in "Take insulin" still reads as a good file otherwise. It finds accidents only. It is
// no signature and no encryption: anyone who edits the file on purpose can redo it.
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(t) { let c = 0xffffffff; for (const b of new TextEncoder().encode(t)) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0'); }
const VERSION = 2, sumOf = (s) => { const { check, ...rest } = s.other_backup; return `crc32:${crc32(JSON.stringify({ ...s, other_backup: rest }))}`; };
const sealed = (s) => { const plain = JSON.parse(JSON.stringify(s)); return { ...plain, other_backup: { ...plain.other_backup, check: sumOf(plain) } }; };
export async function makeBackup(now = Date.now()) {
  const s = await loadFullSession({ strict: true }); if (!Array.isArray(s.companions)) throw Object.assign(new Error('There is nothing to back up yet.'), { said: true });
  const file = sealed({ ...s, other_backup: { version: VERSION, made: now, habits: read(BESIDE.habits), values: read(BESIDE.values), leftOut: ['private vault', 'sign-in', 'saved places', 'sounds'] } });
  // Read back right away: a file that can't be restored is worse than none.
  try { readBackup(JSON.stringify(file)); } catch (e) { throw Object.assign(new Error('This backup couldn’t be read back, so it wasn’t saved. Your chats are still here. Exporting a copy of your data works without it.'), { said: true }); }
  return file;
}

const bad = (why = 'That file is damaged or isn’t an Other backup, so nothing was changed.') => { throw Object.assign(new Error(why), { kept: true }); };
const text = (x) => typeof x === 'string', obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), list = (x) => x === undefined || (Array.isArray(x) && x.every(obj));
// Reads a file's text. Everything is checked before anything is touched.
export function readBackup(raw) {
  let s; try { s = JSON.parse(String(raw).replace(/^\ufeff/, '')); } catch (e) { bad(); }
  // Files from before the checksum (version 1, or none) are read as they always were.
  const kept = obj(s) && obj(s.other_backup) ? s.other_backup : null;
  if (!kept && obj(s) && Object.values(s).some((v) => obj(v) && /^crc32:/.test(v.check))) bad();      // its own label was damaged
  if (kept && Number(kept.version) > VERSION) bad('This backup was made by a newer version of Other, so nothing was changed. Update the app, then try again.');
  if (kept && (kept.check !== undefined || kept.version !== 1) && kept.check !== sumOf(s)) bad('This file was damaged or changed after it was saved, so nothing was changed. If you have another copy, try that one.');
  if (!obj(s) || !Array.isArray(s.companions) || !s.companions.length) bad();
  if (Number(s.schema) > SCHEMA_VERSION) bad('This backup was made by a newer version of Other. Update the app, then try again.');
  const live = s.companions.filter((c) => obj(c) && text(c.id) && c.id && text(c.name) && c.name); if (live.length !== s.companions.length || !live.some((c) => c.status !== 'deleted') || new Set(live.map((c) => c.id)).size !== live.length) bad();
  if (!obj(s.profile) || !text(s.profile.name)) bad();
  if (!['messages', 'journal', 'goals', 'lore', 'jokes', 'summaries'].every((k) => list(s[k])) || !(s.messages || []).every((m) => text(m.role) && (m.content === undefined || m.content === null || text(m.content)) && (m.ts === undefined || Number.isFinite(m.ts)))) bad();
  if (s.memories !== undefined && !(Array.isArray(s.memories) || (obj(s.memories) && Object.values(s.memories).every((l) => Array.isArray(l))))) bad();
  if (s.work !== undefined && !(obj(s.work) && list(s.work.tasks) && list(s.work.projects))) bad();
  if (!['bonds', 'memoryRules', 'checkins', 'reads', 'spacePos', 'setAt', 'wiped'].every((k) => s[k] === undefined || s[k] === null || obj(s[k])) || (s.removed !== undefined && !Array.isArray(s.removed))) bad();
  const { other_backup: beside, ...rest } = s; let up; try { up = migrateSession(rest); if (!verifyMigration(rest, up)) bad(); } catch (e) { bad(); }
  const b = obj(beside) ? beside : {}; if ((b.habits && !(Array.isArray(b.habits) && b.habits.every((h) => obj(h) && text(h.text)))) || (b.values && !obj(b.values))) bad();
  return { session: up, habits: b.habits || null, values: b.values || null, whole: !!beside, made: b.made || up.savedAt || 0 };
}

export const living = (s) => (s?.companions || []).filter((c) => c.status !== 'deleted');

// What was decided here since, about privacy and nothing else: what is gone, what isn't to
// be remembered, who may know what, what companions may do, and the stricter age.
const byId = (l) => new Map((l || []).map((x) => [x.id, x]));
function decisions(cur, backup) {
  const has = new Set((backup.messages || []).map((m) => m.id)), mem = new Set(Object.values(backup.memories || {}).flat().map((m) => m?.id)), old = byId(backup.companions);
  return { profile: cur.profile && { dob: cur.profile.dob, minorUntil: cur.profile.minorUntil }, companions: (cur.companions || []).filter((c) => c.status === 'deleted' || old.has(c.id)).map((c) => (c.status === 'deleted' ? c : { ...old.get(c.id), bounds: c.bounds, talk: c.talk, customized: Object.fromEntries(Object.entries(c.customized || {}).filter(([k]) => k === 'bounds' || k === 'talk')) })),
    messages: (cur.messages || []).filter((m) => has.has(m.id) && (m.noMemory || m.sharedAt || m.notAge)), removed: cur.removed || [], ...(cur.wiped ? { wiped: cur.wiped } : {}), memories: Object.fromEntries(Object.entries(cur.memories || {}).map(([k, l]) => [k, (l || []).filter((m) => mem.has(m?.id))])), ...(cur.memoryRules ? { memoryRules: cur.memoryRules } : {}) };
}
// Who knows about a task, project, milestone or note, and what companions may do, as it
// is now. The rest of the plan comes from the backup.
// Milestones and notes that were removed since are listed in `cut`, and stay removed.
function whoKnows(work, now) {
  if (!work || !now) return work;
  return { ...work, tasks: keep(work.tasks, now.tasks), projects: keep(work.projects, now.projects), can: { ...(work.can || {}), ...(now.can || {}) } };
}
function keep(l, cur) {
  const m = byId(cur);
  return (l || []).map((x) => {
    const c = m.get(x.id); if (!c) return x; const cut = new Set([...(x.cut || []), ...(c.cut || [])]), left = (p) => keep((x[p] || []).filter((y) => !cut.has(y.id)), c[p]);
    return { ...x, ...(c.with !== undefined ? { with: c.with, edits: { ...(x.edits || {}), with: Math.max(c.edits?.with || 0, x.edits?.with || 0) } } : {}), ...(cut.size ? { cut: [...cut] } : {}), ...(x.steps ? { steps: left('steps') } : {}), ...(x.notes ? { notes: left('notes') } : {}) };
  });
}
// kind: 'add'      same companions, signed in: what is missing is added, newer changes stay
//       'replace'  the backup takes this device's place
//       'apart'    someone else's companions while signed in: only after signing out here
export function plan(backup, current, signedIn) {
  const cur = current?.companions?.length ? current : null, related = !!cur && sameLife(cur, backup.session), here = living(cur).length > 0;
  // Whoever used this device was under 18: a file can't change that, whoever it is from.
  const lock = [cur?.profile?.minorUntil, adultDate(cur?.profile?.dob)].filter(Boolean).sort().at(-1), young = (s) => (lock && lock > new Date().toISOString().slice(0, 10) && s.profile ? { ...s, profile: withAgeVerification({ ...s.profile, minorUntil: [s.profile.minorUntil, lock].filter(Boolean).sort().at(-1) }) } : s);
  // The same for what they said themselves, also in a chat that is newer than the file (youth.js).
  const heard = (s) => { const had = cur?.messages || [], marks = [...had.filter((m) => m.kind === 'age'), ...keepAge(had, s.messages || []).filter((m) => m.kind === 'age')].filter((m) => (related || m.kept === 'said') && !(s.messages || []).some((x) => x.id === m.id)); return marks.length ? { ...s, messages: [...new Map(marks.map((m) => [m.id, m])).values(), ...(s.messages || [])] } : s; };
  if (signedIn && related && here) return { kind: 'add', session: young(mergeSessions(cur, mergeSessions(backup.session, decisions(cur, backup.session)))) };
  if (signedIn && here) return { kind: 'apart', session: heard(young(backup.session)) };
  if (!related) return { kind: 'replace', session: heard(young(backup.session)) };
  const s = mergeSessions(backup.session, decisions(cur, backup.session)), now = Object.fromEntries([...SETTINGS, 'setAt'].filter((k) => cur[k] !== undefined).map((k) => [k, cur[k]]));
  if (!living(s).length) bad('Every companion in this backup was deleted here after it was made, and that can’t be undone. Nothing was changed.');
  // Its own profile, except that the age rules never get looser.
  return { kind: 'replace', session: heard(young({ ...s, ...now, ...(s.work ? { work: whoKnows(s.work, cur.work) } : {}), ...(s.goals ? { goals: keep(s.goals, cur.goals) } : {}), profile: { ...backup.session.profile, ageGroup: s.profile.ageGroup, ...(s.profile.minorUntil ? { minorUntil: s.profile.minorUntil } : {}) } })) };
}
// Private chats whose companion is gone, or was never in the file, don't come along.
const tidy = (s) => { const ok = new Set(living(s).map((c) => c.id)); return { ...s, messages: (s.messages || []).filter((m) => !isDm(m.conversationId) || ok.has(dmCompanion(m.conversationId))), chatMode: s.chatMode === 'group' || ok.has(s.chatMode) ? s.chatMode || 'group' : 'group' }; };

export function question(p, backup) {
  const names = living(backup.session).map((c) => c.name).join(', '), kept = 'Anything you deleted or asked to be forgotten since then stays gone, and your later choices about who knows what, notifications, and what companions may do stay too.';
  if (p.kind === 'add') return `Restore this backup?\n\nYou’re signed in and this account syncs, so the backup is added to what’s here. Newer changes stay. ${kept}`;
  if (p.kind === 'apart') return `This backup is from different companions (${names}) than the ones in your account.\n\nThey can’t be mixed. If you continue, you’ll be signed out here first and the backup opens on this device only. Your account and its synced copy stay as they are. Nothing from the backup is uploaded.\n\nContinue?`;
  return `Restore this backup? It replaces the companions, chats${backup.whole ? ', plans, habits and values' : ' and plans'} on this device. ${kept}`;
}
export async function apply(p, backup) {
  const gone = new Set(goneHabits()); if (backup.habits) backup = { ...backup, habits: backup.habits.filter((h) => !gone.has(h.id)) };
  const extra = !backup.whole ? {} : p.kind === 'add' ? { ...(backup.habits?.length ? { [BESIDE.habits]: JSON.stringify([...(read(BESIDE.habits) || []), ...backup.habits.filter((h) => !(read(BESIDE.habits) || []).some((x) => x.id === h.id))]) } : {}), ...(backup.values && !(read(BESIDE.values)?.chosen || []).length && !read(BESIDE.values)?.intention ? { [BESIDE.values]: JSON.stringify(backup.values) } : {}) } : { [BESIDE.habits]: backup.habits ? JSON.stringify(backup.habits) : null, [BESIDE.values]: backup.values ? JSON.stringify(backup.values) : null };
  await restoreSession({ session: { ...tidy(p.session), savedAt: p.kind === 'add' ? Date.now() : p.session.savedAt || backup.made || Date.now() }, extra });
}

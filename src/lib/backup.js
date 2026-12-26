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
import { migrateSession, verifyMigration, mergeSessions, SCHEMA_VERSION, dmCompanion, isDm } from './conversations.js';
import { loadFullSession, restoreSession } from './storage.js';

const BESIDE = { habits: 'other_habits_v1', values: 'other_values_v1' };
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

export async function makeBackup(now = Date.now()) {
  const s = await loadFullSession({ strict: true }); if (!Array.isArray(s.companions)) throw new Error('There is nothing to back up yet.');
  return { ...s, other_backup: { version: 1, made: now, habits: read(BESIDE.habits), values: read(BESIDE.values), leftOut: ['private vault', 'sign-in', 'saved places', 'sounds'] } };
}

const bad = (why = 'That file is damaged or isn’t an Other backup, so nothing was changed.') => { throw Object.assign(new Error(why), { kept: true }); };
const text = (x) => typeof x === 'string', obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), list = (x) => x === undefined || (Array.isArray(x) && x.every(obj));
// Reads a file's text. Everything is checked before anything is touched.
export function readBackup(raw) {
  let s; try { s = JSON.parse(raw); } catch (e) { bad(); }
  if (!obj(s) || !Array.isArray(s.companions) || !s.companions.length) bad();
  if (Number(s.schema) > SCHEMA_VERSION || Number(s.other_backup?.version) > 1) bad('This backup was made by a newer version of Other. Update the app, then try again.');
  const live = s.companions.filter((c) => obj(c) && text(c.id) && c.id && text(c.name) && c.name); if (live.length !== s.companions.length || !live.some((c) => c.status !== 'deleted') || new Set(live.map((c) => c.id)).size !== live.length) bad();
  if (!obj(s.profile) || !text(s.profile.name)) bad();
  if (!['messages', 'journal', 'goals', 'lore', 'jokes', 'summaries'].every((k) => list(s[k])) || !(s.messages || []).every((m) => text(m.role) && (m.content === undefined || m.content === null || text(m.content)) && (m.ts === undefined || Number.isFinite(m.ts)))) bad();
  if (s.memories !== undefined && !(Array.isArray(s.memories) || (obj(s.memories) && Object.values(s.memories).every((l) => Array.isArray(l))))) bad();
  if (s.work !== undefined && !(obj(s.work) && list(s.work.tasks) && list(s.work.projects))) bad();
  if (!['bonds', 'memoryRules', 'checkins', 'reads', 'spacePos', 'setAt'].every((k) => s[k] === undefined || s[k] === null || obj(s[k])) || (s.removed !== undefined && !Array.isArray(s.removed))) bad();
  const { other_backup: beside, ...rest } = s; let up; try { up = migrateSession(rest); if (!verifyMigration(rest, up)) bad(); } catch (e) { bad(); }
  const b = obj(beside) ? beside : {}; if ((b.habits && !(Array.isArray(b.habits) && b.habits.every((h) => obj(h) && text(h.text)))) || (b.values && !obj(b.values))) bad();
  return { session: up, habits: b.habits || null, values: b.values || null, whole: !!beside, made: b.made || up.savedAt || 0 };
}

// Two copies of one life share at least one companion, living or deleted.
export const sameLife = (a, b) => { const ids = new Set((a?.companions || []).map((c) => c.id)); return (b?.companions || []).some((c) => ids.has(c.id)); };
export const living = (s) => (s?.companions || []).filter((c) => c.status !== 'deleted');

// What was decided here, without anything else: used to filter an older copy.
function decisions(cur, backup) {
  const has = new Set((backup.messages || []).map((m) => m.id));
  return { profile: cur.profile && { dob: cur.profile.dob, minorUntil: cur.profile.minorUntil }, companions: (cur.companions || []).filter((c) => c.status === 'deleted'), messages: (cur.messages || []).filter((m) => has.has(m.id) && (m.noMemory || m.sharedAt)), removed: cur.removed || [], memories: {}, ...(cur.memoryRules ? { memoryRules: cur.memoryRules } : {}) };
}
// kind: 'add'      same companions, signed in: what is missing is added, newer changes stay
//       'replace'  the backup takes this device's place
//       'apart'    someone else's companions while signed in: only after signing out here
export function plan(backup, current, signedIn) {
  const cur = living(current).length ? current : null, related = !!cur && sameLife(cur, backup.session);
  if (signedIn && related) return { kind: 'add', session: mergeSessions(cur, mergeSessions(backup.session, decisions(cur, backup.session))) };
  if (signedIn && cur) return { kind: 'apart', session: backup.session };
  if (!related) return { kind: 'replace', session: backup.session };
  const s = mergeSessions(backup.session, decisions(cur, backup.session)), has = new Set(backup.session.companions.map((c) => c.id));
  // Its own profile, except that the age rules never get looser.
  return { kind: 'replace', session: { ...s, profile: { ...backup.session.profile, ageGroup: s.profile.ageGroup, ...(s.profile.minorUntil ? { minorUntil: s.profile.minorUntil } : {}) }, companions: s.companions.filter((c) => has.has(c.id) || c.status === 'deleted') } };
}
// Private chats whose companion is gone, or was never in the file, don't come along.
const tidy = (s) => { const ok = new Set(living(s).map((c) => c.id)); return { ...s, messages: (s.messages || []).filter((m) => !isDm(m.conversationId) || ok.has(dmCompanion(m.conversationId))), chatMode: s.chatMode === 'group' || ok.has(s.chatMode) ? s.chatMode || 'group' : 'group' }; };

export function question(p, backup) {
  const names = living(backup.session).map((c) => c.name).join(', '), kept = 'Anything you deleted or asked to be forgotten since then stays gone.';
  if (p.kind === 'add') return `Restore this backup?\n\nYou’re signed in and this account syncs, so the backup is added to what’s here. Newer changes stay. ${kept}`;
  if (p.kind === 'apart') return `This backup is from different companions (${names}) than the ones in your account.\n\nThey can’t be mixed. If you continue, you’ll be signed out here first and the backup opens on this device only. Your account and its synced copy stay as they are. Nothing from the backup is uploaded.\n\nContinue?`;
  return `Restore this backup? It replaces the companions, chats${backup.whole ? ', plans, habits and values' : ' and plans'} on this device. ${kept}`;
}
export async function apply(p, backup) {
  const extra = !backup.whole ? {} : p.kind === 'add' ? { ...(backup.habits && !(read(BESIDE.habits) || []).length ? { [BESIDE.habits]: JSON.stringify(backup.habits) } : {}), ...(backup.values && !(read(BESIDE.values)?.chosen || []).length && !read(BESIDE.values)?.intention ? { [BESIDE.values]: JSON.stringify(backup.values) } : {}) } : { [BESIDE.habits]: backup.habits ? JSON.stringify(backup.habits) : null, [BESIDE.values]: backup.values ? JSON.stringify(backup.values) : null };
  await restoreSession({ session: { ...tidy(p.session), savedAt: p.kind === 'add' ? Date.now() : p.session.savedAt || backup.made || Date.now() }, extra });
}

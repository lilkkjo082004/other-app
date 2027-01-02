// Legal holds: OFF, and nothing in the app can switch them on. They exist so
// that, if a lawyer establishes a duty to preserve one person's records, it can
// be met without keeping everyone's (docs/LEGAL_HOLDS.md).
//
// They work only once the LEGAL_HOLD_KEY secret is set, which needs the owner's
// authorization. A hold covers one account, names the written authorization,
// and must be reviewed within 90 days. The person's own deletion still happens
// in every active system and backup; one encrypted copy is set aside first.
// Nothing in the app can read that copy.
import { seal, open } from './backups.js';

export const HOLD_REVIEW_DAYS = 90;
export const holdsOn = (env) => String(env.LEGAL_HOLD_KEY || '').length >= 32;
const lock = (env) => ({ BACKUP_KEY: env.LEGAL_HOLD_KEY });

// Set aside what exists now. Throws if it can't, so a deletion that would break
// a hold stops instead.
async function snapshot(env, uid) {
  const now = await env.store.getState(uid), old = await env.store.getBackup(uid);
  const record = JSON.stringify({ session: now ? JSON.parse(now.blob) : null, original: old ? JSON.parse(await open(env, old)) : null });
  const box = await seal(lock(env), uid, record);
  await env.store.addHeld({ id: crypto.randomUUID(), user_id: uid, data: box.data, sha: box.sha, ts: Date.now() });
}

export async function placeHold(env, uid, { reference, days }, now = Date.now()) {
  if (!holdsOn(env)) return { status: 403, body: { error: 'Legal holds are switched off.' } };
  const ref = String(reference || '').trim().slice(0, 200), n = Number(days);
  if (ref.length < 5) return { status: 400, body: { error: 'Name the written authorization, such as the lawyer and date.' } };
  if (!(n >= 1 && n <= HOLD_REVIEW_DAYS)) return { status: 400, body: { error: `Set a review date within ${HOLD_REVIEW_DAYS} days.` } };
  await env.store.setHold({ user_id: uid, reference: ref, placed_at: now, review_at: now + n * 86_400_000 });
  await snapshot(env, uid);
  return { status: 200, body: { ok: true } };
}
// Before anything of theirs is erased. Costs one lookup when there's no hold.
export async function beforeErasing(env, uid) {
  if (await env.store.getHold(uid)) { if (!holdsOn(env)) throw new Error('an account is on legal hold but LEGAL_HOLD_KEY is missing'); await snapshot(env, uid); }
}
// Ends the hold and destroys everything it set aside.
export const releaseHold = (env, uid) => env.store.dropHold(uid);

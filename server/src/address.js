// Creating an account, and changing the email address on one.
//
// With account email on, sign-up never says whether an address already has an
// account: the answer is the same and as fast either way, and the difference is
// only in the email. With it off (docs/EMAIL_SETUP.md) there is no other way to
// tell the person, so the refusal is worded neutrally and tries are limited.
//
// Links to finish signing up or to move an account also need the password.
// Whoever opens a misaddressed email can't take the account over, and nobody
// can plant an account with their own password under someone else's address.
import { hashPassword, verifyPassword } from './crypto.js';
import { emailReady, linkTo, sendLater } from './email.js';
import { later } from './budget.js';
import { DEAD_LINK, NO_EMAIL, digest, mailLink, newToken, passwordProblem, tidyEmail } from './account.js';

const DAY = 86_400_000;
const TTL = { finish: DAY, move: DAY, undo: 3 * DAY };
export const emailOk = (e) => typeof e === 'string' && e.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const no = (status, error, code) => ({ status, body: { error, code } });
const quietly = (env, what, work) => { later(env, work().catch((e) => console.error(what + ' failed', e))); };

async function mailRequest(env, kind, to, row = {}) {
  const token = newToken();
  await env.store.addRequest({ hash: await digest(token), kind, user_id: null, email: to, pw_hash: null, pw_salt: null, ...row, expires_at: Date.now() + TTL[kind] });
  return linkTo(env, kind, token);
}
// At most 3 of these an hour to one address, whoever asks. Quiet when over.
const mayMail = async (env, to) => (await env.store.rateLimit(`addr:${await digest(`${env.SECRET}|${to}`)}`, 3, 3_600_000)).allowed;

export async function signup(env, rawEmail, password) {
  const email = tidyEmail(rawEmail);
  if (!emailOk(email)) return no(400, 'valid email required');
  const weak = passwordProblem(password, email);
  if (weak) return no(400, weak, 'weak');
  const { hash, salt } = await hashPassword(password);     // before looking, so timing says nothing
  if (emailReady(env)) {
    quietly(env, 'sign-up email', async () => {
      if (!(await mayMail(env, email))) return;
      if (!(await env.store.emailFree(email))) await sendLater(env, 'exists', email, env.APP_URL.split('#')[0]);
      else await sendLater(env, 'finish', email, await mailRequest(env, 'finish', email, { pw_hash: hash, pw_salt: salt }));
    });
    return { status: 200, body: { pending: true, email } };
  }
  const user = await env.store.emailFree(email) && await env.store.createUser(email, hash, salt).catch(() => null);
  return user ? { status: 200, uid: user.id, body: { email } } : no(409, 'We couldn’t create an account with that email. If you already have one, sign in instead.', 'cannot_create');
}

// Finds the request behind a link and checks the password, without using the
// link up on a typing mistake. Five tries per link.
async function open(env, kind, token, password) {
  if (typeof token !== 'string' || token.length > 100) return { fail: DEAD_LINK };
  const hash = await digest(token), r = await env.store.getRequest(hash, kind, Date.now());
  if (!r) return { fail: DEAD_LINK };
  const tries = await env.store.rateLimit(`link:${hash.slice(0, 24)}`, 5, DAY);
  if (!tries.allowed) { await env.store.takeRequest(hash, kind, Date.now()); return { fail: DEAD_LINK }; }
  const user = kind === 'move' ? await env.store.getUserById(r.user_id) : r;
  if (typeof password !== 'string' || password.length > 1000 || !user || !(await verifyPassword(password, user.pw_salt, user.pw_hash))) return { fail: no(403, kind === 'finish' ? 'That isn’t the password chosen when signing up.' : 'That isn’t this account’s password.', 'wrong_password') };
  return await env.store.takeRequest(hash, kind, Date.now()) ? { r, user } : { fail: DEAD_LINK };
}

export async function finish(env, token, password) {
  const { fail, r } = await open(env, 'finish', token, password);
  if (fail) return fail;
  const user = await env.store.emailFree(r.email) && await env.store.createUser(r.email, r.pw_hash, r.pw_salt).catch(() => null);
  if (!user) return DEAD_LINK;
  await env.store.setVerified(user.id);
  await env.store.dropSignups(r.email);
  return { status: 200, uid: user.id, body: { email: r.email } };
}

// Asked for by a signed-in person, with their password.
export async function requestMove(env, uid, password, rawEmail) {
  const tries = await env.store.rateLimit(`pw:${uid}`, 10, 900_000);
  if (!tries.allowed) return no(429, 'Too many tries. Wait 15 minutes.');
  const user = await env.store.getUserById(uid), email = tidyEmail(rawEmail);
  if (!user || typeof password !== 'string' || password.length > 1000 || !(await verifyPassword(password, user.pw_salt, user.pw_hash))) return no(403, 'Your password isn’t right.', 'wrong_password');
  if (!emailOk(email)) return no(400, 'That doesn’t look like an email address.');
  if (email === user.email) return no(400, 'That’s already this account’s email.');
  const confirmed = await env.store.isVerified(uid);
  if (!emailReady(env)) {
    // Only a mistyped, never-confirmed address can be corrected without email.
    if (confirmed) return NO_EMAIL('Changing a confirmed email isn’t available yet.');
    if (!(await env.store.rateLimit(`fix:${uid}`, 5, DAY)).allowed) return no(429, 'Too many tries. Try again tomorrow.');
    if (!(await env.store.emailFree(email, uid)) || !(await env.store.moveEmail(uid, email))) return no(409, 'That address can’t be used. Check it, or try another.', 'cannot_use');
    return { status: 200, uid, body: { email } };
  }
  if (!(await env.store.rateLimit(`move:${uid}`, 3, 3_600_000)).allowed) return no(429, 'Too many tries. Wait an hour.');
  quietly(env, 'address change', async () => {
    await env.store.dropMoves(uid);                                             // only the newest link works
    if (await mayMail(env, email)) {
      if (await env.store.emailFree(email, uid)) await sendLater(env, 'move', email, await mailRequest(env, 'move', email, { user_id: uid }));
      else await sendLater(env, 'exists', email, env.APP_URL.split('#')[0]);
    }
    if (confirmed) await sendLater(env, 'moving', user.email);
  });
  return { status: 200, body: { pending: true, email } };
}

export async function confirmMove(env, token, password) {
  const { fail, r, user } = await open(env, 'move', token, password);
  if (fail) return fail;
  const confirmed = await env.store.isVerified(user.id), before = user.email;
  if (!(await env.store.emailFree(r.email, user.id))) return DEAD_LINK;
  // The way back exists before the address changes, so it can't be missed. An
  // unconfirmed old address may be a stranger's, so it gets nothing.
  const undo = confirmed ? await mailRequest(env, 'undo', before, { user_id: user.id }) : null;
  if (!(await env.store.moveEmail(user.id, r.email))) return DEAD_LINK;
  await env.store.setVerified(user.id);
  if (undo) sendLater(env, 'moved', before, undo);
  return { status: 200, body: { ok: true, email: r.email } };
}

// From the old, confirmed address. Needs no password, because someone who took
// the account may have changed it; a reset link follows.
export async function undoMove(env, token) {
  const r = typeof token === 'string' && token.length < 100 ? await env.store.takeRequest(await digest(token), 'undo', Date.now()) : null;
  if (!r || !(await env.store.moveEmail(r.user_id, r.email))) return DEAD_LINK;
  await env.store.dropUndos(r.user_id, r.expires_at);                         // later changes can't be redone; earlier ones still can
  await env.store.setVerified(r.user_id);
  later(env, mailLink(env, { id: r.user_id, email: r.email }, 'reset').catch((e) => console.error('reset email failed', e)));
  return { status: 200, body: { ok: true } };
}

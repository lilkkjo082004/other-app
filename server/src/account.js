// Passwords and account recovery, following OWASP's Forgot Password guidance.
//
//  - The answer to "I forgot" is the same, and as fast, whether or not the
//    account exists. The work happens after the reply.
//  - A link holds 256 random bits. Only its SHA-256 is stored (a random value
//    that long can't be guessed from its hash, unlike a password).
//  - Using a link removes it in the same statement that reads it, so it can
//    never work twice, even at the same instant.
//  - A new password ends every sign-in and every other link, and doesn't sign
//    anyone in.
import { hashPassword, verifyPassword } from './crypto.js';
import { emailReady, linkTo, sendLater } from './email.js';
import { later } from './budget.js';

const TTL = { reset: 30 * 60_000, verify: 24 * 3_600_000 };
const PER_ACCOUNT_HOURLY = 3;
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const digest = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const tidyEmail = (e) => String(e || '').trim().toLowerCase();

const COMMON = new Set(['password', 'password1', 'password12', 'password123', 'passw0rd', '12345678', '123456789', '1234567890', '11111111', '00000000', 'qwertyui', 'qwertyuiop', 'qwerty123', '1q2w3e4r', 'iloveyou', 'sunshine', 'princess', 'football', 'baseball', 'superman', 'letmein1', 'welcome1', 'abcd1234', 'abc12345', 'trustno1', 'whatever', 'starwars', 'computer', 'michelle', 'jennifer', 'changeme', 'admin123']);
// One rule everywhere a password is set. Returns what's wrong, or null.
export function passwordProblem(password, email = '') {
  if (typeof password !== 'string' || password.length < 8) return 'password must be at least 8 characters';
  if (password.length > 200) return 'password must be 200 characters or fewer';
  const p = password.toLowerCase();
  if (COMMON.has(p) || /^(.)\1+$/.test(p) || (email && (p === email || p === email.split('@')[0]))) return 'that password is too easy to guess. Try a few unrelated words';
  return null;
}

export const newToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
export async function mailLink(env, user, kind) {
  const recent = await env.store.rateLimit(`${kind}:${user.id}`, PER_ACCOUNT_HOURLY, 3_600_000);
  if (!recent.allowed) return;
  const token = newToken();
  await env.store.addEmailToken(await digest(token), user.id, kind, Date.now() + TTL[kind]);
  await sendLater(env, kind, user.email, linkTo(env, kind, token));
}
export const askToVerify = (env, user) => (emailReady(env) ? later(env, mailLink(env, user, 'verify').catch((e) => console.error('verification email failed', e))) : null);

export const NO_EMAIL = (error) => ({ status: 503, body: { error, code: 'no_email' } });
export const DEAD_LINK = { status: 400, body: { error: 'This link has expired or was already used. Ask for a new one.', code: 'bad_link' } };

export function forgot(env, email) {
  if (!emailReady(env)) return NO_EMAIL('Password reset by email isn’t available yet.');
  later(env, (async () => { const user = await env.store.getUserByEmail(tidyEmail(email)); if (user) await mailLink(env, user, 'reset'); })().catch((e) => console.error('reset email failed', e)));
  return { status: 200, body: { ok: true } };
}

export async function reset(env, token, password) {
  const weak = passwordProblem(password);
  if (weak) return { status: 400, body: { error: weak, code: 'weak' } };      // the link still works
  const { hash, salt } = await hashPassword(password);
  const uid = typeof token === 'string' && token.length < 100 ? await env.store.useEmailToken(await digest(token), 'reset', Date.now()) : null;
  if (!uid) return DEAD_LINK;
  await env.store.setPassword(uid, hash, salt);                              // also ends sign-ins and links
  await env.store.setVerified(uid);                                          // they hold this mailbox
  const user = await env.store.getUserById(uid);
  if (user) sendLater(env, 'changed', user.email);
  return { status: 200, body: { ok: true } };
}

export async function change(env, uid, current, next) {
  const tries = await env.store.rateLimit(`pw:${uid}`, 10, 900_000);
  if (!tries.allowed) return { status: 429, body: { error: 'Too many tries. Wait 15 minutes.' } };
  const user = await env.store.getUserById(uid);
  if (!user || !(await verifyPassword(String(current || ''), user.pw_salt, user.pw_hash))) return { status: 403, body: { error: 'Your current password isn’t right.', code: 'wrong_password' } };
  const weak = passwordProblem(next, user.email);
  if (weak) return { status: 400, body: { error: weak, code: 'weak' } };
  const { hash, salt } = await hashPassword(next);
  await env.store.setPassword(uid, hash, salt);
  sendLater(env, 'changed', user.email);
  return { status: 200, body: { ok: true } };
}

export async function verify(env, token) {
  const uid = typeof token === 'string' && token.length < 100 ? await env.store.useEmailToken(await digest(token), 'verify', Date.now()) : null;
  if (!uid) return DEAD_LINK;
  await env.store.setVerified(uid);
  return { status: 200, body: { ok: true } };
}

// Takes as long for an unknown address as for a wrong password.
export async function checkLogin(env, email, password) {
  const user = await env.store.getUserByEmail(tidyEmail(email));
  if (typeof password !== 'string' || password.length > 1000) return null;
  const good = await verifyPassword(password, user?.pw_salt || '00'.repeat(16), user?.pw_hash || '00'.repeat(32));
  return user && good ? user : null;
}

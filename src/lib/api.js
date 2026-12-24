import { API_BASE, cloudEnabled } from '../config.js';
import { SCHEMA_VERSION } from './conversations.js';

// Thin client for the Other backend (auth, cloud state sync, mood). When no
// backend is configured (VITE_API_BASE empty) the app stays fully local.
const TOKEN_KEY = 'other_token';
const EMAIL_KEY = 'other_email';

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
}
export function setToken(t) {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) { /* no-op */ }
}
export function getEmail() {
  try { return localStorage.getItem(EMAIL_KEY) || ''; } catch (e) { return ''; }
}
function setEmail(e) {
  try { e ? localStorage.setItem(EMAIL_KEY, e) : localStorage.removeItem(EMAIL_KEY); } catch (err) { /* no-op */ }
}
export function isAuthed() { return cloudEnabled() && !!getToken(); }
export function authHeader() {
  const t = getToken();
  return t ? { authorization: 'Bearer ' + t } : {};
}

async function call(path, { method = 'GET', body } = {}) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `request failed (${res.status})`), { status: res.status, code: data.code });
  return data;
}

export async function signup(email, password) {
  const d = await call('/auth/signup', { method: 'POST', body: { email, password } });
  setToken(d.token); setEmail(d.email || email);
  return d;
}
export async function login(email, password) {
  const d = await call('/auth/login', { method: 'POST', body: { email, password } });
  setToken(d.token); setEmail(d.email || email);
  return d;
}
// Forget the account here, and tell the server to end this sign-in.
export function logout() {
  if (getToken()) call('/auth/logout', { method: 'POST' }).catch(() => { /* it expires by itself */ });
  setToken(''); setEmail('');
}
// After a reset the server has already ended it; just forget it here.
export function forgetSignIn() { setToken(''); setEmail(''); }
// End every other sign-in. This device gets a fresh one.
export async function logoutEverywhere() { setToken((await call('/auth/logout-all', { method: 'POST' })).token); }

// Permanently delete the account and all server-side data (ToS §10.1).
export async function deleteAccount() {
  await call('/account', { method: 'DELETE' });
}

// Synced session (lib/sync.js). Both name the schema this app understands.
export const pullState = (since) => call(`/state?schema=${SCHEMA_VERSION}${since ? `&since=${since}` : ''}`);
export const pushState = (body) => call('/state', { method: 'PUT', body });
export const clearState = () => call('/state', { method: 'DELETE' });

export async function logMood(mood, { score, companionId } = {}) {
  try { await call('/mood', { method: 'POST', body: { mood, score, companionId } }); } catch (e) { /* best-effort */ }
}
export async function moodSummary() {
  return call('/mood/summary');
}

// Mint (or fetch the existing) tokenized calendar-subscription feed URL for
// this account — Apple/Google Calendar can subscribe to it and see companion
// events, birthdays, and anniversaries. Returns { token, url }.
export async function enableCalendarFeed({ fresh = false } = {}) {
  return call(`/calendar/enable${fresh ? '?new=1' : ''}`, { method: 'POST' });
}
export const disableCalendarFeed = () => call('/calendar', { method: 'DELETE' });

// Current subscription entitlement for the signed-in user. Free for everyone
// when not signed in / no backend; never throws (best-effort).
export async function fetchEntitlement() {
  if (!isAuthed()) return { tier: 'free', active: false };
  try { return await call('/entitlement'); } catch (e) { return { tier: 'free', active: false }; }
}

// Account recovery and security (server/src/account.js).
export const forgotPassword = (email) => call('/auth/forgot', { method: 'POST', body: { email } });
export const resetPassword = (token, password) => call('/auth/reset', { method: 'POST', body: { token, password } });
export const confirmEmail = (token) => call('/auth/verify', { method: 'POST', body: { token } });
export const sendConfirmation = () => call('/auth/verify/send', { method: 'POST' });
export async function changePassword(current, password) { setToken((await call('/auth/password', { method: 'POST', body: { current, password } })).token); }
export const accountInfo = () => call('/account');
export const serverData = () => call('/account/export');

// A link from an email: '#reset=…' or '#verify=…'. Taken out of the address bar
// at once, so it isn't left in history, screenshots, or a shared address.
export function takeEmailLink() {
  const m = /^#(reset|verify)=([A-Za-z0-9_-]{20,90})$/.exec(window.location.hash);
  if (m) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return m ? { kind: m[1], token: m[2] } : null;
}

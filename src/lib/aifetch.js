// The one way the app talks to paid AI. Uses the account if there is one, or a
// guest pass so people can meet a companion before signing up.
import { API_BASE, aiEndpoint, adultsOnly, cloudEnabled } from '../config.js';
import { authHeader, isAuthed } from './api.js';
import { checkResponse, AiPausedError } from './aistatus.js';

const KEY = 'other_guest';
const read = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
const write = (t) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch (e) { /* private mode: one pass per visit */ } };
// The invite code of a closed beta, kept for the next guest pass and for making an account.
const INVITE = 'other_invite';
export const invite = () => { try { return localStorage.getItem(INVITE) || ''; } catch (e) { return ''; } };
// While Other is for adults only, the person confirms it once, with the code.
const askPass = (code) => { const b = { ...(code ? { invite: code } : {}), ...(adultsOnly() ? { adult: confirmed() } : {}) }; return fetch(API_BASE + '/guest', { method: 'POST', ...(Object.keys(b).length ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) } : {}) }); };
const ADULT = 'other_adult';
export const confirmed = () => { try { return localStorage.getItem(ADULT) === '1'; } catch (e) { return false; } };
export const confirmAdult = (yes) => { try { yes ? localStorage.setItem(ADULT, '1') : localStorage.removeItem(ADULT); } catch (e) { /* private mode: asked again next time */ } };
// Resolves once the server has accepted the code, and throws with what to tell the person if not.
export async function useInvite(code) {
  let r; try { r = await askPass(code.trim()); } catch (e) { throw new Error('Couldn’t reach Other. Check your connection and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.token) throw new Error(r.status === 429 ? 'Too many tries from here today. Please try again tomorrow.' : d.error || 'Something went wrong. Please try again.');
  write(d.token); try { localStorage.setItem(INVITE, code.trim()); } catch (e) { /* private mode: asked again next time */ }
}
export const isGuest = () => cloudEnabled() && !isAuthed();

let asking = null;
function pass() {
  if (read()) return Promise.resolve(read());
  asking = asking || askPass(invite()).then(async (r) => { const d = r.ok ? await r.json() : {}; if (d.token) write(d.token); return d.token || ''; }).finally(() => { asking = null; });
  return asking;
}

// Companions' inner life is paid for by accounts, not guests.
export function guardGuestBackground() { if (isGuest()) throw new AiPausedError(); }

export async function aiFetch(body, signal) {
  const send = (headers) => fetch(aiEndpoint(), { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal });
  const asGuest = async () => { const t = await pass(); return send(t ? { authorization: 'Bearer ' + t } : {}); };
  let res = isGuest() ? await asGuest() : await send(authHeader());
  if (res.status === 401 && cloudEnabled()) {
    const d = await res.clone().json().catch(() => ({}));
    if (!/photo|voice/i.test(d.error || '')) { write(''); res = await asGuest(); }   // pass or sign-in expired
  }
  await checkResponse(res);
  return res;
}

// Send one message the person chose to report.
export async function reportMessage(report) {
  const headers = isGuest() ? { authorization: 'Bearer ' + await pass() } : authHeader();
  const res = await fetch(API_BASE + '/report', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(report) });
  if (!res.ok) throw new Error(`report ${res.status}`);
}

// The one way the app talks to paid AI. Uses the account if there is one, or a
// guest pass so people can meet a companion before signing up.
import { API_BASE, aiEndpoint, cloudEnabled } from '../config.js';
import { authHeader, isAuthed } from './api.js';
import { checkResponse, AiPausedError } from './aistatus.js';

const KEY = 'other_guest';
const read = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
const write = (t) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch (e) { /* private mode: one pass per visit */ } };
export const isGuest = () => cloudEnabled() && !isAuthed();

let asking = null;
function pass() {
  if (read()) return Promise.resolve(read());
  asking = asking || fetch(API_BASE + '/guest', { method: 'POST' }).then(async (r) => { const d = r.ok ? await r.json() : {}; if (d.token) write(d.token); return d.token || ''; }).finally(() => { asking = null; });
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

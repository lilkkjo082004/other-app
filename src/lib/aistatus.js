// Whether cloud AI is available, and which words came from the app itself.
//
// When a spending limit is reached the server answers `ai_budget`. The app then
// keeps working with its built-in replies, says so, and stops background
// activity from asking. Messages the user sends always try the cloud again, so
// a raised limit or a new day takes effect without a reload.
let pause = null;                    // { scope, until } | null
const listeners = new Set();
const set = (next) => { pause = next; for (const f of listeners) f(); };
export const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const aiPause = () => pause;

export class AiPausedError extends Error { constructor() { super('cloud AI paused'); this.name = 'AiPausedError'; } }

// The server says this person is under 18, and this beta is for adults (adults.js).
export class AdultsOnlyError extends Error { constructor() { super('adults only'); this.name = 'AdultsOnlyError'; } }

// Background work only: is it worth asking right now?
export function guardBackground(now = Date.now()) { if (pause && now < pause.until) throw new AiPausedError(); }

// Look at a response from the AI endpoint. Background activity being trimmed is
// not something the user needs to hear about, but it does stop further asking.
let quietUntil = 0;
export async function checkResponse(res, now = Date.now()) {
  if (res.ok) { if (pause) set(null); return; }
  if (res.status === 403) { let d = null; try { d = await res.clone().json(); } catch (e) { /* not ours */ } if (d?.code === 'adults_only' || d?.code === 'under_age') throw new AdultsOnlyError(); return; }
  if (res.status !== 429) return;
  let d = null; try { d = await res.clone().json(); } catch (e) { /* not ours */ }
  if (d?.error !== 'ai_budget') return;
  if (d.background) quietUntil = Math.min(d.resets_at || 0, now + 30 * 60000);
  else set({ scope: d.scope, until: d.resets_at || now + 600000 });
  throw new AiPausedError();
}
export const backgroundQuiet = (now = Date.now()) => now < quietUntil;

export function pauseText(p, now = Date.now()) {
  if (!p) return '';
  const at = new Date(p.until);
  const when = p.until - now < 3600000 ? 'soon' : p.until - now < 86400000 ? `after ${at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : `on ${at.toLocaleDateString([], { month: 'long', day: 'numeric' })}`;
  if (p.scope === 'guest') return `That’s all of today’s guest replies. They start again ${when}. A free account gives you more each day and keeps your companions in sync. Everything here is saved on this device either way.`;
  const why = p.scope === 'person' ? 'You’ve reached today’s cloud AI allowance.' : p.scope === 'unavailable' ? 'Cloud AI is unavailable right now.' : 'Cloud AI has reached its usage limit for now.';
  return `${why} It should be back ${when}. Until then, replies marked “built-in” are simple prewritten ones. Everything you’ve shared is safe.`;
}

// Built-in replies are remembered as they're handed out, so the transcript can
// label them no matter which path they took to get there.
const local = new Set();
export const markLocal = (text) => { if (text) local.add(String(text).trim()); return text; };
export const isLocalText = (text) => local.has(String(text || '').trim());

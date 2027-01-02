// Settings and choices across two devices. Whoever saved last used to win everything,
// so a tablet that was closed for a week could turn notifications back on, wake a
// companion, or put back an old birthday. Now each choice carries the moment it was
// made, and only a later choice replaces it.
//
// `setAt` on a session holds one time per choice: 'pushFrequency', 'c:<id>:status'.
// `profile.setAt` holds one per profile field. Copies from before this have none: then
// the copy that was saved last counts, as before, and any recorded choice beats it.
import { isGone } from './memoryrules.js';
import { adultDate, withAgeVerification } from './age.js';

export const SETTINGS = ['autoSpeak', 'voiceCall', 'pushFrequency', 'pushSchedule', 'ambientAlerts'];
// What a person decides about a companion, besides looks and limits (customize()).
export const PER_COMPANION = ['status', 'name', 'purchased'];
const js = (x) => JSON.stringify(x ?? null), same = (a, b) => js(a) === js(b);
const at = (s, k) => s?.setAt?.[k] || 0;

// One choice from two copies. `a` is the copy that was saved last.
function pick(a, b, k, va, vb) {
  const x = at(a, k), y = at(b, k); if (same(va, vb)) return [va, Math.max(x, y)];
  if (x === y && x) return js(va) > js(vb) ? [va, x] : [vb, y];      // the same moment: every device settles on the same one
  return x >= y ? [va === undefined ? vb : va, x] : [vb, y];
}
export function mergeChoices(newer, older) {
  const out = {}, setAt = {};
  for (const k of SETTINGS) { const [v, t] = pick(newer, older, k, newer[k], older[k]); if (v !== undefined) out[k] = v; if (t) setAt[k] = t; }
  return { out, setAt };
}
export function mergeCompanionChoices(c, o, newer, older, setAt) {
  let out = c;
  for (const f of PER_COMPANION) { const k = `c:${c.id}:${f}`, [v, t] = pick(newer, older, k, c[f], o?.[f]); if (o && !same(v, c[f]) && v !== 'deleted') out = { ...out, [f]: v }; if (t) setAt[k] = t; }
  // Bought on either device is bought.
  if (o?.purchased && !out.purchased) out = { ...out, purchased: true };
  // Taken up by itself, on whichever device came first. Once there, it stays.
  if (o?.adopted && !out.adopted) out = { ...out, adopted: o.adopted };
  return out;
}

// ── The profile ──
const TOGETHER = { dob: 'dob', astrology: 'dob', ageGroup: 'dob', ageVerified: 'dob', minorUntil: null, setAt: null };
export function editProfile(profile, updates, now = Date.now()) {
  const setAt = { ...(profile?.setAt || {}) }; for (const k of Object.keys(updates)) if (!same(profile?.[k], updates[k])) setAt[k] = Math.max(now, (setAt[k] || 0) + 1);
  return { ...profile, ...updates, setAt };
}
// Age protection only ever gets stricter when copies are combined: if either one was a
// minor's, it stays that way until the later of the two dates, whoever saved last. The
// server keeps the same rule for itself (server/src/age.js).
export function mergeProfile(a, b, today = new Date()) {
  if (!a || !b) return a || b; const setAt = {}, out = {};
  for (const k of new Set([...Object.keys(b), ...Object.keys(a)])) {
    if (k in TOGETHER && k !== 'dob') continue; const [v, t] = pick(a, b, k, a[k], b[k]); if (v !== undefined) out[k] = v; if (t) setAt[k] = t;
  }
  const from = same(out.dob, a.dob) ? a : b; for (const k of ['astrology', 'ageGroup', 'ageVerified']) if (from[k] !== undefined) out[k] = from[k];
  const dates = [a.minorUntil, b.minorUntil, adultDate(a.dob), adultDate(b.dob)].filter(Boolean).sort(), last = dates.at(-1), day = today.toISOString().slice(0, 10);
  if (last && last > day && last !== adultDate(out.dob)) out.minorUntil = last;
  if (!out.dob && (a.ageGroup === 'under18' || b.ageGroup === 'under18')) out.ageGroup = 'under18';
  return withAgeVerification({ ...out, ...(Object.keys(setAt).length ? { setAt } : {}) });
}

// ── The open screen ──
// The chat keeps its own copy while it is open. `before` is what it last reported,
// `now` what it reports, `kept` what is really stored, which another device may have
// changed in between. Only what changed on this screen counts as a choice made here;
// everything else follows what is stored, even before the screen has caught up.
export function fromScreen(before, now, kept, ts = Date.now()) {
  const setAt = { ...(kept?.setAt || {}) }, out = { ...now };
  if (!kept || !before) return Object.keys(setAt).length ? { ...out, setAt } : out;
  const settle = (k, b, n, s) => { if (same(n, s)) return n; if (same(b, n)) return s === undefined ? n : s; setAt[k] = Math.max(ts, (setAt[k] || 0) + 1); return n; };
  for (const k of SETTINGS) out[k] = settle(k, before[k], now[k], kept[k]);
  const was = new Map((before.companions || []).map((c) => [c.id, c])), store = new Map((kept.companions || []).map((c) => [c.id, c]));
  out.companions = (now.companions || []).map((c) => {
    const b = was.get(c.id), s = store.get(c.id); if (!b || !s) return c; if (s.status === 'deleted') return s; if (c.status === 'deleted') return c;
    let o = c; for (const f of PER_COMPANION) { const v = settle(`c:${c.id}:${f}`, b[f], c[f], s[f]); if (!same(v, c[f])) o = { ...o, [f]: v }; }
    return s.adopted && s.adopted !== o.adopted ? { ...o, adopted: s.adopted } : o;
  });
  // Brought in from elsewhere and not on this screen yet.
  const have = new Set(out.companions.map((c) => c.id)); out.companions.push(...(kept.companions || []).filter((c) => !have.has(c.id) && !was.has(c.id)));
  // Marks put on a message elsewhere ("don't remember this", "that isn't my age") aren't lost.
  { const marked = new Map((kept.messages || []).filter((m) => m.noMemory || m.notAge).map((m) => [m.id, m])); if (marked.size && out.messages) out.messages = out.messages.map((m) => { const k = marked.get(m.id); return k && ((k.noMemory && !m.noMemory) || (k.notAge && !m.notAge)) ? { ...m, ...(k.noMemory ? { noMemory: true } : {}), ...(k.notAge && !m.notAge ? { notAge: k.notAge } : {}) } : m; }); }
  // Stored, and not on this screen yet: a copy that arrived a moment ago.
  { const seen = new Set([...(before.messages || []), ...(now.messages || [])].map((m) => m.id)), gone = isGone([...(now.removed || []), ...(kept.removed || [])]), more = (kept.messages || []).filter((m) => !seen.has(m.id) && !gone.has(m.id)); if (more.length) out.messages = [...(now.messages || []), ...more].sort((x, y) => (x.ts || 0) - (y.ts || 0)); }
  if (now.wiped || kept.wiped) { out.wiped = { ...(kept.wiped || {}) }; for (const [k, t] of Object.entries(now.wiped || {})) out.wiped[k] = Math.max(t, out.wiped[k] || 0); }
  for (const k of ['lore', 'jokes']) { const seen = new Set([...(before[k] || []), ...(now[k] || [])].map(keyOf)), more = (kept[k] || []).filter((x) => !seen.has(keyOf(x))); if (more.length) out[k] = [...(now[k] || []), ...more].sort((x, y) => (y.ts || 0) - (x.ts || 0)); }
  return Object.keys(setAt).length ? { ...out, setAt } : out;
}
const keyOf = (x) => x?.id || `${x?.ts || 0}|${x?.text || x?.line || ''}`;
// Shared moments and jokes: what either device has, newest first.
export function mergeMoments(a, b, gone, keep, max) {
  if (!a && !b) return undefined; const m = new Map(); for (const x of [...(b || []), ...(a || [])]) if (x && !gone.has(x.id) && keep(x)) m.set(keyOf(x), x);
  return [...m.values()].sort((x, y) => (y.ts || 0) - (x.ts || 0) || (keyOf(x) < keyOf(y) ? 1 : -1)).slice(0, max);
}

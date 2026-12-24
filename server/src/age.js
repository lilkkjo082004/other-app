// Age rules the server enforces itself. It keeps only the date someone turns 18,
// worked out from the birth date in their synced profile, and that date is
// locked: changing the birth date later can add protection but never remove it.
const years = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + n); return d.toISOString().slice(0, 10); };
const day = (now) => new Date(now).toISOString().slice(0, 10);

export function adultOn(dob, now = Date.now()) {
  if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const t = Date.parse(dob + 'T00:00:00Z');
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== dob || t > now || now - t > 130 * 365.25 * 86_400_000) return null;
  return years(dob, 18);
}
const status = (on, now) => ({ known: !!on, adult: !!on && on <= day(now), tooYoung: !!on && years(on, -5) > day(now) });

export async function noteAge(store, uid, dob, now = Date.now()) {
  const next = adultOn(dob, now), cur = await store.getAdultOn(uid);
  if (!next) return status(cur, now);
  // A correction between two adult dates is harmless. Anything else keeps the
  // later (stricter) date.
  const keep = cur && !(cur <= day(now) && next <= day(now)) && cur > next ? cur : next;
  if (keep !== cur) await store.setAdultOn(uid, keep);
  return status(keep, now);
}

// Unknown counts as not adult. Accounts from before this existed are worked out
// once, from their stored profile.
export async function ageOf(store, uid, now = Date.now()) {
  const on = await store.getAdultOn(uid);
  if (on) return status(on, now);
  let dob = null;
  try { dob = JSON.parse((await store.getState(uid))?.blob || 'null')?.profile?.dob; } catch (e) { /* unknown */ }
  return dob ? noteAge(store, uid, dob, now) : status(null, now);
}

// Subscription events from RevenueCat. Off until BILLING_WEBHOOK_SECRET is set.
//
// Only events on the lists below change anything; everything else is answered
// and ignored. Each event counts once, older events never undo newer ones, and
// access always has an end date.
const GRANT = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE', 'SUBSCRIPTION_EXTENDED']);
// Still paid up until the date given: cancelling, pausing or a failed card ends
// access at that date, not straight away. A refund arrives with a past date.
const KEEP_UNTIL = new Set(['CANCELLATION', 'BILLING_ISSUE', 'SUBSCRIPTION_PAUSED']);
const END = new Set(['EXPIRATION']);
const MAX_AHEAD = 400 * 86_400_000;

export async function sameSecret(a, b) {
  const d = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
  const [x, y] = [await d(a), await d(b)];
  let diff = 0; for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// Returns { status, body }.
export async function applyBillingEvent(env, ev, now = Date.now()) {
  const type = String(ev?.type || '').toUpperCase();
  const ignored = (why) => ({ status: 200, body: { ok: true, ignored: why } });
  const bad = (error) => ({ status: 400, body: { error } });
  if (!GRANT.has(type) && !KEEP_UNTIL.has(type) && !END.has(type)) return ignored('event type');
  if (ev.environment !== 'PRODUCTION' && !(ev.environment === 'SANDBOX' && env.BILLING_SANDBOX === '1')) return ignored('environment');
  const uid = ev.app_user_id, id = ev.id, ts = Number(ev.event_timestamp_ms);
  if (typeof uid !== 'string' || typeof id !== 'string' || !id || id.length > 200) return bad('id and app_user_id required');
  if (!Number.isFinite(ts) || ts <= 0 || ts > now + 10 * 60_000) return bad('event_timestamp_ms required');
  if (!(await env.store.userExists(uid))) return { status: 404, body: { error: 'unknown user' } };
  const until = Number(ev.expiration_at_ms) || 0;
  if (GRANT.has(type) && (until <= 0 || until > now + MAX_AHEAD)) return bad('expiration_at_ms required');
  const ends = END.has(type) ? Math.min(until || ts, now) : Math.max(until, type === 'BILLING_ISSUE' ? Number(ev.grace_period_expiration_at_ms) || 0 : 0);
  const done = await env.store.applyEntitlement({ id, uid, ts, tier: END.has(type) || ends <= now ? 'free' : 'plus', status: type, expires_at: Math.min(ends, now + MAX_AHEAD) });
  return done ? { status: 200, body: { ok: true } } : ignored('already handled');
}

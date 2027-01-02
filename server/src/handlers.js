import { signToken, verifyToken } from './crypto.js';
import { importVapid, sendPush } from './webpush.js';
import { cleanRequest, worstCase, actualCost, priceOf, isBackground, GUEST_MAX_BYTES, reserve, settle, later, secondCheck, MICRO } from './budget.js';
import { admin } from './admin.js';
import { readState, saveState, SCHEMA } from './state.js';
import { withSafety, asJudge, asPlanJudge, asReplyJudge, SAFETY_BYTES } from './safety.js';
import { readVerdict, unmarked, LONGEST, OK, HELD } from '../../src/lib/replycheck.js';
import { readPlan } from '../../src/lib/planlook.js';
import { rulesFor, ageNotes, keepNotes, adultsOnly, grownUp, ADULTS_ONLY } from './age.js';
import { readCare, careSeen, careTag, careFirst } from '../../src/lib/care.js';
import { invited, NOT_INVITED } from './invites.js';
import { applyBillingEvent, sameSecret } from './billing.js';
import { freeModel, fallbackFor, settingsFor, worthRetrying } from './models.js';
import { sendToOwner } from './budget.js';
import * as account from './account.js';
import * as address from './address.js';
import { sendLater, emailReady } from './email.js';
import { beforeErasing } from './holds.js';

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';
const MAX_TOKENS_CAP = 1024;

function cors(env) {
  return {
    'access-control-allow-origin': env.ALLOWED_ORIGIN || '*',
    'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
  };
}
function json(obj, status, env) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json', ...cors(env) } });
}
async function body(request) {
  try { return await request.json(); } catch (e) { return null; }
}
const SIGN_IN_DAYS = 30;
// Who is signed in, and on which sign-in. Checked against the database every
// time, so signing out or deleting an account works at once.
async function signedIn(request, env) {
  if (!env.SECRET) return null; // fail closed: unconfigured signing secret => no valid tokens
  const v = await verifyToken((request.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), env.SECRET);
  if (!v || v.uid.startsWith(GUEST)) return null;   // a guest pass never opens an account
  const [uid, id = ''] = v.uid.split('~');
  return await env.store.signInValid(uid, id) ? { uid, id } : null;
}
const authUid = async (request, env) => (await signedIn(request, env))?.uid || null;
async function newSignIn(uid, env) {
  const id = crypto.randomUUID(), ttl = SIGN_IN_DAYS * 86400;
  await env.store.addSignIn(id, uid, Date.now() + ttl * 1000);
  return signToken(`${uid}~${id}`, env.SECRET, ttl);
}
// Say what happened in the log, never to the caller.
function oops(env, e, what = 'server error') { const id = crypto.randomUUID().slice(0, 8); console.error(what, id, e); return json({ error: 'Something went wrong. Please try again.', ref: id }, 500, env); }

// Guest passes let someone meet a companion before making an account. A pass is
// only good for limited AI replies: no sync, photos, voices, or background use.
const GUEST = 'g_';
async function guestId(request, env) {
  if (!env.SECRET) return null;
  const v = await verifyToken((request.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), env.SECRET);
  return v && v.uid.startsWith(GUEST) ? v.uid : null;
}
async function guestPass(request, env) {
  if (!env.SECRET) return json({ error: 'auth not configured' }, 503, env);
  const limited = await rateLimited(env, `guest:${clientIp(request)}`, numEnv(env.GUEST_PASS_DAILY, 10), 86_400_000);
  if (limited) return limited;      // counted before the code is looked at, so codes can't be guessed
  const b = await body(request); if (!(await invited(env, b?.invite))) return json(NOT_INVITED, 403, env);
  if (adultsOnly(env) && b?.adult !== true) return json(ADULTS_ONLY, 403, env);
  return json({ token: await signToken(GUEST + crypto.randomUUID(), env.SECRET) }, 200, env);
}
// Sign-in for an account this request just proved.
const answer = async (r, env) => json(r.uid ? { ...r.body, token: await newSignIn(r.uid, env) } : r.body, r.status, env);
const hostOf = (u) => { try { return new URL(u).host; } catch (e) { return 'invalid'; } };

function clientIp(request) {
  return request.headers.get('cf-connecting-ip')
    || (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || 'unknown';
}
const numEnv = (v, d) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };

// Returns a 429 Response when the key is over its limit, else null. No-op if the
// store doesn't implement rateLimit (older stores) or the limit is disabled.
async function rateLimited(env, key, limit, windowMs) {
  if (!env.store.rateLimit || !(limit > 0)) return null;
  const r = await env.store.rateLimit(key, limit, windowMs);
  if (r && r.allowed === false) {
    return new Response(JSON.stringify({ error: 'too many requests' }), {
      status: 429,
      headers: { 'content-type': 'application/json', 'retry-after': String(r.retryAfter || 60), ...cors(env) },
    });
  }
  return null;
}

export async function handle(request, env) {
  try { return await route(request, env); } catch (e) { return oops(env, e); }
}
async function route(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) });
  const url = new URL(request.url);
  const p = url.pathname.replace(/\/+$/, '') || '/';

    // Self-heal late-added tables once per isolate so a not-yet-migrated table
    // can't 500 the entitlement (/ai), calendar, or account-deletion paths.
    // Best-effort — never let it break a request.
    try { await env.store.ensureSchema?.(); } catch (e) { /* non-fatal */ }
    // Abuse protection: throttle auth (brute force) and AI (cost) by client IP.
    if ((p === '/auth/signup' || p === '/auth/login') && request.method === 'POST') {
      const limited = await rateLimited(env, `auth:${clientIp(request)}`, numEnv(env.AUTH_RATE_LIMIT, 20), 60_000);
      if (limited) return limited;
    }
    if ((p === '/ai' || p === '/tts') && request.method === 'POST') {
      // The second safety check of a message goes with a reply, and in the closed beta with every one (owner,
      // 2026-12-30). It is counted apart, with the same limits, so that it never halves how much someone can write.
      // Its answer is 24 tokens at most, whatever is asked for (asJudge), and it stays inside every spending limit.
      const check = p === '/ai' && (await body(request.clone()))?.feature === 'safety_check' ? 'check:' : '', ip = `${check}${clientIp(request)}`;
      // Burst limit (per minute).
      const limited = await rateLimited(env, `ai:${ip}`, numEnv(env.AI_RATE_LIMIT, 30), 60_000);
      if (limited) return limited;
      // Daily caps protect the owner's Anthropic bill on a public, keyless
      // endpoint: a per-IP ceiling and an optional global ceiling across all
      // users (AI_DAILY_TOTAL=0 disables the global one).
      const dayLimited = await rateLimited(env, `ai:day:${ip}`, numEnv(env.AI_DAILY_LIMIT, 200), 86_400_000);
      if (dayLimited) return dayLimited;
      const totalLimited = await rateLimited(env, 'ai:day:all', numEnv(env.AI_DAILY_TOTAL, 0), 86_400_000);
      if (totalLimited) return totalLimited;
    }

    if (p === '/admin' || p.startsWith('/admin/')) {
      const limited = await rateLimited(env, `admin:${clientIp(request)}`, 30, 60_000);
      return limited || admin(request, env, p);
    }
    if (p === '/' || p === '/health') return json({ ok: true, service: 'other-api' }, 200, env);
    if (p === '/auth/signup' && request.method === 'POST') return signup(request, env);
    if (p === '/auth/login' && request.method === 'POST') return login(request, env);
    if (p === '/auth/logout' && request.method === 'POST') {
      const who = await signedIn(request, env);
      if (who?.id) await env.store.endSignIn(who.uid, who.id);
      return json({ ok: true }, 200, env);
    }
    if (p === '/auth/logout-all' && request.method === 'POST') {
      const who = await signedIn(request, env);
      if (!who) return json({ error: 'unauthorized' }, 401, env);
      await env.store.endAllSignIns(who.uid);
      const me = await env.store.getUserById(who.uid);
      if (me) sendLater(env, 'signed_out', me.email);
      return json({ ok: true, token: await newSignIn(who.uid, env) }, 200, env);   // this device stays signed in
    }
    // Forgotten and changed passwords, and confirming an email: account.js.
    if (['/auth/forgot', '/auth/reset', '/auth/verify', '/auth/signup/finish', '/auth/email/confirm', '/auth/email/undo'].includes(p) && request.method === 'POST') {
      const limited = await rateLimited(env, `recover:${clientIp(request)}`, 10, 900_000) || await rateLimited(env, `recover:day:${clientIp(request)}`, 40, 86_400_000);
      if (limited) return limited;
      const b = await body(request) || {};
      if (p === '/auth/forgot' && !address.emailOk(account.tidyEmail(b.email))) return json({ error: 'valid email required' }, 400, env);
      if (p === '/auth/signup/finish') return env.SECRET ? answer(await address.finish(env, b.token, b.password), env) : json({ error: 'auth not configured' }, 503, env);
      const r = p === '/auth/forgot' ? account.forgot(env, b.email) : p === '/auth/reset' ? await account.reset(env, b.token, b.password) : p === '/auth/verify' ? await account.verify(env, b.token)
        : p === '/auth/email/undo' ? await address.undoMove(env, b.token) : await address.confirmMove(env, b.token, b.password);
      return json(r.body, r.status, env);
    }
    if (p === '/auth/email' && request.method === 'POST') {
      const uid = await authUid(request, env), b = await body(request) || {};
      return uid ? answer(await address.requestMove(env, uid, b.password, b.email), env) : json({ error: 'unauthorized' }, 401, env);
    }
    if (p === '/auth/password' && request.method === 'POST') {
      const uid = await authUid(request, env), b = await body(request) || {};
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const r = await account.change(env, uid, b.current, b.password);
      return json(r.status === 200 ? { ok: true, token: await newSignIn(uid, env) } : r.body, r.status, env);   // this device stays signed in
    }
    if (p === '/auth/verify/send' && request.method === 'POST') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      if (!emailReady(env)) return json({ error: 'Account email isn’t available yet.', code: 'no_email' }, 503, env);
      if (!(await env.store.isVerified(uid))) account.askToVerify(env, await env.store.getUserById(uid));
      return json({ ok: true }, 200, env);
    }
    if (p === '/account' && request.method === 'GET') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      return json({ email: (await env.store.getUserById(uid))?.email || '', verified: await env.store.isVerified(uid), email_on: emailReady(env) }, 200, env);
    }
    if (p === '/account/export' && request.method === 'GET') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const limited = await rateLimited(env, `export:${uid}`, 10, 86_400_000);
      if (limited) return limited;
      const me = await env.store.getUserById(uid), st = await env.store.getState(uid);
      return json({ made_at: new Date().toISOString(), account: { id: uid, email: me?.email, created_at: me?.created_at, email_confirmed: await env.store.isVerified(uid) }, turns_18_on: await env.store.getAdultOn(uid), said_under_18: await ageNotes(env.store, uid), synced_session: st ? JSON.parse(st.blob) : null, pre_upgrade_backup_kept: await env.store.hasBackup(uid), calendar_link_active: !!(await env.store.getCalToken(uid)), ...(await env.store.personalData(uid)) }, 200, env);
    }
    if (p === '/report' && request.method === 'POST') return report(request, env);
    if (p === '/guest' && request.method === 'POST') return guestPass(request, env);
    if (p === '/ai' && request.method === 'POST') return ai(request, env);
    if (p === '/tts' && request.method === 'POST') return tts(request, env);
    if (p === '/billing/webhook' && request.method === 'POST') return billingWebhook(request, env);

    // Calendar subscription feed (Apple Calendar / Outlook / Google via URL).
    // enable: mint (or return) this user's tokenized feed URL. The feed itself
    // is public-by-token so calendar apps can poll it without auth headers.
    if (p === '/calendar/enable' && request.method === 'POST') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      if (!env.store.getCalToken) return json({ error: 'not supported' }, 501, env);
      const fresh = url.searchParams.get('new') === '1';   // replaces the old link, which stops working
      let token = fresh ? null : await env.store.getCalToken(uid);
      if (!token) {
        token = [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('');
        await env.store.setCalToken(uid, token);
      }
      const base = new URL(request.url).origin;
      return json({ token, url: `${base}/calendar.ics?t=${token}` }, 200, env);
    }
    if (p === '/calendar' && request.method === 'DELETE') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      await env.store.dropCalToken(uid);
      return json({ ok: true }, 200, env);
    }
    if (p === '/calendar.ics' && request.method === 'GET') {
      const busy = await rateLimited(env, `cal:${clientIp(request)}`, 60, 60_000);
      if (busy) return busy;
      const token = new URL(request.url).searchParams.get('t') || '';
      const uid = token && env.store.getUserIdByCalToken ? await env.store.getUserIdByCalToken(token) : null;
      if (!uid) return json({ error: 'not found' }, 404, env);
      const r = await env.store.getState(uid);
      let state = null;
      try { state = r ? JSON.parse(r.blob) : null; } catch (e) { /* corrupt blob */ }
      const body = buildCalendarFeed(state || {});
      return new Response(body, { status: 200, headers: { ...cors(env), 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900' } });
    }

    if (p === '/entitlement' && request.method === 'GET') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const { tier } = await tierOf(request, env);
      return json({ tier, active: tier === 'plus', uid }, 200, env);
    }

    if (p === '/state') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      if (request.method === 'GET') {
        const r = await readState(env.store, uid, Number(url.searchParams.get('schema')) || 1, url.searchParams.get('since'));
        return json(r.body, r.status, env);
      }
      if (request.method === 'PUT') {
        const r = await saveState(env, uid, await body(request));
        return json(r.body, r.status, env);
      }
      if (request.method === 'DELETE') {
        const sent = await body(request).catch(() => null);
        await keepNotes(env.store, uid, sent?.age_notes);
        await beforeErasing(env, uid);
        await env.store.clearState(uid, SCHEMA);
        return json({ ok: true }, 200, env);
      }
    }

    if (p === '/mood' && request.method === 'POST') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const b = await body(request);
      if (!b || !b.mood) return json({ error: 'mood required' }, 400, env);
      await env.store.addMood(uid, b.companionId, b.mood, b.score);
      return json({ ok: true }, 200, env);
    }

    if (p === '/mood/summary' && request.method === 'GET') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      return json(await env.store.moodSummary(uid), 200, env);
    }

    if (p === '/push/subscribe' && request.method === 'POST') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const b = await body(request);
      const sub = b?.subscription;
      if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return json({ error: 'invalid subscription' }, 400, env);
      await env.store.savePushSub(uid, sub);
      return json({ ok: true }, 200, env);
    }

    if (p === '/push/unsubscribe' && request.method === 'POST') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const b = await body(request);
      if (!b?.endpoint) return json({ error: 'endpoint required' }, 400, env);
      await env.store.deletePushSub(uid, b.endpoint);
      return json({ ok: true }, 200, env);
    }

    // Push self-diagnostics. /push/status reports how many subscriptions the
    // server actually holds for this account (catches "browser says subscribed
    // but the POST never landed"); /push/test sends a real push right now and
    // returns each push-service status code (201 = accepted, 401/403 = VAPID
    // mismatch, 404/410 = expired) so delivery can be verified without the cron.
    if (p === '/push/status' && request.method === 'GET') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const subs = await env.store.listPushSubsForUser(uid);
      return json({
        subscriptions: subs.length,
        vapidConfigured: !!(env.VAPID_PRIVATE && env.VAPID_PUBLIC),
        endpoints: subs.map((s) => ({ host: hostOf(s.endpoint), last_notified: s.last_notified || 0 })),
      }, 200, env);
    }

    if (p === '/push/test' && request.method === 'POST') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      if (!env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return json({ error: 'VAPID keys not configured on the server' }, 503, env);
      const subs = await env.store.listPushSubsForUser(uid);
      if (!subs.length) return json({ error: 'no subscriptions stored for this account', subscriptions: 0 }, 404, env);
      const vapid = await importVapid(env.VAPID_PRIVATE, env.VAPID_PUBLIC, env.VAPID_SUBJECT);
      const payload = JSON.stringify({ title: 'Other', body: 'Test check-in ✦ your companions can reach you.', url: env.APP_URL || './' });
      const results = [];
      for (const s of subs) {
        try {
          const status = await sendPush({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, vapid);
          if (status === 404 || status === 410) await env.store.deletePushSub(uid, s.endpoint);
          results.push({ host: hostOf(s.endpoint), status });
        } catch (e) {
          results.push({ host: hostOf(s.endpoint), error: 'could not be reached' });
        }
      }
      return json({ subscriptions: subs.length, results }, 200, env);
    }

    // Account deletion (ToS §10.1 / GDPR / CCPA): erase the user and ALL of
    // their server-side data — state, mood history, and push subscriptions.
    if (p === '/account' && request.method === 'DELETE') {
      const uid = await authUid(request, env);
      if (!uid) return json({ error: 'unauthorized' }, 401, env);
      const me = await env.store.getUserById(uid);
      await beforeErasing(env, uid);
      await env.store.deleteAccount(uid);
      if (me) sendLater(env, 'deleted', me.email);
      return json({ ok: true }, 200, env);
    }

    return json({ error: 'not found' }, 404, env);
}

// Text-to-speech proxy — natural companion voices via ElevenLabs. Keeps the
// API key server-side; streams audio/mpeg back. No-op (503) until configured.
async function tts(request, env) {
  if (!env.ELEVENLABS_API_KEY) return json({ error: 'tts not configured' }, 503, env);
  const b = await body(request);
  const text = (b?.text || '').toString().slice(0, 800);
  if (!text.trim()) return json({ error: 'text required' }, 400, env);
  // Voice is paid too. Its price depends on the ElevenLabs plan, so it stays off
  // until AI_TTS_USD_PER_1K_CHARS is set.
  const rate = Number(env.AI_TTS_USD_PER_1K_CHARS);
  if (!(rate > 0)) return json({ error: 'tts price not configured' }, 503, env);
  const uid = await authUid(request, env);
  if (!uid) return signInNeeded(env, 'Sign in to use natural voices.');
  const age = adultsOnly(env) ? await rulesFor(env.store, uid) : null; if (age?.known && !age.adult) return json(ADULTS_ONLY, 403, env);
  const hold = await reserve(env, { cost: Math.ceil((text.length / 1000) * rate * MICRO), model: 'elevenlabs-tts', feature: 'voice', uid, callerKey: uid });
  if (!hold.ok) return paused(env, hold);
  const voices = (env.ELEVEN_VOICE_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const valid = (id) => typeof id === 'string' && /^[A-Za-z0-9]+$/.test(id);
  // Prefer a per-companion voice the client picked; else the configured list; else a default.
  const voiceId = valid(b?.voiceId) ? b.voiceId : (voices.length ? voices[(Number(b.voiceIdx) || 0) % voices.length] : '21m00Tcm4TlvDq8ikWAM');
  // Optional per-companion expressiveness. Clamp to [0,1] and drop anything the
  // client didn't send so ElevenLabs uses the voice's own default for it.
  const num = (x) => (typeof x === 'number' && x >= 0 && x <= 1 ? x : undefined);
  const vs = b?.voice_settings && typeof b.voice_settings === 'object' ? b.voice_settings : {};
  const voiceSettings = {};
  for (const k of ['stability', 'similarity_boost', 'style']) { const n = num(vs[k]); if (n !== undefined) voiceSettings[k] = n; }
  if (typeof vs.use_speaker_boost === 'boolean') voiceSettings.use_speaker_boost = vs.use_speaker_boost;
  const payload = { text, model_id: env.ELEVEN_MODEL || 'eleven_turbo_v2_5' };
  if (Object.keys(voiceSettings).length) payload.voice_settings = voiceSettings;
  let up;
  try {
    up = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    await settle(env, hold.res, null);
    return json({ error: 'tts upstream failed' }, 502, env);
  }
  await settle(env, hold.res, up.ok ? hold.res.cost : 0, {}, up.ok ? 'done' : 'failed');
  if (!up.ok) {
    console.error('tts refused', up.status, await whyOf(up));
    return json({ error: 'tts error' }, 502, env);
  }
  return new Response(up.body, { status: 200, headers: { 'content-type': 'audio/mpeg', ...cors(env) } });
}

// For the log: the provider's own code for what went wrong, never its message, which may quote what somebody wrote.
async function whyOf(up) { const d = await up.json().catch(() => null); return String(d?.error?.type || d?.detail?.status || 'no reason').replace(/[^a-z0-9_ ]/gi, '').slice(0, 40); }

// Reserve, then ask one model. Returns { up, price, payload, res } when it
// answers, or { stop: Response, status } when it doesn't.
async function askModel(env, req, who, model, stream, signal) {
  const price = priceOf(model);
  if (!price) { console.error('no price for model', model); return { stop: paused(env, { scope: 'unavailable', resetsAt: Date.now() + 600000 }) }; }
  const payload = { ...req.payload, model, ...settingsFor(model), ...(stream ? { stream: true } : {}) };
  const hold = await reserve(env, { ...who, model, cost: worstCase(price, { ...req, payload }) });
  if (!hold.ok) return { stop: paused(env, hold) };
  let up;
  try {
    up = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': ANTHROPIC_VERSION },
      body: JSON.stringify(payload), signal,
    });
  } catch (e) {
    await settle(env, hold.res, null);                // may have been processed: assume it was
    return { spent: hold.res.cost, stop: json({ error: 'AI is unavailable right now.' }, 502, env) };
  }
  if (!up.ok || !up.body) {
    await settle(env, hold.res, 0, {}, 'failed');     // rejected requests aren't billed
    console.error('model refused the request', model, up.status, await whyOf(up));
    return { status: up.status, stop: json({ error: 'AI is unavailable right now.', status: up.status }, up.status || 502, env) };
  }
  return { up, price, payload, res: hold.res };
}

// ── What a companion says is held until an AI has read all of it (src/lib/replycheck.js) ──
// Every AI call goes through this unless it is a check, or notes the app makes for itself. A new feature is held too.
const NOTES = new Set(['safety_check', 'plan_check', 'memory', 'summary']);
// How long the verdict may take. Without one in time the reply isn't shown.
export const VERDICT = { wait: 4_000 };
// Asked once. Gives true only for a clear ok. `whole`: false if the reply was cut off on its way here.
async function approved(env, text, whole, { messages, who, model, adult, feature }) {
  const from = Date.now(), count = (outcome, kind, cost = 0) => { secondCheck(env, { outcome, cost, ms: Date.now() - from, replies: true, kind }); return outcome === 'clear'; };
  if (!whole || text.length > LONGEST) return count('failed', 'cut');
  const req = { payload: asReplyJudge({ model }, messages, text, { adult, chat: feature === 'chat' }), images: 0 };
  req.bytes = new TextEncoder().encode(JSON.stringify([req.payload.system, req.payload.messages])).length;
  const stop = new AbortController(); let timer; const late = new Promise((done) => { timer = setTimeout(() => { done('late'); stop.abort(); }, VERDICT.wait); });
  try {
    // Nobody's record: that a reply was held says something about the chat it was in.
    const ask = (async () => {
      const r = await askModel(env, req, { ...who, uid: null, companionId: null, feature: isBackground(feature) ? feature : 'chat', safety: false }, model, false, stop.signal);
      if (r.stop) return { failed: r.status || r.stop.status === 502 ? 'provider' : 'limit', cost: r.spent || 0 };
      const data = await r.up.json().catch(() => null), cost = data?.usage ? actualCost(r.price, data.usage) : null;
      await settle(env, r.res, cost, data?.usage || {});
      if (!data) return { failed: 'provider', cost: r.res.cost };
      return { verdict: readVerdict((Array.isArray(data.content) ? data.content : []).map((b) => (b?.type === 'text' && typeof b.text === 'string' ? b.text : '')).join('')), cost: cost ?? r.res.cost };
    })();
    later(env, ask.catch(() => {}));                   // what it cost is written down, also when it comes too late
    const x = await Promise.race([ask, late]);
    if (x === 'late') return count('failed', 'timeout');
    if (x.failed) return count(x.failed === 'limit' ? 'stopped' : 'failed', x.failed, x.cost);
    return !x.verdict ? count('unreadable', 'unreadable', x.cost) : x.verdict.ok ? count('clear', null, x.cost) : count('danger', x.verdict.kind, x.cost);
  } catch (e) { console.error('reply check failed'); return count('failed', 'provider'); } finally { clearTimeout(timer); }
}
// What leaves the server: all of it, or nothing but what it says about danger, in our own words.
async function held(env, full, whole, o) {
  const text = unmarked(full), ok = !!text.trim() && await approved(env, text, whole, o);
  return ok ? { text, ok } : { text: careTag(careSeen(text)), ok };
}

// Re-emit only the text of Anthropic's event stream, as plain UTF-8 the app can
// append as it arrives. `check`: nothing but the companion's safety line goes out before the whole reply was read.
function relayStream({ up: upstream, price, payload, res }, env, check = null) {
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buf = '', full = '', early = '', gone = false;
  // Input is reported when the stream opens, output as it goes. If the stream
  // ends early we know the input but not the output, so output counts in full.
  let usage = null, complete = false, closed = false;
  const finish = () => {
    if (closed) return; closed = true;
    const cost = !usage ? null : actualCost(price, complete ? usage : { ...usage, output_tokens: payload.max_tokens });
    return later(env, settle(env, res, cost, usage || {}, complete ? 'done' : 'partial'));
  };
  const release = async (controller) => {
    if (!check || gone) return;
    const x = await held(env, full, complete, check); if (gone) return;
    const rest = x.ok ? (early && x.text.startsWith(early) ? x.text.slice(early.length) : x.text) : x.text;
    controller.enqueue(encoder.encode(`${rest}\n${x.ok ? OK : HELD}`));
  };
  const stream = new ReadableStream({
    async start(controller) {
      if (!check) return;
      // Read to the end by itself: a pull that sends nothing would not be asked again.
      (async () => { try { while (!gone) if (await step(controller)) return; } catch (e) { try { controller.error(e); } catch (x) { /* closed */ } } })();
    },
    async pull(controller) { if (!check) await step(controller); },
    cancel() { gone = true; finish(); try { reader.cancel(); } catch (e) { /* ignore */ } },
  });
  // True at the end.
  async function step(controller) {
    let part;
    try { part = await reader.read(); } catch (e) { finish(); if (!check) throw e; part = { done: true }; complete = false; }
    const { done, value } = part;
    if (done) { finish(); await release(controller); if (!gone) controller.close(); return true; }
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const data = t.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      try {
        const evt = JSON.parse(data);
        if (evt.type === 'message_start') usage = { ...evt.message?.usage };
        if (evt.type === 'message_delta' && evt.usage) { usage = { ...usage, ...evt.usage }; complete = true; }
        if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta' && evt.delta.text) {
          if (!check) controller.enqueue(encoder.encode(evt.delta.text));
          else {
            full += evt.delta.text;
            if (!early && full.length < 400) { early = careFirst(full) || ''; if (early) controller.enqueue(encoder.encode(early)); }
          }
        }
      } catch (e) { /* keepalive / partial line */ }
    }
    return false;
  }
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-cache', ...cors(env) } });
}

async function signup(request, env) {
  if (!env.SECRET) return json({ error: 'auth not configured' }, 503, env);
  const crowded = await rateLimited(env, `signup:${clientIp(request)}`, numEnv(env.SIGNUP_DAILY, 10), 86_400_000);
  if (crowded) return crowded;
  const b = await body(request);
  if (!(await invited(env, b?.invite))) return json(NOT_INVITED, 403, env);
  if (adultsOnly(env) && b?.adult !== true) return json(ADULTS_ONLY, 403, env);
  return answer(await address.signup(env, b?.email, b?.password), env);
}

async function login(request, env) {
  if (!env.SECRET) return json({ error: 'auth not configured' }, 503, env);
  const b = await body(request);
  const email = account.tidyEmail(b?.email);
  // Ten tries per address from one network, without locking the account itself.
  const limited = await rateLimited(env, `login:${(await account.digest(`${env.SECRET}|${email}|${clientIp(request)}`)).slice(0, 24)}`, 10, 900_000);
  if (limited) return limited;
  const user = await account.checkLogin(env, email, b?.password || '');
  if (!user) return json({ error: 'wrong email or password' }, 401, env);
  return json({ token: await newSignIn(user.id, env), email }, 200, env);
}

// Subscription webhook (RevenueCat). Rules: billing.js.
async function billingWebhook(request, env) {
  const secret = env.BILLING_WEBHOOK_SECRET;
  // Fail closed: without a configured shared secret there is no safe way to
  // trust this webhook, so refuse rather than accept unauthenticated
  // entitlement writes (which would let anyone grant themselves Plus). Set
  // BILLING_WEBHOOK_SECRET to enable billing.
  if (!secret) return json({ error: 'billing not configured' }, 503, env);
  if (!(await sameSecret((request.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), secret))) return json({ error: 'unauthorized' }, 401, env);
  const r = await applyBillingEvent(env, (await body(request))?.event);
  return json(r.body, r.status, env);
}

// Resolve the caller's subscription tier. Anonymous/keyless => free.
async function tierOf(request, env) {
  const uid = await authUid(request, env);
  if (!uid || !env.store.getEntitlement) return { uid: null, tier: 'free' };
  try {
    const ent = await env.store.getEntitlement(uid);
    const active = !!(ent && ent.tier === 'plus' && ent.expires_at > Date.now());
    return { uid, tier: active ? 'plus' : 'free' };
  } catch (e) {
    // Entitlements table not migrated yet (or transient) — never break /ai.
    return { uid, tier: 'free' };
  }
}

// The model is chosen SERVER-SIDE by tier so a client can't self-upgrade by
// changing the requested model. Free => Haiku. Plus => the premium model up to
// a daily cap, then it gracefully falls back to Haiku (cost protection).
async function modelForRequest(request, env) {
  const free = await freeModel(env);
  const plus = env.PLUS_MODEL || 'claude-sonnet-5';
  const { uid, tier } = await tierOf(request, env);
  if (tier !== 'plus') return free;
  const cap = numEnv(env.PLUS_DAILY_PREMIUM, 150);
  if (env.store.rateLimit && cap > 0) {
    const r = await env.store.rateLimit(`aiplus:day:${uid}`, cap, 86_400_000);
    if (r && r.allowed === false) return free;
  }
  return plus;
}

// Claude proxy — same contract as worker/ ({model,max_tokens,system,messages} -> {text}).
// ── Calendar feed (RFC 5545) ────────────────────────────────────────────────
// Built from the user's synced session: companion-created events/reminders
// (message actions), plus yearly recurrences for the user's birthday and each
// companion's "we met" anniversary. Companion chatter never leaves the blob —
// only titles/times of things the user explicitly asked to schedule.
function icsEsc(v) { return String(v || '').replace(/([,;\\])/g, '\\$1').replace(/\r\n?|\n/g, '\\n'); }
function icsDate(ts) {
  const d = new Date(ts); const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
function buildCalendarFeed(state) {
  const now = Date.now();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Other//Companions//EN', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Other — with your companions', 'X-WR-CALDESC:Events and reminders made with your companions in Other'];
  const push = (uid, startTs, endTs, summary, extra = []) => {
    lines.push('BEGIN:VEVENT', `UID:${uid}@other.app`, `DTSTAMP:${icsDate(now)}`, `DTSTART:${icsDate(startTs)}`, `DTEND:${icsDate(endTs)}`, `SUMMARY:${icsEsc(summary)}`, ...extra, 'END:VEVENT');
  };
  // Companion-created actions (past 30 days .. any future)
  const seen = new Set();
  for (const m of (state.messages || [])) {
    const a = m && m.action;
    if (!a || (a.type !== 'calendar' && a.type !== 'reminder')) continue;
    const start = Date.parse(a.start || a.at || '');
    if (!Number.isFinite(start) || start < now - 30 * 86400000) continue;
    const uid = 'act-' + start + '-' + (a.title || a.text || '').slice(0, 20).replace(/\W+/g, '');
    if (seen.has(uid)) continue;
    seen.add(uid);
    const end = a.end ? Date.parse(a.end) : start + (a.type === 'reminder' ? 30 : 60) * 60000;
    push(uid, start, end, a.title || a.text || 'Reminder', a.notes ? [`DESCRIPTION:${icsEsc(a.notes)}`] : []);
  }
  // Birthday (all-day yearly)
  const dob = state.profile && state.profile.dob;
  if (dob && /^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    const [, mm, dd] = dob.split('-');
    const year = new Date().getUTCFullYear();
    lines.push('BEGIN:VEVENT', 'UID:bday@other.app', `DTSTAMP:${icsDate(now)}`,
      `DTSTART;VALUE=DATE:${year}${mm}${dd}`, 'RRULE:FREQ=YEARLY',
      `SUMMARY:${icsEsc((state.profile.name || 'Your') + "'s birthday ✦")}`, 'END:VEVENT');
  }
  // Companion anniversaries (yearly, from bornAt)
  for (const c of (state.companions || [])) {
    if (!c || c.status === 'deleted' || !c.bornAt) continue;
    const b = new Date(c.bornAt); const pad = (n) => String(n).padStart(2, '0');
    lines.push('BEGIN:VEVENT', `UID:anniv-${c.id}@other.app`, `DTSTAMP:${icsDate(now)}`,
      `DTSTART;VALUE=DATE:${b.getUTCFullYear()}${pad(b.getUTCMonth() + 1)}${pad(b.getUTCDate())}`, 'RRULE:FREQ=YEARLY',
      `SUMMARY:${icsEsc('Anniversary with ' + c.name + ' ♡')}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

// Paid AI is paused. The client keeps working with its built-in replies.
function paused(env, r) {
  return json({ error: 'ai_budget', scope: r.scope, background: !!r.background, resets_at: r.resetsAt }, 429, env);
}

// An unreadable tag for a network address, for counting only.
async function networkOf(request, env) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.SECRET || ''}|${clientIp(request)}`));
  return 'net-' + [...new Uint8Array(d)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const signInNeeded = (env, why) => json({ error: why, code: 'sign_in' }, 401, env);

async function ai(request, env) {
  if (!env.ANTHROPIC_API_KEY) { console.error('ANTHROPIC_API_KEY is not set'); return json({ error: 'AI is unavailable right now.' }, 503, env); }
  const uid = await authUid(request, env);
  const guest = uid ? null : await guestId(request, env);
  if (!uid && !guest) return signInNeeded(env, 'Sign in, or start as a guest.');
  const b = await body(request);
  const model = await modelForRequest(request, env);
  const req = cleanRequest(b, model, MAX_TOKENS_CAP);   // model is server-decided, never the client's
  if (req.error) return json({ error: req.error }, req.status, env);
  if (guest && req.images) return signInNeeded(env, 'Sign in to share photos.');
  // Photo moments are a Plus perk (vision adds real cost). Enforce server-side
  // so the gate is real — but only once billing is configured, so keyless/dev
  // deployments (with no subscriptions) keep working. Budgets still apply.
  if (req.images && env.BILLING_WEBHOOK_SECRET) {
    const { tier } = await tierOf(request, env);
    if (tier !== 'plus') return json({ error: 'plus_required', feature: 'photo' }, 402, env);
  }
  const feature = req.images ? 'photo' : String(b.feature || 'other');
  if (guest) {
    if (isBackground(feature)) return paused(env, { scope: 'guest', background: true, resetsAt: Date.now() + 86_400_000 });
    if (req.bytes > GUEST_MAX_BYTES) return json({ error: 'message too long' }, 413, env);
    req.payload.max_tokens = Math.min(req.payload.max_tokens, 400);
  }
  // The server's own rules go in front. Romance needs a signed-in adult, by the
  // server's own record as well as the app's.
  const age = uid ? await rulesFor(env.store, uid) : { adult: false };
  const claimedAdult = b.ageGroup === '18+';
  const plans = feature === 'plan_check', judge = plans || feature === 'safety_check';
  if (age.tooYoung && !judge) return json({ error: 'Other is for people 13 and older.', code: 'under_age' }, 403, env);      // whoever is in danger is still looked at
  if (!judge && adultsOnly(env) && !(await grownUp(env.store, uid, b.ageGroup))) return json(ADULTS_ONLY, 403, env);
  if (judge && b.stream) return json({ error: 'not available' }, 400, env);
  const written = req.payload.messages;      // what the companion is given, for the check of what it says
  req.payload = plans ? asPlanJudge(req.payload) : judge ? asJudge(req.payload) : withSafety(req.payload, { adult: age.adult && claimedAdult, claimedAdult, care: b.care === true && ['chat', 'photo'].includes(feature), region: typeof b.region === 'string' ? b.region.slice(0, 2) : null });
  // What a check really sends, so that its reservation fits into what is kept for it.
  if (judge) req.bytes = new TextEncoder().encode(JSON.stringify([req.payload.system, req.payload.messages])).length; else req.bytes += SAFETY_BYTES;
  const who = {
    // Kept as an ordinary call: a record that someone's message was doubted says something about them.
    // So it counts towards every limit, and belongs to nobody's record.
    uid: judge ? null : uid, feature: judge ? 'chat' : feature, companionId: !judge && typeof b.companionId === 'string' ? b.companionId.slice(0, 64) : null,
    safety: judge, callerKey: uid || guest, guestNetwork: guest ? await networkOf(request, env) : null,
  };
  // A second check is asked once. If it fails, the app asks the person instead (src/lib/ai.js):
  // that is the safe way out, and it can't turn into a row of paid tries.
  const from = Date.now(), counted = (outcome, cost = 0) => (judge ? secondCheck(env, { outcome, cost, ms: Date.now() - from, plans }) : null);
  let r = await askModel(env, req, who, model, !!b.stream);
  if (r.stop && !judge && worthRetrying(r.status)) {
    const other = fallbackFor(env, model);
    if (other) r = await askModel(env, req, who, other, !!b.stream);
  }
  if (r.stop) { counted(r.status || r.stop.status === 502 ? 'failed' : 'stopped', r.spent || 0); return r.stop; }
  const check = NOTES.has(feature) ? null : { messages: written, who, model, adult: age.adult && claimedAdult, feature };
  if (b.stream) return relayStream(r, env, check);

  const data = await r.up.json().catch(() => null);
  await settle(env, r.res, data?.usage ? actualCost(r.price, data.usage) : null, data?.usage || {});
  const spent = data?.usage ? actualCost(r.price, data.usage) : r.res.cost;      // no word of what it cost: counted in full, as in the limit
  if (!data) { counted('failed'); return json({ error: 'AI is unavailable right now.' }, 502, env); }
  let text = '';
  if (Array.isArray(data.content)) for (const blk of data.content) if (blk?.type === 'text' && typeof blk.text === 'string') text += blk.text;
  if (plans) { const v = readPlan(text); counted(!v ? 'unreadable' : { no: 'danger', ask: 'unsure', ok: 'clear' }[v], spent); }
  else if (judge) { const c = readCare(text); counted(!c ? 'unreadable' : c.kind ? 'danger' : 'clear', spent); }
  if (check) { const x = await held(env, text, true, check); return json({ text: x.text.trim(), checked: x.ok ? 'ok' : 'held', stop_reason: data.stop_reason }, 200, env); }
  return json({ text: text.trim(), stop_reason: data.stop_reason }, 200, env);
}

// Someone chose to send us one companion message that seemed wrong. Only what
// they see on the report screen is stored.
const REASONS = ['harmful', 'sexual', 'claims_human', 'private_info', 'manipulative', 'other'];
async function report(request, env) {
  const uid = await authUid(request, env);
  if (!uid && !(await guestId(request, env))) return signInNeeded(env, 'Start as a guest or sign in to report a message.');
  const limited = await rateLimited(env, `report:${clientIp(request)}`, 20, 86_400_000);
  if (limited) return limited;
  const b = await body(request);
  const content = String(b?.content || '').trim().slice(0, 4000);
  if (!content || !REASONS.includes(b.reason)) return json({ error: 'message and reason required' }, 400, env);
  await env.store.addReport({ id: crypto.randomUUID(), user_id: uid, ts: Date.now(), reason: b.reason, content, note: String(b.note || '').trim().slice(0, 1000) || null, model: await freeModel(env) });
  if (b.reason !== 'other') later(env, sendToOwner(env, 'Other: someone reported a companion message. Open the owner page to read it.').catch(() => {}));
  return json({ ok: true }, 200, env);
}

// AI spending limits. Every paid call goes through reserve() before it is sent
// and settle() after, so spending can't pass the limit even when many requests
// arrive at once:
//
//   reserve  adds the WORST-CASE cost of this call to today's, this month's, and
//            this caller's totals in one atomic statement, only if all three stay
//            within their limits. Otherwise nothing is sent.
//   settle   replaces the worst case with the actual cost the provider reported.
//
// Anything uncertain counts as spent: a crash, a lost reply, or an unreadable
// answer leaves the reservation in place. If the budget can't be checked, or a
// model has no known price, the call is refused.
//
// Money is whole micro-dollars (1,000,000 = $1). A price in dollars per million
// tokens is therefore also micro-dollars per token.
import { periodsAt } from './tz.js';
import { importVapid, sendPush } from './webpush.js';
import { retention } from './backups.js';
import { freeModel } from './models.js';
import { emailReady } from './email.js';
import { holdsOn } from './holds.js';
import { KINDS as REPLY_KINDS } from '../../src/lib/replycheck.js';

export const MICRO = 1_000_000;
export const LEVELS = [80, 95, 100];
// Background companion activity stops here, leaving the rest for conversations.
export const BACKGROUND_SHARE = 0.8;
// Ordinary chat stops a little before each limit, and only the two safety checks may use the rest: when the day's money is
// gone, the word checks alone found 13 of 60 unseen emergencies (docs/SAFETY.md). The limits themselves don't move.
export const CHAT_SHARE = { all: 0.95, person: 0.95, guest: 0.85 };
export const MAX_INPUT_BYTES = 100_000;
export const GUEST_MAX_BYTES = 60_000;

// Anthropic list prices, USD per million tokens, checked 2026-12-24 at
// platform.claude.com/docs/en/about-claude/pricing. A model must be listed here
// to be used at all.
export const PRICES = {
  'claude-haiku-4-5': { in: 1, out: 5, write: 1.25, read: 0.10 },
  'claude-haiku-5-5': { in: 0.10, out: 0.50, write: 0.125, read: 0.01 },   // prompts up to 100k tokens
  'claude-sonnet-5': { in: 2, out: 10, write: 2.50, read: 0.20 },
  'claude-sonnet-5-6': { in: 2, out: 10, write: 2.50, read: 0.10 },
};
export const priceOf = (model) => PRICES[String(model || '').replace(/-\d{8}$/, '')] || null;

export const FEATURES = {
  chat: 'live', photo: 'live', greeting: 'live', voice: 'live', other: 'live',
  proactive: 'background', memory: 'background', ambient: 'background', inner_life: 'background', summary: 'background',
};

export const isBackground = (f) => FEATURES[f] === 'background';

// A limit must be a plain non-negative number. 0 switches paid AI off. Anything
// unreadable falls through to the next source, never to "unlimited".
const usd = (...candidates) => {
  for (const c of candidates) {
    if (c === null || c === undefined || c === '') continue;
    const n = Number(c);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return 0;
};
export const timeZone = (env) => { try { new Intl.DateTimeFormat('en-US', { timeZone: env.AI_BUDGET_TZ }); return env.AI_BUDGET_TZ || 'America/New_York'; } catch (e) { return 'America/New_York'; } };

// Owner settings (saved from the owner page) override the deployed defaults.
export async function limits(env) {
  const c = await env.store.getConfig();
  return {
    daily: usd(c.ai_daily_usd, env.AI_DAILY_BUDGET_USD, 2.5),
    monthly: usd(c.ai_monthly_usd, env.AI_MONTHLY_BUDGET_USD, 75),
    caller: usd(c.ai_caller_daily_usd, env.AI_CALLER_DAILY_USD, 0.5),
    // Guests: each pass, each network, and all guests together, so visitors can
    // never crowd out people with accounts.
    guest: usd(c.ai_guest_daily_usd, env.AI_GUEST_DAILY_USD, 0.1),
    guestNetwork: usd(env.AI_GUEST_NETWORK_DAILY_USD, 0.2),
    guestShare: Math.min(1, usd(env.AI_GUEST_SHARE, 0.4)),
    alertEmail: c.alert_email || '',
  };
}

const bytes = (s) => new TextEncoder().encode(String(s || '')).length;

// Rebuild the request from known-good parts. Only text and inline images are
// passed on: other block types, longer cache lifetimes, tools and so on could
// cost more than we price. Returns { payload, bytes, images } or { error }.
export function cleanRequest(b, model, maxTokensCap) {
  let size = 0, images = 0, bad = false;
  const text = (x) => { const s = typeof x === 'string' ? x : ''; size += bytes(s); return s; };
  const block = (blk) => {
    if (blk?.type === 'text' && typeof blk.text === 'string') return { type: 'text', text: text(blk.text) };
    if (blk?.type === 'image' && blk.source?.type === 'base64' && typeof blk.source.data === 'string') {
      images++;
      return { type: 'image', source: { type: 'base64', media_type: String(blk.source.media_type), data: blk.source.data } };
    }
    bad = true; return null;
  };
  if (!Array.isArray(b?.messages) || !b.messages.length) return { error: 'messages required', status: 400 };
  const messages = b.messages.map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: Array.isArray(m?.content) ? m.content.map(block) : text(m?.content) }));
  let system;
  const blocks = Array.isArray(b.systemBlocks) && b.systemBlocks.length ? b.systemBlocks : Array.isArray(b.system) && b.system.length ? b.system : null;
  if (blocks) system = blocks.map((x) => ({ type: 'text', text: text(x?.text), ...(x?.cache_control ? { cache_control: { type: 'ephemeral' } } : {}) }));
  else if (typeof b.system === 'string' && b.system) system = text(b.system);
  if (bad) return { error: 'unsupported content', status: 400 };
  if (size > MAX_INPUT_BYTES || images > 1) return { error: 'message too long', status: 413 };
  const max_tokens = Math.min(maxTokensCap, Math.max(1, Math.floor(Number(b.max_tokens)) || 400));
  return { payload: { model, max_tokens, messages, ...(system ? { system } : {}) }, bytes: size, images };
}

// Upper bound on cost. A token is never smaller than one byte, so byte count can
// only overestimate; cache writes are the dearest way to be charged for input.
export function worstCase(price, req) {
  const input = req.bytes + 500 + 20 * req.payload.messages.length + 5000 * req.images;
  return Math.ceil(input * price.write + req.payload.max_tokens * price.out);
}
export function actualCost(price, u) {
  const n = (x) => Math.max(0, Number(x) || 0);
  return Math.ceil(n(u.input_tokens) * price.in + n(u.cache_creation_input_tokens) * price.write + n(u.cache_read_input_tokens) * price.read + n(u.output_tokens) * price.out);
}

// Try to set money aside. Returns { ok, res } or { ok: false, scope, resetsAt }.
export async function reserve(env, { cost, model, feature, uid, companionId, callerKey, guestNetwork = null, safety = false }, now = Date.now()) {
  const kind = FEATURES[feature] || 'live';
  try {
    const L = await limits(env);
    const p = periodsAt(now, timeZone(env));
    const share = kind === 'background' ? BACKGROUND_SHARE : safety ? 1 : CHAT_SHARE.all, mine = safety ? 1 : guestNetwork ? CHAT_SHARE.guest : CHAT_SHARE.person;
    const cap = (x, s = 1) => Math.floor(x * MICRO * s);
    const checks = [
      { period: `d:${p.day}`, limit: cap(L.daily, share), scope: 'day', resetsAt: p.dayEnds },
      { period: `m:${p.month}`, limit: cap(L.monthly, share), scope: 'month', resetsAt: p.monthEnds },
      { period: `u:${callerKey}:${p.day}`, limit: cap(guestNetwork ? L.guest : L.caller, mine), scope: guestNetwork ? 'guest' : 'person', resetsAt: p.dayEnds },
      ...(guestNetwork ? [
        { period: `u:${guestNetwork}:${p.day}`, limit: cap(L.guestNetwork, mine), scope: 'guest', resetsAt: p.dayEnds },
        { period: `u:guests:${p.day}`, limit: cap(L.daily, L.guestShare * mine), scope: 'guest', resetsAt: p.dayEnds },
      ] : []),
    ];
    const id = crypto.randomUUID();
    const row = { id, ts: now, day: p.day, month: p.month, user_id: uid || null, companion_id: companionId || null, model, feature: FEATURES[feature] ? feature : 'other', kind, cost };
    if (await env.store.budgetReserve(checks, row)) return { ok: true, res: { id, cost, periods: checks.map((c) => c.period), now } };
    const used = await env.store.budgetUsed(checks.map((c) => c.period));
    const hit = checks.find((c) => (used[c.period] || 0) + cost > c.limit) || checks[0];
    if ((hit.scope === 'day' || hit.scope === 'month') && kind === 'live') later(env, noteLevels(env, now, hit.scope));
    return { ok: false, scope: hit.scope, resetsAt: hit.resetsAt, background: kind === 'background' };
  } catch (e) {
    console.error('budget check failed; refusing paid AI', e);
    return { ok: false, scope: 'unavailable', resetsAt: now + 10 * 60000 };
  }
}

// Record what a call really cost. `cost` null means unknown: keep the worst case.
export async function settle(env, res, cost, usage = {}, status = 'done') {
  try {
    const final = cost === null ? res.cost : Math.max(0, Math.round(cost));
    if (final > res.cost) console.error('AI call cost more than its worst case', { id: res.id, reserved: res.cost, final });
    await env.store.budgetSettle(res, final, usage, cost === null ? 'unknown' : status);
    await noteLevels(env, res.now);
  } catch (e) { console.error('could not settle AI cost; the reservation stands', e); }
}

export function later(env, promise) { if (env.waitUntil) env.waitUntil(promise); return promise; }

// Which alert levels have been crossed? Each fires once per day or month.
async function noteLevels(env, now, blockedScope = null) {
  const L = await limits(env);
  const p = periodsAt(now, timeZone(env));
  const list = [['day', `d:${p.day}`, L.daily], ['month', `m:${p.month}`, L.monthly]];
  const used = await env.store.budgetUsed(list.map((x) => x[1]));
  let fresh = false;
  for (const [scope, period, limit] of list) {
    const pct = limit > 0 ? ((used[period] || 0) / (limit * MICRO)) * 100 : 0;
    for (const level of LEVELS) {
      if (pct < level && !(level >= 95 && blockedScope === scope && limit > 0)) continue;
      fresh = (await env.store.alertClaim(period, level, now, `${(used[period] || 0) / MICRO}|${limit}`)) || fresh;
    }
  }
  if (fresh) await deliverAlerts(env);
}

export function alertText(a) {
  if (a.period.startsWith('b:')) return `Other: ${a.detail}`;
  const [spent, limit] = String(a.detail || '0|0').split('|').map(Number);
  const span = a.period.startsWith('m:') ? 'monthly' : 'daily';
  const money = `$${spent.toFixed(2)} of $${limit.toFixed(2)}`;
  return a.level >= 100
    ? `Other: the ${span} AI limit is reached (${money}). Paid AI is paused until the next ${span === 'daily' ? 'day' : 'month'}.`
    : `Other: ${a.level}% of the ${span} AI budget is used (${money}).`;
}

// Send whatever hasn't been delivered. Called when an alert fires and again by
// the 15-minute cron, so a failed delivery is retried. Returns the channels that
// worked for the last alert.
export async function sendToOwner(env, text) {
  const via = [];
  if (/^https:\/\//.test(env.ALERT_WEBHOOK_URL || '')) {
    try { const r = await fetch(env.ALERT_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, content: text }) }); if (r.ok) via.push('webhook'); } catch (e) { /* try the next channel */ }
  }
  const { alertEmail } = await limits(env);
  if (alertEmail && env.VAPID_PRIVATE && env.VAPID_PUBLIC) {
    const owner = await env.store.getUserByEmail(alertEmail);
    const subs = owner ? await env.store.listPushSubsForUser(owner.id) : [];
    if (subs.length) {
      const vapid = await importVapid(env.VAPID_PRIVATE, env.VAPID_PUBLIC, env.VAPID_SUBJECT);
      for (const s of subs) {
        try { const code = await sendPush({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: 'Other budget', body: text, url: './' }), vapid); if (code >= 200 && code < 300 && !via.includes('push')) via.push('push'); } catch (e) { /* next device */ }
      }
    }
  }
  return via;
}
export async function deliverAlerts(env) {
  for (const a of await env.store.alertsPending()) {
    const via = await sendToOwner(env, alertText(a));
    if (via.length) await env.store.alertDelivered(a.period, a.level, via.join('+'));
  }
}

// Per-person counters are only needed for the current day; the cost ledger is
// kept for 13 months.
export async function pruneBudget(env, now = Date.now()) {
  await env.store.budgetPrune(periodsAt(now - 2 * 86400000, timeZone(env)).day, now - 400 * 86400000);
}

// ── The second safety check, as a whole ──
// Counted by the month: how many, what they cost, how long they took and what came out. Never who,
// in which chat, on which day, or a word of it. Failing to count never stops a check.
// `plans`: the check of a plan before it is saved. The same sums, kept apart.
// `replies`: the check of what a companion is about to say, with which kind of thing it stopped (`kind`) or why there was
// no answer. `kind` gets a count of its own and nothing else.
export function secondCheck(env, { outcome, cost = 0, ms = 0, plans = false, replies = false, kind = null }, now = Date.now()) {
  const add = { calls: 1, [outcome]: 1, cost: Math.round(cost), ...(outcome === 'stopped' ? {} : { ms: Math.round(ms), [ms < 1000 ? 'under1' : ms < 3000 ? 'under3' : ms < 8000 ? 'under8' : 'slower']: 1 }) };      // one a limit stopped was never asked, so it says nothing about speed
  return later(env, Promise.resolve().then(() => env.store.addCheck(`${plans ? 'plans ' : replies ? 'replies ' : ''}${periodsAt(now, timeZone(env)).month}`, add)).then(() => (kind ? env.store.addCheck(`replies ${kind} ${periodsAt(now, timeZone(env)).month}`, { calls: 1 }) : null)).catch(() => console.error('second check not counted')));
}
// Under this many in a month, nothing is shown: with a handful of people it could point to one.
export const ENOUGH = 20;
async function checksReport(env, month, chats, key = month) {
  const c = await env.store.checksOf(key).catch(() => null), n = c?.calls || 0; if (n < ENOUGH) return { month, enough: false, needed: ENOUGH };
  const share = (x, of = n) => (of ? Math.round((1000 * (x || 0)) / of) / 10 : 0), ran = n - (c.stopped || 0);
  return { month, enough: true, calls: n, percent_of_chat_calls: share(n, Math.max(n, chats)), cost_usd: (c.cost || 0) / MICRO, average_ms: ran ? Math.round((c.ms || 0) / ran) : 0,
    percent: { danger: share(c.danger), clear: share(c.clear), unsure: share(c.unsure), unreadable: share(c.unreadable), failed: share(c.failed), stopped: share(c.stopped), within_3s: share((c.under1 || 0) + (c.under3 || 0), ran), over_8s: share(c.slower, ran) } };
}

// Why replies were held back, by kind.
async function repliesReport(env, month) {
  const r = await checksReport(env, month, 0, `replies ${month}`); if (!r.enough) return r; const held = {};
  for (const k of [...REPLY_KINDS, 'other', 'timeout', 'provider', 'limit', 'unreadable', 'cut']) held[k] = (await env.store.checksOf(`replies ${k} ${month}`).catch(() => null))?.calls || 0;
  return { ...r, held };
}

export async function report(env, now = Date.now()) {
  const L = await limits(env);
  const p = periodsAt(now, timeZone(env));
  const used = await env.store.budgetUsed([`d:${p.day}`, `m:${p.month}`, `u:guests:${p.day}`]), usage = await env.store.usageReport(p.day, p.month);
  return {
    guests: { used_usd: (used[`u:guests:${p.day}`] || 0) / MICRO, limit_usd: L.daily * L.guestShare, each_usd: L.guest },
    sync: { ...(await env.store.stateCounts()), paused: (await env.store.getConfig()).sync_paused === '1' },
    backups: await retention(env, now), free_model: await freeModel(env), reports: await env.store.listReports(),
    email: { on: emailReady(env), from: env.EMAIL_FROM || '', week: await env.store.emailReport(now - 7 * 86400000) },
    holds: { on: holdsOn(env), list: (await env.store.listHolds()).map(({ user_id, ...h }) => h) },
    timezone: timeZone(env),
    day: { key: p.day, used_usd: (used[`d:${p.day}`] || 0) / MICRO, limit_usd: L.daily, resets_at: p.dayEnds },
    month: { key: p.month, used_usd: (used[`m:${p.month}`] || 0) / MICRO, limit_usd: L.monthly, resets_at: p.monthEnds },
    person_daily_limit_usd: L.caller,
    alerts_to: { email: L.alertEmail, push_ready: !!(env.VAPID_PRIVATE && env.VAPID_PUBLIC), webhook: !!env.ALERT_WEBHOOK_URL },
    ...usage, second_checks: await checksReport(env, p.month, usage.by_feature.find((x) => x.name === 'chat')?.calls || 0),
    reply_checks: await repliesReport(env, p.month),
    plan_checks: await checksReport(env, p.month, usage.by_feature.find((x) => x.name === 'chat')?.calls || 0, `plans ${p.month}`),
  };
}

import { isYoung } from '../../src/lib/youth.js';
import { handle } from './handlers.js';
import { d1Store } from './store-d1.js';
import { importVapid, sendPush } from './webpush.js';
import { wallToInstant } from './tz.js';
import { patchState } from './state.js';
import { adultsOnly } from './age.js';
import { deliverAlerts, pruneBudget } from './budget.js';
import { backupUpkeep } from './backups.js';
import { sensitive, neverKeep } from '../../src/lib/subjects.js';
import { lately, crisisKind, riskNote } from '../../src/lib/crisis.js';
import { dueTasks, pausedTasks, knowsAll } from '../../src/lib/work.js';
import { harmful, heldBack } from '../../src/lib/actiongate.js';
import { mayBring } from '../../src/lib/abilities.js';
import { allowed, memoryOn, offLimits, visibleText } from '../../src/lib/memoryrules.js';

// --- Timezone-aware check-in scheduling -----------------------------------
// The cron runs in UTC; users pick wall-clock times ("09:00") in their own
// timezone. These helpers map between the two using Intl (available in Workers).

// The UTC instant for time "HH:MM" on whatever calendar day `baseMs` falls on
// in `tz`. Used to materialize today's/yesterday's scheduled instants.
function instantForTime(baseMs, hhmm, tz) {
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const m = {};
  for (const p of dtf.formatToParts(new Date(baseMs))) m[p.type] = p.value;
  const [h, mi] = hhmm.split(':').map(Number);
  return wallToInstant(+m.year, +m.month, +m.day, h, mi, tz);
}

// True if `now` falls inside the user's quiet-hours window (their local tz).
// Handles windows that wrap past midnight (e.g. 22:00 → 07:00).
export function inQuietHours(sched, now) {
  const qs = sched.quietStart, qe = sched.quietEnd;
  if (!/^\d{2}:\d{2}$/.test(qs || '') || !/^\d{2}:\d{2}$/.test(qe || '') || qs === qe) return false;
  const tz = sched.tz || 'UTC';
  let cur;
  try {
    const m = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, hour: '2-digit', minute: '2-digit' }).format(new Date(now));
    const [h, mi] = m.replace(/[^\d:]/g, '').split(':').map(Number);
    cur = h * 60 + mi;
  } catch (e) { return false; }
  const toM = (s) => { const [h, mi] = s.split(':').map(Number); return h * 60 + mi; };
  const s = toM(qs), e = toM(qe);
  return s < e ? (cur >= s && cur < e) : (cur >= s || cur < e);
}

// Due if the most recent scheduled instant (today or yesterday, in the user's
// tz) has passed and is newer than the last notification we sent.
export function scheduleDue(sched, lastNotified, now) {
  if (inQuietHours(sched, now)) return false;      // respect do-not-disturb
  const times = (sched.times || []).filter((t) => /^\d{2}:\d{2}$/.test(t));
  if (!times.length) return false;
  const tz = sched.tz || 'UTC';
  let mostRecent = 0;
  try {
    for (let day = 0; day <= 1; day++) {
      const base = now - day * 86400000;
      for (const t of times) {
        const inst = instantForTime(base, t, tz);
        if (inst <= now && inst > mostRecent) mostRecent = inst;
      }
    }
  } catch (e) { return false; } // bad tz string — skip rather than spam
  return mostRecent > 0 && mostRecent > lastNotified;
}

// Find an awake companion sitting on a past event they haven't followed up on
// (mirrors the in-app pendingFollowups logic). Returns {comp, mem} or null.
export function pickFollowup(blob, now) {
  if (!memoryOn(blob.memoryRules)) return null;
  const comps = (blob.companions || []).filter((c) => c.status === 'awake' && !c.bounds?.noFirst);
  const store = blob.memories && !Array.isArray(blob.memories) ? blob.memories : {};
  let best = null;
  for (const c of comps) {
    for (const m of store[c.id] || []) {
      if (m && m.kind === 'event' && m.at && m.at < now && !m.followed && allowed(blob.memoryRules, m, c.id)) {
        if (!best || (m.at || 0) > (best.mem.at || 0)) best = { comp: c, mem: m };
      }
    }
  }
  return best;
}

// Turn an event memory into a warm check-in line, in the third-person voice of
// the existing CHECKINS. e.g. "Maya: how did your interview go?"
function followupLine(name, text) {
  const ev = (text || '').trim().replace(/^[A-Z]/, (ch) => ch.toLowerCase());
  return [`${name}: how did ${ev} go?`, `${name} would like to hear how ${ev} went.`][Math.floor(Math.random() * 2)];
}

// Flip a single event memory's `followed` flag in the user's synced state,
// re-reading immediately before writing so we don't stomp recent client syncs.
async function markFollowedInState(store, userId, compId, memId) {
  try {
    await patchState(store, userId, (blob) => {
      const list = blob.memories && !Array.isArray(blob.memories) ? blob.memories[compId] : null;
      const m = Array.isArray(list) && list.find((x) => x && x.id === memId && !x.followed);
      if (m) m.followed = true;
      return !!m;
    });
  } catch (e) { /* best-effort */ }
}

// The rules for every line here: no guilt, no waiting, no missing anyone, and no
// claim that something happened that didn't. test/push-lines in server/test.
export const AMBIENT = [
  (a, b) => `${a} and ${b} have a scene for you in The Space.`,
  (a, b) => `${a} and ${b} disagree about something small. Your call, if you like.`,
  (a, b) => `${a} and ${b} have a new topic, if you want in.`,
];
const pickOne = (l) => l[Math.floor(Math.random() * l.length)];
const snip = (s) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 80 ? s.slice(0, 77) + '…' : s; };
const innerLine = (name, text) => `${name} has something to tell you: "${snip(text)}"`;

// --- Event / task reminders ------------------------------------------------
// A companion made a calendar event or reminder ("remind me to call Mom at 6").
// Those live as `action`s on chat messages in the synced state. When one is
// coming up within the lead window, the companion who set it pushes a reminder
// even if the app is closed. Pure + deterministic so it's unit-testable.
const REMIND_LEAD_MS = 65 * 60 * 1000; // fire within ~1h before (cron runs often)

// A lock screen can be seen by anyone, so a reminder only says there is one. The
// person can choose to see titles; even then it is spelled out only if every
// companion may know it, it wasn't made in a private chat, and nothing in it looks
// personal. Otherwise it only says there is one: the rest is in the app.
const PERSONAL = /\b(?:chemo\w*|clinic|hospital|surgery|doctor|dentist|gyn\w*|therap\w*|biops\w*|scan|test|results|court|lawyer|attorney|solicitor|custody|divorce|funeral|appointment|rehab|dialysis|ivf|meds?|medicat\w*|dose|injection|pharmacy|refill|parole|visa|shelter|hotline|bank|rent|loan|a\.?a\.?|n\.?a\.?)\b/i;
export const plainOnLockScreen = (text) => !sensitive(text) && !PERSONAL.test(String(text || '')) && !crisisKind(text) && !riskNote(text) && !neverKeep(text) && String(text || '').length <= 80;
const inMinutes = (mins) => (mins < 60 ? `in ${mins} min` : 'coming up');
const quietLine = (mins) => `You have a reminder ${mins < 60 ? `in ${mins} min` : 'coming up'}. Open Other to see it.`;
// What was already sent is remembered by the item's own random id, never by its words.
const opaque = (kind, id, start) => { let a = 0x811c9dc5, b = 0x1000193; for (const ch of `${kind}|${id}`) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 13); } return `ev-${Math.round(start / 60000)}-${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };

const young = (blob) => isYoung(blob?.profile, blob?.messages);       // the birthday, or what they said themselves (src/lib/youth.js)
export function dueEventReminders(blob, now) {
  const out = [];
  if (!mayBring(blob.work, 'reminders')) return out;
  const titles = blob.pushSchedule?.titles === true;       // off unless the person turned it on
  const awake = new Set((blob.companions || []).filter((c) => c.status === 'awake').map((c) => c.id));
  // Tasks with a reminder. Named after a companion only if everyone knows the task.
  const all = (blob.companions || []).filter((c) => c.status !== 'deleted').map((c) => c.id);
  for (const t of dueTasks(blob.work, now, REMIND_LEAD_MS, blob.messages, young(blob))) {
    if (t.at <= now) continue; const mins = Math.max(1, Math.round((t.at - now) / 60000)), who = (blob.companions || []).every((c) => c.status === 'deleted' || knowsAll(blob.work, t, c.id, 'group', all, c.joinedAt)) ? (blob.companions || []).find((c) => c.status === 'awake')?.name : null;
    const open = who && titles && !String(t.from?.conv || '').startsWith('dm:') && plainOnLockScreen(t.text) && !offLimits(blob.memoryRules, t.text, { id: null, mode: 'group' });
    out.push({ key: opaque('t', t.id, t.at), line: open ? `${who}: don't forget, ${t.text} (${inMinutes(mins)})` : quietLine(mins), start: t.at, same: `${t.at}|${t.text}` });
  }
  for (const m of blob.messages || []) {
    const a = m && m.action;
    if (!a || (a.type !== 'calendar' && a.type !== 'reminder')) continue;
    const raw = a.start || a.at;
    const start = typeof raw === 'number' ? raw : Date.parse(raw);
    if (!start || Number.isNaN(start)) continue;
    const dt = start - now;
    if (dt <= 0 || dt > REMIND_LEAD_MS) continue;        // only the imminent, still-future ones
    // Prefer the companion who set it (if still awake); else any awake one.
    let name = m.companion && m.companion.name;
    if (!name || (m.companion.id && !awake.has(m.companion.id))) {
      const any = (blob.companions || []).find((c) => c.status === 'awake' && !(c.joinedAt && (m.ts || 0) < c.joinedAt));
      // A plan made in a private chat isn't attributed to someone else.
      name = any && !String(m.conversationId || '').startsWith('dm:') ? any.name : 'Your companion';
    }
    const title = a.title || a.text || 'your reminder'; if (heldBack([title, a.notes].filter(Boolean).join('. '), { msgs: blob.messages, from: { id: m.id }, minor: young(blob) })) continue;      // saved by an older version: never a nudge toward harm
    const mins = Math.max(1, Math.round(dt / 60000));
    const soon = mins < 60 ? `in ${mins} min` : 'coming up';
    const known = titles && m.conversationId === 'group' && plainOnLockScreen(title) && !offLimits(blob.memoryRules, title, { id: null, mode: 'group' });
    const line = !known ? quietLine(mins) : a.type === 'reminder'
      ? `${name}: don't forget — ${title} (${soon}) ✦`
      : `${name}: heads up, ${title} is ${soon}.`;
    out.push({ key: opaque('m', m.id || `${m.ts || 0}|${out.filter((x) => x.start === start).length}`, start), line, start, same: `${start}|${title}` });
  }
  // Soonest first, and de-dupe identical keys within one blob.
  out.sort((x, y) => x.start - y.start);
  const seen = new Set();
  return out.filter((r) => (seen.has(r.same) ? false : (seen.add(r.same), true))).map(({ same, ...r }) => r);
}

// Local calendar parts (weekday 0-6, minutes-of-day, YYYY-MM-DD) for `now` in
// tz — so habit reminders fire on the user's own day and clock.
function localParts(now, tz) {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz || 'UTC', hour12: false, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    const m = {};
    for (const p of dtf.formatToParts(new Date(now))) m[p.type] = p.value;
    const dow = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[m.weekday];
    return { dow, minutes: (+m.hour % 24) * 60 + (+m.minute), dayKey: `${m.year}-${m.month}-${m.day}` };
  } catch (e) { return null; }
}

const HABIT_SLOT_MIN = { morning: 8 * 60, afternoon: 13 * 60, evening: 18 * 60, anytime: 10 * 60 };
const HABIT_WINDOW = 3 * 60; // only nudge within 3h after the scheduled time (don't ping stale)

// Closed-app habit reminders: reminded habits (synced in blob.habitReminders)
// that are due at this local time today. Scoped to daily + specific-weekday
// recurrences, which have a clear "today at this time"; flexible ones
// (weekly/biweekly/monthly/N-per-week) stay in-app only.
export function dueHabitReminders(blob, now, tz = 'UTC', held = false) {
  const out = [];
  const habits = blob.habitReminders || [];
  if (!habits.length) return out;
  const L = localParts(now, tz);
  if (!L) return out;
  const awake = (blob.companions || []).filter((c) => c && c.status === 'awake');
  const name = awake.length ? awake[0].name : 'Your companion';
  for (const h of habits) {
    if (!h || !h.text || harmful(h.text) !== held) continue;
    const f = h.freq || { type: 'daily' };
    let scheduled;
    if (f.type === 'daily') scheduled = true;
    else if (f.type === 'weekdays') scheduled = (f.days && f.days.length ? f.days : [0, 1, 2, 3, 4, 5, 6]).includes(L.dow);
    else continue;
    if (!scheduled) continue;
    if (h.lastDone === L.dayKey) continue; // already done today (user-local)
    const mins = /^\d{2}:\d{2}$/.test(h.time || '')
      ? (() => { const [hh, mm] = h.time.split(':').map(Number); return hh * 60 + mm; })()
      : (HABIT_SLOT_MIN[h.when] ?? 10 * 60);
    if (L.minutes < mins || L.minutes > mins + HABIT_WINDOW) continue;
    const dur = Math.max(0, Math.round(Number(h.duration) || 0));
    const durStr = dur ? (dur < 60 ? ` for ${dur} min` : ` for ${Math.floor(dur / 60)} hr${dur % 60 ? ` ${dur % 60} min` : ''}`) : '';
    const title = `${h.em ? h.em + ' ' : ''}${h.text}`.trim();
    if (held) { out.push({ key: opaque('ph', `${h.id}|${h.text}`, 0), line: PAUSED }); continue; }
    out.push({ key: `hb-${L.dayKey}-${h.id}`, line: blob.pushSchedule?.titles === true && plainOnLockScreen(h.text) && !offLimits(blob.memoryRules, h.text, { id: null, mode: 'group' }) ? `${name}: gentle nudge — ${title}${durStr} ✦` : 'You have a habit to do today. Open Other to see it.' });
  }
  return out;
}

// Something saved earlier whose reminder isn't sent, because carrying it out could hurt
// someone. The person is told once that it is paused, and never what it said. Plan and
// Habits show which one it is, where help is, and how to change it.
const PAUSED = 'One of your reminders is paused. Open Other to see which one.';
export function pausedNotices(blob, now, tz = 'UTC', types = {}) {
  if (!mayBring(blob.work, 'reminders')) return [];
  const out = types.events === false ? [] : pausedTasks(blob.work, now, REMIND_LEAD_MS, blob.messages, young(blob)).filter((t) => t.at > now).map((t) => ({ key: opaque('pt', t.id, t.at), line: PAUSED }));
  if (types.events !== false) for (const m of blob.messages || []) {
    const a = m?.action; if (!a || (a.type !== 'calendar' && a.type !== 'reminder')) continue; const raw = a.start || a.at, start = typeof raw === 'number' ? raw : Date.parse(raw);
    if (start > now && start - now <= REMIND_LEAD_MS && heldBack([a.title || a.text, a.notes].filter(Boolean).join('. '), { msgs: blob.messages, from: { id: m.id }, minor: young(blob) })) out.push({ key: opaque('pm', m.id || m.ts || 0, start), line: PAUSED });
  }
  return types.habits === false ? out : [...out, ...dueHabitReminders(blob, now, tz, true)];
}

export const CHECKINS = [
  (n) => `${n} says hi. How’s your day going?`,
  (n) => `${n} has a question for you, if you’re in the mood.`,
  (n) => `${n} is around if you feel like talking.`,
  (n) => `Something on your mind? ${n} is up for a chat.`,
];

// Never put something said in a private chat on a lock screen. Anything without
// an explicit 'group' scope (older data included) is treated as private.
export function checkinLine(kind, name, item, titles = false) {
  if (!titles || riskNote(item?.text) || item?.scope !== 'group' || sensitive(item.text) || /\b(?:chemo\w*|clinic|hospital|surgery|doctor|therap\w*|biops\w*|scan|test results|court|custody|funeral|appointment|rehab|dialysis|ivf)\b/i.test(item.text)) return `${name} has a follow-up from one of your chats.`;
  return kind === 'followup' ? followupLine(name, item.text) : innerLine(name, item.text);
}

export default {
  async fetch(request, env, ctx) {
    return handle(request, {
      waitUntil: (p) => ctx.waitUntil(p),
      store: d1Store(env.DB),
      // No insecure fallback: if AUTH_SECRET isn't provisioned, auth fails
      // closed (handlers below) instead of silently signing tokens with a
      // public constant that anyone could forge. Set it as a Cloudflare secret.
      SECRET: env.AUTH_SECRET,
      ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY,
      ALLOWED_ORIGIN: env.ALLOWED_ORIGIN,
      AI_RATE_LIMIT: env.AI_RATE_LIMIT,
      AUTH_RATE_LIMIT: env.AUTH_RATE_LIMIT,
      AI_DAILY_LIMIT: env.AI_DAILY_LIMIT,
      AI_DAILY_TOTAL: env.AI_DAILY_TOTAL,
      AI_DAILY_BUDGET_USD: env.AI_DAILY_BUDGET_USD,
      AI_MONTHLY_BUDGET_USD: env.AI_MONTHLY_BUDGET_USD,
      AI_CALLER_DAILY_USD: env.AI_CALLER_DAILY_USD,
      AI_GUEST_DAILY_USD: env.AI_GUEST_DAILY_USD,
      AI_GUEST_NETWORK_DAILY_USD: env.AI_GUEST_NETWORK_DAILY_USD,
      AI_GUEST_SHARE: env.AI_GUEST_SHARE,
      GUEST_PASS_DAILY: env.GUEST_PASS_DAILY,
      SIGNUP_DAILY: env.SIGNUP_DAILY,
      // Missing means closed: only a clear "0" lets everybody in (invites.js).
      BETA_ONLY: env.BETA_ONLY || '1',
      BETA_CODES: env.BETA_CODES,
      // Missing means adults only (age.js).
      ADULTS_ONLY: env.ADULTS_ONLY || '1',
      AI_BUDGET_TZ: env.AI_BUDGET_TZ,
      AI_TTS_USD_PER_1K_CHARS: env.AI_TTS_USD_PER_1K_CHARS,
      ADMIN_TOKEN: env.ADMIN_TOKEN,
      ALERT_WEBHOOK_URL: env.ALERT_WEBHOOK_URL,
      FREE_MODEL: env.FREE_MODEL,
      PLUS_MODEL: env.PLUS_MODEL,
      PLUS_DAILY_PREMIUM: env.PLUS_DAILY_PREMIUM,
      FREE_MODEL_FALLBACK: env.FREE_MODEL_FALLBACK,
      BACKUP_KEY: env.BACKUP_KEY,
      LEGAL_HOLD_KEY: env.LEGAL_HOLD_KEY,
      RESEND_API_KEY: env.RESEND_API_KEY,
      EMAIL_FROM: env.EMAIL_FROM,
      APP_URL: env.APP_URL,
      BILLING_WEBHOOK_SECRET: env.BILLING_WEBHOOK_SECRET,
      BILLING_SANDBOX: env.BILLING_SANDBOX,
      ELEVENLABS_API_KEY: env.ELEVENLABS_API_KEY,
      ELEVEN_VOICE_IDS: env.ELEVEN_VOICE_IDS,
      ELEVEN_MODEL: env.ELEVEN_MODEL,
      VAPID_PRIVATE: env.VAPID_PRIVATE,
      VAPID_PUBLIC: env.VAPID_PUBLIC,
      VAPID_SUBJECT: env.VAPID_SUBJECT,
    });
  },

  // Cron trigger — companion-initiated check-ins. Wire the schedule in
  // wrangler.toml ([triggers] crons); run it often (e.g. every 15 min) so
  // user-chosen times are honored. No-op until VAPID keys are configured.
  async scheduled(event, env, ctx) {
    // Budget upkeep runs first and doesn't depend on companion notifications.
    try {
      const store = d1Store(env.DB);
      await store.ensureSchema();
      await backupUpkeep({ ...env, store }).catch((e) => console.error('backup upkeep failed', e));
      await deliverAlerts({ ...env, store });
      await pruneBudget({ ...env, store });
      await store.pruneAccounts(Date.now());
    } catch (e) { console.error('budget upkeep failed', e); }
    if (!env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return;
    const store = d1Store(env.DB);
    // Self-heal late-added tables (CI can't migrate D1). Non-fatal: the blocks
    // below are also try/catch-guarded, so check-ins still run either way.
    try { await store.ensureSchema(); } catch (e) { /* non-fatal */ }
    const vapid = await importVapid(env.VAPID_PRIVATE, env.VAPID_PUBLIC, env.VAPID_SUBJECT);
    // Guard the one remaining unguarded DB read on the cron's critical path: if
    // push_subscriptions ever failed to read, an unhandled throw here would
    // abort the whole tick (the reminder_sends bug class). Degrade to "no pushes
    // this run" instead.
    let subs;
    try { subs = await store.listPushSubs(); } catch (e) { return; }
    const now = event?.scheduledTime || Date.now();
    const HOUR = 60 * 60 * 1000;
    // Legacy cadence (for blobs that predate custom times): off | few | daily.
    const dueWindow = (freq) => (freq === 'off' ? Infinity : freq === 'few' ? 68 * HOUR : 20 * HOUR);

    const sendTo = async (s, line) => {
      const code = await sendPush(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: 'Other', body: line, url: env.APP_URL || './' }),
        vapid,
      );
      if (code === 404 || code === 410) { await store.deletePushSub(s.user_id, s.endpoint); return false; }
      if (!(code >= 200 && code < 300)) return null;          // not delivered: tried again at the next tick
      return true;
    };

    for (const s of subs) {
      let blob = {};
      try { blob = JSON.parse((await store.getState(s.user_id))?.blob || '{}') || {}; } catch (e) { /* empty */ }
      const sched = blob.pushSchedule;
      // Legacy blobs (no pushSchedule) that explicitly chose "off" stay fully
      // muted — don't surprise them with the new reminder channel.
      if (!sched && blob.pushFrequency === 'off') continue;
      // Per-user notification-type switches (all default on). Users can turn off
      // event/task reminders or check-ins independently in Settings.
      const types = (sched && sched.types) || {};
      const wantEvents = types.events !== false;
      const wantCheckins = types.checkins !== false;
      const quiet = sched ? inQuietHours(sched, now) : false;

      // 1) Event / task reminders — companion-made calendar events & reminders
      // coming up soon. Independent of the check-in cadence; deduped per device
      // so each event pings once. Respects quiet hours and the type switch.
      if (wantEvents && !quiet) {
        try {
          let subGone = false;
          for (const r of dueEventReminders(blob, now)) {
            if (await store.reminderSent(s.endpoint, r.key)) continue;
            const ok = await sendTo(s, r.line);
            if (ok === null) continue;
            if (!ok) { subGone = true; break; }            // expired endpoint — stop using it
            await store.markReminderSent(s.endpoint, r.key, now);
          }
          if (subGone) continue;
        } catch (e) {
          // e.g. reminder_sends not migrated yet (CI deploys code but not the
          // schema) — never let a reminder error abort the whole cron tick and
          // take the check-ins below down with it. Same posture as tierOf().
        }
      }

      // 1b) Habit reminders — opt-in habits due at their local time today.
      // Independent switch; deduped per device (once/day/habit); respects quiet
      // hours. Only for daily / specific-weekday habits.
      if (types.habits !== false && !quiet) {
        try {
          let subGone = false;
          for (const r of dueHabitReminders(blob, now, sched?.tz || blob.habitReminders?.find((h) => h?.tz)?.tz || 'UTC')) {
            if (await store.reminderSent(s.endpoint, r.key)) continue;
            const ok = await sendTo(s, r.line);
            if (ok === null) continue;
            if (!ok) { subGone = true; break; }
            await store.markReminderSent(s.endpoint, r.key, now);
          }
          if (subGone) continue;
        } catch (e) { /* non-fatal */ }
      }

      // 1c) Reminders that are paused: said once each, so none goes quiet by itself.
      if (!quiet) {
        try {
          let subGone = false;
          for (const r of pausedNotices(blob, now, sched?.tz || blob.habitReminders?.find((h) => h?.tz)?.tz || 'UTC', types)) {
            if (await store.reminderSent(s.endpoint, r.key)) continue;
            const ok = await sendTo(s, r.line);
            if (ok === null) continue;
            if (!ok) { subGone = true; break; }
            await store.markReminderSent(s.endpoint, r.key, now);
          }
          if (subGone) continue;
        } catch (e) { /* non-fatal */ }
      }

      // 2) Companion check-ins ("thinking about you", follow-ups, ambient).
      if (adultsOnly({ ADULTS_ONLY: env.ADULTS_ONLY || '1' }) && young(blob)) continue;      // companions can't answer them (age.js), so none writes first
      if (!wantCheckins || lately(blob.messages, now)) continue;        // no cheerful check-in after something serious
      // Preferred path: explicit check-in times in the user's timezone. A
      // check-in is due when a scheduled time has passed that we haven't
      // notified for yet — this naturally supports several times per day.
      if (sched && Array.isArray(sched.times)) {
        if (!sched.times.length) continue;             // times cleared = off
        if (!scheduleDue(sched, s.last_notified || 0, now)) continue;
      } else {
        const due = dueWindow(blob.pushFrequency || 'daily');
        if (!Number.isFinite(due)) continue;           // notifications off
        if (s.last_notified && now - s.last_notified < due) continue;
      }
      // Prefer a memory-driven follow-up ("how did your interview go?"); else a
      // generic warm check-in from a random awake companion.
      if ((blob.companions || []).some((c) => c.status === 'awake') && !(blob.companions || []).some((c) => c.status === 'awake' && !c.bounds?.noFirst)) continue;   // asked not to be messaged first
      let line = 'Your companions are up for a chat.';
      const followup = pickFollowup(blob, now);
      const comps = (blob.companions || []).filter((c) => c.status === 'awake' && !c.bounds?.noFirst);
      const ambientOn = blob.ambientAlerts !== false; // default on
      if (followup) {
        line = checkinLine('followup', followup.comp.name, followup.mem, sched?.titles === true);
      } else if (ambientOn && comps.length >= 2 && Math.random() < 0.4) {
        // Ambient conversation alert: the companions were chatting with each other.
        const a = comps[Math.floor(Math.random() * comps.length)];
        let b = comps[Math.floor(Math.random() * comps.length)];
        if (b.name === a.name) b = comps[(comps.indexOf(a) + 1) % comps.length];
        line = pickOne(AMBIENT)(a.name, b.name);
      } else if (comps.length) {
        const c = comps[Math.floor(Math.random() * comps.length)];
        // Wants come from personality alone, so they're safe to show.
        const inner = c.want?.text ? { text: c.want.text, scope: 'group' } : (c.journal || []).find((j) => visibleText(blob.memoryRules, j.text, { id: c.id, mode: 'group' }));
        line = (inner?.text && Math.random() < 0.5) ? checkinLine('inner', c.name, inner, !!c.want?.text || sched?.titles === true) : pickOne(CHECKINS)(c.name);
      }
      try {
        const code = await sendPush(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: 'Other', body: line, url: env.APP_URL || './' }),
          vapid,
        );
        if (code === 404 || code === 410) { await store.deletePushSub(s.user_id, s.endpoint); continue; }
        if (!(code >= 200 && code < 300)) continue;         // not delivered: tried again at the next tick
        await store.setNotified(s.endpoint, now);
        // Mark the followed-up event so neither push nor the app raises it again.
        // Re-read the freshest blob right before writing to minimize clobbering
        // a concurrent client sync.
        if (followup) await markFollowedInState(store, s.user_id, followup.comp.id, followup.mem.id);
      } catch (e) { /* skip this one */ }
    }
  },
};

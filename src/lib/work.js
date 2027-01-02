// Tasks, projects and goals: things that get done, not talk about getting things
// done. All of it is on the device, works without AI, and syncs with the session.
//
//   task     { id, text, done, due 'YYYY-MM-DD', at (ms, the reminder), projectId, with, from }
//   project  { id, name, about, with, status, steps: [milestone], notes: [{ id, text, by }] }
//   goal     { id, text, done, due, steps }                 (kept in session.goals, as before)
//
// `with` says which companions know: 'all', or a list of ids, which may be empty.
// Something shared with only some companions comes up in private with them, and in
// the group only if everyone there knows it. Same rule as private memories.
import { doubtIn, saidNo } from './doubt.js';
import { fineToKeep, words, offLimits, forgottenText, memoryOn, reviewOn } from './memoryrules.js';
import { sensitive, neverKeep } from './subjects.js';
import { can } from './abilities.js';
import { mayMake, mayCarry, taskHeld, weigh, fuller } from './actiongate.js';

const rid = (p) => `${p}_${globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 12) || Math.random().toString(36).slice(2, 14)}`;
const clip = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
export const EMPTY = { tasks: [], projects: [], can: {} };
export const workOf = (w) => ({ ...EMPTY, ...(w || {}) });
export const dayOf = (ts = Date.now()) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12).getTime()); };
const goodDay = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') && !Number.isNaN(Date.parse(`${d}T12:00:00`)) ? d : null);

// ── Making and changing ──
export const newTask = (text, o = {}, now = Date.now()) => ({ id: rid('t'), text: clip(text, 200), done: false, due: goodDay(o.due) || (o.at ? dayOf(o.at) : null), at: Number.isFinite(o.at) ? o.at : null, projectId: o.projectId || null, with: o.with || 'all', from: o.from || null, ts: now, updatedAt: now });
export const newProject = (name, o = {}, now = Date.now()) => ({ id: rid('p'), name: clip(name, 80), about: clip(o.about, 400), with: o.with || 'all', status: 'active', steps: [], notes: [], ts: now, updatedAt: now });
export const newStep = (text, due = null, now = Date.now()) => ({ id: rid('s'), text: clip(text, 160), due: goodDay(due), done: false, doneAt: 0, ts: now });
export const newNote = (text, by = null, now = Date.now(), who = 'all') => ({ id: rid('n'), text: clip(text, 400), by, with: who, ts: now });
// Every change remembers which fields it touched and when (`edits`), so two
// devices changing different things about one item both keep their change.
// Milestones and notes carry their own times, and removed ones are listed in `cut`.
const SKIP = new Set(['id', 'ts', 'updatedAt', 'edits', 'cut', 'nudgedAt', 'steps', 'notes']), js = (x) => JSON.stringify(x ?? null);
export function changed(old, next, now = Date.now()) {
  if (!old) return { ...next, updatedAt: Math.max(now, next.updatedAt || 0) };
  const at = Math.max(now, (old.updatedAt || 0) + 1), edits = { ...(old.edits || {}) }, out = { ...next, updatedAt: at }; let cut = old.cut || [];
  for (const k of new Set([...Object.keys(old), ...Object.keys(next)])) if (!SKIP.has(k) && js(old[k]) !== js(next[k])) edits[k] = at;
  for (const k of ['steps', 'notes']) if (old[k] || next[k]) {
    const had = new Map((old[k] || []).map((x) => [x.id, x])), has = new Set((next[k] || []).map((x) => x.id));
    out[k] = (next[k] || []).map((x) => (had.has(x.id) && js(had.get(x.id)) !== js(x) ? { ...x, updatedAt: at } : x)); cut = [...cut, ...[...had.keys()].filter((id) => !has.has(id))];
  }
  return { ...out, edits, ...(cut.length ? { cut: [...new Set(cut)] } : {}) };
}
export const put = (list, item, now = Date.now()) => ((list || []).some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? changed(x, item, now) : x)) : [{ ...item, updatedAt: Math.max(now, item.updatedAt || 0) }, ...(list || [])]);
export const tick = (item, now = Date.now()) => ({ ...item, done: !item.done, doneAt: item.done ? 0 : now });
export const progress = (p, tasks = []) => { const all = [...(p.steps || []), ...tasks.filter((t) => t.projectId === p.id)]; return { done: all.filter((x) => x.done).length, of: all.length }; };

// "call the vet friday at 3pm" -> the text, the day and the time. English only;
// anything it doesn't understand stays in the text.
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const dayFirst = () => { try { const p = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'numeric' }).formatToParts(new Date(2026, 0, 31)).map((x) => x.type); return p.indexOf('day') < p.indexOf('month'); } catch (e) { return false; } };
const FULL = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', THEN = '(?= (?:at |@|noon |midday |\\d{1,2}(?::\\d{2})? ?(?:am|pm) |$))', PART = '(morning|afternoon|evening|night)';
const onDay = (mo, d, now, year = null) => { const y = year ?? new Date(now).getFullYear(), real = (yy) => { const x = new Date(yy, mo, d, 12); return x.getMonth() === mo && x.getDate() === d ? dayOf(x.getTime()) : null; }, x = real(y); return year === null && (!x || x < dayOf(now)) ? real(y + 1) : x; };
export function readWhen(input, now = Date.now(), dmy = dayFirst()) {
  let t = ` ${clip(input, 220)} `.replace(/(\d) ?([ap])\.m\.?(?= )/gi, '$1$2m'), due = null, at = null, part = null, said = ''; const noon = / (?:at |by )?(?:12 )?(?:noon|midday)(?= )/i, half = / in half an hour(?= )/i, midnight = / (?:(?:at |by )(?:12 )?|12 )midnight(?= )/i, tonight = / tonight /i.test(` ${input} `);
  // "tomorrow morning at 7": the part of the day settles the hour. It is set aside as one mark, and put back if there is no time for it to settle.
  let ofDay = false;      // "friday night": the night that begins then, so its small hours are on the next date
  t = t.replace(new RegExp(`(?: (today|tomorrow|${DAYS.join('|')}))? ((?:in the |this )?(?:early |late )?${PART}|(?:in|during) the (?:middle of the )?night|(?:late )?at night|after midnight|in the (?:small|early|wee) hours(?: of the morning)?)(?= )`, 'gi'), (m, day, words, p) => {
    if (part || (!day && !/^(?:in|this|during|after)\b|at night$/i.test(words))) return m;
    part = (p || (/night/i.test(words) ? 'night' : 'morning')).toLowerCase(); said = words; ofDay = !!day && /^(?:late )?night$/i.test(words); return `${day ? ` ${day}` : ''} \u0001`; });
  part ||= (t.match(new RegExp(` (?:every|each) ${PART} `, 'i')) || t.match(/^ (?:early )?(morning) /i))?.[1].toLowerCase();
  const today = dayOf(now), take = (re, fn) => { const m = t.match(re); if (m && fn(m) !== false) t = t.replace(m[0], ' '); return !!m; };
  take(/ (?:on |by )?(today|tonight|tomorrow|(?:next |this )?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday))(?= )/i, (m) => {
    const w = m[1].toLowerCase(); if (w === 'today' || w === 'tonight') due = today; else if (w === 'tomorrow') due = addDays(today, 1);
    else { const d = DAYS.indexOf(w.split(' ').at(-1)), n = (d - new Date(now).getDay() + 7) % 7 || 7; due = addDays(today, n + (w.startsWith('next ') && n < 7 && d > new Date(now).getDay() ? 7 : 0)); }
  });
  if (!due) take(/ (?:on |by )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?(?= )/i, (m) => { const mo = MONTHS.indexOf(m[1].toLowerCase()), d = Number(m[2]), y = new Date(now).getFullYear(); if (d < 1 || d > 31) return false; const x = dayOf(new Date(y, mo, d, 12).getTime()); due = x < today ? dayOf(new Date(y + 1, mo, d, 12).getTime()) : x; });
  if (!due) take(new RegExp(` (?:on |by )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${FULL})(?= )`, 'i'), (m) => { if (/^may$/i.test(m[2]) && !/^ (?:on|by) /i.test(m[0]) && !new RegExp(`^${THEN}`, 'i').test(t.slice(m.index + m[0].length))) return false; const x = onDay(MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), Number(m[1]), now); if (!x) return false; due = x; });
  if (!due) take(new RegExp(` (?:(?:on|by) (\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?= )|(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?${THEN})`, 'i'), (m) => { const a = Number(m[1] || m[4]), b = Number(m[2] || m[5]), y = m[3] || m[6]; if (a === 24 && b === 7 && !y) return false; const [mo, d] = a > 12 || (dmy && b <= 12) ? [b, a] : [a, b]; if (mo < 1 || mo > 12 || d < 1) return false; const x = onDay(mo - 1, d, now, y ? Number(y.length === 2 ? `20${y}` : y) : null); if (!x) return false; due = x; });
  if (!due) take(half, () => { at = now + 18e5; due = dayOf(at); });
  if (!due) take(/ in (?:an?|one) (minute|hour|day|week)(?= )/i, (m) => { const u = m[1][0].toLowerCase(); if (u === 'd' || u === 'w') due = addDays(today, u === 'w' ? 7 : 1); else { at = now + (u === 'h' ? 36e5 : 6e4); due = dayOf(at); } });
  if (!due) take(/ in (\d{1,3}) (minutes?|mins?|hours?|days?|weeks?)(?= )/i, (m) => { const n = Number(m[1]), u = m[2][0].toLowerCase(); if (u === 'd' || u === 'w') due = addDays(today, n * (u === 'w' ? 7 : 1)); else { at = now + n * (u === 'h' ? 36e5 : 6e4); due = dayOf(at); } });
  if (!at) take(noon, () => { const [y, mo, d] = (due || today).split('-').map(Number); at = new Date(y, mo - 1, d, 12).getTime(); if (!due && at <= now) at = new Date(y, mo - 1, d + 1, 12).getTime(); due = dayOf(at); });
  if (!at) take(midnight, () => { const [y, mo, d] = (due || today).split('-').map(Number); at = new Date(y, mo - 1, d, 24).getTime(); due = dayOf(at); });
  if (!at) take(/ (?:at |@ ?)(\d{1,2})(?::(\d{2}))? ?(am|pm)?(?= )|(?<= )(\d{1,2})(?::(\d{2}))? ?(am|pm)(?= )/i, (m) => {
    let h = Number(m[1] || m[4]); const mi = Number(m[2] || m[5] || 0), ap = (m[3] || m[6] || '').toLowerCase(); if (h > 23 || mi > 59 || (ap && (h > 12 || h < 1))) return false;
    if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; const night = part === 'night' || (!part && tonight);
    if (!ap && h === 12 && (night || part === 'evening')) h = 24;
    else if (night && (ap === 'am' ? h < 6 : !ap && h >= 1 && h < (ofDay || tonight ? 5 : 6))) { const [y, mo, d] = (due || today).split('-').map(Number); if ((ofDay && due !== today) || (due === today && new Date(y, mo - 1, d, h, mi).getTime() <= now)) h += 24; }      // "at 1 in the night" is 1 AM
    else if (!ap && part) { if (part !== 'morning' && h >= 1 && h < 12) h += 12; } else if (!ap && h >= 1 && (h <= 7 || (h < 12 && tonight))) h += 12;        // "at 5" is the afternoon
    const [y, mo, d] = (due || today).split('-').map(Number); at = new Date(y, mo - 1, d, h, mi).getTime(); if (!due && at <= now) at = new Date(y, mo - 1, d + 1, h, mi).getTime(); due = dayOf(at);
  });
  t = t.replace('\u0001', () => (at ? '' : said));
  return { text: clip(t.replace(/^ *remind me (?:to |about )?/i, ' '), 200), due, at };
}

// ── What is on today ──
export function agenda(work, goals = [], now = Date.now()) {
  const w = workOf(work), today = dayOf(now), week = addDays(today, 7), open = w.tasks.filter((t) => !t.done);
  const steps = [...w.projects.filter((p) => p.status === 'active').map((p) => [p, 'project']), ...(goals || []).filter((g) => !g.done).map((g) => [g, 'goal'])].flatMap(([o, kind]) => (o.steps || []).filter((s) => !s.done && s.due).map((s) => ({ ...s, step: true, kind, parent: o.id, of: o.name || o.text })));
  const all = [...open, ...steps], sort = (l) => l.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.at || Infinity) - (b.at || Infinity) || a.ts - b.ts);
  return { earlier: sort(all.filter((t) => t.due && t.due < today)), today: sort(all.filter((t) => t.due === today)), soon: sort(all.filter((t) => t.due > today && t.due <= week)), later: sort(all.filter((t) => !t.due || t.due > week)), done: w.tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)) };
}
// Where a project stands, from what is recorded. No AI, so nothing is made up.
export function whereWeAre(p, tasks = []) {
  const mine = tasks.filter((t) => t.projectId === p.id), steps = p.steps || [], last = [...steps, ...mine].filter((x) => x.done && x.doneAt).sort((a, b) => b.doneAt - a.doneAt)[0];
  const next = steps.find((s) => !s.done), task = mine.filter((t) => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))[0];
  return { last: last?.text || null, next: next?.text || null, task: task?.text || null, note: p.notes?.[0]?.text || null };
}

// ── Who knows ──
// 'all' means everyone who was here when that was decided, not whoever joins later.
const since = (item) => item?.edits?.with || item?.ts || 0;
export const knows = (item, compId, mode, living, joinedAt = 0) => { const w = item?.with ?? 'all'; return (w === 'all' && !(joinedAt && since(item) < joinedAt)) || w !== 'all' && (mode === 'group' ? (living || []).length > 0 && living.every((id) => w.includes(id)) : w.includes(compId)); };
// When someone new joins, what 'everyone' knew stays with those who were here.
export function beforeJoining(work, ids, now = Date.now()) { if (!work) return work; const w = workOf(work), fix = (l) => l.map((x) => (x.with === 'all' ? changed(x, { ...x, with: ids }, now) : x)); return { ...w, tasks: fix(w.tasks), projects: fix(w.projects.map((p) => ({ ...p, steps: (p.steps || []).map((s) => (s.with === 'all' ? { ...s, with: ids } : s)), notes: (p.notes || []).map((n) => ((n.with ?? 'all') === 'all' ? { ...n, with: ids } : n)) }))) }; }
// A task or note inside a project needs both: the project shared, and itself shared.
export const knowsAll = (work, item, compId, mode, living, joinedAt = 0) => { const p = item.projectId && workOf(work).projects.find((x) => x.id === item.projectId); return knows(item, compId, mode, living, joinedAt) && (!item.projectId || (!!p && knows(p, compId, mode, living, joinedAt))); };       // its project is gone: nobody's
export function visibleWork(work, goals, { compId, mode, living, rules, joinedAt = 0 }) {
  const w = workOf(work), who = { id: compId, mode }, ok = (t, made) => !offLimits(rules, t, who) && !(made && (forgottenText(rules, t) || !fineToKeep(t)));      // made: a companion wrote it down from a chat
  const projects = can(w, 'projects') ? w.projects.filter((p) => p.status !== 'done' && knows(p, compId, mode, living, joinedAt) && ok(p.name)).map((p) => ({ ...p, about: ok(p.about) ? p.about : '', steps: (p.steps || []).filter((s) => ok(s.text, s.by) && (!s.with || knows(s, compId, mode, living, joinedAt))), notes: (p.notes || []).filter((n) => ok(n.text, n.by) && (!n.by || memoryOn(rules)) && knows(n, compId, mode, living, joinedAt)) })) : [], ids = new Set(projects.map((p) => p.id));
  const tasks = can(w, 'tasks') ? w.tasks.filter((t) => ok(t.text, t.from) && knows(t, compId, mode, living, joinedAt) && (!t.projectId || ids.has(t.projectId))) : [];
  return { projects, tasks, goals: can(w, 'tasks') ? (goals || []).filter((g) => ok(g.text) && !(mode === 'group' && !fineToKeep(g.text)) && !(joinedAt && (g.ts || 0) < joinedAt)).map((g) => ({ ...g, steps: (g.steps || []).filter((s) => ok(s.text)) })) : [] };
}

// What a companion is told. The project in hand first, then what fits the talk.
export function workBlock(v, { name = 'them', about = '', focusId = null, now = Date.now() } = {}) {
  if (!v) return '';
  const topic = words(about), fits = (t) => words(t).filter((x) => topic.includes(x)).length, today = dayOf(now), when = (t) => (t.due ? ` (${t.due < today ? 'from earlier' : t.due === today ? 'today' : t.due})` : '');
  const ranked = v.projects.filter((p) => p.status === 'active').map((p) => [p.id === focusId ? 99 : fits(`${p.name} ${p.about}`) * 3 + (p.steps || []).reduce((n, s) => n + fits(s.text), 0), p]).sort((a, b) => b[0] - a[0] || (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  const full = ranked.filter(([s]) => s > 0).slice(0, 1).map((x) => x[1]), named = ranked.filter(([, p]) => !full.includes(p)).slice(0, 4).map((x) => x[1]), out = [];
  for (const p of full) {
    const s = whereWeAre(p, v.tasks), g = progress(p, v.tasks), open = v.tasks.filter((t) => t.projectId === p.id && !t.done).slice(0, 6);
    out.push(`PROJECT "${p.name}"${p.id === focusId ? ` (what you and ${name} are working on right now)` : ''}${p.about ? `: ${p.about}` : ''}. ${g.of ? `${g.done} of ${g.of} done.` : ''}${s.last ? ` Last finished: ${s.last}.` : ''}`);
    const steps = (p.steps || []).filter((x) => !x.done).slice(0, 4); if (steps.length) out.push(`Next milestones: ${steps.map((x) => x.text + when(x)).join('; ')}`);
    if (open.length) out.push(`Open tasks: ${open.map((t) => t.text + when(t)).join('; ')}`);
    if (p.notes?.length) out.push(`Notes and decisions so far: ${p.notes.slice(0, 5).map((n) => n.text).join(' | ')}`);
  }
  if (named.length) out.push(`${full.length ? 'Other projects' : 'Projects'}: ${named.map((p) => p.name).join(', ')}`);
  const soon = v.tasks.filter((t) => !t.done && !full.some((p) => p.id === t.projectId) && ((t.due && t.due <= addDays(today, 1)) || fits(t.text))).sort((a, b) => fits(b.text) - fits(a.text)).slice(0, 6); if (soon.length) out.push(`On ${name}'s list: ${soon.map((t) => t.text + when(t)).join('; ')}`);
  const goals = (v.goals || []).filter((g) => !g.done).sort((a, b) => fits(b.text) - fits(a.text)).slice(0, 3); if (goals.length) out.push(`Goals: ${goals.map((g) => { const n = (g.steps || []).find((s) => !s.done); return g.text + (n ? ` (next: ${n.text})` : ''); }).join('; ')}`);
  return out.length ? `\n${name}'S PLAN (kept by the app; this is the real state, so go by it and not by memory). Help with the actual work when it comes up: draft, decide, break things down. Don't bring it up as a reminder and never scold about what isn't done.\n${out.join('\n')}` : '';
}

// ── What companions can do ──
// "2026-12-31" alone is a day, not midnight somewhere else in the world.
const clock = (at) => (/\d{4}-\d{2}-\d{2}[T ]\d{1,2}/.test(String(at || '')) ? Date.parse(at) || null : null);
// Carries out one instruction from a companion's reply. Returns null when it
// can't be done, so the screen never claims something that didn't happen.
const same = (a, b) => { const p = words(a), q = words(b), n = p.filter((x) => q.includes(x)).length; return n ? n / Math.max(1, Math.min(p.length, q.length)) + n / Math.max(p.length, q.length) / 10 : 0; };
const fitting = (a, b) => { const p = words(a), q = words(b), n = p.filter((x) => q.includes(x)).length; return n > 0 && n === Math.min(p.length, q.length); };   // one says nothing the other doesn't: "chapter three" is not "chapter one"
const best = (list, text, key) => { const r = list.filter((x) => fitting(key(x), text)).map((x) => [same(key(x), text), x]).sort((a, b) => b[0] - a[0]); return r.length && (r.length === 1 || r[0][0] > r[1][0]) ? r[0][1] : null; };   // only when it is clear which one
// The same words for another time are another reminder: tablets at 8 and at 20 (L4). Without a time, they are the same.
const minute = (x) => (x ? Math.floor(x / 6e4) : null), sameTime = (t, at, day) => (!at && !day) || (minute(t.at) === minute(at) && (t.due || null) === (day || (at ? dayOf(at) : null)));
// What was said raises the danger question: nothing is written down without a yes meanwhile (R19-3).
const RAISED = new Set(['ask', 'sure']);
export function carryOut(work, a0, { comp, mode, living = [], msgId, conv, rules, now = Date.now(), msgs = null, sure = false, minor = false, look }) {
  const a = msgs && a0.text && ['task', 'reminder'].includes(a0.type) ? { ...a0, text: fuller(a0.text, msgs) } : a0;
  // Only what this companion may see: not what is from before they joined, private to
  // someone else, or about something blocked.
  const w = workOf(work), sees = visibleWork(w, [], { compId: comp.id, mode, living, rules, joinedAt: comp.joinedAt }), said = a.text || a.title, who = reviewOn(rules) && sensitive(said) ? [] : mode === 'group' ? 'all' : [comp.id], from = { conv, id: msgId, by: comp.id };
  const project = a.project ? best(sees.projects, a.project, (p) => p.name) : null;
  // Card numbers, passwords, and anything that could hurt someone. What isn't clear waits
  // for the person's own yes (`sure`, from the card), and is asked again then.
  const words = a.type === 'done' ? 'ok' : a.type === 'move' ? mayMake(said, msgs, { risk: a.risk ?? null }) : mayCarry([said, a.notes, a.location].filter(Boolean).join('. '), msgs, { risk: a.risk ?? null, minor }), gate0 = look === undefined || a.type === 'done' || a.type === 'move' ? words : weigh(words, look, [said, a.notes].filter(Boolean).join('. '), msgs), first = () => raised && gate0 === 'ask' && sure, raised = a.type !== 'done' && !!msgs && RAISED.has(doubtIn(msgs, now)), gate = raised && gate0 === 'ask' && sure && !saidNo(msgs, now) ? 'wait' : raised && gate0 === 'ok' ? 'ask' : gate0;      // a yes on the card is no answer to "is anyone in danger?": that comes first (outside review of 893324a)
  if (neverKeep(said) || gate === 'no') return null;      // `look`: the second AI's answer (planlook.js)
  const only = !who.length && who !== 'all';                                    // sensitive: only the person sees it until they share it
  const stay = gate === 'wait' || (gate === 'ask' && !sure), held = () => ({ work: w, did: { kind: 'held', ...(gate === 'wait' ? { wait: true, ...(first() ? { first: true } : {}) } : {}), text: clip(said, 200), ask: { type: a.type, text: clip(said, 400), ...(a.at ? { at: a.at } : {}), ...(a.due ? { due: a.due } : {}), ...(a.project ? { project: a.project } : {}), ...(a.risk ? { risk: String(a.risk).slice(0, 12) } : {}) } } });
  if ((a.type === 'task' || a.type === 'reminder') && can(w, 'tasks')) {
    const at = clock(a.at), day = goodDay(String(a.due || '').slice(0, 10)) || (at ? null : goodDay(String(a.at || '').slice(0, 10))), text = clip(a.text || a.title, 200); if (!text || (at && day && dayOf(at) !== day) || (a.type === 'reminder' && (!at || at < now - 6e4))) return null;
    const twin = sees.tasks.find((t) => !t.done && t.text.toLowerCase() === text.toLowerCase() && (t.projectId || null) === (project?.id || null) && (now - t.ts < 6e5 || !!at) && sameTime(t, at, day)); if (twin) return { work: w, did: { kind: 'already', task: twin.id, text: twin.text } };
    if (stay) return held(); const t = newTask(text, { at, due: day, projectId: project?.id, with: who, from }, now); return { work: { ...w, tasks: [t, ...w.tasks] }, did: { kind: 'added', task: t.id, text: t.text, ...(t.at ? { at: t.at } : {}), project: project?.name, ...(only ? { only } : {}) } };
  }
  if (a.type === 'done' && can(w, 'tasks')) {
    if (a.project && !project) return null;
    const t = best(sees.tasks.filter((x) => !x.done && (!project || x.projectId === project.id)), a.text, (x) => x.text); if (t) return { work: { ...w, tasks: put(w.tasks, tick(w.tasks.find((x) => x.id === t.id), now), now) }, did: { kind: 'done', task: t.id, text: t.text } };
    // The same milestone in two projects: none, unless they said which one.
    const fits = sees.projects.filter((p) => !project || p.id === project.id).map((p) => ({ p, s: best((p.steps || []).filter((x) => !x.done), a.text, (x) => x.text) })).filter((x) => x.s); if (fits.length !== 1) return null;
    for (const { p, s } of fits) { { const real = w.projects.find((x) => x.id === p.id); return { work: { ...w, projects: put(w.projects, { ...real, steps: real.steps.map((x) => (x.id === s.id ? tick(x, now) : x)) }, now) }, did: { kind: 'done', project: p.name, projectId: p.id, step: s.id, text: s.text } }; } }
    return null;
  }
  // Another day or time for something on the list. Its reminder moves with it.
  if (a.type === 'move' && can(w, 'tasks')) {
    const t = best(sees.tasks.filter((x) => !x.done), a.text, (x) => x.text), at = clock(a.at), day = goodDay(String(a.due || '').slice(0, 10)) || (at ? dayOf(at) : goodDay(String(a.at || '').slice(0, 10))); if (!t || !day || (at && dayOf(at) !== day) || day < dayOf(now) || (at && at < now - 6e4)) return null;
    const real = w.tasks.find((x) => x.id === t.id), old = real.at ? new Date(real.at) : null, [y, mo, d] = day.split('-').map(Number), next = at || (old ? new Date(y, mo - 1, d, old.getHours(), old.getMinutes()).getTime() : null); if (next && next < now - 6e4) return null;
    if (real.due === day && (real.at || null) === next) return { work: w, did: { kind: 'already', task: real.id, text: real.text } };
    return { work: { ...w, tasks: put(w.tasks, { ...real, due: day, at: next }, now) }, did: { kind: 'moved', task: real.id, text: real.text, due: day, at: next, was: { due: real.due || null, at: real.at || null } } };
  }
  // A milestone for a project they are planning together.
  if (a.type === 'step' && can(w, 'projects') && project && clip(a.text, 160)) {
    const real = w.projects.find((x) => x.id === project.id), text = clip(a.text, 160), twin = (project.steps || []).find((x) => x.text.toLowerCase() === text.toLowerCase()); if ((real.steps || []).length >= 60) return null;
    if (twin) return { work: w, did: { kind: 'already', projectId: real.id, project: real.name, text: twin.text } };
    if (stay) return held(); const s = { ...newStep(text, String(a.due || '').slice(0, 10), now), by: comp.id, ...(who === 'all' ? {} : { with: who }) }; return { work: { ...w, projects: put(w.projects, { ...real, steps: [...(real.steps || []), s] }, now) }, did: { kind: 'step', projectId: real.id, project: real.name, step: s.id, text: s.text, ...(only ? { only } : who !== 'all' ? { mine: true } : {}) } };
  }
  if (a.type === 'note' && can(w, 'projects') && project && clip(a.text, 400)) { if (stay) return held(); const real = w.projects.find((x) => x.id === project.id), n = newNote(a.text, comp.id, now, who); return { work: { ...w, projects: put(w.projects, { ...real, notes: [n, ...(real.notes || [])] }, now) }, did: { kind: 'note', projectId: project.id, project: project.name, note: n.id, text: n.text, ...(only ? { only } : {}) } }; }
  return null;
}
// Does a reply say it changed the plan? Used to tell the person when nothing did.
// The speaker, or the item itself, must be what it is about: "The concert was
// cancelled" says nothing about the Plan. Patterns, so they miss some and misread some.
const V = "(?:added|saved|set|put|noted|logged|ticked|crossed|checked|marked|jotted|popped|stuck|scheduled|rescheduled|booked|removed|deleted|cleared|cancell?ed|updated|created|renamed|archived|moved|pencill?ed|taken|took|made|written|dropped)", ITEM = "(?:task|reminder|note|milestone|list|to-?do(?: list)?|plan|project|calendar|event|timer|focus session|session|goal)", MINE = "(?:your|the|that|this|a|it to|it on|it in)", IT = "(?:it|that|this|they|both|all|everything)";
const WHEN_ = "(?:for|to|on|at) (?:today|tonight|tomorrow|noon|midnight|\\d|(?:next |this )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)";
const CLAIM = [
  `^(?:(?:all|ok(?:ay)?|sure|yep|yes|done|great|got it|there|perfect)[,!. ]+)*(?:i(?:'ve| have)?|i(?:'ll| will)|just|consider it) (?:just |now |already |gone ahead and |went ahead and )*(?:${V}|add|save|set|put|schedule|book|remove|delete|cancel|update|move|mark|tick|cross)\\b[^.!?\\n]{0,70}\\b(?:${ITEM}s?|off for you|off your list|as (?:done|complete|finished)|(?:a )?note of (?:it|that|this))\\b`,
  `^(?:(?:all|ok(?:ay)?|sure|yep|yes|done|great|there)[,!. ]+)*(?:i(?:'ve| have)?|just) (?:just |now |already )*(?:scheduled|rescheduled|booked|moved|set|pencill?ed)\\b[^.!?\\n]{0,40}\\b${WHEN_}\\b`,
  `^(?:(?:all|ok(?:ay)?|sure|yep|yes|great|there|done)[,!. ]+)*(?:${V}) [^.!?\\n]{1,50}\\b(?:to|on|off|from|in|as) (?:your |the )?(?:${ITEM}s?|done|complete)\\b`,
  `^(?:(?:all|ok(?:ay)?|sure|yep|yes|great|there)[,!. ]+)*(?:${V})(?: (?:it|that|this|them|the task|the reminder|that task))?(?: (?:off|to|on|in|for|from)\\b[^.!?\\n]{0,40})?$`,
  `^(?:(?:all|ok(?:ay)?|sure|yep|yes|great|there|done)[,!. ]+)*(?:your |the |that |a )?(?:new )?${ITEM}s?(?:'s| is| are| has been| have been)? (?:all |now )?(?:${V}|up to date|on|started|running)\\b(?! (?:by|that|which|you|too|so))`,
  `^(?:(?:all|ok(?:ay)?|sure|yep|yes|great|there|done)[,!. ]+)*${IT}(?:'s| is|'re| are| has been|'s been) (?:all |now |already )*(?:(?:on|in|off) (?:your|the) ${ITEM}|${V})\\b(?! (?:by|too|so))`,
  `\\bi(?:'ll| will) remind you (?:at|on|to|in|tomorrow|tonight|when)\\b`, `^(?:[a-z']+ ){1,4}(?:'s |is |are )?(?:now )?(?:on|off) (?:your|the) (?:list|plan) now$`, `^(?:[a-z']+ )(?:is|are|'s) (?:now )?on your (?:list|plan)$`,
].map((x) => new RegExp(x, 'i'));
const NOTDONE = /^\W*(?:you|want|should|shall|do you|did you|could|if|when|once|have you|can|no|never)\b|\b(?:you(?:'ve| have)? (?:just )?(?:added|scheduled|booked|removed|deleted|moved|set|saved|put|ticked)|can't|cannot|couldn't|didn't|haven't|won't|not on|isn't|wasn't|in my head|my mind|(?:the|a) mood|myself|my own|wish i|if i)\b/i;
export const claimsDone = (t) => (String(t || '').replace(/[’‘]/g, "'").match(/[^.!?\n]+[.!?]*/g) || []).some((x) => { const s = x.trim().replace(/[.!…\s✦✓]+$/u, ''); return !x.includes('?') && !NOTDONE.test(s) && CLAIM.some((c) => c.test(s)); });
// "Undo" on the card. Returns the work and any id that must stay gone.
// `none`: there was nothing left to take back, or it was changed since and stays as it is.
export function takeBack(work, did, now = Date.now()) { const r = reversed(work, did, now); return r.none || JSON.stringify(workOf(work)) === JSON.stringify(r.work) ? { ...r, none: true } : r; }
function reversed(work, did, now) {
  const w = workOf(work); if (did.kind === 'already' || did.kind === 'held') return { work: w, gone: [], none: true };
  if (did.kind === 'added') return { work: { ...w, tasks: w.tasks.filter((t) => t.id !== did.task) }, gone: [did.task] };
  if (did.kind === 'done' && did.task) { const t = w.tasks.find((x) => x.id === did.task); return { work: t?.done ? { ...w, tasks: put(w.tasks, tick(t, now), now) } : w, gone: [] }; }
  if (did.kind === 'moved') { const t = w.tasks.find((x) => x.id === did.task); return { work: t && t.due === did.due && (t.at || null) === (did.at || null) ? { ...w, tasks: put(w.tasks, { ...t, ...did.was }, now) } : w, gone: [] }; }      // changed again since: left alone
  const p = w.projects.find((x) => x.id === did.projectId); if (!p) return { work: w, gone: [] };
  if (did.kind === 'done') return { work: { ...w, projects: put(w.projects, { ...p, steps: p.steps.map((s) => (s.id === did.step && s.done ? tick(s, now) : s)) }, now) }, gone: [] };
  if (did.kind === 'step') return { work: { ...w, projects: put(w.projects, { ...p, steps: (p.steps || []).filter((s) => s.id !== did.step) }, now) }, gone: [did.step] };
  return { work: { ...w, projects: put(w.projects, { ...p, notes: p.notes.filter((n) => n.id !== did.note) }, now) }, gone: [did.note] };
}

// Reminders due within the window. The same rule in the app and on the server.
export const dueTasks = (work, now, ahead, msgs = null, minor = false) => workOf(work).tasks.filter((t) => !t.done && t.at && t.at > now - 10 * 6e4 && t.at - now <= ahead && !taskHeld(t, msgs, minor));
// Saved earlier, and not reminded of any more because carrying it out could hurt someone.
// It stays on the list and says so, and other words bring the reminder back.
export const pausedTasks = (work, now, ahead = 65 * 6e4, msgs = null, minor = false) => workOf(work).tasks.filter((t) => !t.done && t.at && t.at > now - 10 * 6e4 && t.at - now <= ahead && taskHeld(t, msgs, minor));

// ── Two devices, and deleting a companion ──
const age = (x) => x.updatedAt || x.doneAt || x.ts || 0;
const when = (x, k) => x.edits?.[k] ?? (x.edits ? x.ts || 0 : age(x));
const touch = (x) => x.updatedAt || x.doneAt || 0;            // never changed since it was made: 0
const width = (w) => (w === 'all' ? Infinity : (w || []).length);
// One item from two devices: each field from whoever changed it last. If that
// was the same moment, fewer people knowing wins, and otherwise a fixed choice,
// so every device settles on the same one.
export function mergeItem(a, b) {
  if (js(a) === js(b)) return a;
  const out = {}, edits = { ...(b.edits || {}) }; for (const [k, v] of Object.entries(a.edits || {})) edits[k] = Math.max(v, edits[k] || 0);
  // The day and the reminder's time are one choice: both come from whoever chose last.
  const pair = (x) => Math.max(when(x, 'due'), when(x, 'at')), dated = pair(a) === pair(b) ? js([a.due, a.at]) >= js([b.due, b.at]) : pair(a) > pair(b);
  if (edits.due || edits.at) edits.due = edits.at = Math.max(edits.due || 0, edits.at || 0);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)].sort())) {
    if (k === 'due' || k === 'at') { const v = (dated ? a : b)[k]; if (v !== undefined) out[k] = v; continue; }
    if (['steps', 'notes', 'cut', 'edits'].includes(k)) continue;
    const x = when(a, k), y = when(b, k), tie = k === 'with' && width(a[k]) !== width(b[k]) ? width(a[k]) < width(b[k]) : js(a[k]) >= js(b[k]);
    const v = k === 'ts' ? Math.min(a.ts || Infinity, b.ts || Infinity) : k === 'updatedAt' || k === 'nudgedAt' ? Math.max(a[k] || 0, b[k] || 0) : (x === y ? tie : x > y) ? a[k] : b[k]; if (v !== undefined) out[k] = v;
  }
  const cut = [...new Set([...(a.cut || []), ...(b.cut || [])])].sort(), gone = new Set(cut);
  for (const k of ['steps', 'notes']) if (a[k] || b[k]) { const m = new Map(); for (const x of [...(a[k] || []), ...(b[k] || [])]) { const had = m.get(x.id); if (!gone.has(x.id)) m.set(x.id, !had ? x : touch(x) !== touch(had) ? (touch(x) > touch(had) ? x : had) : js(x) > js(had) ? x : had); } out[k] = [...m.values()].sort((x, y) => (k === 'steps' ? (x.ts || 0) - (y.ts || 0) : (y.ts || 0) - (x.ts || 0)) || (x.id < y.id ? -1 : 1)); }
  return { ...out, ...(a.edits || b.edits ? { edits: Object.fromEntries(Object.entries(edits).sort(([p], [q]) => (p < q ? -1 : 1))) } : {}), ...(cut.length ? { cut } : {}) };
}
export const mergeItems = (a, b, gone) => { const m = new Map(); for (const x of [...(b || []), ...(a || [])]) if (!gone.has(x.id)) m.set(x.id, m.has(x.id) ? mergeItem(x, m.get(x.id)) : x); return [...m.values()].map((x) => (x.notes?.some((n) => gone.has(n.id)) || x.steps?.some((n) => gone.has(n.id)) ? { ...x, notes: (x.notes || []).filter((n) => !gone.has(n.id)), steps: (x.steps || []).filter((n) => !gone.has(n.id)) } : x)).sort((x, y) => (y.ts || 0) - (x.ts || 0) || (x.id < y.id ? -1 : 1)); };
export function mergeWork(a, b, gone) {
  if (!a && !b) return undefined; const x = workOf(a), y = workOf(b), cans = { ...y.can };
  for (const [k, v] of Object.entries(x.can)) if (!cans[k] || (v.at || 0) > (cans[k].at || 0) || ((v.at || 0) === (cans[k].at || 0) && v.on === false)) cans[k] = v;   // same moment: off wins
  return { tasks: mergeItems(x.tasks, y.tasks, gone), projects: mergeItems(x.projects, y.projects, gone), can: cans };
}
export function workWithout(work, compId) {
  if (!work) return work; const w = workOf(work), cut = (x) => (Array.isArray(x.with) && x.with.includes(compId) ? { ...x, with: x.with.filter((i) => i !== compId) } : x);
  return { ...w, tasks: w.tasks.map((t) => cut(t.from?.by === compId ? { ...t, from: null } : t)), projects: w.projects.map((p) => cut({ ...p, steps: (p.steps || []).map((s) => cut(s.by === compId ? { ...s, by: null } : s)), notes: (p.notes || []).map((n) => cut(n.by === compId ? { ...n, by: null } : n)) })) };
}

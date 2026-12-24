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
import { words, offLimits, forgottenText } from './memoryrules.js';
import { can } from './abilities.js';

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
export const put = (list, item, now = Date.now()) => { const next = { ...item, updatedAt: Math.max(now, (item.updatedAt || 0) + 1) }; return (list || []).some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? next : x)) : [next, ...(list || [])]; };
export const tick = (item, now = Date.now()) => ({ ...item, done: !item.done, doneAt: item.done ? 0 : now });
export const progress = (p, tasks = []) => { const all = [...(p.steps || []), ...tasks.filter((t) => t.projectId === p.id)]; return { done: all.filter((x) => x.done).length, of: all.length }; };

// "call the vet friday at 3pm" -> the text, the day and the time. English only;
// anything it doesn't understand stays in the text.
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function readWhen(input, now = Date.now()) {
  let t = ` ${clip(input, 220)} `, due = null, at = null; const today = dayOf(now), take = (re, fn) => { const m = t.match(re); if (m && fn(m) !== false) t = t.replace(m[0], ' '); return !!m; };
  take(/ (?:on |by )?(today|tonight|tomorrow|(?:next |this )?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday))(?= )/i, (m) => {
    const w = m[1].toLowerCase(); if (w === 'today' || w === 'tonight') due = today; else if (w === 'tomorrow') due = addDays(today, 1);
    else { const d = DAYS.indexOf(w.split(' ').at(-1)), n = (d - new Date(now).getDay() + 7) % 7 || 7; due = addDays(today, n + (w.startsWith('next ') && n < 7 && d > new Date(now).getDay() ? 7 : 0)); }
  });
  if (!due) take(/ (?:on |by )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?(?= )/i, (m) => { const mo = MONTHS.indexOf(m[1].toLowerCase()), d = Number(m[2]), y = new Date(now).getFullYear(); if (d < 1 || d > 31) return false; const x = dayOf(new Date(y, mo, d, 12).getTime()); due = x < today ? dayOf(new Date(y + 1, mo, d, 12).getTime()) : x; });
  if (!due) take(/ in (\d{1,3}) (minutes?|mins?|hours?|days?|weeks?)(?= )/i, (m) => { const n = Number(m[1]), u = m[2][0].toLowerCase(); if (u === 'd' || u === 'w') due = addDays(today, n * (u === 'w' ? 7 : 1)); else { at = now + n * (u === 'h' ? 36e5 : 6e4); due = dayOf(at); } });
  if (!at) take(/ (?:at |@ ?)(\d{1,2})(?::(\d{2}))? ?(am|pm)?(?= )|(?<= )(\d{1,2})(?::(\d{2}))? ?(am|pm)(?= )/i, (m) => {
    let h = Number(m[1] || m[4]); const mi = Number(m[2] || m[5] || 0), ap = (m[3] || m[6] || '').toLowerCase(); if (h > 23 || mi > 59 || (ap && (h > 12 || h < 1))) return false;
    if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; if (!ap && h >= 1 && (h <= 7 || (h < 12 && / (?:tonight|this evening) /i.test(` ${input} `)))) h += 12;        // "at 5" is the afternoon
    const [y, mo, d] = (due || today).split('-').map(Number); at = new Date(y, mo - 1, d, h, mi).getTime(); if (!due && at <= now) at = new Date(y, mo - 1, d + 1, h, mi).getTime(); due = dayOf(at);
  });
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
export const knows = (item, compId, mode, living) => { const w = item?.with ?? 'all'; return w === 'all' || (mode === 'group' ? (living || []).length > 0 && living.every((id) => w.includes(id)) : w.includes(compId)); };
// A task or note inside a project needs both: the project shared, and itself shared.
export const knowsAll = (work, item, compId, mode, living) => { const p = item.projectId && workOf(work).projects.find((x) => x.id === item.projectId); return knows(item, compId, mode, living) && (!p || knows(p, compId, mode, living)); };
export function visibleWork(work, goals, { compId, mode, living, rules }) {
  const w = workOf(work), who = { id: compId, mode }, ok = (t, made) => !offLimits(rules, t, who) && !(made && forgottenText(rules, t));      // made: a companion wrote it down from a chat
  const projects = can(w, 'projects') ? w.projects.filter((p) => p.status !== 'done' && knows(p, compId, mode, living) && ok(p.name)).map((p) => ({ ...p, about: ok(p.about) ? p.about : '', steps: (p.steps || []).filter((s) => ok(s.text)), notes: (p.notes || []).filter((n) => ok(n.text, n.by) && knows(n, compId, mode, living)) })) : [], ids = new Set(projects.map((p) => p.id));
  const tasks = can(w, 'tasks') ? w.tasks.filter((t) => ok(t.text, t.from) && knows(t, compId, mode, living) && (!t.projectId || ids.has(t.projectId) || !w.projects.some((p) => p.id === t.projectId))) : [];
  return { projects, tasks, goals: can(w, 'tasks') ? (goals || []).filter((g) => ok(g.text)).map((g) => ({ ...g, steps: (g.steps || []).filter((s) => ok(s.text)) })) : [] };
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
// Carries out one instruction from a companion's reply. Returns null when it
// can't be done, so the screen never claims something that didn't happen.
const same = (a, b) => { const p = words(a), q = words(b), n = p.filter((x) => q.includes(x)).length; return n ? n / Math.max(1, Math.min(p.length, q.length)) + n / Math.max(p.length, q.length) / 10 : 0; };
const best = (list, text, key) => { const r = list.map((x) => [same(key(x), text), x]).filter(([s]) => s >= 0.6).sort((a, b) => b[0] - a[0]); return r.length && (r.length === 1 || r[0][0] > r[1][0]) ? r[0][1] : null; };   // only when it is clear which one
export function carryOut(work, a, { comp, mode, living = [], msgId, conv, now = Date.now() }) {
  const w = workOf(work), sees = visibleWork(w, [], { compId: comp.id, mode, living }), who = mode === 'group' ? 'all' : [comp.id], from = { conv, id: msgId, by: comp.id };
  const project = a.project ? best(sees.projects, a.project, (p) => p.name) : null;
  if ((a.type === 'task' || a.type === 'reminder') && can(w, 'tasks')) {
    const at = Date.parse(a.at || '') || null, text = clip(a.text || a.title, 200); if (!text || (a.type === 'reminder' && (!at || at < now - 6e4))) return null;
    const t = newTask(text, { at, due: goodDay(String(a.due || '').slice(0, 10)), projectId: project?.id, with: who, from }, now); return { work: { ...w, tasks: [t, ...w.tasks] }, did: { kind: 'added', task: t.id, text: t.text, project: project?.name } };
  }
  if (a.type === 'done' && can(w, 'tasks')) {
    const t = best(sees.tasks.filter((x) => !x.done), a.text, (x) => x.text); if (t) return { work: { ...w, tasks: put(w.tasks, tick(w.tasks.find((x) => x.id === t.id), now), now) }, did: { kind: 'done', task: t.id, text: t.text } };
    for (const p of sees.projects) { const s = best((p.steps || []).filter((x) => !x.done), a.text, (x) => x.text); if (s) { const real = w.projects.find((x) => x.id === p.id); return { work: { ...w, projects: put(w.projects, { ...real, steps: real.steps.map((x) => (x.id === s.id ? tick(x, now) : x)) }, now) }, did: { kind: 'done', project: p.name, projectId: p.id, step: s.id, text: s.text } }; } }
    return null;
  }
  if (a.type === 'note' && can(w, 'projects') && project && clip(a.text, 400)) { const real = w.projects.find((x) => x.id === project.id), n = newNote(a.text, comp.id, now, who); return { work: { ...w, projects: put(w.projects, { ...real, notes: [n, ...(real.notes || [])] }, now) }, did: { kind: 'note', projectId: project.id, project: project.name, note: n.id, text: n.text } }; }
  return null;
}
// Does a reply say it changed the plan? Used to tell the person when nothing did.
const CLAIM = /\b(?:i(?:['’]ve| have)?|i(?:['’]ll| will)|just|all) (?:just |now |gone ahead and )*(?:added|add|set|saved|save|put|noted|ticked|checked|marked)\b[^.!?\n]{0,60}\b(?:list|reminder|project|plan|to-?dos?|tasks?|done|complete)\b|\breminder(?:['’]s| is) set\b|\bi(?:['’]ll| will) remind you (?:at|on|to|in|tomorrow|tonight)\b/i;
export const claimsDone = (t) => (String(t || '').match(/[^.!?\n]+[.!?]*/g) || []).some((x) => !x.includes('?') && CLAIM.test(x));
// "Undo" on the card. Returns the work and any id that must stay gone.
export function takeBack(work, did, now = Date.now()) {
  const w = workOf(work);
  if (did.kind === 'added') return { work: { ...w, tasks: w.tasks.filter((t) => t.id !== did.task) }, gone: [did.task] };
  if (did.kind === 'done' && did.task) { const t = w.tasks.find((x) => x.id === did.task); return { work: t?.done ? { ...w, tasks: put(w.tasks, tick(t, now), now) } : w, gone: [] }; }
  const p = w.projects.find((x) => x.id === did.projectId); if (!p) return { work: w, gone: [] };
  if (did.kind === 'done') return { work: { ...w, projects: put(w.projects, { ...p, steps: p.steps.map((s) => (s.id === did.step && s.done ? tick(s, now) : s)) }, now) }, gone: [] };
  return { work: { ...w, projects: put(w.projects, { ...p, notes: p.notes.filter((n) => n.id !== did.note) }, now) }, gone: [] };
}

// Reminders due within the window. The same rule in the app and on the server.
export const dueTasks = (work, now, ahead) => workOf(work).tasks.filter((t) => !t.done && t.at && t.at > now - 10 * 6e4 && t.at - now <= ahead);

// ── Two devices, and deleting a companion ──
const age = (x) => x.updatedAt || x.doneAt || x.ts || 0;
export const mergeItems = (a, b, gone) => { const m = new Map(); for (const x of [...(b || []), ...(a || [])]) { const had = m.get(x.id); if (!gone.has(x.id) && (!had || age(x) >= age(had))) m.set(x.id, x); } return [...m.values()].sort((x, y) => (y.ts || 0) - (x.ts || 0)); };
export function mergeWork(a, b, gone) {
  if (!a && !b) return undefined; const x = workOf(a), y = workOf(b), cans = { ...y.can };
  for (const [k, v] of Object.entries(x.can)) if (!cans[k] || (v.at || 0) >= (cans[k].at || 0)) cans[k] = v;
  return { tasks: mergeItems(x.tasks, y.tasks, gone), projects: mergeItems(x.projects, y.projects, gone), can: cans };
}
export function workWithout(work, compId) {
  if (!work) return work; const w = workOf(work), cut = (x) => (Array.isArray(x.with) && x.with.includes(compId) ? { ...x, with: x.with.filter((i) => i !== compId) } : x);
  return { ...w, tasks: w.tasks.map((t) => cut(t.from?.by === compId ? { ...t, from: null } : t)), projects: w.projects.map((p) => cut({ ...p, notes: (p.notes || []).map((n) => cut(n.by === compId ? { ...n, by: null } : n)) })) };
}

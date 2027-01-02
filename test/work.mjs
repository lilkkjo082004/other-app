// Tasks, projects, goals, notes of long chats, and what companions may do.
import { readWhen, dayOf, newTask, newProject, newStep, newNote, put, tick, agenda, whereWeAre, progress, knowsAll, visibleWork, workBlock, carryOut, takeBack, claimsDone, dueTasks, mergeWork, workWithout, workOf } from '../src/lib/work.js';
import { can, setCan, mayBring, STARTS, ABILITIES, whyText } from '../src/lib/abilities.js';
import { nextStretch, makeSegment, cleanSegments, notesFor, RECENT, BATCH } from '../src/lib/summaries.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { mergeSessions, eraseCompanion, GROUP, dmId } from '../src/lib/conversations.js';
import { addTopic, setLearning, addRemoved, isGone } from '../src/lib/memoryrules.js';
import { forgetMemory, listMemories } from '../src/lib/memorycenter.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { parseAction } from '../src/lib/actions.js';
import { buildReadableExport } from '../src/lib/dataexport.js';
let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const comp = (id, name) => ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} }), ava = comp('a', 'Ava'), ben = comp('b', 'Ben'), comps = [ava, ben], living = ['a', 'b'];
const say = (id, content, conv = GROUP, who, ts = Date.now()) => ({ id, role: who ? 'assistant' : 'user', ...(who ? { companion: who, companionId: who.id } : {}), content, ts, conversationId: conv });
const ask = (c, mode, o, msgs = [say('m', 'hi')]) => JSON.stringify(buildRequest(c, profileFor(c, { name: 'Sam', astrology: {} }, mode, { msgs, living, ...o }), msgs, comps, mode));

console.log('reading a day and a time');
{
  const wed = new Date(2026, 5, 10, 14, 0).getTime(), at = (d, h, m = 0) => new Date(2026, 5, d, h, m).getTime();
  for (const [t, text, due, when] of [['call the vet friday at 3pm', 'call the vet', '2026-06-12', at(12, 15)], ['buy milk', 'buy milk', null, null], ['pay rent tomorrow', 'pay rent', '2026-06-11', null], ['remind me to stretch in 20 minutes', 'stretch', '2026-06-10', wed + 12e5], ['movie tonight at 8', 'movie', '2026-06-10', at(10, 20)], ['gym at 7am', 'gym', '2026-06-11', at(11, 7)], ['dentist on jun 30', 'dentist', '2026-06-30', null], ['taxes by april 15', 'taxes', '2027-04-15', null], ['read chapter 3', 'read chapter 3', null, null], ['meet Al at the cafe', 'meet Al at the cafe', null, null], ['trip in 2 weeks', 'trip', '2026-06-24', null], ['standup wednesday 9am', 'standup', '2026-06-17', at(17, 9)]]) { const r = readWhen(t, wed); ok(r.text === text && r.due === due && r.at === when, `“${t}”`, JSON.stringify(r)); }
  const jan = (y, d, h = 0) => new Date(y, 0, d, h).getTime(), same = (list, dmy = false) => { for (const [t, text, due, when = null] of list) { const r = readWhen(t, wed, dmy); ok(r.text === text && r.due === due && r.at === when, `“${t}”`, JSON.stringify(r)); } };
  // The part of the day settles the hour, and only the words that say when are taken out.
  same([['gym tomorrow morning at 7', 'gym', '2026-06-11', at(11, 7)], ['gym at 7 in the morning', 'gym', '2026-06-11', at(11, 7)], ['gym friday morning at 7:30', 'gym', '2026-06-12', at(12, 7, 30)], ['wake me at 5 tomorrow morning', 'wake me', '2026-06-11', at(11, 5)], ['gym tomorrow at 7 a.m.', 'gym', '2026-06-11', at(11, 7)], ['morning run tomorrow at 7', 'morning run', '2026-06-11', at(11, 7)], ['water plants every morning at 7', 'water plants every morning', '2026-06-11', at(11, 7)],
    ['call mum friday evening at 8', 'call mum', '2026-06-12', at(12, 20)], ['meeting tomorrow afternoon at 1', 'meeting', '2026-06-11', at(11, 13)], ['movie tomorrow night at 9', 'movie', '2026-06-11', at(11, 21)], ['fireworks tonight at 12', 'fireworks', '2026-06-11', at(11, 0)], ['gym tomorrow morning at 7pm', 'gym', '2026-06-11', at(11, 19)], ['gym tomorrow at 7', 'gym', '2026-06-11', at(11, 19)],
    ['send the morning report tomorrow morning at 8', 'send the morning report', '2026-06-11', at(11, 8)], ['walk in the evening', 'walk in the evening', null], ['walk tomorrow evening', 'walk evening', '2026-06-11']]);
  same([['lunch tomorrow at noon', 'lunch', '2026-06-11', at(11, 12)], ['call in an hour', 'call', '2026-06-10', wed + 36e5], ['call in half an hour', 'call', '2026-06-10', wed + 18e5], ['trip in a week', 'trip', '2026-06-17'], ['dentist 1/14 at 3pm', 'dentist', '2027-01-14', jan(2027, 14, 15)], ['dentist 14 january', 'dentist', '2027-01-14'], ['dentist on 3/2', 'dentist', '2027-03-02'], ['add 1/2 cup sugar', 'add 1/2 cup sugar', null], ['be there 24/7', 'be there 24/7', null], ['buy 2 may flowers', 'buy 2 may flowers', null]]);
  same([['dentist on 3/2', 'dentist', '2027-02-03']], true);
  // In the night 1 to 5 are the small hours. "Friday night at 1" is the night that begins on Friday, so Saturday's date.
  same([['meds at 1 in the night', 'meds', '2026-06-11', at(11, 1)], ['meds tomorrow at 1 in the night', 'meds', '2026-06-11', at(11, 1)], ['meds at 5 in the night', 'meds', '2026-06-11', at(11, 5)], ['meds at 2 in the middle of the night', 'meds', '2026-06-11', at(11, 2)], ['meds at 1 at night', 'meds', '2026-06-11', at(11, 1)], ['meds at 9 at night', 'meds', '2026-06-10', at(10, 21)], ['meds at 12 at night', 'meds', '2026-06-11', at(11, 0)], ['meds at 1 after midnight', 'meds', '2026-06-11', at(11, 1)],
    ['meds tonight at 2:30', 'meds', '2026-06-11', at(11, 2, 30)], ['meds at 1am tonight', 'meds', '2026-06-11', at(11, 1)], ['meds friday night at 1', 'meds', '2026-06-13', at(13, 1)], ['meds tomorrow night at 1am', 'meds', '2026-06-12', at(12, 1)], ['meds every night at 1', 'meds every night', '2026-06-11', at(11, 1)], ['dinner tonight at 5', 'dinner', '2026-06-10', at(10, 17)], ['meds at 3 in the small hours', 'meds', '2026-06-11', at(11, 3)], ['meds tomorrow early morning at 5', 'meds', '2026-06-11', at(11, 5)],
    ['meds at midnight', 'meds', '2026-06-11', at(11, 0)], ['watch midnight mass at 11pm', 'watch midnight mass', '2026-06-10', at(10, 23)], ['walk the dog at night', 'walk the dog at night', null], ['night shift at 7', 'night shift', '2026-06-10', at(10, 19)]]);
  { const r = readWhen('meds tonight at 2', at(10, 0, 30)); ok(r.at === at(10, 2), 'said half an hour after midnight, “tonight at 2” is still this night', JSON.stringify(r)); }
}
console.log('tasks, projects, goals');
{
  const now = Date.now(), t = dayOf(now), p = { ...newProject('Garden shed', { with: ['a'] }), steps: [newStep('Pour the base', t), newStep('Raise the walls')], notes: [newNote('Cedar, not pine')] };
  const w = { ...workOf(), projects: [p], tasks: [newTask('Order cedar', { projectId: p.id }), newTask('Call mum', { due: t }), { ...newTask('Old thing'), due: '2020-01-01' }] }, a = agenda(w, [{ id: 'g', text: 'Run 5k', done: false, steps: [newStep('Run 2k', t)] }]);
  ok(a.today.length === 3 && a.earlier.length === 1 && a.later.length === 1, 'today holds tasks and milestones of projects and goals', JSON.stringify(a));
  p.steps[0] = tick(p.steps[0]); const s = whereWeAre(p, w.tasks); ok(s.last === 'Pour the base' && s.next === 'Raise the walls' && s.task === 'Order cedar' && s.note === 'Cedar, not pine' && progress(p, w.tasks).done === 1 && progress(p, w.tasks).of === 3, 'a project says where you left off, from what is recorded');
  ok(/Garden shed/.test(ask(ava, 'private', { work: w }, [say('m', 'back to the shed', dmId('a'))])) && /Cedar, not pine/.test(ask(ava, 'private', { work: w }, [say('m', 'back to the shed', dmId('a'))])), 'whoever it is shared with can pick it up');
  ok(!/Garden shed|cedar/i.test(ask(ben, 'private', { work: w }, [say('m', 'hey', dmId('b'))])) && !/Garden shed|cedar/i.test(ask(ava, 'group', { work: w })), 'nobody else hears of it, and it stays out of the group');
  ok(!/Garden/.test(ask(ava, 'private', { work: w, rules: addTopic({}, 'garden') }, [say('m', 'back to the shed', dmId('a'))])), 'a subject that is off limits is not sent, even from a project');
  ok(/Call mum/.test(ask(ben, 'group', { work: w })) && !/Old thing.*overdue/i.test(ask(ben, 'group', { work: w })), 'what is due is known, and never called overdue');
  ok(!/Call mum/.test(ask(ben, 'group', { work: setCan(w, 'tasks', false) })) && !/Garden shed/.test(ask(ava, 'private', { work: setCan(w, 'projects', false) }, [say('m', 'shed?', dmId('a'))])), 'turned off, companions don’t see them');
  ok(!knowsAll(w, { ...newTask('x', { projectId: p.id }) }, null, 'group', living), 'a reminder inside a private project counts as private');
  ok(/# |\*\*Garden shed\*\*/.test(buildReadableExport({ work: w, companions: comps, messages: [], profile: { name: "Sam" } })) && /Call mum/.test(buildReadableExport({ work: w, companions: comps, messages: [], profile: { name: "Sam" } })), 'a copy of everything has the plan in it');
}
console.log('what a companion does is real, or it doesn’t say so');
{
  const p = newProject('Novel'), q = { ...p, steps: [newStep('Finish chapter one'), newStep('Finish chapter two')] }, w0 = { ...workOf(), projects: [q], tasks: [newTask('Email the editor'), newTask('Email the landlord')] }, act = (a, mode = 'group', w = w0) => carryOut(w, a, { comp: ava, mode, living, msgId: 'm', conv: GROUP });
  const add = act({ type: 'task', text: 'Outline part two', project: 'novel' }); ok(add.work.tasks[0].projectId === p.id && add.did.project === 'Novel' && add.work.tasks[0].from.by === 'a', 'adds a task to the project that was named');
  const back = takeBack(add.work, add.did); ok(back.work.tasks.length === 2 && back.gone.length === 1, 'and Undo takes it away for good');
  ok(act({ type: 'task', text: 'Buy a present for Ben' }, 'private').work.tasks[0].with.join() === 'a', 'something added in private stays with that companion');
  const secret = act({ type: 'note', project: 'Novel', text: 'The villain is based on my boss' }, 'private'); ok(/villain/.test(JSON.stringify(visibleWork(secret.work, [], { compId: 'a', mode: 'private', living }))) && !/villain/.test(JSON.stringify(visibleWork(secret.work, [], { compId: 'a', mode: 'group', living }))) && !/villain/.test(JSON.stringify(visibleWork(secret.work, [], { compId: 'b', mode: 'private', living }))), 'a note saved in private doesn’t reach the others through a shared project');
  const hidden = act({ type: 'task', project: 'Novel', text: 'Rework the boss scene' }, 'private'); ok(!/boss scene/.test(JSON.stringify(visibleWork(hidden.work, [], { compId: 'b', mode: 'private', living }))), 'nor does a task');
  ok(act({ type: 'done', text: 'finish chapter one' }).work.projects[0].steps[0].done && act({ type: 'done', text: 'email the editor' }).work.tasks[0].done, 'ticks off a milestone or a task');
  ok(act({ type: 'done', text: 'email' }) === null && act({ type: 'done', text: 'walk the dog' }) === null, 'but not when it is unclear which, or there is none');
  ok(act({ type: 'reminder', text: 'x', at: '2020-01-01T10:00' }) === null && act({ type: 'note', project: 'Boat', text: 'x' }) === null && act({ type: 'task', text: '' }) === null, 'a past reminder, an unknown project or an empty task does nothing');
  ok(act({ type: 'task', text: 'x y' }, 'group', setCan(w0, 'tasks', false)) === null, 'turned off, nothing can be added');
  const only = { ...w0, projects: [{ ...q, with: ['b'] }] }; ok(act({ type: 'done', text: 'finish chapter one' }, 'private', only) === null, 'a companion can’t change a project that isn’t shared with them');
  ok(parseAction('Done!\n[[ACTION:{"type":"task","text":"Buy milk"}]]').clean === 'Done!' && parseAction('x [[ACTION:{"type":"wipe"}]]').action === null, 'the instruction is never shown, and unknown ones are ignored');
  for (const t of ['I’ve added it to your list.', "I'll put that on your to-do list", 'Reminder is set!', "I've saved that to the project", "I'll remind you at 5"]) ok(claimsDone(t), `“${t}” says something was done`);
  for (const t of ['Want me to add it to your list?', 'You added a lot to your list today', 'I set the table in my head', 'That’s a good plan', 'Should I set a reminder?']) ok(!claimsDone(t), `“${t}” doesn’t`);
}
console.log('notes of long chats');
{
  const T = Date.now() - 1e7, many = (n, conv, f = () => 'talking about the boat trip') => Array.from({ length: n }, (_, i) => say(`${conv}-${i}`, f(i), conv, i % 2 ? ava : null, T + i * 1000));
  const msgs = many(RECENT + BATCH + 5, GROUP), st = nextStretch(msgs, GROUP, []); ok(st && st.ids.length === BATCH && !st.ids.includes(msgs.at(-RECENT).id), 'only what is no longer sent whole is noted');
  ok(nextStretch(msgs.slice(0, 60), GROUP, []) === null, 'nothing is noted in a short chat');
  const seg = makeSegment(st, ['Sam wants to sail in May', 'Card number is 4111 1111 1111 1111'], null); ok(seg.points.length === 1, 'card numbers and the like are never kept'); ok(nextStretch(msgs, GROUP, [seg]) === null, 'and nothing is noted twice');
  ok(nextStretch(msgs, GROUP, [], setLearning({}, "*", false)) === null && notesFor([seg], ava, 'group', setLearning({}, "*", false)).length === 0, 'memory off: none are made or used');
  ok(nextStretch(msgs, GROUP, [], setLearning({}, GROUP, false)) === null, 'nor from a chat companions were told not to learn from');
  const long = [...msgs], sent = ask(ava, 'group', { summaries: [seg] }, long); ok(/sail in May/.test(sent), 'a long chat goes on from its notes');
  const dm = { ...seg, id: 'sum_dm', conv: dmId('a'), points: ['Sam is thinking of quitting'] }; ok(!/quitting/.test(ask(ava, 'group', { summaries: [dm] }, long)) && !/quitting/.test(ask(ben, 'private', { summaries: [dm] }, many(80, dmId('b')))) && /quitting/.test(ask(ava, 'private', { summaries: [dm] }, many(80, dmId('a')))), 'notes of a private chat are used only there');
  ok(cleanSegments([seg], { removed: addRemoved([], [st.ids[3]]), msgs })[0].points.length === 0, 'deleting a message empties the notes made from it');
  ok(cleanSegments([seg], { removed: [], msgs: msgs.map((m, i) => (i === 2 ? { ...m, noMemory: true } : m)) })[0].points.length === 0, 'so does “don’t remember this”');
  ok(cleanSegments([seg], { removed: [], msgs })[0] === seg, 'and otherwise they stay as they are');
  const s0 = { memories: { a: [{ id: '1', text: 'Wants to sail in May', kind: 'fact', ts: T, createdAt: T, scope: 'group', conversationId: GROUP, confidence: 'said' }] }, removed: [] }, gone = forgetMemory(s0, listMemories(s0.memories, comps)[0], {}); const r = gone.memoryRules || gone.state?.memoryRules; ok(cleanSegments([seg], { removed: [], rules: r, msgs })[0].points.length === 0, 'forgetting something removes the notes that hold it', JSON.stringify(gone).slice(0, 300));
  ok(!/sail/.test(JSON.stringify(notesFor([seg], ava, 'group', addTopic({}, 'sail')))), 'a subject that is off limits is left out of the notes');
  ok(!/quitting/.test(JSON.stringify(eraseCompanion({ companions: comps, messages: [], memories: {}, summaries: [seg, dm] }, 'a').summaries)), 'deleting a companion removes the notes of their private chat');
}
console.log('two devices');
{
  const t1 = newTask('One', {}, 1000), base = { companions: comps, messages: [], memories: {}, removed: [] }, A = { ...base, work: { ...workOf(), tasks: [t1, newTask('From phone', {}, 2000)] } }, B = { ...base, work: { ...workOf(), tasks: [put([t1], tick(t1, 3000), 3000)[0], newTask('From laptop', {}, 2500)] } };
  const m = mergeSessions(A, B).work.tasks; ok(m.length === 3 && m.find((x) => x.id === t1.id).done, 'both devices’ additions stay, and the later change to a task wins');
  ok(mergeSessions({ ...A, removed: addRemoved([], [t1.id]) }, B).work.tasks.every((x) => x.id !== t1.id), 'a deleted task doesn’t come back');
  const off = setCan(workOf(), 'tasks', false, 5000), on = setCan(workOf(), 'tasks', true, 4000); ok(!can(mergeWork(on, off, isGone([])), 'tasks') && !can(mergeWork(off, on, isGone([])), 'tasks'), 'the later choice about what companions may do wins');
  const w = workWithout({ ...workOf(), projects: [{ ...newProject('X', { with: ['a', 'b'] }), notes: [newNote('n', 'a')] }], tasks: [newTask('t', { with: ['a'], from: { by: 'a' } })] }, 'a'); ok(w.projects[0].with.join() === 'b' && !w.projects[0].notes[0].by && w.tasks[0].with.length === 0 && !w.tasks[0].from, 'deleting a companion takes them off what was shared, and keeps the work');
}
console.log('many devices, any order');
{ // Random edits to every part of the plan on three devices, joined in every order.
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n, perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]; let bad = 0, lost = 0;
  for (let run = 0; run < 400; run++) {
    const T0 = 1e6, p0 = { ...newProject('Novel', {}, T0), id: 'p', steps: [{ ...newStep('one', null, T0), id: 's1' }, { ...newStep('two', null, T0), id: 's2' }], notes: [{ ...newNote('n', null, T0), id: 'n1' }] }, base = { companions: comps, messages: [], memories: {}, removed: [], journal: [], work: { tasks: [{ ...newTask('t', {}, T0), id: 't' }], projects: [p0], can: {} } }, added = [];
    const dev = [0, 1, 2].map((d) => { let s = structuredClone(base); for (let k = 0; k < 4; k++) { const now = T0 + 1 + rnd(6), p = s.work.projects[0], id = `${d}${k}`; const next = [() => ({ ...p, steps: p.steps.map((x) => (x.id === 's1' ? tick(x, now) : x)) }), () => { added.push(id); return { ...p, notes: [{ ...newNote(id, null, now), id }, ...p.notes] }; }, () => ({ ...p, with: [['a'], ['b'], 'all'][rnd(3)] }), () => ({ ...p, notes: p.notes.filter((x) => x.id !== 'n1') }), () => ({ ...p, name: `N${rnd(3)}` })][rnd(5)](); s.work = { ...s.work, projects: put(s.work.projects, next, now), tasks: put(s.work.tasks, { ...s.work.tasks[0], text: `t${rnd(3)}` }, now) }; } s.journal = [{ id: `j${d}`, text: 'x', ts: d }]; return s; });
    const out = perms.map(([a, b, c]) => mergeSessions(mergeSessions(dev[a], dev[b]), dev[c])), key = (s) => JSON.stringify([s.work.projects, s.work.tasks, s.journal].map((l) => l.map((x) => Object.fromEntries(Object.entries(x).sort())))); if (new Set(out.map(key)).size > 1 || key(mergeSessions(out[0], out[3])) !== key(out[0])) bad++;
    if (!added.every((id) => out[0].work.projects[0].notes.some((n) => n.id === id)) || out[0].journal.length !== 3) lost++;
  }
  ok(bad === 0, '400 random sets of changes on three devices settle the same way in every order', bad); ok(lost === 0, 'and no note or journal entry is lost', lost);
}
console.log('the person decides');
ok(STARTS.every(([k, , , why]) => mayBring(undefined, k) && !mayBring(setCan(workOf(), `start:${k}`, false), k) && whyText(k) === why && why), 'each thing companions may bring up can be turned off, and says why it is there');
ok(ABILITIES.every(([k]) => can(null, k) && !can(setCan(workOf(), k, false), k)), 'so can each thing they help with');
{ const none = ABILITIES.reduce((w, [k]) => setCan(w, k, false), workOf()), s = ask(ava, 'group', { work: none }); ok(!/ACTION:/.test(s) && /turned that off/.test(s), 'with everything off, no instructions are offered and they know to say so'); ok(!/"type\\*?":\\*?"calendar/.test(ask(ava, 'group', { work: setCan(workOf(), 'calendar', false) })), 'one off means just that one'); }
{ const now = Date.now(), w = { ...workOf(), tasks: [newTask('soon', { at: now + 6e5 }), newTask('far', { at: now + 9e7 }), tick(newTask('did', { at: now + 6e5 }))] }; ok(dueTasks(w, now, 18e5).map((t) => t.text).join() === 'soon', 'only what is due soon and not done is reminded'); }
console.log(`\n${passed} passed, ${failed} failed`); if (failed) process.exit(1);

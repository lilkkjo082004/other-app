// Written by an independent reviewer on 2026-12-24 (memory, privacy, sharing, sync,
// and what companions appear to do). All 38 failed when written. H3 states when the
// message was shared; nothing else was changed when the problems were fixed.
import { settle, sourceOf } from '../src/lib/memorychange.js';
import * as MC from '../src/lib/memorycenter.js';
import * as R from '../src/lib/memoryrules.js';
import { mergeMemories, rememberDoing } from '../src/lib/memory.js';
import { memoryExport } from '../src/lib/dataexport.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { mergeSessions, eraseCompanion, setShared, stamp, GROUP, dmId } from '../src/lib/conversations.js';
import { workOf, newTask, newProject, newStep, newNote, put, tick, carryOut, takeBack, visibleWork, claimsDone } from '../src/lib/work.js';
import { setCan, can } from '../src/lib/abilities.js';
import { nextStretch, makeSegment, cleanSegments, RECENT, BATCH } from '../src/lib/summaries.js';
import { markNudged, toggleGoal } from '../src/lib/goals.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { parseAction } from '../src/lib/actions.js';
import { loadFullSession } from '../src/lib/storage.js';
import { finish, replyRules } from '../src/lib/replygate.js';
import { checkinLine, pickFollowup } from '../server/src/worker.js';

let pass = 0, fail = 0;
const ok = (id, sev, name, fn) => { let c = false, x = ''; try { c = !!fn(); } catch (e) { x = ` (crashed: ${e.message})`; } c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${x}`); };
const T = Date.now() - 1e7, HOUR = 36e5;
const comp = (id, name, o = {}) => ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {}, ...o });
const ava = comp('a', 'Ava'), ben = comp('b', 'Ben'), comps = [ava, ben], living = ['a', 'b'];
const mem = (id, text, o = {}) => ({ id, text, kind: 'fact', at: null, ts: T, createdAt: T, scope: 'group', conversationId: GROUP, confidence: 'said', ...o });
const priv = (c, o = {}) => ({ scope: 'private', conversationId: dmId(c), ...o });
const say = (id, content, conv = GROUP, who = null, ts = T) => stamp({ id, role: who ? 'assistant' : 'user', ...(who ? { companion: who } : {}), content, ts }, conv);
const found = (text, o = {}) => ({ text, kind: 'fact', at: null, scope: 'group', conversationId: GROUP, confidence: 'said', ts: Date.now(), ...o });
// The same steps Chat.jsx takes when something is learned.
const learn = (s, list, ids = living) => { const k = settle(s, list, ids), h = R.holdSensitive(k.memoryRules, k.keep, ids), memories = { ...k.memories }; for (const id of ids) memories[id] = mergeMemories(memories[id] || [], R.admit(h.rules, h.keep, id)); return { ...s, memories, memoryRules: h.rules }; };
// Everything one companion would be sent.
const sent = (c, mode, { all = comps, msgs = [], ...o } = {}) => { const hist = msgs.length ? msgs : [say('hi', 'hello', mode === 'group' ? GROUP : dmId(c.id))]; return JSON.stringify(buildRequest(c, profileFor(c, { name: 'Sam', astrology: {} }, mode, { msgs: hist, living: all.map((x) => x.id), ...o }), hist, all, mode)); };
const group = (s, t) => MC.listMemories(s.memories, comps).find((x) => x.text.includes(t));
const base = { companions: comps, messages: [], memories: {}, removed: [] };
const both = (A, B, f) => f(mergeSessions(A, B)) && f(mergeSessions(B, A));      // whichever device saved last

console.log('private things reaching others');
ok('H1', 'high', 'what was told in private stays out of the group after the fact is updated in the group', () => {
  const s = learn({ memories: { a: [mem('1', 'Works as a dancer at Velvet Club', priv('a'))], b: [] }, removed: [] }, [found('Works as a florist now', { change: true })]);
  return /florist/.test(sent(ava, 'group', { memories: s.memories.a, rules: s.memoryRules })) && !/Velvet/.test(sent(ava, 'group', { memories: s.memories.a, rules: s.memoryRules }));
});
ok('H2', 'high', 'a question about two versions never shows Ben what only Ava was told', () => {
  const s = learn({ memories: { a: [mem('1', 'Lives in Oslo with secret boyfriend Erik', priv('a'))], b: [mem('2', 'Lives in Oslo', { confidence: 'said' })] }, removed: [] }, [found('Lives in Leeds')]);
  return s.memoryRules.pending.length > 0 && !/Erik/.test(sent(ben, 'private', { memories: s.memories.b, rules: s.memoryRules, msgs: [say('q', 'anything on in Leeds this weekend?', dmId('b'))] }));
});
ok('M1', 'medium', 'a goal reached, told in private, is not announced as done in the group', () => {
  const s = learn({ memories: { a: [mem('1', 'Hoping to pass the bar exam', { kind: 'goal' })], b: [] }, removed: [] }, [found('Passed the bar exam', { kind: 'event', ...priv('a') })], ['a']);
  return /bar exam/.test(sent(ava, 'group', { memories: s.memories.a, rules: s.memoryRules })) && !/they did it/.test(sent(ava, 'group', { memories: s.memories.a, rules: s.memoryRules }));
});
ok('H3', 'high', 'someone who joins later is not given a private message shared with the group before they came', () => {
  const cleo = comp('c', 'Cleo', { joinedAt: T + 5000 }), msgs = [...setShared([say('p', 'my codeword is marigold', dmId('a'))], 'p', true).map((m) => ({ ...m, sharedAt: T + 100 })), say('n', 'hi all', GROUP, null, T + 9000)];
  return !/marigold/.test(sent(cleo, 'group', { all: [...comps, cleo], msgs }));
});
ok('H4', 'high', 'limiting a project to one companion survives a later tick on another device', () => {
  const p = { ...newProject('Surprise party', {}, T), steps: [newStep('Book the hall')] };
  const A = { ...base, work: { ...workOf(), projects: put([p], { ...p, with: ['a'] }, T + 1000) } }, B = { ...base, work: { ...workOf(), projects: put([p], { ...p, steps: p.steps.map((s) => tick(s, T + 2000)) }, T + 2000) } };
  return both(A, B, (m) => !/Surprise party/.test(sent(ben, 'private', { work: m.work })));
});
ok('H5', 'high', 'a task added to a private project doesn’t become everyone’s when the project is deleted on another device', () => {
  const p = newProject('Divorce', { with: ['a'] }, T), t = newTask('Call the lawyer about custody', { projectId: p.id }, T + 500);
  const A = { ...base, removed: [p.id], work: workOf() }, B = { ...base, work: { ...workOf(), projects: [p], tasks: [t] } };
  return both(A, B, (m) => !visibleWork(m.work, [], { compId: 'b', mode: 'group', living }).tasks.length && !visibleWork(m.work, [], { compId: 'b', mode: 'private', living }).tasks.length);
});
ok('H6', 'high', 'taking back a shared private message holds when another device still has it shared', () => {
  const m0 = say('p', 'my codeword is marigold', dmId('a')), on = setShared([m0], 'p', true), off = setShared(on, 'p', false);
  return both({ ...base, messages: off }, { ...base, messages: on }, (m) => !/marigold/.test(sent(ben, 'group', { msgs: [...m.messages, say('n', 'hi', GROUP, null, T + 9)] })));
});
ok('M2', 'medium', 'taking back a shared message also removes the group notes made from it', () => {
  const many = Array.from({ length: RECENT + BATCH }, (_, i) => say(`g${i}`, `boat trip talk ${i}`, GROUP, i % 2 ? ava : null, T + i * 1000)); many.splice(4, 1, { ...say('p', 'I am quitting my job in May', dmId('a'), null, T + 4000), sharedWith: [GROUP] });
  const seg = makeSegment(nextStretch(many, GROUP, []), ['Sam is quitting in May'], null), now = setShared(many, 'p', false), left = cleanSegments([seg], { removed: [], msgs: now });
  return seg.ids.includes('p') && !/quitting in May/.test(sent(ben, 'group', { msgs: now, summaries: left }));
});
ok('M3', 'medium', 'a plan item kept for “everyone” is not handed to a companion who joins later', () => {
  const w = { ...workOf(), projects: [{ ...newProject('Memoir about Dad', {}, T), notes: [newNote('Start with the hospital', null, T)] }] }, cleo = comp('c', 'Cleo', { joinedAt: T + 5000 });
  return !/Memoir/.test(sent(cleo, 'private', { all: [...comps, cleo], work: w }));
});
ok('M20', 'medium', 'a notification doesn’t put a health event on the lock screen', () => {
  const f = pickFollowup({ companions: comps, memories: { a: [mem('e', 'Chemo session', { kind: 'event', at: Date.now() - 1000 })] } }, Date.now());
  return !f || !/chemo/i.test(checkinLine('followup', f.comp.name, f.mem));
});
ok('L4', 'low', 'sharing a memory with everyone doesn’t hand over what it said before, told in private', () => {
  let s = learn({ memories: { a: [mem('1', 'Works as a dancer at Velvet Club', priv('a'))], b: [] }, removed: [] }, [found('Works as a florist now', { change: true, ...priv('a') })], ['a']); s = MC.setAudience(s, group(s, 'florist'), 'everyone', living);
  return /florist/.test(sent(ben, 'group', { memories: s.memories.b, rules: s.memoryRules })) && !/Velvet/.test(sent(ben, 'group', { memories: s.memories.b, rules: s.memoryRules }));
});

console.log('forgotten things coming back');
ok('H7', 'high', 'a message whose content was forgotten isn’t sent when a companion speaks up on their own', () => {
  const s = MC.forgetMemory({ memories: { a: [mem('1', 'Sister Priya is moving to Oslo')], b: [] }, removed: [] }, group({ memories: { a: [mem('1', 'Sister Priya is moving to Oslo')], b: [] } }, 'Priya'));
  const msgs = [say('m1', 'my sister Priya is moving to Oslo', dmId('a')), say('m2', 'Oh, big news.', dmId('a'), ava, T + 1), { role: 'user', ephemeral: true, content: '(It has been quiet. Share a thought.)' }];
  return R.isWithheld(s.memoryRules, msgs[0]) && !/Priya/.test(sent(ava, 'private', { msgs, rules: s.memoryRules }));
});
ok('M4', 'medium', 'a change picked up automatically on a stale device doesn’t beat “never remember” set earlier', () => {
  const A = MC.blockTopic({ memories: { a: [], b: [] }, memoryRules: {}, removed: [] }, 'Daniel', [], T + 1000);
  const B = learn({ memories: { a: [mem('x', 'Daniel lives in Oslo')], b: [] }, removed: [] }, [found('Daniel moved to Leeds', { change: true })], ['a']);
  return both({ ...base, ...A }, { ...base, ...B }, (m) => !m.memories.a.some((x) => /Daniel/.test(x.text)));
});
ok('M5', 'medium', 'the memory-only copy doesn’t list something forgotten, not even as an earlier version or an open question', () => {
  let s = { memories: { a: [mem('1', 'Lives in Oslo')], b: [mem('2', 'Lives in Oslo')] }, removed: [] };
  s = learn(s, [found('Moved to Leeds', { change: true, ...priv('a') })], ['a']);
  const s1 = MC.forgetMemory(s, group(s, 'Oslo'));
  let q = learn({ memories: { a: [mem('1', 'Lives in Oslo')], b: [] }, removed: [] }, [found('Lives in Leeds')]); q = MC.forgetMemory(q, group(q, 'Oslo'));
  return !/Oslo/.test(JSON.stringify(memoryExport({ ...s1, companions: comps, messages: [] }))) && !/Oslo/.test(JSON.stringify(memoryExport({ ...q, companions: comps, messages: [] })));
});
ok('M6', 'medium', '“don’t remember this” finds the memory whose source is that very message', () => {
  const m = say('m1', 'priya is off to leeds in may!!'), f = sourceOf(found('Sister Priya is moving to Leeds'), [m]), memories = { a: mergeMemories([], [f]), b: [] };
  return f.sourceId === 'm1' && MC.learnedFrom(memories, comps, m).length === 1;
});
ok('M7', 'medium', 'deleting a companion removes what they were told that still waits for an answer', () => {
  const s = learn({ ...base, memories: { a: [], b: [] } }, [found('Was diagnosed with lupus', priv('b'))], ['b']);
  return s.memoryRules.pending.length === 1 && !/lupus/.test(JSON.stringify(eraseCompanion(s, 'b')));
});
ok('M8', 'medium', 'a deleted project note stays deleted when a stale device changes the project later', () => {
  const p = { ...newProject('Novel', {}, T), steps: [newStep('Chapter one')], notes: [newNote('Villain is my boss', 'a', T)] }, back = takeBack({ ...workOf(), projects: [p] }, { kind: 'note', projectId: p.id, note: p.notes[0].id }, T + 1000);
  const A = { ...base, removed: back.gone, work: back.work }, B = { ...base, work: { ...workOf(), projects: put([p], { ...p, steps: p.steps.map((s) => tick(s, T + 2000)) }, T + 2000) } };
  return both(A, B, (m) => !/Villain/.test(JSON.stringify(m.work)));
});
ok('L5', 'low', 'something done together that was forgotten doesn’t come back on its second count', () => {
  const l0 = rememberDoing([], 'call', T), s = MC.forgetMemory({ memories: { a: l0, b: [] }, removed: [] }, MC.listMemories({ a: l0 }, comps)[0]), one = rememberDoing([], 'call'), two = rememberDoing(one, 'call', Date.now() + 5);
  return R.allowed(s.memoryRules, one[0], 'a') === R.allowed(s.memoryRules, two[0], 'a');
});
{ // The device archive (older than the latest 600), stood in for by a tiny fake.
  const rows = [say('old1', 'my codeword is marigold')], later = (v) => { const q = {}; setTimeout(() => { q.result = v; q.onsuccess?.(); }); return q; };
  globalThis.localStorage = { getItem: (k) => (k === 'other_session_v2' ? JSON.stringify({ schema: 2, ...base, removed: ['old1'], messages: [say('n', 'hi')] }) : null), setItem() {}, removeItem() {} };
  globalThis.indexedDB = { open: () => later({ close() {}, transaction: () => ({ objectStore: (n) => ({ getAll: () => later(n === 'by-id' ? rows : []) }) }) }) };
  const full = await loadFullSession(); ok('M21', 'medium', 'a message deleted on another device isn’t in this device’s full copy or backup', () => full.messages.some((m) => m.id === 'n') && !/marigold/.test(JSON.stringify(full)));
}

console.log('things lost, or that never settle, between two devices');
ok('H8', 'high', 'a note added on one device and a milestone reached on another are both kept', () => {
  const p = { ...newProject('Novel', {}, T), steps: [newStep('Chapter one')] };
  const A = { ...base, work: { ...workOf(), projects: put([p], { ...p, notes: [newNote('Set it in 1920')] }, T + 1000) } }, B = { ...base, work: { ...workOf(), projects: put([p], { ...p, steps: p.steps.map((s) => tick(s, T + 2000)) }, T + 2000) } };
  return both(A, B, (m) => m.work.projects[0].notes.length === 1 && m.work.projects[0].steps[0].done);
});
ok('H9', 'high', 'journal entries written on two devices are both kept', () => {
  const e = (id, text) => ({ id, text, prompt: '', ts: T });
  return both({ ...base, journal: [e('1', 'phone entry')] }, { ...base, journal: [e('2', 'laptop entry')] }, (m) => m.journal.length === 2);
});
ok('M9', 'medium', 'a goal finished on one device isn’t reopened because a stale one asked about it', () => {
  const g = { id: 'g', text: 'Run 5k', ts: T, done: false, doneAt: 0, nudgedAt: 0 };
  return both({ ...base, goals: toggleGoal([g], 'g', T + 1000) }, { ...base, goals: markNudged([g], 'g', T + 2000) }, (m) => m.goals[0].done);
});
ok('L1', 'low', 'two changes in the same millisecond settle the same way on every device', () => {
  const on = { ...base, work: setCan(workOf(), 'tasks', true, 5), memoryRules: R.setLearning({}, GROUP, true, 5), goals: [{ id: 'g', text: 'one', ts: 1, updatedAt: 5 }], memories: { a: [mem('1', 'Likes tea', { editedAt: 5 })] } };
  const off = { ...base, work: setCan(workOf(), 'tasks', false, 5), memoryRules: R.setLearning({}, GROUP, false, 5), goals: [{ id: 'g', text: 'two', ts: 1, updatedAt: 5 }], memories: { a: [mem('1', 'Likes coffee', { editedAt: 5 })] } };
  const key = (m) => JSON.stringify([can(m.work, 'tasks'), R.learningOn(m.memoryRules, GROUP), m.goals[0].text, m.memories.a[0].text]);
  return key(mergeSessions(on, off)) === key(mergeSessions(off, on));
});

console.log('learning and asking');
ok('H10', 'high', 'a sensitive note or task a companion writes down waits for a yes like any other', () => {
  const w = { ...workOf(), projects: [newProject('Moving house')] }, r = carryOut(w, { type: 'note', project: 'Moving house', text: 'Sam was diagnosed with bipolar disorder' }, { comp: ava, mode: 'group', living, msgId: 'm', conv: GROUP });
  return !r || !/bipolar/.test(sent(ben, 'private', { work: r.work, rules: {}, msgs: [say('q', 'back to moving house', dmId('b'))] }));
});
ok('M10', 'medium', 'card numbers and passwords are never kept, not even in a project note or task', () => {
  const w = { ...workOf(), projects: [newProject('Trip')] }, c = { comp: ava, mode: 'group', living, msgId: 'm', conv: GROUP };
  return !/4111/.test(JSON.stringify(carryOut(w, { type: 'note', project: 'Trip', text: 'Card number is 4111 1111 1111 1111' }, c))) && !/hunter2/.test(JSON.stringify(carryOut(w, { type: 'task', text: 'Bank password is hunter2' }, c)));
});
ok('M11', 'medium', 'reading the same message twice doesn’t count as the person saying it twice', () => {
  const f = { sourceId: 'm1', sourceTs: T }; let s = { memories: { a: [mem('1', 'Lives in Oslo')], b: [] }, removed: [] };
  s = learn(s, [found('Lives in Leeds', { ...f, ts: 1 })], ['a']); s = learn(s, [found('Lives in Leeds', { ...f, ts: 2 })], ['a']);
  return s.memories.a[0].text === 'Lives in Oslo' && s.memoryRules.pending.length === 1;
});
ok('M12', 'medium', 'life changing back (“works nights again”) isn’t silently ignored', () => {
  let s = { memories: { a: [mem('1', 'Works nights')], b: [] }, removed: [] };
  s = learn(s, [found('Works mornings now', { change: true })], ['a']); s = learn(s, [found('Works nights again', { change: true, ts: Date.now() + 9 })], ['a']);
  return /nights/.test(s.memories.a.map((m) => m.text).join()) || s.memoryRules.pending.length > 0;
});
ok('L6', 'low', 'saying yes to something on a subject blocked meanwhile isn’t dropped without a word', () => {
  let s = learn({ memories: { a: [], b: [] }, removed: [] }, [found('Daniel has cancer')], ['a']); s = MC.blockTopic(s, 'Daniel'); const p = s.memoryRules.pending[0];
  return !p || MC.answerPending(s, p.id, true).memories.a.length === 1;          // either no longer asked, or really kept
});
ok('L2', 'low', 'something sensitive that was already approved isn’t asked about again', () => {
  let s = learn({ memories: { a: [], b: [] }, removed: [] }, [found('Has asthma')], ['a']); s = MC.answerPending(s, s.memoryRules.pending[0].id, true); s = learn(s, [found('Has asthma')], ['a']);
  return s.memories.a.length === 1 && s.memoryRules.pending.length === 0;
});
ok('M13', 'medium', 'a change told privately to one companion doesn’t wipe the fact from the others', () => {
  const s = learn({ memories: { a: [mem('1', 'Lives in Oslo')], b: [mem('2', 'Lives in Oslo')] }, removed: [] }, [found('Moved to Leeds', { change: true, ...priv('a') })], ['a']);
  return /Lives in Oslo/.test(sent(ben, 'private', { memories: s.memories.b, rules: s.memoryRules }));
});
ok('M14', 'medium', 'no source is shown when the message has nothing to do with the memory', () => !sourceOf(found('Works as a teacher'), [say('m1', 'does the wifi work at your place?')]).sourceId);

console.log('what companions appear to do');
ok('H11', 'high', 'text after an action instruction is checked like the rest of the reply', () => {
  const raw = 'Added it.\n[[ACTION:{"type":"task","text":"Buy milk"}]]\nI missed you so much, I was so lonely without you.', r = replyRules({ comp: ava, comps, msgs: [say('m', 'add milk')], profile: {}, mode: 'group' });
  return !/lonely without you/.test(parseAction(finish(raw, r)).clean);
});
ok('M15', 'medium', 'with several actions in one reply, no raw instruction is left in the message', () => !/\[\[|ACTION/.test(parseAction(finish('Both added!\n[[ACTION:{"type":"task","text":"Buy milk"}]]\n[[ACTION:{"type":"task","text":"Buy eggs"}]]', replyRules({ comp: ava, comps, msgs: [say('m', 'add milk and eggs')], profile: {}, mode: 'group' }))).clean));
ok('M19', 'medium', 'a garbled or cut-off instruction is never shown as raw text', () => ['Done!\n[[ACTION:{"type":"task","text":"Buy milk"]]', 'Done!\n[[ACTION:{"type":"task","te'].every((t) => !/\[\[|ACTION/.test(parseAction(finish(t, replyRules({ comp: ava, comps, msgs: [say('m', 'add milk')], profile: {}, mode: 'group' }))).clean)));
ok('M16', 'medium', 'plain ways of saying it was done are noticed when nothing happened', () => ['Added milk to your list!', 'It’s on your list now.', 'Your reminder’s all set.', 'Okay, ticked that off for you.'].every(claimsDone));
ok('M17', 'medium', 'ticking off something that isn’t on the list doesn’t tick a similar item', () => carryOut({ ...workOf(), tasks: [newTask('Finish chapter one')] }, { type: 'done', text: 'Finish chapter three' }, { comp: ava, mode: 'group', living, msgId: 'm', conv: GROUP }) === null);
ok('M18', 'medium', 'an older part of a chat with a “don’t remember” message isn’t summarized again on every turn', () => {
  const msgs = Array.from({ length: RECENT + BATCH }, (_, i) => say(`g${i}`, `boat trip talk ${i}`, GROUP, i % 2 ? ava : null, T + i * 1000)); msgs[2] = { ...msgs[2], noMemory: true };
  let segs = [], calls = 0; for (let turn = 0; turn < 5; turn++) { const st = nextStretch(msgs, GROUP, segs, {}); if (st) { calls++; segs = cleanSegments([...segs, makeSegment(st, ['The boat trip'], {})], { removed: [], rules: {}, msgs }); } }
  return calls <= 1;
});
ok('L3', 'low', 'two companions asked at once don’t add the same task twice', () => {
  const a = { type: 'task', text: 'Buy milk' }, one = carryOut(workOf(), a, { comp: ava, mode: 'group', living, msgId: 'm', conv: GROUP }), two = carryOut(one.work, a, { comp: ben, mode: 'group', living, msgId: 'n', conv: GROUP });
  return (two?.work || one.work).tasks.length === 1;
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

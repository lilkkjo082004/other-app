// What reaches the AI after something is forgotten, limited or switched off.
// Every check reads the finished request, not the settings behind it.
import { addBlock, addTopic, addRemoved, admit, allowed, forgottenText, holdSensitive, isGone, learnable, mergeRules, rulesForUpload, rulesOf, setLearning, setReview, visibleText } from '../src/lib/memoryrules.js';
import { answerPending, blockTopic, correctMemory, forgetMemory, listMemories, mentions, setAudience, addMemory } from '../src/lib/memorycenter.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { mergeSessions, GROUP, dmId } from '../src/lib/conversations.js';
import { forUpload } from '../src/lib/sync.js';
import { sensitive, neverKeep, subjectOf } from '../src/lib/subjects.js';
import { mergeMemories } from '../src/lib/memory.js';
import { makeIdentity } from '../src/lib/identity.js';
let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else { failed++; } console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const T = 1_800_000_000_000, H = 3_600_000;
const comp = (id, name, more = {}) => { const c = { id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm and curious', quirk: 'hums', color: {}, ...more }; return { ...c, identity: makeIdentity(c) }; };
const note = (text, scope = 'group') => ({ ts: T, scope, text });
// Pickle turns up everywhere old words are kept.
const ava = comp('a', 'Ava', { journal: [note('Sam laughed about Pickle again. I liked that.'), note('Quiet day.')], shift: note('I used to doubt dogs, but Pickle changed that.'), growth: [note('Softer since I heard about Pickle.')], want: { ts: T, text: 'Learn a slow song.' }, self: { values: ['honesty', 'patience like Pickle has'], dreams: ['a quiet garden'], opinions: ['mornings are overrated'], secret: '', history: '' } });
const ben = comp('b', 'Ben', { journal: [note('Pickle would like The Space.')] }), comps = [ava, ben], ids = ['a', 'b'];
const say = (i, content, conv = GROUP, who) => ({ id: `m${i}`, role: who ? 'assistant' : 'user', ...(who ? { companion: who, companionId: who.id } : {}), content, ts: T + i * 1000, conversationId: conv });
const old = [say(1, 'my dog Pickle ate my shoes and the couch cushions'), say(2, 'Pickle sounds like a menace', GROUP, ava), say(3, 'the vet said Pickle needs a new diet for the couch eating', dmId('a')), ...Array.from({ length: 40 }, (_, i) => say(10 + i, `ordinary line number ${i}`)), ...Array.from({ length: 40 }, (_, i) => say(60 + i, `private line number ${i}`, dmId('a')))];
const now = say(9000, 'the couch and the cushions are wrecked, any ideas?'), nowDm = { ...now, id: 'dm9', conversationId: dmId('a') };
const base = () => ({ memories: { a: [{ id: '1', text: 'Has a dog named Pickle', kind: 'relationship', ts: T, scope: 'group', conversationId: GROUP }], b: [] }, memoryRules: undefined, removed: [] });
const lore = [{ ts: T, scope: 'group', text: 'the day Pickle ate the couch' }, { ts: T, scope: 'group', text: 'the great pizza debate' }], jokes = [{ ts: T, scope: 'group', text: 'blame Pickle' }];
const ask = (s, c, mode, msgs = [...old, mode === 'group' ? now : nowDm]) => JSON.stringify(buildRequest(c, profileFor(c, { name: 'Sam', astrology: {} }, mode, { msgs, memories: s.memories[c.id] || [], lore, jokes, rules: s.memoryRules }), msgs, comps, mode));
const has = (t) => /pickle/i.test(t);

console.log('every path an old memory could return by');
{
  const s0 = base(); ok(has(ask(s0, ava, 'group')) && has(ask(s0, ava, 'private')), 'before: companions know Pickle, from memory, recall, journals, jokes and shared history');
  const s = forgetMemory(s0, listMemories(s0.memories, comps)[0], {}, T + 8_999_000);
  for (const c of comps) for (const mode of ['group', 'private']) ok(!has(ask(s, c, mode)), `after forgetting, nothing sent to the AI for ${c.name} (${mode}) mentions it`, ask(s, c, mode).match(/.{60}pickle.{40}/i)?.[0]);
  const near = [say(8990, 'Pickle is asleep on me'), say(8991, 'aw, Pickle', GROUP, ben), now]; ok(!has(ask(s, ava, 'group', near)), 'nor do messages from just before, still on the screen');
  const gap = [say(1, 'my dog Pickle ate all of my new shoes today'), { ...say(2, 'hello again'), ts: T + 9_000_000 + 30 * H }]; ok(!has(ask(s, ava, 'group', gap)), 'nor the line about what was last talked about');
  const spoke = [say(1, 'my dog Pickle!', GROUP), say(2, 'Pickle rules, honestly', GROUP, ava), say(9100, 'hi')]; ok(!has(ask({ ...s, memoryRules: addTopic({}, 'Pickle', T + 5000) }, ava, 'group', spoke).replace(/"messages".*/, '')), 'nor a hint about how they last opened');
  const again = [...old, { ...say(1, 'Pickle is back from the vet!'), id: 'new', ts: T + 9_500_000 }]; ok(ask(s, ava, 'group', again).includes('back from the vet'), 'saying it again is the person’s choice: companions see that message');
  ok(!has(JSON.stringify(learnable(s.memoryRules, old))), 'nothing new is learned or written from the old chats');
  ok(forgottenText(s.memoryRules, ava.journal[0].text) && !forgottenText(s.memoryRules, ava.journal[1].text), 'and only the journal entries about it are deleted');
  ok(ask(s, ava, 'group').includes('great pizza debate') && ask(s, ava, 'group').includes('honesty'), 'other shared history and who they are stay');
  ok(mentions('Has a dog named Pickle', old).length === 3, 'the messages that still mention it can be found, to delete separately');
}

console.log('other wording');
{
  const t = 'Sister Priya moved to Oslo', r = addBlock({}, t, [], T);
  for (const x of ['Priya lives in Oslo now', 'their sister has moved to Oslo', 'sister Priya relocated to Oslo']) ok(!visibleText(r, x, { id: 'a', mode: 'private' }), `caught: “${x}”`);
  for (const x of ['Enjoys Norwegian films', 'Wants to visit Oslo some day', 'Moved to a new flat']) ok(visibleText(r, x, { id: 'a', mode: 'private' }), `left alone: “${x}”`);
  ok(visibleText(r, 'Her sibling emigrated to Norway', { id: 'a', mode: 'private' }), 'known limit: entirely different words are not recognized (docs/MEMORY_CENTER.md)');
  const c = correctMemory(base(), listMemories(base().memories, comps)[0], { text: 'Has a cat named Pickle' }, T); ok(visibleText(c.memoryRules, 'Sam’s cat Pickle is sweet', { id: 'a', mode: 'group' }) && !visibleText(c.memoryRules, 'Sam’s dog Pickle is sweet', { id: 'a', mode: 'group' }), 'a correction rules out the old statement, not the name');
}

console.log('subjects');
{
  const s = blockTopic(base(), 'my health', [], T);
  for (const x of ['Has asthma', 'Seeing a specialist in March', 'Was diagnosed last year']) ok(!allowed(s.memoryRules, { text: x }, 'a'), `“my health” covers “${x}”`);
  ok(allowed(s.memoryRules, { text: 'Plays the cello' }, 'a') && subjectOf('my health teacher') === null, 'and nothing unrelated');
  const m = [say(1, 'I have asthma'), say(2, 'oh no, the asthma!', GROUP, ava), say(3, 'I play cello'), say(4, 'lovely', GROUP, ava)].map((x) => ({ ...x, ts: x.ts + 10_000 })), l = learnable({ ...s.memoryRules, since: 0 }, m).map((x) => x.content);
  ok(l.join('|') === 'I play cello|lovely', 'a message on a blocked subject is left out with its reply, before anything is sent to be learned from', l.join('|'));
  const named = addTopic({}, 'Zanzibar project', T); ok(!JSON.stringify(ask({ ...base(), memoryRules: named }, ava, 'group')).includes('Zanzibar'), 'the name of a blocked subject is never part of what the AI is told');
}

console.log('who may know, changed later');
{
  const s0 = base(), s = setAudience(s0, listMemories(s0.memories, comps)[0], ['a'], ids, T + 5_000_000);
  ok(has(ask(s, ava, 'private')), 'the companion who may know still does, in private'); ok(!has(ask(s, ben, 'private')), 'the other no longer does, even from old group messages');
  ok(!has(ask(s, ava, 'group')) && !has(ask(s, ben, 'group')), 'and it can’t come up in the group from old messages, jokes, history or journals');
  const e = setAudience(s, listMemories(s.memories, comps)[0], 'everyone', ids, T + 6_000_000); ok(has(ask(e, ben, 'group')), 'opening it up again works');
}

console.log('nothing expires');
{
  let r = {}, removed = []; r = addBlock(r, 'Has a dog named Pickle', [], 1); r = addTopic(r, 'Zanzibar', 1); removed = addRemoved(removed, ['first']);
  for (let i = 0; i < 3000; i++) r = addBlock(r, `Thing${i} belongs to place${i}`, [], 2 + i); for (let i = 0; i < 300; i++) r = addTopic(r, `subject${i}`, 2 + i); removed = addRemoved(removed, Array.from({ length: 9000 }, (_, i) => `id${i}`));
  ok(r.blocks.length === 3001 && !allowed(r, { text: 'Has a dog named Pickle' }, 'a') && !allowed(r, { text: 'Went to Zanzibar' }, 'a'), 'the first rule still holds after 3,000 more');
  ok(isGone(removed).has('first') && isGone(removed).has('id8999') && !isGone(removed).has('other'), 'and a removed item stays removed after 9,000 more');
  const m = mergeRules(r, addBlock({}, 'Something else entirely here', [], 9)); ok(m.blocks.length === 3002 && m.topics.length === 301, 'combining devices drops none');
  const t = performance.now(); for (let i = 0; i < 300; i++) visibleText(r, `line ${i} about nothing much`, { id: 'a', mode: 'group' }); ok(performance.now() - t < 1500, 'and checking stays quick', `${performance.now() - t}ms`);
  let same = {}; for (let i = 0; i < 50; i++) same = addBlock(same, 'Has a dog named Pickle', [], i); ok(same.blocks.length === 1, 'forgetting the same thing again adds nothing');
}

console.log('two devices that disagree');
{
  const s0 = base(), full = { companions: comps, messages: old, lore, jokes }, A = { ...full, ...forgetMemory(s0, listMemories(s0.memories, comps)[0], {}, T + 5_000_000) }, B = { ...full, ...setAudience(s0, listMemories(s0.memories, comps)[0], ['b'], ids, T + 4_000_000) };
  for (const m of [mergeSessions(A, B), mergeSessions(B, A)]) { const w = ask(m, ben, 'private') + ask(m, ava, 'group'); ok(!has(w), 'forgotten on one, limited to Ben on the other: forgetting wins', w.match(/.{60}pickle.{40}/i)?.[0]); }
  const off = { ...full, ...base(), memoryRules: setLearning({}, '*', false, T + 9) }, on = { ...full, ...base(), memoryRules: setLearning({}, '*', true, T + 5) };
  ok([mergeSessions(off, on), mergeSessions(on, off)].every((m) => m.memoryRules.learn['*'].on === false), 'memory off or on: the later choice wins, whichever copy is newer');
}

console.log('memory as a whole');
{
  const s = { ...base(), memoryRules: setLearning({}, '*', false, T + 500_000) }, w = ask(s, ava, 'private');
  ok(!w.includes('Has a dog named') && !has(w.replaceAll('patience like Pickle has', '')), 'off: no memories, recall, journals, jokes or history are used'); ok(w.includes('private line number 39') && w.includes('honesty'), 'recent messages and who they are remain');
  ok(!learnable(s.memoryRules, old).length && !admit(s.memoryRules, [{ text: 'x y z' }], 'a').length && s.memories.a.length === 1, 'nothing is learned, and nothing is deleted');
  const on = setLearning(s.memoryRules, '*', true, T + 600_000); ok(!learnable(on, [say(550, 'said while off')]).length && learnable(on, [say(650, 'said after')]).length === 1, 'turned on again, it doesn’t reach back to what was said while it was off');
  const one = setLearning({}, dmId('a'), false, T); ok(learnable(one, old).every((m) => m.conversationId !== dmId('a')) && learnable(one, old).length > 0, 'the switch for each chat still works, for journals as well');
}

console.log('asking first');
{
  ok(['Has asthma', 'Owes money on a loan', 'Is gay', 'Goes to church on Sundays', 'Father died in May'].every(sensitive) && !['Has a dog named Pickle', 'Loves jazz', 'Works as a baker', 'Is bidding on a chair'].some(sensitive), 'sensitive things are recognized; ordinary ones aren’t');
  const found = [{ text: 'Has asthma', kind: 'fact', scope: 'private', conversationId: dmId('a') }, { text: 'Loves jazz', kind: 'preference', scope: 'private' }], h = holdSensitive({}, found, ['a']);
  ok(h.keep.length === 1 && h.rules.pending.length === 1 && h.rules.pending[0].about === 'health', 'they wait, and the rest is kept'); ok(holdSensitive(h.rules, found, ['a']).rules.pending.length === 1, 'the same one isn’t asked twice');
  const s = { ...base(), memoryRules: h.rules }; ok(!ask(s, ava, 'private').includes('asthma') && !JSON.stringify(forUpload({ ...s, messages: [] })).includes('asthma') && rulesForUpload(h.rules).pending.length === 0, 'while waiting, no companion knows, and it isn’t uploaded');
  const id = h.rules.pending[0].id, yes = answerPending(s, id, true, T + 9), no = answerPending(s, id, false, T + 9);
  ok(yes.memories.a.some((m) => m.text === 'Has asthma' && m.scope === 'private' && m.verified) && !yes.memories.b.length && !yes.memoryRules.pending.length, 'yes: remembered by the one who heard it, in private'); ok(!allowed(no.memoryRules, { text: 'Has asthma' }, 'a') && !JSON.stringify(no).includes('asthma'), 'no: not kept, not learned again, and the words are gone');
  ok(mergeRules(no.memoryRules, h.rules, no.removed).pending.length === 0, 'an answer isn’t undone by an older copy');
  ok(holdSensitive(setReview({}, false, T), found, ['a']).keep.length === 2, 'the person can turn asking off'); ok(!learnable({}, [say(1, 'my therapist said rest')], { writing: true }).length, 'with asking on, journals aren’t written from sensitive talk either');
  ok(neverKeep('Card is 4111 1111 1111 1111') && neverKeep('Password is hunter2') && !neverKeep('Collects 19 stamps') && !admit({}, [{ text: 'Bank account number is 1234567' }], 'a').length && !addMemory(base(), { text: 'PIN is 4242' }, 'everyone', ids).memories.b.length, 'card, account and ID numbers and passwords are never kept');
}
ok(rulesOf(undefined).topics.length === 0 && mergeMemories([], admit(undefined, [{ text: 'Loves jazz' }], 'a')).length === 1, 'someone who never opens Memories notices nothing');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

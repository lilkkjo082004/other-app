// The Memory Center's promises, above all: a forgotten memory never comes back.
import { mergeMemories, pickMemories, memoryBlock, gossipPick } from '../src/lib/memory.js';
import { admit, allowed, addTopic, mergeRules, readable, setLearning, learningOn, words, sameThing, rulesOf } from '../src/lib/memoryrules.js';
import { listMemories, filterMemories, categoryOf, confirmMemory, correctMemory, forgetMemory, setAudience, addMemory, blockTopic, unblockTopic, matchingTopic, learnedFrom } from '../src/lib/memorycenter.js';
import { mergeSessions, eraseCompanion, memoriesFor, GROUP } from '../src/lib/conversations.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
let passed = 0, failed = 0; const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const T = 1_800_000_000_000, DAY = 86_400_000, comps = [{ id: 'a', name: 'Ava', status: 'awake' }, { id: 'b', name: 'Ben', status: 'awake' }, { id: 'z', name: 'Zed', status: 'awake' }], ids = ['a', 'b', 'z'];
const mem = (id, text, over = {}) => ({ id, text, kind: 'fact', at: null, ts: T, scope: 'group', conversationId: GROUP, ...over });
const base = () => ({ memories: { a: [mem('a1', 'Has a dog named Biscuit', { kind: 'relationship' }), mem('a2', 'Is seeing a specialist in March', { scope: 'private', conversationId: 'dm:a' })], b: [mem('b1', 'Has a dog named Biscuit', { kind: 'relationship' })], z: [] }, removed: [] });
const find = (s, t) => listMemories(s.memories, comps).find((g) => g.text.includes(t));
const all = (s) => JSON.stringify(s.memories, (k, v) => (k === 'history' ? undefined : v));   // earlier versions are only for the person
const learn = (s, found, id) => ({ ...s, memories: { ...s.memories, [id]: mergeMemories(s.memories[id] || [], admit(s.memoryRules, found, id)) } });

console.log('seeing and finding memories');
{
  const s = base(), g = listMemories(s.memories, comps);
  ok(g.length === 2 && find(s, 'Biscuit').holders.join() === 'a,b', 'the same memory in two companions shows once, with both names');
  ok(filterMemories(g, { who: 'b' }).length === 1 && filterMemories(g, { who: 'group' }).length === 1 && filterMemories(g, { query: 'SPECIAL' }).length === 1 && filterMemories(g, { what: 'people' }).length === 1, 'filters by companion, shared, kind and words');
  ok(categoryOf({ kind: 'event', at: T + DAY }, T) === 'coming' && categoryOf({ kind: 'event', at: T - 3 * DAY }, T) === 'past' && categoryOf({ kind: 'trait' }) === 'likes', 'events move from coming up to experiences by themselves');
  ok(listMemories({ x: [mem('1', 'left behind')] }, [{ id: 'x', status: 'deleted' }]).length === 0, 'nothing shows for a deleted companion');
}

console.log('forgetting');
{
  const old = base(), s = forgetMemory(base(), find(base(), 'Biscuit'), {}, T + 1000);
  ok(!all(s).includes('Biscuit') && all(s).includes('specialist'), 'every companion forgets it, and nothing else');
  ok(!JSON.stringify(s).toLowerCase().includes('biscuit'), 'the words themselves aren’t kept anywhere, only a scrambled fingerprint');
  for (const t of ['Has a dog named Biscuit', 'has a dog called biscuit!', 'Owns a dog, Biscuit', 'Loves their dog Biscuit']) ok(!all(learn(s, [{ text: t, kind: 'fact', scope: 'group' }], 'z')).toLowerCase().includes('biscuit'), `not learned again as “${t}”`);
  ok(admit(s.memoryRules, [{ text: 'Works as a baker' }, { text: 'Is allergic to cats' }, { text: 'Went to a dog show with Priya on Sunday' }], 'a').length === 3, 'unrelated things are still learned');
  const said = [{ role: 'user', content: 'my dog Biscuit', ts: T }, { role: 'user', content: 'new', ts: T + 5000 }];
  ok(readable(s.memoryRules, GROUP, said).map((m) => m.content).join() === 'new', 'learning never re-reads what was said before that moment');
  // An old device still has it, with the same or its own ids, and either copy may be the newer one.
  const other = { ...old, companions: comps, messages: [], memories: { ...old.memories, z: [mem('other-id', 'Has a dog named Biscuit')] } }, mine = { ...s, companions: comps, messages: [] };
  ok(!all(mergeSessions(mine, other)).includes('Biscuit') && !all(mergeSessions(other, mine)).includes('Biscuit'), 'another device can’t bring it back, whichever copy is newer');
  const twice = mergeSessions(mergeSessions(other, mine), other); ok(!all(twice).includes('Biscuit') && all(twice).includes('specialist'), 'nor on a second try');
  ok(!gossipPick(s.memories.a.filter((m) => m.scope === 'group')) && !allowed(s.memoryRules, { text: 'has a dog named Biscuit' }, 'b'), 'nor can another companion pass it on');
  const back = addMemory(mine, { text: 'Has a dog named Biscuit', kind: 'relationship' }, 'everyone', ids, T + 9000);
  ok(all(back).includes('Biscuit') && all(mergeSessions(other, back)).includes('Biscuit') && all(mergeSessions(back, mine)).includes('Biscuit'), 'the person can add it back themselves, and that sticks too');
  const again = forgetMemory(back, find(back, 'Biscuit'), {}, T + 20000); ok(!all(mergeSessions({ ...again }, { ...back })).includes('Biscuit') && !all(mergeSessions({ ...back }, { ...again })).includes('Biscuit'), 'and forget it again');
}

console.log('correcting');
{
  const s = correctMemory(base(), find(base(), 'Biscuit'), { text: 'Has a cat named Biscuit' }, T + 1000);
  ok(s.memories.a[0].text === 'Has a cat named Biscuit' && s.memories.b[0].text === s.memories.a[0].text && s.memories.a[0].verified, 'every copy is corrected and marked as confirmed');
  ok(!all(learn(s, [{ text: 'Has a dog named Biscuit', kind: 'relationship', scope: 'group' }], 'a')).includes('dog'), 'the wrong version isn’t learned again');
  const dev = { ...base(), companions: comps, messages: [] }, me = { ...s, companions: comps, messages: [] };
  ok(!all(mergeSessions(dev, me)).includes('dog') && !all(mergeSessions(me, dev)).includes('dog') && all(mergeSessions(dev, me)).includes('cat'), 'nor returned by a device with the old copy');
  let t = { memories: { a: [mem('1', 'Likes coffee', { kind: 'preference' })] }, removed: [] }; t = correctMemory(t, find(t, 'coffee'), { text: 'Hates coffee' }, T + 1);
  const m = mergeSessions({ ...t, companions: comps }, { memories: { a: [mem('1', 'Likes coffee', { kind: 'preference' })] }, companions: comps });
  ok(m.memories.a.length === 1 && m.memories.a[0].text === 'Hates coffee', 'a correction that uses the same words survives its own rule');
  t = learn(t, [{ text: 'Loves coffee', kind: 'preference', scope: 'group' }], 'a'); ok(t.memories.a.length === 1 && t.memories.a[0].text === 'Hates coffee', 'and a later guess doesn’t overrule what the person wrote');
  const c = confirmMemory(base(), find(base(), 'Biscuit'), T); ok(c.memories.a[0].verified && c.memories.b[0].verified && !c.memories.a[1].verified, 'confirming marks just that one');
  const many = mergeMemories([{ ...mem('keep', 'Confirmed long ago', { ts: 1 }), verified: true }], Array.from({ length: 60 }, (_, i) => ({ text: `fact number ${i} ${'xyz'[i % 3]}${i}`, ts: T + i }))); ok(many.some((x) => x.id === 'keep'), 'confirmed memories are never pushed out by newer ones');
}

console.log('who knows');
{
  const s = setAudience(base(), find(base(), 'Biscuit'), ['b'], ids, T + 1000);
  ok(!s.memories.a.some((m) => m.text.includes('Biscuit')) && s.memories.b[0].scope === 'private', 'limiting it to Ben removes it from Ava');
  ok(!memoriesFor(s.memories.b, 'group').length && memoriesFor(s.memories.b, 'private').length === 1, 'and Ben can’t bring it up in the group');
  const l = learn(learn(s, [{ text: 'Has a dog named Biscuit', kind: 'relationship', scope: 'group' }], 'a'), [{ text: 'Has a dog named Biscuit', kind: 'relationship', scope: 'group' }], 'b');
  ok(!l.memories.a.some((m) => m.text.includes('Biscuit')) && l.memories.b.every((m) => m.scope === 'private'), 'hearing it again doesn’t widen it');
  const dev = { ...base(), companions: comps, messages: [] }, me = { ...s, companions: comps, messages: [] };
  for (const m of [mergeSessions(dev, me), mergeSessions(me, dev)]) ok(!m.memories.a.some((x) => x.text.includes('Biscuit')) && m.memories.b.filter((x) => x.text.includes('Biscuit')).every((x) => x.scope === 'private'), 'nor does another device');
  const e = setAudience(s, find(s, 'Biscuit'), 'everyone', ids, T + 5000); ok(ids.every((id) => e.memories[id].some((m) => m.text.includes('Biscuit') && m.scope === 'group')), 'it can be opened up to everyone again');
  ok(ids.every((id) => mergeSessions({ ...dev }, { ...e, companions: comps }).memories[id].some((m) => m.text.includes('Biscuit'))), 'which also holds across devices');
  const two = setAudience(base(), find(base(), 'specialist'), ['a', 'b'], ids, T + 1); ok(two.memories.b.some((m) => m.text.includes('specialist') && m.scope === 'private') && !two.memories.z.length, 'it can be shared with one more companion, still only in private');
  const priv = profileFor(comps[1], { name: 'Sam', astrology: {} }, 'group', { memories: two.memories.b }); ok(!JSON.stringify(buildRequest(comps[1], priv, [], comps, 'group')).includes('specialist'), 'and never reaches a group prompt');
  const gone = eraseCompanion({ ...s, companions: comps, messages: [] }, 'b'); ok(!all(gone).includes('Biscuit') && !allowed(gone.memoryRules, { text: 'Has a dog named Biscuit' }, 'a'), 'deleting the only companion who knew doesn’t open it to the others');
}

console.log('never remember');
{
  let s = base(); s = blockTopic(s, 'Biscuit', matchingTopic(listMemories(s.memories, comps), 'biscuit'), T + 1);
  ok(!all(s).includes('Biscuit'), 'naming a subject can clear what is already remembered about it');
  ok(admit(s.memoryRules, [{ text: 'Biscuit is unwell and needs surgery' }, { text: 'Plays the cello' }], 'a').map((m) => m.text).join() === 'Plays the cello', 'nothing new about it is kept');
  const freed = unblockTopic(s, s.memoryRules.topics[0].id); ok(allowed(freed.memoryRules, { text: 'Biscuit is unwell' }, 'a') && !mergeRules(s.memoryRules, freed.memoryRules, freed.removed).topics.length, 'the person can allow it again, on every device');
  ok(addTopic({}, '  ', T).topics.length === 0 && addTopic(addTopic({}, 'my ex', T), 'My Ex', T).topics.length === 1, 'blank and repeated subjects are ignored');
  const off = setLearning({}, 'dm:a', false, T), on = setLearning({}, 'dm:a', true, T + 5); ok(!learningOn(off, 'dm:a') && learningOn(off, GROUP) && !readable(off, 'dm:a', [{ ts: T + 9 }]).length && learningOn(mergeRules(off, on), 'dm:a') && learningOn(mergeRules(on, off), 'dm:a'), 'learning can be turned off per chat; the latest choice wins');
  const msg = { id: 'm', content: 'please don’t tell anyone but my dog Biscuit bit someone', ts: T - 5, conversationId: GROUP };
  ok(learnedFrom(base().memories, comps, msg).map((g) => g.text).join() === 'Has a dog named Biscuit' && !readable({}, GROUP, [{ ...msg, noMemory: true }]).length, 'one message can be left out, along with what was learned from it');
  const a = { companions: comps, messages: [{ id: 'm', ts: 1, content: 'x', conversationId: GROUP }], memories: {} }, b = { ...a, messages: [{ ...a.messages[0], noMemory: true }] }; ok(mergeSessions(a, b).messages[0].noMemory && mergeSessions(b, a).messages[0].noMemory, 'on every device');
  ok(!('memoryRules' in mergeSessions(a, a)) && rulesOf(undefined).blocks.length === 0, 'people who never use this carry nothing extra');
}

console.log('only what’s relevant');
{
  const lots = [...Array.from({ length: 40 }, (_, i) => mem('f' + i, `Collects item${i} from place${i}`, { ts: T - i * DAY })), mem('sis', 'Sister Priya moved to Oslo', { kind: 'relationship', ts: T - 200 * DAY }), mem('soon', 'Driving test', { kind: 'event', at: T + 2 * DAY, ts: T - 60 * DAY }), mem('past', 'Concert in May', { kind: 'event', at: T - 200 * DAY, ts: T - 210 * DAY })];
  const p = pickMemories(lots, 'I miss Priya, wonder how Oslo is', T), t = p.map((m) => m.text).join('|');
  ok(p.length === 14, 'a companion gets a few memories, not the whole list'); ok(t.includes('Oslo'), 'including an old one that fits the conversation'); ok(t.includes('Driving test') && !t.includes('Concert'), 'what’s coming up, and not what is long over');
  ok(pickMemories(lots, 'that concert was great', T).some((m) => m.id === 'past'), 'unless it comes up');
  ok(/not certain/.test(memoryBlock([mem('g', 'Might be moving', { confidence: 'guess' })], 'Sam', T)) && !/not certain/.test(memoryBlock([mem('g', 'Might be moving', { confidence: 'guess', verified: true })], 'Sam', T)), 'a guess is treated as a guess until confirmed');
}

console.log('comparing sentences');
ok(!sameThing('Has two cats', 'Has three dogs'), 'different things are different');
ok(words('Любит кофе').length === 2 && words('José’s café').join() === words('Jose cafe').join(), 'works beyond English letters, and ignores accents');
ok(!sameThing('Sister lives in Oslo', 'Sister lives in Leeds with Tom') && sameThing('Started painting classes', 'Has started a painting class'), 'close wording matches; different facts don’t');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

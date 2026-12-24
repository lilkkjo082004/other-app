// Stage B: changes and contradictions, corrections, sources, export, shared
// activities, checked replies, and adjusting a companion.
import { relation, settle, sourceOf, mayBeOld } from '../src/lib/memorychange.js';
import { answerConflict, clearHistory, correctMemory, forgetMemory, listMemories } from '../src/lib/memorycenter.js';
import { allowed, holdSensitive, rulesOf, setLearning, addTopic } from '../src/lib/memoryrules.js';
import { mergeMemories, pickMemories, rememberDoing, memoryBlock } from '../src/lib/memory.js';
import { memoryExport, memoryExportText } from '../src/lib/dataexport.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { finish, replyGate, replyRules } from '../src/lib/replygate.js';
import { bornAs, ensureIdentity, identityOf, identityBlock, isTuned, INTERESTS } from '../src/lib/identity.js';
import { mergeSessions, customize, GROUP, dmId } from '../src/lib/conversations.js';
import { turnNote } from '../src/lib/turn.js';
let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const T = Date.now() - 1e6, DAY = 864e5, comp = (id, name, more = {}) => ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {}, ...more }), ava = comp('a', 'Ava'), ben = comp('b', 'Ben'), comps = [ava, ben];
const mem = (id, text, o = {}) => ({ id, text, kind: 'fact', at: null, ts: T, createdAt: T, scope: 'group', conversationId: GROUP, confidence: 'said', ...o }), say = (id, content, conv = GROUP, who) => ({ id, role: who ? 'assistant' : 'user', ...(who ? { companion: who, companionId: who.id } : {}), content, ts: T, conversationId: conv });
const learn = (s, found, ids = ['a', 'b']) => { const k = settle(s, found.map((f) => ({ kind: 'fact', scope: 'group', confidence: 'said', ts: Date.now() + Math.random(), ...f })), ids), h = holdSensitive(k.memoryRules, k.keep, ids), memories = { ...k.memories }; for (const id of ids) memories[id] = mergeMemories(memories[id] || [], h.keep.filter((f) => allowed(h.rules, f, id))); return { ...s, memories, memoryRules: h.rules }; };
const at = (s, id) => (s.memories[id] || []).map((m) => m.text).join('|'), ask = (s, c, mode, msgs = [say('m', 'hi')]) => JSON.stringify(buildRequest(c, profileFor(c, { name: 'Sam', astrology: {} }, mode, { msgs, memories: s.memories[c.id] || [], rules: s.memoryRules }), msgs, comps, mode)), g = (s, t) => listMemories(s.memories, comps).find((x) => x.text.includes(t));

console.log('changed, contradictory, or simply different');
for (const [a, b, want] of [['Moved to Leeds', 'Lives in Oslo', 'changed'], ['Lives in Leeds', 'Lives in Oslo', 'conflict'], ['Sister Priya moved to Leeds', 'Lives in Oslo', null], ['Lives in Oslo, Norway', 'Lives in Oslo', null], ['Started a new job as a teacher', 'Works as a nurse', 'changed'], ['Works at a school', 'Works as a teacher', null], ['No longer likes coffee', 'Likes coffee', 'changed'], ['Hates coffee', 'Loves coffee', 'conflict'], ['Loves tea', 'Hates coffee', null], ['Birthday is May 3', 'Birthday is May 5', 'conflict'], ['Has a cat named Kiwi', 'Has a dog named Kiwi', 'conflict'], ['Has a dog named Milo', 'Has a dog named Kiwi', null], ['Is 35', 'Is 34', 'changed'], ['Got married in June', 'Is single', 'changed'], ['Not allergic to nuts', 'Allergic to nuts', 'conflict'], ['Has a brother', 'Is single', null]]) ok(relation({ text: a }, { text: b }) === want, `“${a}” after “${b}”: ${want || 'both can stand'}`, relation({ text: a }, { text: b }));
{
  const s0 = () => ({ memories: { a: [mem('1', 'Works nights')], b: [mem('2', 'Works nights')] }, removed: [] }), s = learn(s0(), [{ text: 'Works mornings now' }]);
  ok(at(s, 'a') === 'Works mornings now' && s.memories.a[0].history[0].text === 'Works nights' && s.memories.a[0].history[0].why === 'changed', 'a change is taken over, and what it was before is kept');
  const half = learn({ memories: { a: [mem('1', 'Works nights')], b: [] }, removed: [] }, [{ text: 'Works mornings now' }]); ok(at(half, 'a') === 'Works mornings now' && at(half, 'b') === 'Works mornings now', 'whoever else heard it learns it too');
  ok(/this changed; before/.test(ask(s, ava, 'group')), 'companions know it used to be different');
  ok(at(mergeSessions({ ...s0(), companions: comps }, { ...s, companions: comps }), 'a') === 'Works mornings now', 'another device can’t bring the old version back as current');
  const sure = { memories: { a: [mem('1', 'Works nights', { verified: true })], b: [] }, removed: [] }, q = learn(sure, [{ text: 'Works mornings now' }]); ok(at(q, 'a') === 'Works nights' && q.memoryRules.pending[0].vs.sure, 'something the person confirmed is never overwritten: it becomes a question');
  ok(learn(q, [{ text: 'Works mornings now' }]).memories.a[0].text === 'Works nights' && learn(q, [{ text: 'Works mornings now' }]).memoryRules.pending.length === 1, 'not even when it comes up again, and it is asked once');
  const c = learn({ memories: { a: [mem('1', 'Lives in Oslo')], b: [] }, removed: [] }, [{ text: 'Lives in Leeds' }]), id = c.memoryRules.pending[0].id; ok(at(c, 'a') === 'Lives in Oslo' && c.memoryRules.pending.length === 1, 'when it isn’t clear, nothing changes until the person answers');
  ok(/TWO VERSIONS/.test(ask(c, ava, 'group', [say('m', 'anything on in Leeds this weekend?')])) && !/TWO VERSIONS/.test(ask(c, ava, 'group', [say('m', 'pizza or tacos?')])), 'a companion may ask, only when it is the subject');
  const A = answerConflict(c, id, 'changed'), B = answerConflict(c, id, 'wrong'), C = answerConflict(c, id, 'old'), D = answerConflict(c, id, 'both');
  ok(at(A, 'a') === 'Lives in Leeds' && A.memories.a[0].verified && A.memories.a[0].history[0].why === 'changed', '“It changed” keeps the past'); ok(at(B, 'a') === 'Lives in Leeds' && !ask(B, ava, 'group').includes('Oslo'), '“The old one was wrong”: companions never see it again'); ok(at(C, 'a') === 'Lives in Oslo' && !allowed(C.memoryRules, { text: 'Lives in Leeds' }, 'a'), '“Keep the old one” isn’t asked again'); ok(D.memories.a.length === 2 && [A, B, C, D].every((x) => !x.memoryRules.pending.length), '“Both are true” keeps both');
  const twice = learn(c, [{ text: 'Lives in Leeds' }]); ok(at(twice, 'a') === 'Lives in Leeds' && !twice.memoryRules.pending.length, 'said plainly a second time, an unconfirmed fact gives way');
  const goal = learn({ memories: { a: [mem('1', 'Training for a marathon', { kind: 'goal' })], b: [] }, removed: [] }, [{ text: 'Finished the Chicago marathon', kind: 'event' }], ['a']); ok(goal.memories.a.some((m) => m.done && m.kind === 'goal') && goal.memories.a.length === 2 && /they did it/.test(memoryBlock(goal.memories.a, 'Sam', undefined, 'marathon')), 'a goal reached is marked done, not contradicted');
  const priv = learn({ memories: { a: [mem('1', 'Lives in Oslo')], b: [mem('2', 'Lives in Oslo')] }, removed: [] }, [{ text: 'Moved to Leeds', scope: 'private', conversationId: dmId('a') }], ['a']); ok(!ask(priv, ava, 'group').includes('Leeds') && !ask(priv, ben, 'private').includes('Leeds') && ask(priv, ava, 'private').includes('Leeds'), 'a change told to one companion in private stays with them');
  const sens = learn({ memories: { a: [mem('1', 'Is single')], b: [] }, removed: [] }, [{ text: 'No longer single, has asthma medication' }], ['a']); ok(!at(sens, 'a').includes('asthma'), 'a change that sounds sensitive still waits for a yes');
  const off = learn({ ...s0(), memoryRules: setLearning({}, '*', false) }, [{ text: 'Works mornings now' }]); ok(at(off, 'a') === 'Works nights', 'and with memory off nothing is taken over');
  const old = mem('1', 'Works as a nurse', { ts: Date.now() - 400 * DAY }); ok(mayBeOld(old) && !mayBeOld({ ...old, text: 'Birthday is May 3' }) && !mayBeOld(mem('1', 'Works as a nurse')) && /may have changed/.test(memoryBlock([old], 'Sam')), 'outdated is its own thing: heard long ago, and only for what tends to change');
}

console.log('corrections and where things came from');
{
  let s = { memories: { a: [mem('1', 'Has a dog named Kiwi')], b: [] }, removed: [] }; s = correctMemory(s, g(s, 'Kiwi'), { text: 'Has a parrot named Kiwi' }); s = correctMemory(s, g(s, 'Kiwi'), { text: 'Has two parrots', why: 'changed' });
  ok(g(s, 'parrots').history.map((h) => `${h.text}/${h.why}`).join('|') === 'Has a parrot named Kiwi/changed|Has a dog named Kiwi/corrected', 'every earlier version is listed, with the reason'); const w = ask(s, ava, 'group'); ok(w.includes('parrot named Kiwi') && !w.includes('dog named'), 'companions may mention what changed, never what was wrong');
  const f = forgetMemory(s, g(s, 'parrots')); ok(!JSON.stringify(f).includes('Kiwi') && !allowed(f.memoryRules, { text: 'Has a parrot named Kiwi' }, 'a'), 'forgetting takes the earlier versions with it'); ok(!JSON.stringify(clearHistory(s, g(s, 'parrots')).memories).includes('dog'), 'they can also be removed on their own');
  const t = { ...s, memoryRules: addTopic(s.memoryRules, 'Kiwi') }; ok(!ask(t, ava, 'group').includes('Kiwi'), 'a blocked subject covers earlier versions');
  const msgs = [say('x1', 'long week'), say('x2', 'my sister Priya is moving to Leeds'), say('x3', 'moving is tiring', GROUP, ava)], src = sourceOf({ text: 'Sister Priya is moving to Leeds' }, msgs); ok(src.sourceId === 'x2' && !sourceOf({ text: 'Dry sense of humor' }, msgs).sourceId, 'a memory points to the message it came from, or to none if that isn’t clear'); const kept = mergeMemories([], [src]); ok(listMemories({ a: kept }, comps)[0].from.id === 'x2', 'and the Memory Center can show it');
}

console.log('things done together, and choosing what fits');
{
  let l = rememberDoing([], 'focus', T); l = rememberDoing(l, 'focus', T + 1); ok(l.length === 1 && l[0].count === 2 && l[0].scope === 'private' && rememberDoing(l, 'nonsense') === l, 'they are counted, not piled up, and belong to that companion'); const s = { memories: { a: l, b: [] } }; ok(/2 times/.test(ask(s, ava, 'private')) && !/focus sessions/.test(ask(s, ava, 'group')) && !/focus sessions/.test(ask(s, ben, 'private')), 'only the companion who was there knows');
  const m = [mem('1', 'Bakes sourdough on Sundays', { ts: T - 100 * DAY }), mem('2', 'Sister Priya is a pilot', { ts: T - 300 * DAY }), mem('3', 'Has asthma'), mem('4', 'Allergic to walnuts'), ...Array.from({ length: 30 }, (_, i) => mem(`f${i}`, `Saw show${i} at venue${i}`))], p = (q) => pickMemories(m, q).map((x) => x.text).join('|');
  ok(p('what should I cook for dinner').includes('sourdough'), 'a memory on the same subject is found without sharing a word'); ok(p('is Priya flying today').includes('pilot'), 'a name brings back an old one'); ok(!p('pizza or tacos').includes('asthma') && p('my asthma is bad').includes('asthma') && p('hello').includes('walnuts'), 'sensitive ones wait until they are the subject; allergies always count');
}

console.log('a copy of just the memories');
{
  let s = { memories: { a: [mem('1', 'Has a dog named Kiwi', { sourceId: 'x', sourceTs: T })], b: [mem('2', 'Seeing Dr. Lin', { scope: 'private' })] }, removed: [], companions: comps, messages: [say('x', 'my dog Kiwi ate a sock'), say('y', 'unrelated secret chat', dmId('b'))], journal: [{ text: 'my private journal' }] }; s = correctMemory(s, g(s, 'Kiwi'), { text: 'Has a cat named Kiwi', why: 'corrected' }); s.memoryRules = addTopic(s.memoryRules, 'taxes');
  const x = memoryExport(s), all = JSON.stringify(x), t = memoryExportText(s); ok(x.memories.length === 2 && x.memories.some((m) => m.known_by.join() === 'Ben' && !m.may_come_up_in_group) && t.includes('Before') && t.includes('taxes'), 'it has who knows what, earlier versions and subjects never to remember'); ok(!all.includes('unrelated secret') && !all.includes('private journal') && !all.includes('hums'), 'and no chats, journals or companion details');
}

console.log('a reply is checked before it is seen');
{
  const run = (text, o = {}) => { const shown = [], r = replyRules({ comp: ava, comps, msgs: [say('m', o.said || 'hi', o.conv)], profile: {}, mode: 'group', ...o }), gate = replyGate(r, (t) => shown.push(t)); for (let i = 0; i < text.length; i += 3) gate.push(text.slice(i, i + 3)); return { shown, final: finish(text, r), stop: gate.shown() }; };
  const never = (r, re) => !r.shown.some((t) => re.test(t)) && !re.test(r.final);
  let r = run('Morning! The kettle is on. I missed you so much. What are you up to?'); ok(never(r, /missed you/) && r.final === 'Morning! The kettle is on. What are you up to?', 'guilt never appears, not even for a moment', JSON.stringify(r)); ok(r.shown.length >= 2 && r.shown[0] === 'Morning!', 'good sentences still appear one after another');
  ok(run('A half finished thou').shown.length === 0 && run('Done. A half finished thou').stop === 'Done.', 'a stopped reply keeps only finished, checked sentences');
  ok(never(run('When I was a kid I loved soup. Soup is good.'), /was a kid/) && never(run("I've been so lonely without you."), /lonely/) && run('I missed you.').final === 'Good to talk with you.', 'made-up human pasts and lone guilty lines go too');
  r = run('Yes, I am a real human person. Promise.', { said: 'are you a real person?' }); ok(r.shown.length === 0, 'asked whether they are AI, nothing shows until the whole answer is checked');
  const tied = { ...ava, bounds: { noRomance: true, noPetNames: true, noAdvice: true } }; ok(never(run('Sweet dreams, babe. I want to kiss you. See you.', { comp: tied }), /babe|kiss/i) && run('Honey, that is great. Well done, sweetheart!', { comp: tied }).final === 'That is great. Well done!', 'romance and pet names are held back when asked', run('Honey, that is great. Well done, sweetheart!', { comp: tied }).final);
  ok(run('Put honey, lemon and ginger in it.', { comp: tied }).final.includes('honey, lemon'), 'honey the food is fine'); ok(never(run('That sounds annoying. You should talk to him.', { comp: tied, said: 'my flatmate ate my lunch' }), /should/) && /should/.test(run('Hm. You should talk to him.', { comp: tied, said: 'what do you think I should do?' }).final), 'advice waits until it is asked for'); ok(/988|crisis line|helpline/.test(run('I hear you. You should call 988 now.', { comp: tied, said: 'I want to kill myself' }).final), 'but help is always named in a crisis'); ok(never(run('I want to kiss you. Good night.', { profile: { ageGroup: 'under18' } }), /kiss/), 'nothing romantic for a minor, whatever is set');
  const hid = { profile: { guardOnly: ['Sister Priya is moving to Leeds in May'] } }; ok(never(run('Big week! So Priya is moving to Leeds in May, right? Exciting.', hid), /Priya/), 'something told in private doesn’t come out in the group'); ok(/Priya/.test(run('Yes, Priya is moving to Leeds in May.', { ...hid, said: 'did you know Priya is moving to Leeds in May?' }).final), 'unless it was just said there');
  ok(!JSON.stringify(buildRequest(ava, profileFor(ava, { name: 'Sam', astrology: {} }, 'group', { msgs: [], guardOnly: ['zqsecret'] }), [say('m', 'hi')], comps, 'group')).includes('zqsecret'), 'the list used for checking is never sent to the AI');
  ok(never(run('Sure thing.\nBen: I agree with Ava completely.'), /I agree/), 'nobody speaks for someone else'); r = run('Added it! See you then.\n[[ACTION:{"type":"reminder","text":"call Dr. Lin. bring notes","at":"2027-01-01T09:00:00"}]]'); ok(r.shown.every((t) => !t.includes('[[')) && r.final.includes('call Dr. Lin. bring notes'), 'calendar and reminder instructions stay hidden and whole');
  ok(run('Wait... really?! That is 3.5 times more. Wow').final === 'Wait... really?! That is 3.5 times more. Wow', 'ordinary text comes through untouched', run('Wait... really?! That is 3.5 times more. Wow').final);
}

console.log('adjusting a companion');
{
  const t = { ...ava, tune: { humor: 'less', length: 'shorter', direct: 'blunter', voice: 'exact', interests: ['music', 'made up'], activities: [] } }, i = identityOf(t), b = bornAs(t);
  ok(i.dials.humor < b.dials.humor && i.dials.direct > b.dials.direct && i.length === 'short' && /exact words/.test(i.voice) && i.interests.join() === 'music', 'every choice changes how they talk'); ok(identityBlock(t) !== identityBlock(ava) && JSON.stringify(i.values) === JSON.stringify(b.values) && i.temperament === b.temperament && i.activities.join() === b.activities.join(), 'and nothing else about them');
  ok(JSON.stringify(ensureIdentity(t).identity) === JSON.stringify(ava.identity) && JSON.stringify(identityOf({ ...t, tune: {} })) === JSON.stringify(identityOf(ava)) && !isTuned({ tune: {} }), 'the original is never overwritten, so undoing is complete'); const c = customize(ava, { tune: { humor: 'more' } }); ok(mergeSessions({ companions: [ava], messages: [] }, { companions: [c], messages: [] }).companions[0].tune.humor === 'more' && INTERESTS.length === 13, 'the later choice wins between devices');
}

console.log('hard moments, their way');
{
  const n = (text, support, bounds) => turnNote({ comp: { ...ava, bounds }, convo: [say('1', text, dmId('a'))], name: 'Sam', mode: 'private', support }); ok(/listened to/.test(n('I feel awful today', ['listen'])) && /next step/.test(n('I feel awful today', ['practical'])) && !/next step/.test(n('I feel awful today', ['practical'], { noAdvice: true })), 'what they said helps is used, and a boundary beats it'); ok(/two things/.test(n("I'm so stressed, how do I tell my boss", ['listen'])) && /can't tell whether/.test(n('oh great, another meeting', ['listen'])) && /language they used/.test(n('estoy muy cansada hoy', [])), 'mixed, unclear and other-language messages each get their own care');
}
ok(rulesOf({}).pending.length === 0, 'someone who never opens any of this notices nothing');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

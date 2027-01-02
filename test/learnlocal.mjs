// Memories made from what somebody plainly says in a chat, without AI, and how a companion
// follows the talk: the subject, being heard or advised, and which "it" is meant.
// Invented people only. No network.
import { factsIn, learn } from '../src/lib/learnlocal.js';
import { relevant } from '../src/lib/memory.js';
import { settle } from '../src/lib/memorychange.js';
import { rulesOf, setLearning, addTopic, readable } from '../src/lib/memoryrules.js';
import { listMemories, forgetMemory, correctMemory, confirmMemory, answerPending } from '../src/lib/memorycenter.js';
import { topicShift, stanceOf, aboutNow, asksAll } from '../src/lib/turn.js';
import { unclearWhich, carryOut, newTask, dayOf } from '../src/lib/work.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { GROUP } from '../src/lib/conversations.js';

let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const NOW = new Date(2027, 0, 5, 12).getTime(), says = (t, o) => factsIn(t, { now: NOW, names: ['Ava', 'Ben'], ...o }).map((f) => f.text);      // a Tuesday

console.log('what is kept');
for (const [t, want] of [
  ['I love oat milk lattes', 'Loves oat milk lattes'], ['i really hate cilantro', 'Hates cilantro'], ['Ava, I can’t stand loud bars.', "Can't stand loud bars"],
  ['honestly I don’t like horror movies', "Doesn't like horror movies"], ['My favorite color is green', 'Favorite color is green'], ['Tacos are my favourite food!', 'Favorite food is Tacos'],
  ['i live in leeds with my wife', 'Lives in Leeds'], ['I just moved to New York', 'Lives in New York'], ['I work as a florist', 'Works as a florist'], ['I’m a nurse', 'Works as a nurse'], ['I work nights', 'Works nights'],
  ['i have a dog named biscuit', 'Has a dog named Biscuit'], ['My sister’s name is Priya', 'Has a sister named Priya'], ['I’m vegetarian', 'Is vegetarian'], ['I play guitar', 'Plays guitar'],
  ['my birthday is May 3', 'Birthday is May 3'], ['I’m training for a marathon', 'Training for a marathon'], ['remember that I hate olives', 'Hates olives'], ['I love running because it clears my head', 'Loves running'],
  ['I have a job interview on Friday', 'Job interview on Friday, January 8'], ['I don’t eat pork', "Doesn't eat pork"], ['I’m allergic to peanuts', 'Is allergic to peanuts'],
]) { const got = says(t); ok(got.length === 1 && got[0] === want, `“${t}” gives “${want}”`, got.join(' | ')); }
ok(says('I live in Leeds and I love sushi. My favorite color is green.').length === 3, 'several things in one message');

console.log('what isn’t');
for (const t of ['I love pineapple on pizza lol', 'just kidding, I hate cats', '*draws sword* I live in Mordor', 'let’s pretend I’m a pirate. I love rum', 'I think I like jazz', 'maybe I love him', 'I love it', 'I love you', 'I hate this', 'I hate my life',
  'I hate everyone', 'I love the soup today', 'I’m tired right now', 'I’m a mess', 'I’m sad', 'my sister loves sushi', 'my friend lives in Oslo', 'Priya hates olives', 'do you like tea?', 'I love sushi?', 'if I lived in Rome', 'I wish I lived in Rome', 'I might like tea',
  'she said "I love sushi"', 'translate this: I love cheese', 'write me a poem: I live in Paris', 'I live in fear', 'I live in a small flat', 'I live at 12 High Street', 'I used to love ballet', 'I’d love a coffee', 'I like how you said that', 'I love when it rains', 'I work at home sometimes', 'I hate Mondays',
  'my dog is called a menace', 'I love sushi but only with soy', 'my password is hunter22', 'great, I love working weekends', 'I was born ready', 'I want to die', 'I want to finish it all', 'I don’t like living anymore', 'I hate going home', 'I don’t enjoy food any more', 'I hate being here', 'I can’t stand living like this', 'I no longer enjoy life', 'I love chocolate 😂', 'me encanta el sushi'])
  ok(says(t).length === 0, `nothing from “${t}”`, says(t).join(' | '));
ok(!says('I live in Winterfell', { before: [{ content: 'let’s role-play, I’m the king' }, { content: 'as you wish' }] }).length && says('I live in Leeds', { before: [{ content: 'let’s role-play' }, { content: 'ok stop the game' }] }).length === 1, 'nothing during a game, and again once it is over');

const ids = ['a', 'b'], comps = [{ id: 'a', name: 'Ava', status: 'awake', pronouns: 'she/her', zodiac: 'aries', personality: 'warm', quirk: 'hums', color: {} }, { id: 'b', name: 'Ben', status: 'awake', pronouns: 'he/him', zodiac: 'leo', personality: 'dry', quirk: 'taps', color: {} }];
const empty = () => ({ memories: {}, memoryRules: undefined, removed: [] }); let clock = NOW, n = 0;
const tell = (s, t, { to = ids, scope = 'group', before = [] } = {}) => { clock += 6e4; n++; return learn(s, factsIn(t, { now: clock, names: ['Ava', 'Ben'], before }).map((f) => ({ ...f, scope, conversationId: scope === 'group' ? GROUP : `dm:${to[0]}`, ts: clock, sourceId: `m${n}`, sourceTs: clock })), to, { local: true, now: clock }); };
const texts = (s, id = 'a') => (s.memories[id] || []).map((m) => m.text).sort();

console.log('filing them');
{
  let s = tell(empty(), 'I love oat milk lattes'); ok(texts(s, 'a').length === 1 && texts(s, 'b').length === 1 && s.memories.a[0].scope === 'group' && s.memories.a[0].confidence === 'said' && s.memories.a[0].sourceId, 'said in the group: both know, with where it came from');
  s = tell(tell(s, 'I love oat milk lattes'), 'I like oat milk lattes'); ok(texts(s).length === 1, 'said again in nearly the same words: one memory', texts(s).join(' | '));
  s = learn(s, [{ text: 'Likes oat milk lattes', kind: 'preference', confidence: 'said', scope: 'group', ts: clock }], ids); ok(texts(s).length === 1, 'the AI finding it too doesn’t double it', texts(s).join(' | '));
  { let w = tell(tell(s, 'I work nights'), 'I work mornings now'); const m = (x) => x.memories[ids[0]].filter((y) => /mornings/.test(y.text)); ok(m(w).length === 1 && m(w)[0].history.length === 1, 'a change is one version'); for (const t of ['Works mornings now', 'Works mornings']) w = learn(w, [{ text: t, kind: 'fact', confidence: 'said', scope: 'group', ts: clock, change: true }], ids); ok(m(w).length === 1 && m(w)[0].history.length === 1, 'and the AI noticing it too adds neither a copy nor a version', JSON.stringify(m(w))); }
  s = tell(s, 'I don’t like oat milk lattes anymore'); ok(texts(s).join() === 'No longer likes oat milk lattes', 'a change of taste takes over', texts(s).join(' | '));
}
{
  let s = tell(empty(), 'I live in Oslo'); s = tell(s, 'I moved to Leeds'); ok(texts(s).join() === 'Lives in Leeds' && s.memories.a[0].history[0].why === 'changed', 'moving house keeps the old one as the past');
  s = tell(s, 'I live in Oslo'); ok(!texts(s).some((t) => /Oslo/.test(t)) , 'the old address isn’t simply learned again', texts(s).join(' | '));
  s = tell(tell(empty(), 'I live in Oslo'), 'I live in Leeds, not Oslo'); ok(texts(s).join() === 'Lives in Leeds' && s.memories.a[0].history[0].why === 'corrected', '“Leeds, not Oslo” is a correction, not a move', texts(s).join(' | '));
  s = tell(tell(empty(), 'My favorite color is blue'), 'No, my favorite color is green'); ok(texts(s).join() === 'Favorite color is green', '“no, …” corrects', texts(s).join(' | '));
  s = tell(tell(empty(), 'I have a dog named Basket'), 'sorry, I meant Biscuit, not Basket'); ok(texts(s).join() === 'Has a dog named Biscuit', 'a name alone is put right', texts(s).join(' | '));
  s = tell(tell(empty(), 'I live in Oslo'), 'I live in Leeds'); ok(texts(s).join() === 'Lives in Oslo' && rulesOf(s.memoryRules).pending.length === 1, 'two that can’t both be true, without saying which: a question');
  s = tell(empty(), 'I live in Oslo'); s = confirmMemory(s, listMemories(s.memories, comps)[0], clock); s = tell(s, 'actually I live in Leeds'); ok(texts(s).join() === 'Lives in Oslo' && rulesOf(s.memoryRules).pending.length === 1, 'what they confirmed is never replaced without asking');
  s = tell(tell(empty(), 'I have a job interview on Friday'), 'my interview got moved to Monday'); ok(texts(s).length === 1 && /^Job interview on Monday, January 11$/.test(texts(s)[0]) && new Date(s.memories.a[0].at).getDate() === 11, 'a day that moved moves', texts(s).join(' | '));
  s = tell(tell(empty(), 'I’m training for a marathon'), 'I finished the marathon'); ok(s.memories.a.some((m) => m.done), 'a goal that was reached is marked'); ok(!texts(tell(empty(), 'I finished the laundry')).length, 'finishing the laundry isn’t a memory');
}
{
  let s = tell(empty(), 'I love sushi'); s = forgetMemory(s, listMemories(s.memories, comps)[0], {}, clock + 1); clock += 10;
  s = tell(s, 'I love sushi'); ok(!texts(s).length, 'forgotten stays forgotten'); s = learn(s, [{ text: 'Loves sushi', kind: 'preference', ts: clock }], ids); ok(!texts(s).length, 'also when the AI finds it');
  ok(!texts(tell(tell(empty(), 'I live in Oslo'), 'I live in Oslo')).slice(1).length, 'once is enough');
  s = { ...empty(), memoryRules: setLearning(undefined, '*', false, 1) }; ok(!texts(tell(s, 'I love sushi')).length, 'memory off: nothing is kept'); ok(!readable(s.memoryRules, GROUP, [{ role: 'user', content: 'I love sushi', ts: NOW, conversationId: GROUP }]).length, 'nor read');
  s = { ...empty(), memoryRules: addTopic(undefined, 'sushi', 1) }; ok(!texts(tell(s, 'I love sushi')).length, 'a subject never to remember isn’t');
  s = tell(empty(), 'I’m allergic to peanuts'); ok(!texts(s).length && rulesOf(s.memoryRules).pending.length === 1, 'something about health waits for a yes');
  ok(texts(answerPending(s, rulesOf(s.memoryRules).pending[0].id, true, clock)).join() === 'Is allergic to peanuts', 'and is kept after it');
  const since = rulesOf(tell(tell(empty(), 'I live in Oslo'), 'I moved to Leeds').memoryRules).since; ok(!since, 'a change read here doesn’t hide the rest of the talk from being learned');
}

console.log('what a companion is given');
const prof = { name: 'Sam', ageGroup: '18+', astrology: {} }, line = (role, content, i, over = {}) => ({ id: `x${i}`, role, content, ts: NOW + i * 6e4, conversationId: GROUP, ...over });
const ask = (s, c, msgs, mode = 'group', more = {}) => buildRequest(c, profileFor(c, prof, mode, { msgs, memories: s.memories[c.id] || [], rules: s.memoryRules, living: ids, ...more }), msgs, comps, mode).system;
{
  let s = tell(empty(), 'I love ramen'); s = tell(s, 'I play guitar'); s = tell(s, 'I live in Leeds'); s = tell(s, 'My sister is called Priya', { to: ['a'], scope: 'private' });
  const food = ask(s, comps[0], [line('user', 'what should I have for dinner', 1)]); ok(/Loves ramen/.test(food) && !/guitar/.test(food) && !/Leeds/.test(food), 'dinner brings up ramen, not the guitar or the town');
  const g = ask(s, comps[0], [line('user', 'any idea for a present for my sister', 1)]), p = ask(s, comps[0], [line('user', 'any idea for a present for my sister', 1, { conversationId: 'dm:a' })], 'private');
  ok(!/Priya/.test(g) && /Priya/.test(p), 'told in private: there in private, never in the group'); ok(!/Priya/.test(ask(s, comps[1], [line('user', 'my sister', 1, { conversationId: 'dm:b' })], 'private')), 'and never with someone else');
  ok(['ramen', 'guitar', 'Leeds'].every((x) => ask(s, comps[0], [line('user', 'what do you remember about me?', 1)]).includes(x)), 'asked what is remembered: all of it');
  ok(!/\bramen\b/.test(ask({ ...s, memoryRules: setLearning(s.memoryRules, '*', false) }, comps[0], [line('user', 'what’s for dinner', 1)])), 'memory off: none of it is used');
  let c = tell(s, 'I don’t like ramen anymore'); const again = ask(c, comps[0], [line('user', 'dinner ideas?', 1)]); ok(/No longer likes ramen/.test(again) && !/- Loves ramen\b/.test(again), 'after a change only the new one is current');
  c = correctMemory(s, listMemories(s.memories, comps).find((x) => /ramen/.test(x.text)), { text: 'Loves udon' }, clock); ok(!/\bramen\b/i.test(ask(c, comps[0], [line('user', 'dinner ideas?', 1)])), 'a correction isn’t given away');
  c = forgetMemory(s, listMemories(s.memories, comps).find((x) => /ramen/.test(x.text)), {}, clock); ok(!/\bramen\b/i.test(ask(c, comps[0], [line('user', 'I love ramen', -9000), line('assistant', 'noted', -8999, { companion: comps[0] }), line('user', 'dinner ideas?', 1)])), 'nor is a forgotten one, from memory or from old chat');
  ok(relevant([{ text: 'Is allergic to nuts', kind: 'fact' }], 'my guitar broke').length === 1, 'an allergy always counts');
}

console.log('following the talk');
{
  const t = (...l) => l.map((x, i) => line(i % 2 ? 'assistant' : 'user', x, i, i % 2 ? { companion: comps[0] } : {})), told = (l) => ask(empty(), comps[0], l).split('THIS REPLY:')[1] || '';
  const vent = t('I just need to vent', 'go on', 'my boss moved my shifts again', 'ugh', 'and nobody even told me'); ok(stanceOf(vent) === 'listen' && /asked to be heard/.test(told(vent)), 'asked to be heard: that holds for what follows');
  const turned = [...vent, line('assistant', 'that is rough', 6, { companion: comps[0] }), line('user', 'what should I do?', 7)]; ok(stanceOf(turned) === 'ideas' && !/asked to be heard/.test(told(turned)) && /one clear suggestion/.test(told(turned)), 'until they ask for advice');
  ok(stanceOf([line('user', 'let me vent', -600), line('user', 'made some soup', 1)]) === null, 'or hours have passed');
  ok(/ask which in one short question/.test(told(t('I’m so overwhelmed'))), 'a hard moment without a wish: may ask which they want');
  const sw = t('my boss moved my shifts at the office', 'again?', 'anyway, the garden is blooming'); ok(topicShift(sw) === 'said' && /changed the subject/.test(told(sw)) && !/boss/.test(aboutNow(sw)), '“anyway” starts a new subject, and the old one no longer picks memories');
  ok(topicShift(t('my boss moved my shifts', 'oh', 'the tomatoes outside finally ripened')) === 'seems' && topicShift(t('my boss moved my shifts', 'oh', 'it happened again')) === null && topicShift(t('I want a new hobby', 'what sounds fun?', 'pottery classes maybe')) === null, 'a new subject is noticed; "it" and an answer to a question aren’t one');
  const risk = t('I want to die', 'are you safe?', 'anyway, the garden is blooming'); ok(!/changed the subject/.test(told(risk)), 'never told to leave something serious behind');
  ok(asksAll('What do you know about me?') && !asksAll('what do you know about Rome'), 'asking for everything is understood');
}
{
  const a = newTask('Call the dentist', { due: dayOf(NOW) }, NOW), b = newTask('Send the report', {}, NOW), work = { tasks: [a, b], projects: [], can: {} }, now = NOW, due = dayOf(NOW + 3 * 864e5);
  const both = [line('user', 'I still have the dentist and the report', 1), line('assistant', 'busy week', 2, { companion: comps[0] }), line('user', 'move it to Friday', 3)], one = [line('user', 'the report is late', 1), line('user', 'move it to Friday', 3)], did = (msgs) => carryOut(work, { type: 'move', text: 'Send the report', due }, { comp: comps[0], mode: 'group', living: ids, msgs, now });
  ok(unclearWhich(work.tasks, both)?.length === 2 && did(both) === null, '“move it” with two in play: nothing is moved on a guess');
  ok(/could be "Call the dentist" or "Send the report"/.test(ask(empty(), comps[0], both, 'group', { work })), 'and the companion is told to ask which');
  ok(unclearWhich(work.tasks, one) === null && did(one)?.did.kind === 'moved', 'one in play: it is moved'); ok(did([...both, line('assistant', 'which one?', 4, { companion: comps[0] }), line('user', 'the report', 5)])?.did.kind === 'moved', 'and after they say which');
  ok(did([line('user', 'move the report to Friday, it is late', 1)])?.did.kind === 'moved', 'named in the same message: fine');
}
ok(settle(empty(), [{ text: 'Lives in Leeds', kind: 'fact' }], ids).keep.length === 1, 'settle is unchanged for what is new');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

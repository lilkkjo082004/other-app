// Forgetting keeps an earlier message from the AI only when it clearly names the person, pet or place
// (owner, 2026-12-29). By the building session, except the lists marked as from a review.   node test/naming.mjs
import * as R from '../src/lib/memoryrules.js';
let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${x}`}`); };
const T = Date.now() - 1e6, msg = (content, ts = T, role = 'user') => ({ id: content, role, content, ts, conversationId: 'group' });
const sees = (forgot, text, mode = 'group', old = false) => { const r = structuredClone(R.addBlock({}, forgot, [], T + 1)); if (old) for (const b of r.blocks) delete b.names; return R.visibleMessages(r, [msg(text), msg('hello again', T + 2)], { id: 'a', mode }).length === 2; };
const set = (from, forgot, hidden, kept) => { for (const mode of ['group', 'private']) { const a = hidden.filter((t) => sees(forgot, t, mode)), b = kept.filter((t) => !sees(forgot, t, mode)); if (mode === 'group' || a.length || b.length) ok(`${from}: “${forgot}”: names it (${hidden.length}), or only shares a word (${kept.length})`, !a.length && !b.length, `${a.length ? `still sent: ${a.join(' | ')}` : ''}${b.length ? ` kept back: ${b.join(' | ')}` : ''}`); } };
set('review of 893324a', 'Lives in Reading', ['I live in Reading', 'Reading is where I live', 'Reading has a nice riverside', 'the train to Reading was late'], ['I was reading a book', 'Reading a book tonight', 'Reading helps me sleep', 'I love reading', 'I read all day']);
set('review of 893324a', 'Works at Tamsworth Bakery', ['Tamsworth is hiring'], ['she works at a bakery']);
set('review of 893324a, and own', 'Has a dog named Pickle', ['Pickle chewed my shoe', 'Pickle is six now', 'Pickle turned six today', 'Pickle!', 'walked pickle this morning', 'how is Pickle?'], ['I ate a pickle', 'Pickle tasted sour', 'pickles and cheese', 'Pickle on a burger is great']);
set('PR 20', 'Works at Sunny Day Nursery', ['Sunny Day is closing early', 'the sunny day nursery rang'], ['had a lovely day at the beach', 'what a sunny day', 'Day off tomorrow']);
set('PR 20', 'Lives in Orange County', ['Orange County is hot', 'I love Orange County'], ['allergic to orange juice', 'Orange is my favourite colour']);
set('PR 20', 'Is a nurse at Pinecrest', ['Pinecrest called me', 'pinecrest is short of staff'], ['I am a nurse', 'the nurse was kind']);
set('PR 20', 'Sees a counselor at Willowmere', ['Willowmere moved my slot'], ['somebody on tv said that']);
set('own', 'Lives in Reading', ['i live in reading now', 'back home from reading, tired', 'Drove to Reading and back', 'we moved from Reading in May', 'Reading’s a nice town'], ['Reading is fun', 'Reading has helped me', 'reading in bed', 'I am good at reading', 'Reading, writing and maths', 'I went back to reading my novel', 'started reading again', 'Reading helped me sleep', 'my home reading list', 'interested in reading more']);
set('own', 'Works at Harcastle Mills', ['Harcastle gave me extra hours', 'harcastle mills was loud'], ['the old mills by the canal', 'work was long today']);
set('own', 'Has a cat named Biscuit', ['Biscuit was sick again', 'my cat biscuit hates rain', 'I walked home and Biscuit was on the sofa'], ['want a biscuit?', 'Biscuits and tea', 'Biscuit crumbs everywhere']);
set('own', 'Cousin Joaquín', ['Joaquín is coming over', 'joaquin rang'], ['my cousin rang', 'cousins are the best']);
set('own', 'Mme Tavernier is her landlady', ['Mme Tavernier wants the rent', 'tavernier called'], ['the landlady across the road']);
set('own', 'Volunteers at the lighthouse', ['I volunteer at the lighthouse on Sundays'], ['a lighthouse on the postcard']);
ok('one fact about somebody still doesn’t hide everything about them', sees('Plays tennis with Linda on Sundays', 'Linda called') && sees('Mom Linda was diagnosed with cancer', 'Linda makes the best lasagna') && sees('Sister Priya moved to Oslo', 'Oslo is nice in June'));
{ const r = R.addBlock({}, 'Works at Sunny Day Nursery', [], T + 1); for (const b of r.blocks) b.places = b.places.slice(0, 2); ok('a rule made before this version is read the same way', R.visibleMessages(r, [msg('had a lovely day at the beach'), msg('Sunny Day is closing early'), msg('hi', T + 2)], { id: 'a', mode: 'group' }).map((m) => m.content).join() === 'had a lovely day at the beach,hi'); ok('no rule holds a readable name', !/sunny|nursery/i.test(JSON.stringify(r))); }
ok('what is on screen stays', (() => { const l = [msg('I live in Reading'), msg('hi', T + 2)], r = R.addBlock({}, 'Lives in Reading', [], T + 1), before = JSON.stringify(l); R.visibleMessages(r, l, { id: 'a', mode: 'group' }); return JSON.stringify(l) === before; })());
{ // A companion that hadn't heard yet (T2).
  const r = R.addBlock({}, 'Volunteers at the lighthouse', [], T + 1), who = { id: 'a', mode: 'private' }, late = msg('How is it going at the lighthouse?', T + 5e3, 'assistant'), q = msg('and next weekend?', T + 6e3);
  ok('a companion’s late word about it goes no further', !R.visibleMessages(r, [msg('hi', T + 2e3), late, q], who).includes(late));
  ok('unless the person said it again themselves', R.visibleMessages(r, [msg('the lighthouse was fun today', T + 2e3), late, q], who).includes(late));
  ok('an ordinary word is not held against it', !R.slips(R.addBlock({}, 'Works at Sunny Day Nursery', [], T), 'How was your day at work?', who, [], T + 1e3)); ok('nor anything much later', !R.slips(r, 'the lighthouse', who, [], T + 9e6)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

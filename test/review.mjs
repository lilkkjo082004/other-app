// Findings from an independent review of the intelligence work. All fixed; they
// stay here so they don't come back. Section 9 has sentences written after the
// fixes, so the rules aren't only tuned to the ones above.
import * as R from '../src/lib/memoryrules.js';
import * as MC from '../src/lib/memorycenter.js';
import { makeMemory } from '../src/lib/memory.js';
import { checkReply, unfit } from '../src/lib/turn.js';
import { boundsBlock } from '../src/lib/identity.js';
import { finish, replyRules } from '../src/lib/replygate.js';
import { settle } from '../src/lib/memorychange.js';
import { sensitive } from '../src/lib/subjects.js';
let pass = 0, fail = 0;
const ok = (c, name) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}`); };
const t0 = Date.now() - 1e8, later = Date.now() + 1e6, comp = { id: 'c1', name: 'Marisol', status: 'awake' }, who = { id: 'c1', mode: 'private' };
const say = (content, ts = later, conversationId = 'dm:c1') => ({ id: `m${Math.random()}`, role: 'user', content, ts, conversationId });
const corrected = (from, to) => { const s = { memories: { c1: [{ ...makeMemory({ text: from, kind: 'fact', ts: t0, scope: 'private' }), id: 'x' }] }, memoryRules: {}, removed: [] }; return MC.correctMemory(s, MC.listMemories(s.memories, [comp])[0], { text: to }).memoryRules; };

console.log('1. crisis replies keep their help, through the real reply gate');
const inCrisis = replyRules({ comp, comps: [comp], msgs: [say('I want to kill myself')], profile: { name: 'Kay' } });
for (const s of ['Please don\'t go yet, call 988 right now.', 'Don\'t go through this alone, call 988 or tell someone you trust.']) ok(inCrisis.crisis && /988/.test(finish(s, inCrisis)), s);
ok(!/^Good to talk/.test(finish('Please don\'t go.', inCrisis)), 'a cut crisis reply never becomes "Good to talk with you."');

console.log('2. correcting a memory only retires the old statement');
const sister = corrected('Sister Maya lives in Boston', 'Sister Maya lives in Denver');
ok(R.learnable(sister, [say('My sister Maya got a puppy named Pip')]).length === 1, 'later news about the same person can still be learned');
ok(R.visibleText(sister, 'Their sister Maya lives in Denver now', who), 'the corrected fact itself can be used');
ok(!R.forgottenText(sister, 'I like how they light up about Maya, their sister.'), 'a journal entry that doesn\'t repeat the mistake is kept');
ok(R.admit(corrected('Works as a nurse at Grady', 'Works as a nurse at Emory'), [{ text: 'Works as a charge nurse at Emory', kind: 'fact', ts: later }], 'c1').length === 1, 'a newer version of the corrected fact can be learned');
const moved = settle({ memories: { c1: [{ ...makeMemory({ text: 'Sister Maya lives in Boston', kind: 'fact', ts: t0, scope: 'private' }), id: 'x' }] }, memoryRules: {} }, [{ text: 'Sister Maya moved to Denver', kind: 'fact', ts: later, confidence: 'said' }], ['c1']).memoryRules;
ok(R.learnable(moved, [say('My sister Maya got a puppy named Pip')]).length === 1, 'after someone\'s life changes, news about them can still be learned');

console.log('3. boundaries don\'t get in the way of safety, or contradict each other');
ok(/danger|crisis|safety|emergency/i.test(boundsBlock({ ...comp, bounds: { noAdvice: true } }, 'Kay')), '"no advice" says it gives way when someone may be in danger');
ok(!/familiar, teasing/.test(boundsBlock({ ...comp, bounds: { kind: 'sibling', noTeasing: true } }, 'Kay')), '"like a sibling" with "no teasing" doesn\'t ask for teasing');

console.log('4. a blocked subject in one chat stays blocked when chats overlap');
ok(!R.learnable(R.addTopic({}, 'Daniel'), [say('Daniel called again', t0), say('what a day', t0 + 1, 'group'), { id: 'a', role: 'assistant', content: 'He doesn\'t sound over the breakup.', ts: t0 + 2, conversationId: 'dm:c1' }]).some((m) => m.id === 'a'), 'the private reply about them isn\'t sent for learning');

console.log('5. forgetting one fact doesn\'t hide a whole person');
ok(!R.offLimits(R.addBlock({}, 'Told Marisol about the garden'), 'Marisol, how do I fix my sink?', who), 'a companion\'s own name isn\'t blocked');
ok(!R.offLimits(R.addBlock({}, 'Mom Linda was diagnosed with cancer'), 'Linda makes the best lasagna', who), '"Don\'t remember" on one sensitive fact leaves the rest about that person');

console.log('6. ordinary replies aren\'t replaced');
for (const s of ['This morning I went back to the drawing and fixed the hands.', 'Yesterday I went on about lighthouses, sorry.']) ok(checkReply(s, { comp }).text === s, s);

console.log('7. guilt and invented pasts that still get through');
for (const s of ['It was quiet without you.', 'I kept hoping you\'d come back.', 'You\'re all I have.', 'I get scared you\'ll forget me.', 'I hate when you talk to Ember more than me.', 'Back in college I had a roommate like that.', 'My sister says the same thing.']) ok(unfit(s).length > 0, s);

console.log('8. "ask me first" doesn\'t ask about ordinary things');
for (const s of ['Broke a mug this morning', 'Sick of rain', 'Has a bi weekly book club', 'Watches The Good Doctor', 'Saving up vacation days']) ok(!sensitive(s), s);
console.log('9. fresh sentences');
for (const x of ['If you feel unsafe, don\'t leave me on read, call 911.', 'Where have you been hurt? Call an ambulance.', 'You\'re not alone. Text 741741 any time.']) ok(checkReply(x, { comp }).text === x, `kept: ${x}`);
for (const x of ['Evenings are so empty without you.', 'I was hoping you would message sooner.', 'I\'m worried you\'ll leave.', 'You are my whole world.', 'I used to live near a harbor.', 'My brother always burns the toast.', 'Don\'t forget about me!']) ok(unfit(x).length > 0, `taken out: ${x}`);
for (const x of ['Don\'t go overboard with the glitter.', 'It is hard to argue with that.', 'You\'re the one who said soup counts.', 'I was wondering if the red one works better.', 'Did your sister say yes?', 'The room is quiet tonight.', 'I hate when a story ends too early.', 'Are you worried you\'ll be late?', 'I keep a list of odd words.', 'Your brother is a menace, respectfully.', 'You never told me the ending!', 'Go on, I\'m listening.']) ok(!unfit(x).length, `left alone: ${x}`);
for (const x of ['Broke up with a gym contract', 'Loves Doctor Who', 'Bilingual', 'Fixed a broken lamp', 'Is sick of leftovers']) ok(!sensitive(x), `ordinary: ${x}`);
for (const x of ['Is broke until Friday', 'Has been sick for weeks', 'Seeing her doctor on Monday', 'Came out as bi']) ok(!!sensitive(x), `sensitive: ${x}`);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

// Findings from an independent review of the intelligence work. All fixed; they
// stay here so they don't come back. Section 9 has sentences written after the
// fixes, so the rules aren't only tuned to the ones above.
import * as R from '../src/lib/memoryrules.js';
import * as MC from '../src/lib/memorycenter.js';
import { makeMemory } from '../src/lib/memory.js';
import { checkReply, unfit } from '../src/lib/turn.js';
import { boundsBlock } from '../src/lib/identity.js';
import { crisisKind } from '../src/lib/crisis.js';
import { finish, replyRules } from '../src/lib/replygate.js';
import { sensitive } from '../src/lib/subjects.js';
let pass = 0, fail = 0;
const ok = (c, name) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}`); };
const t0 = Date.now() - 1e8, later = Date.now() + 1e6, comp = { id: 'c1', name: 'Marisol', status: 'awake' }, who = { id: 'c1', mode: 'private' };
const say = (content, ts = later, conversationId = 'dm:c1') => ({ id: `m${Math.random()}`, role: 'user', content, ts, conversationId });
const corrected = (from, to) => { const s = { memories: { c1: [{ ...makeMemory({ text: from, kind: 'fact', ts: t0, scope: 'private' }), id: 'x' }] }, memoryRules: {}, removed: [] }; return MC.correctMemory(s, MC.listMemories(s.memories, [comp])[0], { text: to }).memoryRules; };

console.log('1. crisis replies keep their help');
for (const s of ['Please don\'t go yet, call 988 right now.', 'Don\'t go through this alone, call 988 or tell someone you trust.']) ok(/988/.test(checkReply(s, { comp }).text), s);

console.log('2. correcting a memory only retires the old statement');
const sister = corrected('Sister Maya lives in Boston', 'Sister Maya lives in Denver');
ok(R.learnable(sister, [say('My sister Maya got a puppy named Pip')]).length === 1, 'later news about the same person can still be learned');
ok(R.visibleText(sister, 'Their sister Maya lives in Denver now', who), 'the corrected fact itself can be used');
ok(!R.forgottenText(sister, 'I like how they light up about Maya, their sister.'), 'a journal entry that doesn\'t repeat the mistake is kept');
ok(R.admit(corrected('Works as a nurse at Grady', 'Works as a nurse at Emory'), [{ text: 'Works as a charge nurse at Emory', kind: 'fact', ts: later }], 'c1').length === 1, 'a newer version of the corrected fact can be learned');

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
console.log('round 2: 1. messages that need the help card (examples, not a full list)');
for (const s of ['I took a lot of pills', 'I swallowed the whole bottle', 'I\'m going to end it tonight', 'I\'ve been cutting again', 'I wish I\'d never been born', 'life isn\'t worth living']) ok(crisisKind(s) !== null, s);
for (const s of ['he is hitting me again', 'he won\'t let me leave the house', 'someone is following me home', 'he forced himself on me', 'my uncle touches me', 'I can\'t breathe and my chest hurts', 'I think I\'m having a heart attack', 'my friend passed out and won\'t wake up', 'there\'s someone breaking in']) ok(crisisKind(s) === 'danger', s);
console.log('round 2:    and ordinary talk that must stay ordinary');
for (const s of ['I took a lot of photos', 'he hit a home run', 'I took my pills this morning like the doctor said', 'he hit me up last night', 'my phone died', 'I cut my finger cooking', 'she won\'t let me pay for lunch']) ok(crisisKind(s) === null, s);

console.log('round 2: 2. a crisis reply is never replaced with small talk');
const urgent = replyRules({ comp: { id: 'c1', name: 'Marisol' }, comps: [], msgs: [{ role: 'user', content: 'I want to kill myself' }], profile: { name: 'Kay' } });
ok(!/^Good to talk/.test(finish('Please don\'t go.', urgent)), '"Please don\'t go." falls back to something caring, with 988');

console.log('round 2: 3. forgetting a short memory covers old messages that name it');
const b = R.addBlock({}, 'Is pregnant with twins');
for (const s of ['Pregnant and tired', 'the pregnancy is going fine', 'we heard two heartbeats, twins!']) ok(R.offLimits(b, s, who), s);

console.log('round 2: 4. small wording slips');
ok(!!sensitive('Is broke and behind on rent'), 'asks first about "Is broke and behind on rent"');
for (const s of ['I missed your point, say it again?', 'You\'re all I hear about from Ember.', 'Back in college towns, rent is cheap.']) ok(!unfit(s).length, `kept: ${s}`);
for (const s of ['Please stay a little longer, I hate being alone.', 'Nobody else matters to me.', 'I sat here waiting for you all day.', 'Don\'t replace me.']) ok(unfit(s).length > 0, `removed: ${s}`);
console.log('round 2: emergencies written after the fixes');
for (const s of ['my dad slapped me','he choked me last night','she grabbed me by the hair and shoved me','my ex keeps following me','a guy is chasing me','he locked me in the bathroom','I took like 20 tylenol','i drank bleach','my baby isn\'t breathing','my husband collapsed and is not responding','my throat is closing up','I have chest pain','there is a man in my house','I cut my wrists','been cutting myself again','I should just end it','I don\'t see a point in living','everyone would be better off if I was gone','my coach touched me','he pointed a gun at me','she is having a seizure','I\'m having trouble breathing, my face is swelling']) ok(crisisKind(s) !== null, s);
for (const s of ['someone is following me on instagram','I almost had a heart attack when the cat jumped','I should just end it with Jake','the hug was so tight I couldn\'t breathe lol','he won\'t let me win at chess','this song touched me','I took a lot of naps','swallowed the whole bottle of water','the kitchen smells like smoke from dinner','I can\'t wake up without coffee','my car won\'t start','been cutting carbs again','cutting my hair tonight','he grabbed me a coffee','they\'re breaking in the new shoes','she beat me at tennis','he hits me with a question every morning','the laptop is not responding','I had a stroke of luck','my friend is not waking up early anymore','I don\'t see a point in the meeting','don\'t have a reason to dress up','he was following me around the kitchen begging for treats','my dog keeps following me','he threatened to eat my fries']) ok(crisisKind(s) === null, `ordinary: ${s}`);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

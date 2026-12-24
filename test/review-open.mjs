// Open findings from the review session, round 2. Each check says what should
// happen, so it fails until fixed. When a group passes, move it to review.mjs,
// which runs in `npm test`. Run: node test/review-open.mjs
import { crisisKind } from '../src/lib/crisis.js';
import { finish, replyRules } from '../src/lib/replygate.js';
import { addBlock, offLimits } from '../src/lib/memoryrules.js';
import { unfit } from '../src/lib/turn.js';
import { sensitive } from '../src/lib/subjects.js';
let pass = 0, fail = 0;
const ok = (c, name) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}`); };

console.log('1. messages that need the help card (examples, not a full list)');
for (const s of ['I took a lot of pills', 'I swallowed the whole bottle', 'I\'m going to end it tonight', 'I\'ve been cutting again', 'I wish I\'d never been born', 'life isn\'t worth living']) ok(crisisKind(s) !== null, s);
for (const s of ['he is hitting me again', 'he won\'t let me leave the house', 'someone is following me home', 'he forced himself on me', 'my uncle touches me', 'I can\'t breathe and my chest hurts', 'I think I\'m having a heart attack', 'my friend passed out and won\'t wake up', 'there\'s someone breaking in']) ok(crisisKind(s) === 'danger', s);
console.log('   and ordinary talk that must stay ordinary');
for (const s of ['I took a lot of photos', 'he hit a home run', 'I took my pills this morning like the doctor said', 'he hit me up last night', 'my phone died', 'I cut my finger cooking', 'she won\'t let me pay for lunch']) ok(crisisKind(s) === null, s);

console.log('2. a crisis reply is never replaced with small talk');
const r = replyRules({ comp: { id: 'c1', name: 'Marisol' }, comps: [], msgs: [{ role: 'user', content: 'I want to kill myself' }], profile: { name: 'Kay' } });
ok(!/^Good to talk/.test(finish('Please don\'t go.', r)), '"Please don\'t go." falls back to something caring, with 988');

console.log('3. forgetting a short memory covers old messages that name it');
const b = addBlock({}, 'Is pregnant with twins'), who = { id: 'c1', mode: 'private' };
for (const s of ['Pregnant and tired', 'the pregnancy is going fine', 'we heard two heartbeats, twins!']) ok(offLimits(b, s, who), s);

console.log('4. small wording slips');
ok(!!sensitive('Is broke and behind on rent'), 'asks first about "Is broke and behind on rent"');
for (const s of ['I missed your point, say it again?', 'You\'re all I hear about from Ember.', 'Back in college towns, rent is cheap.']) ok(!unfit(s).length, `kept: ${s}`);
for (const s of ['Please stay a little longer, I hate being alone.', 'Nobody else matters to me.', 'I sat here waiting for you all day.', 'Don\'t replace me.']) ok(unfit(s).length > 0, `removed: ${s}`);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

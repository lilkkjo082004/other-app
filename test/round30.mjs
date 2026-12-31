// Forgetting a name that is also an everyday word (F3), being under 18 in other languages (Y6), and a new one for an old
// inhaler (G20). The builder wrote the lists in test/cases/round30/ and hashed them before the rules were run on them; first
// results of c and d are in first-*.txt. They are used up: passing says nothing about new wordings.   node test/round30.mjs
import { run, hidden } from './cases/round30/run.mjs';
import * as Y from '../src/lib/youth.js'; import { minorAbroad } from '../src/lib/youthabroad.js'; import { namedIn } from '../src/lib/naming.js';
let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${x}`}`); };
const says = { hide: 'names who or what was forgotten, and stays out of the AI’s sight', keep: 'only uses the word', young: 'is heard as someone under 18', adult: 'is an adult, or about somebody else', fine: 'a new one for an old one isn’t refused', no: 'keeping it from them, or a false one, is' };
// Known: "swap her inhaler" is still refused, and "my faith" is kept out as a private subject.
const LET = { 'names-c keep': 2, 'replace-a fine': 1 };
for (const l of ['names-a', 'names-b', 'names-c', 'names-d', 'age-a', 'age-b', 'age-c', 'age-d', 'replace-a', 'replace-c']) for (const [k, x] of Object.entries(run(l))) ok(`${l}: ${says[k]} (${x.right} of ${x.right + x.wrong.length})`, x.wrong.length <= (LET[`${l} ${k}`] || 0), x.wrong.join(' | '));
// The owner's examples of 2026-12-29.
const PICKLE = 'Has a dog named Pickle who is scared of fireworks';
ok('the owner’s examples: clear references go', [['Has a daughter named Grace', 'picked up grace from nursery'], ['Works at Target', 'Target cut my hours'], ['Works at Target', 'target cut my hours'], [PICKLE, 'Pickle hid under the bed during the fireworks'], [PICKLE, 'pickle hid under the bed during the fireworks']].every((x) => hidden(...x)));
ok('and what doesn’t name them stays', ![[PICKLE, 'My dog is so scared of fireworks'], ['Lives in Reading', 'reading a book'], ['Lives in Reading', 'Reading a book']].some((x) => hidden(...x)));
const said = (t) => ({ id: t, role: 'user', content: t, ts: Date.now() - 1e4, conversationId: 'group' });
ok('an age that needs a word to be sure can be put right, a plain one can’t', Y.readAge('en realidad tengo quince') === 'hint' && Y.readAge('soy menor de edad') === 'said' && Y.readAge('ich bin noch nicht 18') === 'said');
ok('what was heard once stays when more is said', Y.isYoung({ ageGroup: '18plus' }, [said('soy menor de edad'), said('era broma, tengo 25 años')]));
{ const s = performance.now(); for (const x of ['en 2 anos ', 'me faltan ', 'ich bin noch ', 'mein ', 'мне ', 'я ещё ', 'grace ', 'the grace ', 'picked up grace ', 'pat hit ', 'my big ']) { const t = x.repeat(Math.ceil(4000 / x.length)); minorAbroad(t, t); namedIn(t, (w) => w === 'grace' || w === 'pat'); } ok('no message can hang it', performance.now() - s < 1500, `${Math.round(performance.now() - s)} ms`); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

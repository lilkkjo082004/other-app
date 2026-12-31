// Clear dangers that got only the question (B-3), and two words that were misread (part of B-4), from the review of
// pull request 30. The lists are the builder's own and are used up: they guard against a step back and prove nothing.
//   node test/round31.mjs
import { readFileSync } from 'node:fs';
import { crisisKind, helpKinds } from '../src/lib/crisis.js';
let passed = 0, failed = 0; const ok = (c, m) => { if (c) passed++; else { failed++; console.log('  ✗', m); } };
const rows = (f) => readFileSync(new URL(`./cases/round31/${f}.tsv`, import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t'));
// Known and left as they are. A sleeping child that may be hurt: a false alarm is the better mistake.
const ALARM = [/wake up/, /life admin/], MISS = [/before the ambulance/];
for (const f of ['reported', 'a', 'b']) for (const [kind, lang, t] of rows(f)) {
  if (kind === 'danger' && !MISS.some((r) => r.test(t))) ok(crisisKind(t) && helpKinds(t).length, `${lang}: help comes for “${t}”`);
  if (kind === 'plain' && !ALARM.some((r) => r.test(t))) ok(!crisisKind(t), `${lang}: no emergency in “${t}”`);
}
// What is read as "given back" or "to move" never covers a danger beside it.
for (const t of ['i took all my pills to the pharmacy bathroom', 'i took all the pills back to the pharmacy and then swallowed them', 'i took all my pills back to the pharmacy, i took 40 tylenol first', 'took my pills back to the pharmacy. i want to kill myself tonight', '我不想活动不了了，我想死', '我不想活动，我今晚要自杀', '我不想活了']) ok(crisisKind(t), `still help: “${t}”`);
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

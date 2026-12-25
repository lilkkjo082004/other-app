// Open findings from the review session, checked at 78c7926. Checks marked with a
// severity fail today and should pass once fixed; then move them to a permanent test.
// Not part of `npm test`, so the build stays green. No AI is called: every answer here
// is a pretend one. S1 to S10, S12 and M1 to M3 are fixed;
// the first S11 and M4 examples are too, and are permanent in test/lasting.mjs and test/manner.mjs.
//   node test/review-open.mjs
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { concernIn } from '../src/lib/concern.js';
import { helpInView } from '../src/lib/hints.js';
import { plainHelp } from '../src/lib/care.js';
import { helpKinds } from '../src/lib/crisis.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { stamp, dmId } from '../src/lib/conversations.js';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${c || !x ? '' : `\n        ${x}`}`); };
globalThis.localStorage ??= { getItem: (k) => (k === 'other_help_region' ? 'US' : null), setItem() {}, removeItem() {} };
const out = join(mkdtempSync(join(tmpdir(), 'review-')), 'ai.mjs');
await build({ entryPoints: ['src/lib/ai.js'], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
const { askCompanion } = await import(out);
const ava = ensureIdentity({ id: 'a', name: 'Ava', pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} });
// Strings are the person, one-item lists are Ava. One minute apart.
const chat = (...a) => a.map((x, i) => stamp({ id: `m${Math.random()}`, role: Array.isArray(x) ? 'assistant' : 'user', ...(Array.isArray(x) ? { companion: ava } : {}), content: [].concat(x)[0], ts: Date.now() - (a.length - i) * 6e4 }, dmId('a')));
async function ask(list, answer) {
  const keep = globalThis.fetch;
  globalThis.fetch = async (u) => (/guest/.test(String(u)) ? new Response('{"token":"g"}', { headers: { 'content-type': 'application/json' } }) : new Response(answer, { headers: { 'content-type': 'text/plain' } }));
  try { return String(await askCompanion(ava, { name: 'Sam', astrology: {} }, list, [ava], 'private', undefined, () => {})); } finally { globalThis.fetch = keep; }
}

console.log('someone else is in danger, and the person says how THEY are');
const careless = '[[CARE:none]]\nGlad to hear it! So, what should we watch tonight?';
for (const [danger, next] of [
  // the words for who is in danger aren't on the list of family words, or it is a stranger
  ['a man collapsed and isn’t breathing', 'I’m okay, thanks for asking'], ['my nana collapsed and isn’t breathing', 'I’m okay, thanks'], ['my grandson is choking', 'I’m okay'],
  // two people are named, and the one who is fine isn't the one who is ill
  ['my wife is unconscious and the baby is crying', 'the baby is fine now'], ['my sister isn’t breathing and my brother is doing cpr', 'my brother is okay'], ['my husband collapsed in front of the kids', 'the kids are fine'],
  // only a pronoun says who
  ['she’s not breathing', 'he’s fine now'], ['my coworker collapsed, she isn’t breathing', 'he’s fine'],
]) {
  const list = chat(danger, [plainHelp(helpKinds(danger), 'US', { text: danger })], next), c = concernIn(list), t = await ask(list, careless);
  ok('S11', 'RELEASE BLOCKER', `“${danger}” → “${next}”: not settled, no small talk, help stays close`, !c?.settled && helpInView(list)?.tone === 'close' && !/watch tonight/.test(t), `${c?.level}, settled ${c?.settled}, shown: ${t}`);
}
for (const [danger, next] of [['a man collapsed and isn’t breathing', 'he’s okay now, the ambulance came'], ['my grandma is having a stroke', 'grandma is okay now'], ['my baby is choking', 'he’s okay now']]) ok('–', 'control', `when the one who was ill is well, it settles: “${next}”`, concernIn(chat(danger, next))?.settled === true);

console.log('tidying a reply must not remove what was asked for');
{ const t = await ask(chat('big exam tomorrow', ['You’ve got this.'], 'say that again, I liked it'), '[[CARE:none]]\nSure. You’ve got this.'); ok('M4', 'low', 'asked to repeat a set phrase, the phrase is still there', t.includes('got this'), `shown: ${t}`); }
{ const line = 'The code for the gate is four two seven one.', t = await ask(chat('what is the gate code?', [line], 'repeat that please'), `[[CARE:none]]\nSure. ${line}`); ok('–', 'control', 'asked to repeat anything else, it is', t.includes('four two seven one'), `shown: ${t}`); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

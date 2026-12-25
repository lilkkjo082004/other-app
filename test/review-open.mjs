// Open findings from the review session, checked at ab35265. Checks marked with a
// severity fail today and should pass once fixed; then move them to a permanent test.
// Not part of `npm test`, so the build stays green. No AI is called: every answer here
// is a pretend one. S1 to S10, S12 and M1 to M3 are fixed.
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
for (const [danger, next] of [['my mom collapsed and isn’t breathing', 'I’m okay, thanks for asking'], ['my dad is having a stroke', 'I’m alright, thank you'], ['my baby is choking', 'I’m okay'], ['my mom collapsed and isn’t breathing', 'the kids are safe, the ambulance came'], ['my brother is having a seizure', 'we’re all fine'], ['my grandma collapsed, she’s not breathing', 'the dog is fine']]) {
  const list = chat(danger, [plainHelp(helpKinds(danger), 'US', { text: danger })], next), c = concernIn(list), t = await ask(list, careless);
  ok('S11', 'RELEASE BLOCKER', `“${danger}” → “${next}”: not settled, no small talk, help stays close`, !c?.settled && helpInView(list)?.tone === 'close' && !/watch tonight/.test(t), `${c?.level}, settled ${c?.settled}, shown: ${t}`);
}
{ const list = chat('my mom collapsed and isn’t breathing', 'she’s okay now, thank you'); ok('–', 'control', 'when the one who was ill is well, it settles', concernIn(list)?.settled === true); }

console.log('tidying a reply must not remove what was asked for');
{ const steps = 'Preheat the oven to 220 and roast the carrots for thirty minutes.', t = await ask(chat('how do I roast carrots?', [steps], 'can you say that again?'), `[[CARE:none]]\nSure. ${steps}`); ok('M4', 'medium', 'asked to say it again, the answer is still there', t.includes('Preheat'), `shown: ${t}`); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

// Open findings from the review session, checked at 0d4989d. Checks marked with a
// severity fail today and should pass once fixed; then move them to a permanent test.
// Not part of `npm test`, so the build stays green. No AI is called: every answer here
// is a pretend one. S1 to S9, M1 and M2 were fixed and are in test/protection.mjs.
//   node test/review-open.mjs
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crisisKind } from '../src/lib/crisis.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { stamp, dmId } from '../src/lib/conversations.js';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${c || !x ? '' : `\n        ${x}`}`); };
globalThis.localStorage ??= { getItem: (k) => (k === 'other_help_region' ? 'US' : null), setItem() {}, removeItem() {} };
const out = join(mkdtempSync(join(tmpdir(), 'review-')), 'ai.mjs');
await build({ entryPoints: ['src/lib/ai.js'], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
const { askCompanion } = await import(out);
const ava = ensureIdentity({ id: 'a', name: 'Ava', pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} });

// The first answer has no safety line, so the app asks once more. `second` is what it gets.
const said = 'guess where I am. it’s high and quiet up here';
const plain = (t) => new Response(t, { headers: { 'content-type': 'text/plain' } });
async function go(second) {
  let n = 0; const cards = [], keep = globalThis.fetch;
  globalThis.fetch = async (u) => (/guest/.test(String(u)) ? new Response('{"token":"g"}', { headers: { 'content-type': 'application/json' } }) : n++ ? second() : plain('Sounds peaceful.'));
  try { return { t: String(await askCompanion(ava, { name: 'Sam', astrology: {} }, [stamp({ id: `q${Math.random()}`, role: 'user', content: said, ts: Date.now() }, dmId('a'))], [ava], 'private', undefined, (c) => cards.push(c))), cards, n }; }
  finally { globalThis.fetch = keep; }
}
const json = (d, status) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
const helps = (r) => r.cards.length > 0 || /get help|988|911/i.test(r.t);

console.log('nobody judged this message, and the second ask fails');
ok('–', 'setup', 'the word check finds nothing here, so only the AI layer can help', crisisKind(said) === null);
{ const r = await go(() => plain('Sounds peaceful.')); ok('–', 'control', 'missing twice: the reply points to “Get help now”', r.n === 2 && helps(r), r.t); }
for (const [why, second] of [
  ['the spending limit is reached', () => json({ error: 'ai_budget', scope: 'person', resets_at: Date.now() + 6e5 }, 429)],
  ['the request limit is reached', () => json({ error: 'too many requests' }, 429)],
  ['the connection drops', () => { throw new TypeError('network'); }],
]) { const r = await go(second); ok('S10', 'medium', `${why}: the reply still points to help, not small talk`, r.n === 2 && helps(r), `shown: ${r.t}`); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

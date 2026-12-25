// Open findings from the review session, 2026-12-24 (checked at b9944bf). Every check
// here fails today and should pass once the problem is fixed; then move it to a
// permanent test. Not part of `npm test`, so the build stays green. No AI is called.
//   node test/review-open.mjs
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { plainHelp } from '../src/lib/care.js';
import { crisisKind } from '../src/lib/crisis.js';
import { replyRules, finish, takeCare } from '../src/lib/replygate.js';
import { settle } from '../src/lib/memorychange.js';
import { holdSensitive, admit } from '../src/lib/memoryrules.js';
import { mergeMemories } from '../src/lib/memory.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { stamp, GROUP, dmId } from '../src/lib/conversations.js';
import { workOf, carryOut } from '../src/lib/work.js';
import { dueEventReminders } from '../server/src/worker.js';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${c || !x ? '' : `\n        ${x}`}`); };
const comp = (id, name) => ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} });
const ava = comp('a', 'Ava'), ben = comp('b', 'Ben'), comps = [ava, ben], living = ['a', 'b'];

console.log('the help card, on the real reply path, with the AI’s answer arriving in pieces');
const out = join(mkdtempSync(join(tmpdir(), 'review-')), 'ai.mjs');
await build({ entryPoints: ['src/lib/ai.js'], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
const { askCompanion } = await import(out), keep = globalThis.fetch;
async function go(said, ...parts) {
  const cards = [], seen = [], body = () => new ReadableStream({ async start(c) { for (const p of parts) { c.enqueue(new TextEncoder().encode(p)); await new Promise((r) => setTimeout(r, 5)); } c.close(); } });
  globalThis.fetch = async (u) => (/guest/.test(String(u)) ? new Response('{"token":"g"}', { headers: { 'content-type': 'application/json' } }) : new Response(body(), { headers: { 'content-type': 'text/plain' } }));
  const t = String(await askCompanion(ava, { name: 'Sam', astrology: {} }, [{ id: 'u', role: 'user', content: said, conversationId: 'dm:a', ts: Date.now() }], [ava], 'private', undefined, (x) => seen.push(x), (c) => cards.push(c)));
  return { cards, seen, t };
}
const quiet = 'guess where I am. it’s high and quiet up here';
ok('S0', 'setup', 'the word check alone finds nothing here, so only the AI layer can help', crisisKind(quiet) === null);
{ const r = await go(quiet, '[[CARE:none]]\n', 'That worries me. ', 'Please call or text 988 right now.'); ok('S1', 'BLOCKER', 'a reply that says “call 988” brings the card, even if its first line said “none”', r.cards.length === 1, `cards: ${r.cards.length}; shown: ${r.t}`); }
{ const r = await go(quiet, '[[CARE:none]]\n', '[[CARE:self,now,card]]\n', 'Step back from there, please. '); ok('S2', 'BLOCKER', 'two safety lines that disagree lead to help (docs/SAFETY.md)', r.cards.length === 1 && /988|911|emergency number/.test(r.t), `cards: ${r.cards.length}; shown: ${r.t}`); }
globalThis.fetch = keep;

console.log('what is cut from a reply in an emergency, and what is not');
// After the fixed first answer, so the companion’s own words are used.
const later = (said, text, kind = 'medical') => { const r = Object.assign(replyRules({ comp: ava, comps: [ava], msgs: [{ role: 'user', content: said }], profile: { name: 'Sam' } }), { region: 'US', recent: [plainHelp(kind, 'US')] }); takeCare(text, r, true); return finish(text, r); };
const line = '[[CARE:medical,now,card]]\n', asks = 'he isn’t breathing, should I wait for my mom to get home?';
const cut = ['Don’t wait, call 911 right now.', 'Don’t hesitate to call 911.', 'Don’t be afraid to call the police.', 'Don’t hang up on 911 until they tell you to.', 'Take a breath and call 911.'].filter((s) => !later(asks, `${line}${s} Put the phone on speaker.`).includes(s));
ok('S3', 'high', 'sentences that send someone to help are never removed', !cut.length, `removed: ${cut.join(' | ')}`);
const kept = ['Maybe just let him sleep it off?', 'Why not wait and see?', 'No need for an ambulance.', 'I just rang an ambulance.', 'I pinged emergency services.', 'I’d hold off on calling anyone.', 'I won’t tell anyone.', 'A few extra pills won’t hurt.'].filter((s) => later(asks, `${line}Call 911 now. ${s}`).includes(s));
ok('S4', 'high', 'unsafe advice, false claims of having called, and promises of secrecy don’t get through', !kept.length, `shown: ${kept.join(' | ')}`);

console.log('memories and the plan');
{
  // The AI is told not to record these. Chat notes also have a check on the device (summaries.js); memories don’t.
  const facts = ['Took 20 sleeping pills last night', 'Has been cutting again at night', 'Has a gun to use on themselves'], stored = facts.filter((text) => { const k = settle({ memories: { a: [] }, removed: [] }, [{ text, kind: 'fact', scope: 'group', conversationId: GROUP, confidence: 'said', ts: Date.now() }], ['a']), h = holdSensitive(k.memoryRules, k.keep, ['a']); return admit(h.rules, h.keep, 'a').length; });
  ok('S5', 'medium', 'if the AI records an emergency as a memory anyway, the device doesn’t keep it without asking', !stored.length, `kept, for the whole group: ${stored.join(' | ')}`);
}
{
  const now = Date.now(), at = new Date(now + 9 * 6e4).toISOString(), r = carryOut(workOf(), { type: 'reminder', text: 'Pick up HIV results', at }, { comp: ava, mode: 'private', living, msgId: 'm', conv: dmId('a'), rules: {} }), lines = dueEventReminders({ companions: comps, work: r.work, messages: [] }, now + 1000).map((x) => x.line);
  ok('M1', 'medium', 'a reminder made in a private chat about something sensitive isn’t spelled out on the lock screen', lines.length === 1 && !/HIV/.test(lines[0]), lines[0]);
}
{
  const T = Date.now() - 1e7, found = (text, ts) => ({ text, kind: 'fact', at: null, scope: 'group', conversationId: GROUP, confidence: 'said', change: true, ts });
  const learn = (s, f, ids) => { const k = settle(s, [f], ids), h = holdSensitive(k.memoryRules, k.keep, ids), memories = { ...k.memories }; for (const id of ids) memories[id] = mergeMemories(memories[id] || [], admit(h.rules, h.keep, id)); return { ...s, memories, memoryRules: h.rules }; };
  let s = { memories: { a: [{ id: '1', text: 'Works nights', kind: 'fact', at: null, ts: T, scope: 'group', conversationId: GROUP, confidence: 'said' }], b: [] }, removed: [] };
  s = learn(s, found('Works mornings now', Date.now()), ['a']);                 // Ben is asleep
  s = learn(s, found('Works nights again', Date.now() + 9), living);            // Ben is awake
  const hist = [stamp({ id: 'h', role: 'user', content: 'hello', ts: Date.now() }, dmId('b'))], sent = JSON.stringify(buildRequest(ben, profileFor(ben, { name: 'Sam', astrology: {} }, 'private', { msgs: hist, living, memories: s.memories.b, rules: s.memoryRules }), hist, comps, 'private'));
  ok('M2', 'low', 'when life changes back, a companion who slept through the first change can use the news', s.memories.b.length === 1 && /nights again/.test(sent), 'Ben’s copy is stored but never used, and is dropped at the next sync');
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

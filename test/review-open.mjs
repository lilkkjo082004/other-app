// Open findings from the review session, checked at 78c7926 (1pm and 3pm on 2026-12-25). Checks marked with a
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
import { workOf, newTask, newProject, newStep, carryOut, mergeWork, put, dayOf } from '../src/lib/work.js';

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
console.log('moving tasks, milestones and Undo (3pm review on 2026-12-25)');
{
  const now = new Date(2026, 11, 28, 9).getTime(), T = (d, h) => new Date(2026, 11, d, h).getTime(), o = { comp: ava, mode: 'group', living: ['a'], msgId: 'm', conv: 'group', now };
  const x = newTask('Return the library books', { at: T(29, 15) }, now - 1e6), w = { ...workOf(), tasks: [x] }, show = (t) => `day ${t.due}, reminder ${t.at && new Date(t.at).toString().slice(0, 21)}`, agree = (t) => !t.at || dayOf(t.at) === t.due;
  const move = (a, from = w, at = now) => carryOut(from, { type: 'move', text: 'return the library books', ...a }, { ...o, now: at });
  // one device moves the day in the chat, the other then changes only the time in Plan
  const phone = move({ due: '2026-12-31' }).work, tablet = { ...w, tasks: put(w.tasks, { ...x, at: T(29, 17), due: dayOf(T(29, 17)) }, now + 6e4) };
  for (const [n, m] of [['phone first', mergeWork(phone, tablet, new Set())], ['tablet first', mergeWork(tablet, phone, new Set())]]) ok('P1', 'medium', `moved on one device, new time on the other: day and reminder still agree (${n})`, agree(m.tasks[0]), show(m.tasks[0]));
  ok('–', 'control', 'moved on one device only, they agree', agree(mergeWork(phone, w, new Set()).tasks[0]) && agree(mergeWork(tablet, w, new Set()).tasks[0]));
  // what the AI asks for doesn't fit together: refuse it, or make day and reminder agree
  const odd = move({ due: '2026-12-31', at: '2026-12-30T10:00:00' }); ok('P2', 'medium', 'a move whose day and time disagree never leaves the reminder on another day', !odd || agree(odd.work.tasks[0]), odd && show(odd.work.tasks[0]));
  const dayOnly = move({ due: '2026-12-31', at: '2026-12-31' }); ok('P2', 'medium', 'a date without a time keeps the reminder at 3pm', dayOnly?.work.tasks[0].at === T(31, 15), dayOnly && show(dayOnly.work.tasks[0]));
  ok('–', 'control', 'a full time is used as given', move({ due: '2026-12-31', at: '2026-12-31T10:00:00' })?.work.tasks[0].at === T(31, 10));
  // the same milestone in two projects: only when it is clear which one, as with tasks
  const two = { ...workOf(), projects: ['Kitchen', 'Bathroom'].map((n) => ({ ...newProject(n, {}, now), steps: [newStep('Order the tiles', null, now)] })) };
  const blind = carryOut(two, { type: 'done', text: 'order the tiles' }, o), named = carryOut(two, { type: 'done', text: 'order the tiles', project: 'Bathroom' }, o);
  ok('P3', 'medium', 'the same milestone in two projects: none is ticked off by guessing', blind === null, `ticked in ${blind?.did.project}`); ok('P3', 'medium', 'with the project named, never the other one', !named || named.did.project === 'Bathroom', `ticked in ${named?.did.project}`);
  // the real Undo from useWork.js, with a minimal stand-in for React
  const hook = join(mkdtempSync(join(tmpdir(), 'review-')), 'usework.mjs'), stub = { name: 'react', setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useRef = (v) => ({ current: v }); export const useState = (v) => [typeof v === "function" ? v() : v, () => {}];' })); } };
  await build({ entryPoints: ['src/chat/useWork.js'], bundle: true, format: 'esm', platform: 'node', outfile: hook, logLevel: 'silent', plugins: [stub], external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': '{}' } });
  const { useWork } = await import(hook), undo = (work, did) => { let msgs = [{ id: 'm', did }]; const h = useWork({ restored: { work }, setMsgs: (f) => { msgs = f(msgs); }, setRemoved() {}, comps: [ava], rulesNow: () => null, msgsRef: { current: [] }, profile: {} }); h.undo(msgs[0]); return { task: h.workRef.current.tasks[0], did: msgs[0].did }; };
  const a = move({ due: '2026-12-30' }), b = move({ due: '2026-12-31' }, a.work, now + 1), both = undo(b.work, [a.did, b.did]); ok('P4', 'low', 'one reply moved it twice: taking the reply back restores the first day', both.task.due === x.due, show(both.task));
  const since = { ...a.work, tasks: put(a.work.tasks, { ...a.work.tasks[0], due: '2027-01-04', at: null }, now + 9) }, left = undo(since, [a.did]); ok('P4', 'low', 'the person changed it since, so Undo leaves it: the card must not say “Undone”', left.task.due === '2027-01-04' && !left.did[0].undone, `day ${left.task.due}, card says undone: ${!!left.did[0].undone}`);
  const plain = undo(a.work, [a.did]); ok('–', 'control', 'an ordinary Undo puts it back and says so', plain.task.due === x.due && plain.task.at === x.at && plain.did[0].undone === true);
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

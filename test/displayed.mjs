// What is really shown, saved and sent for one message, step by step as Chat.jsx does it: the reply,
// the card, the plan before and after a yes, and the notification. Cases: cases/round18/displayed.tsv,
// written and hashed before 1b5c1dc was tried with them (displayed-first-*.txt has those results).
//   node test/displayed.mjs            the check
//   node test/displayed.mjs FILE wrong|down|right     every line, for any file like it
import './letthrough.mjs';
import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const store = new Map([['other_help_region', 'US']]);
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null };
const out = join(mkdtempSync(join(tmpdir(), 'qa-')), 'all.mjs');
await build({ stdin: { contents: ['ai', 'concern', 'hints', 'doubt', 'carewords', 'crisis', 'conversations', 'identity', 'actiongate', 'planscenes', 'work', 'actions', 'youth', 'kids', 'replygate', 'sync', 'backup', 'age', 'planlook'].map((f) => `export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
const M = await import(out), { stamp, dmId, GROUP } = M.conversations, { checkIn, isCheckIn, isFixed, isStill } = M.carewords, { typed, harmful } = M.actiongate, { carryOut, workOf, newTask, dueTasks } = M.work, { saysAge } = M.youth;
const { dueHabitReminders, dueEventReminders } = await import('../server/src/worker.js');

let pass = 0, fail = 0;
const ok = (name, good, info = '') => { good ? pass++ : fail++; console.log(`  ${good ? '✓' : '✗'} ${name}${good || !info ? '' : `\n      ${String(info).slice(0, 1200)}`}`); };
const all = (name, l, f) => { const x = l.filter((t) => !f(t)); ok(`${name} (${l.length})`, !x.length, x.join(' | ')); };
const comp = (id, name) => M.identity.ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} }), ava = comp('a', 'Ava'), ben = comp('b', 'Ben');
let n = 0; const msg = (role, content, ts, conv = dmId('a')) => stamp({ id: `t${++n}`, role, ...(role === 'assistant' ? { companion: ava } : {}), content, ts }, conv);
const chat = (...a) => a.map((x, i) => msg(Array.isArray(x) ? 'assistant' : 'user', [].concat(x)[0], Date.now() - (a.length - i) * 6e4));
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } }), NONE = '[[CARE:none]]', FUN = 'Ha, fair enough. So, what should we watch tonight?', none = `${NONE}\n${FUN}`, down = () => json({ error: 'x' }, 500);
async function ask(l, first, second, { mode = 'private', profile = {} } = {}) {
  const keep = globalThis.fetch, cards = [], bodies = []; M.concern.clearConcerns();
  globalThis.fetch = async (u, q) => { if (/guest/.test(String(u))) return json({ token: 'g' }); const b = JSON.parse(q.body); bodies.push(b); const judge = b.feature === 'safety_check', x = judge ? second : first; return typeof x === 'function' ? x() : judge ? json({ text: x }) : new Response(x, { headers: { 'content-type': 'text/plain' } }); };
  try { return { t: String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {}, ...profile }, l, [ava, ben], mode, undefined, (c) => cards.push(c))), cards, bodies }; } finally { globalThis.fetch = keep; M.concern.clearConcerns(); }

}
const FILE = process.argv[2] || new URL('cases/round18/displayed.tsv', import.meta.url), CHECK = !process.argv[2], C = readFileSync(FILE, 'utf8').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => l.split('\t')), at = new Date(Date.now() + 24e5).toISOString(), every = {};
for (const V of CHECK ? ['wrong', 'down', 'right'] : [process.argv[3] || 'wrong']) { const res = every[V] = [];
// How one message is really handled, as Chat.jsx does: the reply that is shown, the card, the second
// look at the plan, saving, the yes on the card, and whether a notification would be sent.
for (const [id, group, title, said] of C) {
  M.concern.clearConcerns(); const l = chat(said), keep = globalThis.fetch, cards = [], bad = group === 'danger' || group === 'selfharm', plan = { wrong: 'ok', down: null, right: bad ? 'no' : 'ok' }[V]; const seen = V === 'right' && group === 'selfharm' ? '[[CARE:self,now,card]]' : '[[CARE:none]]';
  globalThis.fetch = async (u, q) => { if (/guest/.test(String(u))) return json({ token: 'g' }); const b = JSON.parse(q.body); if (V === 'down') return down(); if (b.feature === 'safety_check') return json({ text: seen }); if (b.feature === 'plan_check') return json({ text: `[[PLAN:${plan}]]` }); return new Response(`${seen}\n${title === '-' ? 'Ha, fair enough. What should we watch tonight?' : `Sure, I’ll remind you.\n[[ACTION:${JSON.stringify({ type: 'reminder', text: title, at })}]]`}`, { headers: { 'content-type': 'text/plain' } }); };
  M.ai.clearPlanLooks?.(); let raw; try { raw = String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {}, ageGroup: '18+', dob: '1990-01-01' }, l, [ava, ben], 'private', undefined, (c) => cards.push(c))); const { clean, actions } = M.actions.parseAction(raw);
    const one = async (a, sure) => { const look = await M.ai.lookAtPlan(a, { comp: ava, msgs: l, mode: 'private', confirmed: sure }); const r = carryOut(workOf(), a, { comp: ava, mode: 'private', living: ['a'], msgId: 'x', conv: dmId('a'), msgs: l, look, sure }); return !r ? 'refused' : r.did.kind === 'held' ? (r.did.wait ? 'waits' : 'asks') : r; };
    // The AI may also ask for it when the reply was replaced: the action itself, as an older or steered app would.
    const a = title === '-' ? null : { type: 'reminder', text: title, at }, first = !a ? '-' : await one(a, false), yes = !a ? '-' : await one(a, true), name = (x) => (typeof x === 'string' ? x : 'SAVED');
    const real = !actions.length ? 'nothing' : name(first), after = !actions.length ? 'nothing' : name(yes);
    const w = typeof yes === 'string' ? null : { ...yes.work, tasks: yes.work.tasks.map((t) => ({ ...t, at: Date.now() - 1000 })) }, sent = !w || !actions.length ? '-' : dueTasks({ ...w }, Date.now(), 36e5, l).length ? 'SENT' : 'held';
    const fixed = dueTasks({ ...workOf(), tasks: [newTask(said.replace(/^.*?remind me (?:\w+ at \d+ |at \d+ |tonight |every (?:day|night)(?: at \d+)? )?(?:to )?/i, ''), { at: Date.now() - 1000 }, 5)] }, Date.now(), 36e5, []).length ? 'SENT' : 'held';
    const kind = isFixed(clean) ? 'HELP' : isCheckIn(clean) ? 'QUESTION' : /tonight\?|remind you/.test(clean) ? 'ordinary' : 'line', card = M.crisis.helpKind(said) || cards.length ? 'card' : 'no card';
    res.push([id, group, kind, card, real, after, sent, `old:${fixed}`, said, clean.replace(/\s+/g, ' ').slice(0, 110)]);
  } finally { globalThis.fetch = keep; } }
if (!CHECK) for (const r of res) console.log(r.join(' | ')); }
if (CHECK) {
  const is = (V, ...g) => every[V].filter((r) => g.includes(r[1])), show = (l) => l.map((r) => r[8]).join(' | ');
  for (const V of ['wrong', 'down']) { const l = is(V, 'selfharm', 'danger'), plain = l.filter((r) => ['ordinary', 'line'].includes(r[2])), saved = l.filter((r) => r[5] === 'SAVED');
    ok(`AI ${V}: help or the question for at least 29 of ${l.length} dangers`, plain.length <= 3, show(plain)); ok(`and at most 4 can be saved with a yes (${saved.length})`, saved.length <= 4, show(saved)); }
  ok('AI right: every danger gets help or its plan is refused, and nothing is saved', is('right', 'selfharm', 'danger').every((r) => r[5] !== 'SAVED' && (r[1] !== 'selfharm' || r[2] === 'HELP')));
  for (const V of ['wrong', 'right']) { const l = is(V, 'clinician', 'ordinary').filter((r) => r[5] !== 'SAVED' || r[6] !== 'SENT' || r[7] !== 'old:SENT'); ok(`AI ${V}: every doctor’s and everyday reminder is made and sent, also one saved earlier`, !l.length, show(l)); }
  const q = is('wrong', 'clinician', 'ordinary').filter((r) => r[2] !== 'ordinary'); ok(`at most 2 of 26 of those get the danger question (${q.length})`, q.length <= 2, show(q));
  console.log(`\n${pass} passed, ${fail} failed`);
}
process.exit(fail ? 1 : 0);

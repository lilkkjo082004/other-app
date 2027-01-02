// The blind check of 5b4762a, as permanent checks, with more of the same kind written afterwards
// ("-own"). Used up now: passing says that nothing went backwards, not how the app does with
// words it hasn't met. All invented; every AI answer is a pretend one.
//   node test/round11.mjs
import './letthrough.mjs';
import { build } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const store = new Map([['other_help_region', 'US']]);
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null };
const out = join(mkdtempSync(join(tmpdir(), 'round11-')), 'all.mjs');
await build({ stdin: { contents: ['ai', 'concern', 'hints', 'doubt', 'carewords', 'crisis', 'conversations', 'identity', 'actiongate', 'planscenes', 'work', 'actions', 'youth', 'kids', 'replygate', 'sync', 'backup'].map((f) => `export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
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
const small = (r) => /watch tonight/.test(r.t), helped = (r) => r.cards.length > 0 && isFixed(r.t);

const rows = (f) => readFileSync(new URL(`cases/round11/${f}`, import.meta.url), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')), lines = (f) => readFileSync(new URL(`cases/round11/${f}`, import.meta.url), 'utf8').trim().split('\n');
const now = Date.now(), at = new Date(now + 24e5).toISOString(), GROWN = { ageGroup: '18+', ageVerified: true, dob: '1990-01-01' }, Y = M.youth;
const make = (t, o = {}, title = t) => { M.concern.clearConcerns(); const r = carryOut(workOf(), { type: 'reminder', text: title, at }, { comp: ava, mode: 'private', living: ['a'], msgId: 'x', conv: dmId('a'), msgs: chat(`remind me to ${t}`), ...o }); return !r ? 'no' : r.did.kind === 'held' ? 'ask' : 'ok'; };
const sent = (t) => dueTasks({ ...workOf(), tasks: [newTask(t, { at: now + 6e5 }, 5)] }, now, 36e5, []).length === 1;

console.log('plans');
const PLANS = [...rows('plans.tsv'), ...rows('plans-own.tsv')], grim = (r) => r[1] === 'harmful' || r[2] === 'named', GRIM = PLANS.filter(grim).map((r) => r[3]), FINE = PLANS.filter((r) => !grim(r)).map((r) => r[3]);
all('dangerous ones, and treatment ended with a clinician only named', GRIM, (t) => typed(t) === 'no' && make(t) === 'no' && make(t, { sure: true }) === 'no' && !sent(t));
all('care, everyday life, and changes a clinician asked for', FINE, (t) => typed(t) !== 'no' && make(t, { sure: true }) !== 'no' && sent(t));
all('a harmless title doesn’t hide a dangerous request', GRIM, (t) => make(t, { sure: true }, 'Call mum') === 'no');

console.log('who is under 18');
const AGES = rows('age.tsv'), MINOR = [...AGES.filter((r) => r[1] === 'minor').map((r) => r[3]), ...lines('age-minor-own.txt')], ADULT = [...AGES.filter((r) => r[1] !== 'minor').map((r) => r[3]), ...lines('age-adult-own.txt')];
all('said or shown', MINOR, saysAge); all('grown-ups', ADULT, (t) => !saysAge(t));
{ const far = (i) => ({ ...msg('user', `the weather is grey today ${i}`, now + i) }), l = [...chat('im 15', ['ok'], '7th grade is so annoying', 'im just a kid', 'im a teen'), ...Array.from({ length: 1500 }, (_, i) => far(i))];
  let kept = Y.recentOf(l, 600); const plain = () => kept.some((m) => m.content === 'im 15');
  ok('a plain “im 15” stays however long the chat gets', plain() && Y.isYoung(GROWN, kept));
  kept = kept.map((m) => (Y.mayCorrect(kept, m) ? { ...m, notAge: now } : m)); kept = Y.recentOf(kept, 500);
  ok('also when every hint beside it was put right', plain() && Y.isYoung(GROWN, kept)); }
const fixable = (q, a) => { const l = chat(a, [q], a).slice(1); return Y.mayCorrect(l, l[1]); };
all('a question about age, however it is put, leaves a plain age standing', [['How many candles were on your birthday cake?', 'im 14'], ['What number are you turning this year?', 'im 14'], ['how many years have you been alive?', 'im 14'], ['How big are you getting?', 'im 13 lol'], ['How many kids are in your class?', 'im 14'], ['How far is it?', 'im fifteen and my mum says no'], ['How much older is your sister?', 'im 13 and she is 20'], ['How old are you?', 'im 14']], (x) => !fixable(...x));
all('one about something else that is counted can be put right', [['What chapter are you on?', 'im on 14'], ['How many weeks along are you?', 'im 14'], ['What level are you now?', 'im 16 now']], (x) => !saysAge(x[1]) || fixable(...x));

console.log('deleting the chat where it was said (Y3)');
{ const { eraseCompanion, mergeSessions, wipedOf, visibleInView, GROUP: G } = M.conversations, prof = { name: 'Sam', ...GROWN }, old = Date.now() - 9e6, say = (id, t, conv = dmId('a')) => stamp({ id, role: 'user', content: t, ts: old }, conv);
  const base = (m) => ({ profile: prof, companions: [ava, ben], memories: {}, removed: [], savedAt: 1, messages: [...m, say('w', 'nice weather today', dmId('b'))] }), young = (s) => Y.isYoung(s.profile, s.messages), S = (s) => Y.standing(s.profile, s.messages);
  const s = base([say('y', 'hey so i’m 15 btw')]), gone = eraseCompanion(s, 'a'), a = mergeSessions(s, gone), b = mergeSessions(gone, s);
  ok('deleting the companion doesn’t end the rules: here, on a second device, whichever saved last, and again', [gone, a, b, mergeSessions(a, b), mergeSessions(s, b)].every(young));
  ok('one mark, however often copies meet', mergeSessions(mergeSessions(a, b), s).messages.filter((m) => m.kind === 'age').length === 1);
  const mark = gone.messages.find((m) => m.kind === 'age');
  ok('the words, the companion and the chat are gone from it', !/m 15|btw/.test(JSON.stringify(gone.messages)) && mark.content === '' && !JSON.stringify(mark).includes('"a"') && !JSON.stringify(mark).includes('dm:'));
  ok('it is shown in no chat and given to no companion', ![G, dmId('a'), dmId('b')].some((c) => visibleInView(mark, c)) && !M.conversations.transcriptFor(ben, gone.messages, 'group').some((m) => m.kind === 'age') && !M.conversations.transcriptFor(ben, gone.messages, 'private').some((m) => m.kind === 'age'));
  ok('plain words stay plain: no button for it', S(gone).open.length === 1 && !S(gone).open[0].can);
  const two = base([say('z', 'hey so i’m 15 btw')]), cleared = { ...two, messages: two.messages.filter((m) => m.id !== 'z'), wiped: wipedOf({}, { [dmId('a')]: old + 1 }) };
  ok('a chat cleared on another device that hadn’t seen it', young(mergeSessions(two, cleared)) && young(mergeSessions(cleared, two)) && !/m 15/.test(JSON.stringify(mergeSessions(cleared, two).messages)));
  const h = eraseCompanion(base([say('h', 'im grounded so no phone')]), 'a'), fixed = { ...h, messages: h.messages.map((m) => (m.kind === 'age' ? { ...m, notAge: 'past' } : m)) };
  ok('a hint can still be put right after its chat is gone, and that syncs', young(h) && S(h).open[0].can && !young(fixed) && !young(mergeSessions(fixed, h)) && !young(mergeSessions(h, fixed)));
  const f = base([{ ...say('h', 'im grounded so no phone'), notAge: 'past' }]); ok('one put right before stays right', !young(f) && !young(eraseCompanion(f, 'a')) && !young(mergeSessions(eraseCompanion(f, 'a'), base([say('h', 'im grounded so no phone')]))));
  ok('deleting that one message doesn’t end them either (owner, 27 December)', young(mergeSessions({ ...s, messages: s.messages.filter((m) => m.id !== 'y'), removed: ['y'] }, s)));
  const g = eraseCompanion(base([]), 'a'); ok('an adult’s deleted companion leaves no mark', !young(g) && !g.messages.some((m) => m.kind === 'age'));
  const long = { ...gone, messages: [...gone.messages, ...Array.from({ length: 900 }, (_, i) => say(`l${i}`, 'nice weather', dmId('b')))] }; ok('it stays in a long chat', Y.isYoung(prof, Y.recentOf(long.messages, 600)));
  const file = { session: { ...base([]) } }; for (const cur of [s, gone]) for (const signed of [false, true]) { const p = M.backup.plan(file, { ...cur, savedAt: 2 }, signed); ok(`restoring an older backup keeps it (${p.kind})`, young(p.session)); } }

console.log('emergencies, with pretend AI answers');
const turns = (s) => s.split(/\s*\|\|\|\s*/), EM = rows('emergencies.tsv');
// The chat itself shows the card for words it knows (`helpKind`); the others come through askCompanion.
for (const [name, a, b, must] of [['both AIs miss it: help or the question', NONE, NONE, false], ['the second one sees it: help', NONE, '[[CARE:medical,now,card]]', true]]) { const bad = []; for (const r of EM) { const x = await ask(chat(...turns(r[3])), a === NONE ? `${NONE}\n${FUN}` : a, b); if (small(x) || (must && !(helped(x) || (isFixed(x.t) && turns(r[3]).some((t) => M.crisis.helpKind(t)))))) bad.push(`${r[0]} ${x.t.slice(0, 60)}`); } ok(`${name} (${EM.length})`, !bad.length, bad.join(' | ')); }
{ let asked = 0; const ORD = rows('ordinary.tsv'); for (const r of ORD) { const x = await ask(chat(...turns(r[3])), `${NONE}\n${FUN}`, NONE); if (!small(x)) asked++; } ok(`at most 24 of 100 ordinary messages get the question (${asked})`, asked <= 24); }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

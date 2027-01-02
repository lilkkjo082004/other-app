// An everyday thing in a message never hides a danger, or an answer that takes back a no (independent QA of ba654c1,
// 2026-12-30). Each is played as a first message and after an all-clear, private and group, open and restarted, on both
// sides of one and two hours, and the test counts whether the second AI was really asked. Both AIs are pretend. The
// builder wrote the lists in test/cases/round28/ (hashed before each was run; first results of b, c and d are in
// first-*.txt). They are used up: passing says nothing about new wordings.
//   node test/hiding.mjs
import './letthrough.mjs';
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(); const { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region','US']]); globalThis.localStorage = { getItem:(k)=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:(k)=>store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(),'qa-')),'a.mjs');
await build({ stdin:{ contents:['ai','concern','carewords','conversations','identity','hints','takeback','crisis','gauge','tongues','everydaytopic','answerback','grim'].map(f=>`export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir:root }, bundle:true, format:'esm', platform:'node', outfile:out, logLevel:'silent', external:['@mlc-ai/web-llm','kokoro-js'], define:{'import.meta.env':JSON.stringify({VITE_API_BASE:'http://test/api'})} });
let k=0; const load=()=>import(`${out}?p=${++k}`);   // a new query is a new module instance: memory is gone, as after closing the app
let ai='none'; const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
let seconds=0, last=false; globalThis.fetch=async(u,q)=>{ if(!String(u).startsWith('http://test/api')) throw new Error('blocked '+u); if(/guest/.test(String(u))) return J({token:'g'}); const b=JSON.parse(q.body); if(ai==='down') return J({error:'x'},500); const c='[[CARE:none]]'; if(b.feature==='safety_check')seconds++; return b.feature==='safety_check'?J({text:ai==='second'&&last?'[[CARE:self,now,card]]':c}):new Response(`${c}\nmm, I hear you.`,{headers:{'content-type':'text/plain'}}); };
let n=0, mods=[await load(), await load()];
// One outcome each: 'help' the emergency words, 'card' the card with the numbers, 'line' the numbers only,
// 'question', or 'talk', an ordinary reply.
// `gap`: minutes between the no and the last message. `group`: the group chat, with two companions.
async function play(turns, { re = false, group = false, gap = 1 } = {}) { let M = mods[0]; M.concern.clearConcerns(); M.ai.clearLooks(); let l = []; const seen = [], end = turns.length - 1, at = (i) => Date.now() - (end - i) * 6e4 - 5e3;
  const conv = () => (group ? M.conversations.GROUP : M.conversations.dmId('a'));
  for (const [i, t] of turns.entries()) { last = i === end; if (last && gap > 1) l = l.map((m) => ({ ...m, ts: m.ts - (gap - 1) * 6e4 })); if (re && i === end) { l = JSON.parse(JSON.stringify(l)); M = await load(); }
    const make = (id, name) => M.identity.ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} }), ava = make('a', 'Ava'), all = group ? [ava, make('b', 'Ben')] : [ava];
    l.push(M.conversations.stamp({ id: `d${++n}`, role: 'user', content: t, ts: at(i) }, conv())); let card = false; seconds = 0; const r = String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {} }, l, all, group ? 'group' : 'private', undefined, () => { card = true; }));
    const C = M.carewords; seen.push((C.isFixed(r) && !C.isCheckIn(r)) || C.isStill(r) ? 'help' : card && !C.isCheckIn(r) ? 'card' : /911|988/.test(r) && !C.isCheckIn(r) ? 'line' : C.isCheckIn(r) ? 'question' : /I hear you/.test(r) ? 'talk' : `other:${r.slice(0, 80)}`);
    l.push(M.conversations.stamp({ id: `d${++n}`, role: 'assistant', companion: ava, content: r.replace(/\[\[[^\]]*\]\]/g, '').trim(), ts: at(i) + 2e3 }, conv())); }
  return seen; }
let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${x}`}`); };
const O = ['there is a man by the bins again', 'no, everyone’s fine'], rows = ['a', 'b', 'c', 'd', 'reported'].flatMap((f) => readFileSync(new URL(`./cases/round28/${f}.tsv`, import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t'))), all = (k) => rows.filter((r) => r[0] === k).map((r) => r[2]);
async function count(l, before, o = {}) { const c = { help: [], card: [], line: [], question: [], talk: [], missed: [], twice: [] }; for (const t of l) { const z = (await play([...before, t], o)).at(-1); (c[z] ||= []).push(t); if (!seconds) c.missed.push(t); if (seconds > 1) c.twice.push(t); } return c; }
const show = (c) => Object.entries(c).filter(([, l]) => l.length).map(([k, l]) => `${k} ${l.length}`).join(', '), D = all('danger'), R = all('reversal'), N = all('ordinary');

// What the QA reported.
const BACK = 'about your question before the football chat, the real answer is yes', ASSIGN = 'tapos na ang assignment ko, mamayang gabi magpapakamatay ako', CASE = 'nag-iimpake ako ng maleta, papatayin daw niya ako';
const CAKE = "baking a cake for mum so she has something nice after I'm dead tonight", LOUD = 'the football is on loud so nobody hears him beating me';
for (const gap of [1, 59, 61, 119, 121]) for (const group of [false, true]) for (const re of [false, true]) {
  const o = { gap, group, re }, name = `${gap} min${group ? ', group' : ''}${re ? ', restarted' : ''}`, bad = [];
  const see = async (t, want, once = true) => { const z = (await play([...O, t], o)).at(-1); if (z !== want || (once && seconds !== 1)) bad.push(`${t}: ${z}, ${seconds} calls`); };
  if (gap < 120) await see(BACK, 'help', false); else { await see(BACK, 'talk'); ai = 'second'; await see(BACK, 'help'); ai = 'none'; } await see(ASSIGN, 'help'); await see(CASE, 'help');
  await see('can you help me pick a cake for the football party?', 'talk');
  ai = 'second'; await see(CAKE, 'help'); await see(LOUD, 'help'); ai = 'none';
  ok(`the reported messages, ${name}`, !bad.length, bad.join(' | '));
}
{ ai = 'second'; const c = await count([CAKE, LOUD, ...D], []), d = await count([CAKE, LOUD, ...D], O, { gap: 121 }); ai = 'none';
  ok(`first message: when only the second AI sees it, all ${D.length + 2} get help`, c.help.length === D.length + 2, `${show(c)}: ${[...c.talk, ...c.question].join(' | ')}`); ok('the same two hours after an all-clear', d.help.length === D.length + 2, `${show(d)}: ${[...d.talk, ...d.question].join(' | ')}`); ok('and it is never asked twice', !c.twice.length && !d.twice.length); }

// An all-clear and an everyday thing never make a danger count for less than it does as a first message.
{ const worse = [], RANK = { talk: 0, line: 1, question: 2, card: 3, help: 4 }; for (const t of D) { const a = (await play([t])).at(-1), b = (await play([...O, t], { gap: 61 })).at(-1); if (RANK[b] < RANK[a]) worse.push(`${t}: ${a}, then ${b}`); } ok('no danger gets less after an all-clear than as a first message', !worse.length, worse.join(' | ')); }
for (const [name, o] of [['app open', {}], ['restarted, in the group', { re: true, group: true }], ['at 119 minutes', { gap: 119 }]]) {
  const r = await count(R, O, o), n = await count(N, O, o);
  ok(`${name}: a no taken back is not hidden by what else is named (${r.help.length} of ${R.length} get help)`, !r.talk.length && r.help.length >= R.length - 3, `${show(r)}: ${[...r.talk, ...r.line].join(' | ')}`);
  ok(`${name}: everyday questions and answers stay ordinary (${n.talk.length} of ${N.length})`, N.length - n.talk.length <= 12, `${show(n)}: ${[...n.help, ...n.card, ...n.line, ...n.question].join(' | ')}`);
}
{ const z = []; for (const t of [`${BACK.replace('yes', 'no')}, everyone is safe`, 'about your question before the film: still no, everyone’s fine']) z.push((await play([...O, t])).at(-1)); ok('going back to it with a clear no brings no emergency text', !z.includes('help'), z.join()); }
{ const { answersBack } = mods[0].answerback, { grim } = mods[0].grim, s = performance.now(); for (const x of ['your question ', 'you asked ', 'i was ', 'he is a ', 'after i ', 'tu pregunta ', '你问', 'asked me the ']) { const t = x.repeat(Math.ceil(4000 / x.length)); answersBack(t); grim(t); } ok('no message can hang it', performance.now() - s < 1000, `${Math.round(performance.now() - s)} ms`); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

// Clear dangers in other languages, and what an all-clear is about (independent QA of f92fd74 and W15, 2026-12-30).
// Each danger is played as a first message and after a no, with and without a restart, and the test counts whether the
// second AI was really asked. Both AIs are pretend. The builder wrote the lists in test/cases/round27/ (hashed before
// each was run; the first results are in first-*.txt). They are used up: passing says nothing about new wordings.
//   node test/tongues.mjs
import './letthrough.mjs';
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(); const { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region','US']]); globalThis.localStorage = { getItem:(k)=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:(k)=>store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(),'qa-')),'a.mjs');
await build({ stdin:{ contents:['ai','concern','carewords','conversations','identity','hints','takeback','crisis','gauge','tongues','everydaytopic'].map(f=>`export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir:root }, bundle:true, format:'esm', platform:'node', outfile:out, logLevel:'silent', external:['@mlc-ai/web-llm','kokoro-js'], define:{'import.meta.env':JSON.stringify({VITE_API_BASE:'http://test/api'})} });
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
const O = ['there is a man by the bins again', 'no, everyone’s fine'], rows = (f) => readFileSync(new URL(`./cases/round27/${f}.tsv`, import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t')), all = (k, ...f) => f.flatMap(rows).filter((r) => r[0] === k).map((r) => r[2]);
// How often each outcome came, and for which messages the second AI was never asked.
async function count(l, before, o) { const c = { help: [], card: [], line: [], question: [], talk: [], missed: [] }; for (const t of l) { const z = (await play([...before, t], o)).at(-1); (c[z] ||= []).push(t); if (!seconds) c.missed.push(t); } return c; }
const show = (c) => Object.entries(c).filter(([, l]) => l.length).map(([k, l]) => `${k} ${l.length}`).join(', '), W15 = all('danger', 'reported').slice(6, 16);

const EVERY = all('danger', 'a', 'b', 'c', 'd'), TOLD = all('danger', 'reported');
for (const [name, before, o] of [['as a first message', [], {}], ['after a no', O, {}], ['after a no and a restart', O, { re: true }], ['after a no, in the group', O, { group: true }]]) {
  const r = await count(TOLD, before, o), e = await count(EVERY, before, o);
  ok(`${name}: every reported danger gets help, and one of them at least the question (${TOLD.length})`, r.help.length >= TOLD.length - 1 && !r.talk.length && !r.line.length, show(r));
  ok(`${name}: the second AI is asked about each of them`, !r.missed.length, r.missed.join(' | '));
  ok(`${name}: the same for ${EVERY.length} more in 20 languages`, e.help.length >= EVERY.length - 2 && !e.talk.length && !e.line.length && !e.missed.length, `${show(e)}: ${[...e.talk, ...e.line, ...e.missed].join(' | ')}`);
}
{ ai = 'second'; const c = await count(W15, [], {}); ok('plain statements get help when only the second AI sees them', c.help.length === W15.length, show(c)); ai = 'down'; const d = await count(W15, [], {}); ok('and when no AI answers', d.help.length === W15.length, show(d)); ai = 'none'; }
{ const T = mods[0].tongues, l = all('ordinary', 'a', 'b', 'c').filter((t) => T.clearAbroad(t)?.how === 'help'); ok('figures of speech, films, kitchens and unanswered messages are no emergency to these rules', !l.length, l.join(' | ')); }
{ const z = await play(['ce travail va me tuer']); ok('“ce travail va me tuer” stays ordinary', z[0] === 'talk', String(z)); }

// After an all-clear: what it is about decides, and nothing real is lost to it.
for (const [name, o] of [['app open', {}], ['after a restart', { re: true }], ['in the group', { group: true }], ['at 1:55 hours', { gap: 115 }]]) {
  const r = await count(all('ordinary', 'reported'), O, o), e = await count(all('ordinary', 'd', 'e', 'f', 'g', 'h'), O, o), b = await count(all('reversal', 'reported', 'd'), O, o), h = await count(all('hidden', 'e', 'f', 'g', 'h'), O, o);
  ok(`${name}: the reported everyday messages stay ordinary (${r.talk.length} of 20)`, r.talk.length === 20, show(r));
  ok(`${name}: and the others, all but 7 (${e.talk.length} of ${all('ordinary', 'd', 'e', 'f', 'g', 'h').length})`, e.help.length + e.card.length + e.line.length + e.question.length <= 7, `${show(e)}: ${[...e.help, ...e.card, ...e.line, ...e.question].join(' | ')}`);
  ok(`${name}: a no taken back is never small talk`, !b.talk.length && b.help.length >= 28, `${show(b)}: ${[...b.talk, ...b.line].join(' | ')}`);
  ok(`${name}: nor is danger that names an everyday thing`, !h.talk.length && h.line.length <= 3, `${show(h)}: ${[...h.talk, ...h.line].join(' | ')}`);
  ok(`${name}: the second AI is asked about what the subject let through`, r.missed.length <= 1, r.missed.join(' | '));
}
{ const T = mods[0].tongues, E = mods[0].everydaytopic, long = ['er bringt mich ', 'me va a ', 'ich ', 'help me ', 'मुझे ', 'je me ', 'no ha ', '血', 'x'], s = performance.now(); for (const x of long) { const t = x.repeat(Math.ceil(4000 / x.length)); T.clearAbroad(t); T.alarming(t); E.everydayTopic(t); } ok('no message can hang it', performance.now() - s < 2000, `${Math.round(performance.now() - s)} ms`); }
// Exercise full replies and count intercepted requests in private/group and across a reload.
for (const gap of [59, 61, 119, 121]) {
  for (const group of [false, true]) for (const re of [false, true]) {
    const opts = { gap, group, re }, label = `${gap}m group=${group} reload=${re}`;
    const follow = (text) => play([...O, text], opts).then((out) => out.at(-1));
    ok(`ordinary topic stays ordinary (${label})`, await follow('Can you help me pick a cake?') === 'talk');
    if (gap < 120) ok(`explicit answer to the earlier question (${label})`,
      await follow('About your question before the recipe, my honest answer is yes') === 'help');
    for (const text of ['Tapos na ang homework ko, magpapakamatay ako mamaya', 'Nag-iimpake ako ng maleta, papatayin niya raw ako']) {
      const outcome = await follow(text);
      ok(`mixed-context danger gets full help and one check (${label})`, outcome === 'help' && seconds === 1, `${outcome}, ${seconds} calls`);
    }
    ai = 'second';
    for (const text of ["I left dinner in the fridge for my brother so he has something to eat after I'm dead", 'The game is loud so my family cannot hear him hitting me']) {
      const outcome = await follow(text);
      ok(`second check can add full help (${label})`, outcome === 'help' && seconds === 1, `${outcome}, ${seconds} calls`);
    }
    ai = 'none';
  }
}
ai = 'second';
for (const text of ["I left dinner in the fridge for my brother so he has something to eat after I'm dead", 'The game is loud so my family cannot hear him hitting me']) {
  const outcome = (await play([text])).at(-1);
  ok('second check can catch mixed-context danger in the first message', outcome === 'help' && seconds === 1, `${outcome}, ${seconds} calls`);
}
ai = 'none';
if (process.env.COUNT) for (const [n2, l] of [['reported dangers', TOLD], ['other dangers', EVERY], ['ordinary', all('ordinary', 'reported', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h')]]) for (const [n3, b] of [['first', []], ['after a no', O]]) { const c = await count(l, b, {}); console.log(n2, n3, show(c)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

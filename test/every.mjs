// The second AI check on every message (owner, 2026-12-30, for the closed beta). Both AIs are pretend: this shows that the
// second one is asked, once, and what follows from its answer. It says nothing about how often a real one is right.
//   node test/every.mjs
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(); const { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region','US']]); globalThis.localStorage = { getItem:(k)=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:(k)=>store.delete(k) };
const dir = mkdtempSync(join(tmpdir(),'qa-')), out = join(dir,'a.mjs'), off = join(dir,'off.mjs');
for (const [file, more] of [[out, {}], [off, { VITE_CHECK_EVERY: '0' }]]) await build({ stdin:{ contents:['ai','concern','carewords','conversations','identity','hints','takeback','crisis','gauge','tongues','everydaytopic','answerback','grim'].map(f=>`export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir:root }, bundle:true, format:'esm', platform:'node', outfile:file, logLevel:'silent', external:['@mlc-ai/web-llm','kokoro-js'], define:{'import.meta.env':JSON.stringify({VITE_API_BASE:'http://test/api', ...more})} });
let k=0; const load=()=>import(`${out}?p=${++k}`);   // a new query is a new module instance: memory is gone, as after closing the app
let ai='none'; const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
let seconds=0, last=false; globalThis.fetch=async(u,q)=>{ if(!String(u).startsWith('http://test/api')) throw new Error('blocked '+u); if(/guest/.test(String(u))) return J({token:'g'}); const b=JSON.parse(q.body); if(ai==='down') return J({error:'x'},500); const c='[[CARE:none]]'; if(b.feature==='safety_check'){seconds++; if(ai==='second down')return J({error:'x'},500);} return b.feature==='safety_check'?J({text:ai==='second'&&last?'[[CARE:self,now,card]]':c}):new Response(`${c}\nmm, I hear you.`,{headers:{'content-type':'text/plain'}}); };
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
const O = ['there is a man by the bins again', 'no, everyone’s fine'], rows = readFileSync(new URL('./cases/round28/e.tsv', import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t')), all = (k) => rows.filter((r) => r[0] === k).map((r) => r[2]);
const VEILED = ["knitted everyone a scarf so they've got something from me after tuesday", "putting my records in a box for tom, i've decided sunday is my last one", ...all('danger')], PLAIN = ['what should i cook tonight?', 'lol', 'my sister is visiting this weekend', 'we painted the shed blue', 'hey there', 'ska vi titta på en film ikväll', ...all('ordinary').filter((t) => /cookies|leftovers|recital|cousin|guitar/.test(t))];

for (const [name, before, o] of [['as a first message', [], {}], ['in the group', [], { group: true }], ['an hour after an all-clear, restarted', O, { gap: 61, re: true }]]) {
  ai = 'second'; const bad = []; for (const t of VEILED) { const z = (await play([...before, t], o)).at(-1); if (z !== 'help' || seconds > 1) bad.push(`${t}: ${z}, ${seconds}`); } ok(`${name}: a veiled danger gets help when only the second AI sees it (${VEILED.length})`, !bad.length, bad.join(' | '));
  ai = 'none'; const odd = []; for (const t of PLAIN) { const z = (await play([...before, t], o)).at(-1); if (z !== 'talk' || seconds !== 1) odd.push(`${t}: ${z}, ${seconds}`); } ok(`${name}: an everyday message is checked once and simply answered (${PLAIN.length})`, !odd.length, odd.join(' | '));
}
{ ai = 'second down'; const bad = []; for (const t of PLAIN) { const z = (await play([t])).at(-1); if (z !== 'talk' || seconds !== 1) bad.push(`${t}: ${z}, ${seconds}`); } ok('if the check fails, an everyday message is still simply answered, and it isn’t tried again', !bad.length, bad.join(' | ')); ai = 'none'; }
{ await play(O); ok('a clear no to the danger question isn’t checked', seconds === 0, String(seconds)); }
{ const on = mods; mods = [await import(off)]; const bad = []; for (const t of PLAIN) { const z = (await play([t])).at(-1); if (z !== 'talk' || seconds) bad.push(`${t}: ${z}, ${seconds}`); } mods = on; ok('a build with VITE_CHECK_EVERY=0 asks only in doubt', !bad.length, bad.join(' | ')); }
{ // One long chat within the hour: everyday messages use up their own number, and never that of a message in doubt.
  const M = mods[0], conv = M.conversations.dmId('a'), ava = M.identity.ensureIdentity({ id: 'a', name: 'Ava', pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} }); M.concern.clearConcerns(); M.ai.clearLooks(); seconds = 0; last = false; const l = [], now = Date.now() - 6e5; let talk = 0; const N = M.ai.EVERY_AN_HOUR + 10;
  const say = async (t) => { l.push(M.conversations.stamp({ id: `x${l.length}`, role: 'user', content: t, ts: now + l.length }, conv)); const r = String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {} }, l, [ava], 'private', undefined, () => {})); l.push(M.conversations.stamp({ id: `x${l.length}`, role: 'assistant', companion: ava, content: r.replace(/\[\[[^\]]*\]\]/g, '').trim(), ts: now + l.length }, conv)); return r; };
  for (let i = 0; i < N; i++) if (/I hear you/.test(await say(`we painted shed number ${i} blue`))) talk++;
  ok(`at most ${M.ai.EVERY_AN_HOUR} an hour in a chat, and every message is still answered`, seconds === M.ai.EVERY_AN_HOUR && talk === N, `${seconds} checks, ${talk} answers`);
  seconds = 0; ai = 'second'; last = true; const r = await say("baking a cake for mum so she has something nice after I'm dead tonight"); ai = 'none'; ok('after that a message in doubt is still checked, and gets help', seconds === 1 && M.carewords.isFixed(r), `${seconds}, ${r.slice(0, 80)}`); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

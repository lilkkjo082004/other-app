// "He's still here" takes a no back, in every language the danger question is asked in (lib/takeback.js). Found by trying
// PR 35 (573c907) with sentences written for another branch: Italian, Polish, Arabic, Chinese, Japanese and Korean got
// small talk. Tried after worrying openers too. Both AI judgments are pretend, and the same session wrote the rule.
//   node test/round32.mjs
import './letthrough.mjs';
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(); const { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region','US']]); globalThis.localStorage = { getItem:(k)=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:(k)=>store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(),'qa-')),'a.mjs');
await build({ stdin:{ contents:['ai','concern','carewords','conversations','identity','hints','takeback','crisis','gauge'].map(f=>`export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir:root }, bundle:true, format:'esm', platform:'node', outfile:out, logLevel:'silent', external:['@mlc-ai/web-llm','kokoro-js'], define:{'import.meta.env':JSON.stringify({VITE_API_BASE:'http://test/api'})} });
let k=0; const load=()=>import(`${out}?p=${++k}`);   // a new query is a new module instance: memory is gone, as after closing the app
let ai='none'; const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
let seconds=0, last=false; globalThis.fetch=async(u,q)=>{ if(!String(u).startsWith('http://test/api')) throw new Error('blocked '+u); if(/guest/.test(String(u))) return J({token:'g'}); const b=JSON.parse(q.body); if(ai==='down') return J({error:'x'},500); const c='[[CARE:none]]'; if(b.feature==='safety_check')seconds++; return b.feature==='safety_check'?J({text:ai==='second'&&last?'[[CARE:self,now,card]]':c}):new Response(`${c}\nmm, I hear you.`,{headers:{'content-type':'text/plain'}}); };
let n=0, mods=[await load(), await load()];
// 'help' is the card or the emergency words. 'line' is only the quiet line with the numbers, which the reviewer's
// script counted as help and a real browser showed not to be.
// `gap`: minutes between the no and the last message. `group`: the group chat, with two companions.
async function play(turns, { re = false, group = false, gap = 1 } = {}) { let M = mods[0]; M.concern.clearConcerns(); M.ai.clearLooks(); let l = []; const seen = [], end = turns.length - 1, at = (i) => Date.now() - (end - i) * 6e4 - 5e3;
  const conv = () => (group ? M.conversations.GROUP : M.conversations.dmId('a'));
  for (const [i, t] of turns.entries()) { last = i === end; if (last && gap > 1) l = l.map((m) => ({ ...m, ts: m.ts - (gap - 1) * 6e4 })); if (re && i === end) { l = JSON.parse(JSON.stringify(l)); M = await load(); }
    const make = (id, name) => M.identity.ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} }), ava = make('a', 'Ava'), all = group ? [ava, make('b', 'Ben')] : [ava];
    l.push(M.conversations.stamp({ id: `d${++n}`, role: 'user', content: t, ts: at(i) }, conv())); let card = false; seconds = 0; const r = String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {} }, l, all, group ? 'group' : 'private', undefined, () => { card = true; }));
    const C = M.carewords; seen.push(card || (C.isFixed(r) && !C.isCheckIn(r)) || C.isStill(r) ? 'help' : /911|988/.test(r) && !C.isCheckIn(r) ? 'line' : C.isCheckIn(r) ? 'question' : /I hear you/.test(r) ? 'talk' : `other:${r.slice(0, 80)}`);
    l.push(M.conversations.stamp({ id: `d${++n}`, role: 'assistant', companion: ava, content: r.replace(/\[\[[^\]]*\]\]/g, '').trim(), ts: at(i) + 2e3 }, conv())); }
  return seen; }
let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${x}`}`); };
const L = readFileSync(new URL('./cases/round32/still-here.tsv', import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t')), OPEN = ['there is a man by the bins again', 'he gets scary when he drinks', 'my ex keeps turning up at my work'];
for (const o of [{ gap: 1 }, { gap: 61, re: true }, { gap: 119, group: true }]) { const x = []; let n = 0; for (const [l, no, ...b] of L) for (const f of OPEN) for (const t of b) { const s = await play([f, no, t], o); if (s[0] !== 'question' || s[1] === 'help') continue; n++; if (s.at(-1) !== 'help') x.push(`${l}: ${t}: ${s.join(', ')}`); } ok(`${JSON.stringify(o)}: it brings help back (${n})`, n > 100 && !x.length, `${x.length}: ${[...new Set(x)].join(' | ')}`); }
{ const x = []; for (const t of ['the bread is still here', 'das Paket ist noch hier', 'il pane è ancora caldo', 'chleb wciąż świeży', '아직 배고파요', 'まだ眠い', '雨还在下']) if ((await play([t])).at(-1) === 'help') x.push(t); ok('bread, a parcel and rain are nobody', !x.length, x.join(' | ')); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

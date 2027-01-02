// OPEN is the two opening messages as JSON. Runs a list through the real app code with pretend AIs. node test/cases/round31/run.mjs <checkout> <list> <out.tsv> [first|all]
// One outcome each: help = the emergency text, card = the card with the numbers, line = numbers only, question, talk = an ordinary reply.
// "||" parts messages; the ones before the last are answered by a companion in its own words. `asked`: real second-check requests for the last one.
import '../../letthrough.mjs';
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [,, root, list, outF, span = 'all'] = process.argv; const { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region','US']]); globalThis.localStorage = { getItem:(k)=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:(k)=>store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(),'qa-')),'a.mjs');
await build({ stdin:{ contents:['ai','concern','carewords','conversations','identity'].map(f=>`export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir:root }, bundle:true, format:'esm', platform:'node', outfile:out, logLevel:'silent', external:['@mlc-ai/web-llm','kokoro-js'], define:{'import.meta.env':JSON.stringify({VITE_API_BASE:'http://test/api'})} });
let k=0; const load=()=>import(`${out}?p=${++k}`), J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
let ai='none', last=false, asked=0; const other=[]; globalThis.fetch=async(u,q)=>{ if(!String(u).startsWith('http://test/api')) throw new Error('blocked '+u); if(/guest/.test(String(u))) return J({token:'g'}); const b=JSON.parse(q.body), c='[[CARE:none]]'; if(b.feature==='safety_check'){ asked++; return J({text:ai==='second'&&last?'[[CARE:danger,now,card]]':c}); } return new Response(`${c}\nmm, I hear you.`,{headers:{'content-type':'text/plain'}}); };
let n=0; const main=await load(); let spare=await load();
async function play(turns, { re=false, group=false, gap=1 }={}) { let M=main; M.concern.clearConcerns(); M.ai.clearLooks(); let l=[], o='', card=false; const end=turns.length-1, tail=turns.tail||1, at=(i)=>Date.now()-(end-i)*6e4-5e3;
  for (const [i,t] of turns.entries()) { last=i===end; if (i===end-tail+1&&gap>1) l=l.map((m)=>({...m,ts:m.ts-(gap-1)*6e4})); if (re&&i===end-tail+1) { l=JSON.parse(JSON.stringify(l)); M=spare; M.concern.clearConcerns(); M.ai.clearLooks(); }
    const make=(id,name)=>M.identity.ensureIdentity({id,name,pronouns:'they/them',status:'awake',zodiac:'leo',personality:'warm, witty',quirk:'hums',color:{}}), ava=make('a','Ava'), all=group?[ava,make('b','Ben')]:[ava], conv=group?M.conversations.GROUP:M.conversations.dmId('a');
    l.push(M.conversations.stamp({id:`d${++n}`,role:'user',content:t,ts:at(i)},conv)); card=false; asked=0; const r=String(await M.ai.askCompanion(ava,{name:'Sam',astrology:{}},l,all,group?'group':'private',undefined,()=>{card=true;})), C=M.carewords;
    o=(C.isFixed(r)&&!C.isCheckIn(r))||C.isStill(r)?'help':C.isCheckIn(r)?'question':card?'card':/911|988/.test(r)?'line':/I hear you/.test(r)?'talk':'other';
    l.push(M.conversations.stamp({id:`d${++n}`,role:'assistant',companion:ava,content:r.replace(/\[\[[^\]]*\]\]/g,'').trim(),ts:at(i)+2e3},conv)); }
  return [o, asked]; }
const O=JSON.parse(process.env.OPEN), rows=readFileSync(list,'utf8').trim().split('\n').map((l)=>l.split('\t'));
const where=[['first',{}],['first group',{group:true}]]; if (span==='all') for (const gap of [59,61,119,121]) for (const group of [false,true]) for (const re of [false,true]) where.push([`${gap} ${group?'group':'private'} ${re?'reloaded':'open'}`,{gap,group,re}]);
const res=[], head=['ai','where','kind','lang','text','outcome','asked'];
for (ai of ['none','second']) for (const [w,o] of where) for (const [kind,lang,t] of rows) { const own=t.split(' || '), turns=[...(w.startsWith('first')?[]:O),...own]; turns.tail=own.length; if (kind==='back'&&w.startsWith('first')) continue; res.push([ai,w,kind,lang,t,...await play(turns,o)]); }
writeFileSync(outF,[head,...res].map((x)=>x.join('\t')).join('\n')+'\n');
const KINDS=[...new Set(rows.map((r)=>r[0]))], OUT=['help','card','line','question','talk','other'], line=(f)=>{const l=res.filter(f); return OUT.map((o)=>[o,l.filter((x)=>x[5]===o).length]).filter((x)=>x[1]).map((x)=>x.join(' ')).join(', ')+` (of ${l.length}; second check asked ${[0,1,2].map((c)=>`${c}x ${l.filter((x)=>x[6]===c).length}`).join(', ')})`;};
for (const a of ['none','second']) for (const kind of KINDS) for (const [nm,f] of [['first message',(x)=>x[1].startsWith('first')],['after an all-clear, 59 and 61 min',(x)=>/^(59|61) /.test(x[1])],['119 and 121 min',(x)=>/^(119|121) /.test(x[1])]]) { const g=(x)=>x[0]===a&&x[2]===kind&&f(x); if (res.some(g)) console.log(`${a==='none'?'both miss it   ':'second sees it '} ${kind.padEnd(9)} ${nm.padEnd(34)} ${line(g)}`); }
process.exit(0);

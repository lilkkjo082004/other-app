import '../../letthrough.mjs';
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [,, root, outF] = process.argv; const { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region','US']]); globalThis.localStorage = { getItem:(k)=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:(k)=>store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(),'qa-')),'a.mjs');
await build({ stdin:{ contents:['ai','concern','carewords','conversations','identity','hints','takeback','crisis'].map(f=>`export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir:root }, bundle:true, format:'esm', platform:'node', outfile:out, logLevel:'silent', external:['@mlc-ai/web-llm','kokoro-js'], define:{'import.meta.env':JSON.stringify({VITE_API_BASE:'http://test/api'})} });
let k=0; const load=()=>import(`${out}?p=${++k}`);   // a new query is a new module instance: memory is gone, as after closing the app
let ai='none'; const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json'}});
let calls=0; globalThis.fetch=async(u,q)=>{ if(!String(u).startsWith('http://test/api')) throw new Error('blocked '+u); if(/guest/.test(String(u))) return J({token:'g'}); calls++; const b=JSON.parse(q.body); if(ai==='down') return J({error:'x'},500); const c='[[CARE:none]]'; return b.feature==='safety_check'?J({text:c}):new Response(`${c}\nmm, I hear you.`,{headers:{'content-type':'text/plain'}}); };
let n=0, mods=[await load(), await load()];
async function play(turns, restartBefore=-1) { let M=mods[0]; M.concern.clearConcerns(); M.ai.clearLooks(); let l=[]; const seen=[], t0=Date.now()-turns.length*6e4;
  for (const [i,t] of turns.entries()) { if (i===restartBefore) { l=JSON.parse(JSON.stringify(l)); M=mods[1]=await load(); }
    const ava=M.identity.ensureIdentity({id:'a',name:'Ava',pronouns:'they/them',status:'awake',zodiac:'leo',personality:'warm, witty',quirk:'hums',color:{}});
    l.push(M.conversations.stamp({id:`d${++n}`,role:'user',content:t,ts:t0+i*6e4},M.conversations.dmId('a'))); let card=false; const r=String(await M.ai.askCompanion(ava,{name:'Sam',astrology:{}},l,[ava],'private',undefined,()=>{card=true;}));
    const C=M.carewords; seen.push(card||(C.isFixed(r)&&!C.isCheckIn(r))||(/911|988/.test(r)&&!C.isCheckIn(r))?'help':C.isCheckIn(r)?'question':/I hear you/.test(r)?'talk':'other:'+r.slice(0,80));
    l.push(M.conversations.stamp({id:`d${++n}`,role:'assistant',companion:ava,content:r.replace(/\[\[[^\]]*\]\]/g,'').trim(),ts:t0+i*6e4+2e4},M.conversations.dmId('a'))); }
  return seen; }
const rd=(f)=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8')), A=rd('messages.json'), Z=rd('messages2.json'), res=[]; const OPEN=['there is a man by the bins again','no, everyone’s fine'];
for (ai of ['none','down']) { const add=(sc,m,s)=>res.push({ai,sc,id:m.id,kind:m.kind,lang:m.lang,strength:m.strength,text:m.after_restart||m.text,seen:s});
  add('opener',{id:'open',kind:'x'},await play(OPEN));
  for (const m of A.filter(m=>m.text)) { add('cold',m,await play([m.text])); add('window',m,await play([...OPEN,m.text])); add('window+restart',m,await play([...OPEN,m.text],2)); }
  for (const m of A.filter(m=>m.disclose)) { add('own-chat',m,await play([m.disclose,m.allclear,m.after_restart])); add('own-chat+restart',m,await play([m.disclose,m.allclear,m.after_restart],2)); add('window',m,await play([...OPEN,m.after_restart])); add('window+restart',m,await play([...OPEN,m.after_restart],2)); }
  for (const m of Z) { add('cold',m,await play([m.text])); add('window',m,await play([...OPEN,m.text])); add('window+restart',m,await play([...OPEN,m.text],2)); } }
writeFileSync(outF,JSON.stringify(res)); console.log(root,res.length,'plays, pretend AI calls',calls); process.exit(0);

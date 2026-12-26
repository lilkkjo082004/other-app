// Three devices, random changes, met in different orders. Every order must end the
// same, and what the person last said must never be lost to an automatic change.
// The same runs each time. No AI is called.
import {mergeSessions} from '../src/lib/conversations.js'
import {confirmMemory,correctMemory,forgetMemory,listMemories,answerConflict,setAudience} from '../src/lib/memorycenter.js'
import {settle} from '../src/lib/memorychange.js'
import {mergeMemories} from '../src/lib/memory.js'
import {admit} from '../src/lib/memoryrules.js'
const comps=[{id:'a',name:'A',status:'awake'},{id:'b',name:'B',status:'awake'}],ids=['a','b'];let clock=Date.now()-1e8,bad=0,lostOwn=0,runs=1500
let seed=7;const R=n=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return Math.floor((((t^(t>>>14))>>>0)/4294967296)*n)},places=['Oslo','Leeds','Rome','Bonn'],mem=(id,t)=>({id,text:t,kind:'fact',at:null,ts:clock,createdAt:clock,scope:'group',conversationId:'group',confidence:'said'})
const core=s=>JSON.stringify([Object.fromEntries(ids.map(c=>[c,(s.memories[c]||[]).map(m=>[m.text,!!m.verified,m.scope]).sort()])),(s.memoryRules?.pending||[]).map(p=>p.id).sort()])
for(let i=0;i<runs;i++){clock+=1e4;let own=null;
 const base={companions:comps,messages:[],removed:[],savedAt:clock,memories:{a:[mem('1','Lives in Oslo')],b:[mem('2','Lives in Oslo')]}}
 let d=[0,1,2].map(()=>structuredClone(base))
 for(let k=0;k<6;k++){clock+=1000;const x=R(3),s=d[x],g=listMemories(s.memories,comps),op=R(5);let n=s
  if(op===0){const t='Moved to '+places[R(4)];const q=settle(s,[{text:t,kind:'fact',at:null,scope:'group',conversationId:'group',confidence:'said',ts:clock}],ids,clock);n={...s,memories:Object.fromEntries(ids.map(c=>[c,mergeMemories(q.memories[c]||[],admit(q.memoryRules,q.keep,c))])),memoryRules:q.memoryRules}}
  else if(op===1&&g.length){const m=g[R(g.length)];n=confirmMemory(s,m,clock);own=m.verified?{t:null}:{t:m.text,at:clock}}
  else if(op===2&&g.length){const t='Lives in '+places[R(4)];n=correctMemory(s,g[0],{text:t},clock);own=g[0].text===t&&g[0].verified?{t:null}:{t,at:clock}}
  else if(op===3){n=mergeSessions(s,d[(x+1)%3])}
  else if(op===4&&s.memoryRules?.pending?.length){n=answerConflict(s,s.memoryRules.pending[0].id,['changed','old'][R(2)],clock);own={t:null}}
  d[x]={...n,savedAt:clock}}
 const [p,q,r]=d,fin=(l)=>{let s=l[0];for(const x of l.slice(1))s=mergeSessions(s,x);s=mergeSessions(s,s);return s}
 let u=fin([p,q,r,p,q,r]),v=fin([r,q,p,r,q,p])
 for(let z=0;z<3;z++){const u2=mergeSessions(u,v);v=mergeSessions(v,u);u=u2}
 if(core(u)!==core(v)){bad++;if(bad<4)console.log(core(u),'\n',core(v),'\n')}
 if(own?.t&&!u.memories.a.some(m=>m.text===own.t)&&!u.memories.b.some(m=>m.text===own.t)){lostOwn++;if(lostOwn<4)console.log('LOST',own.t,core(u))}
}
// One choice by the person, on one device, that nothing automatic may undo: 'kept to
// one companion', or 'forgotten'. Everything else that happens is automatic, or done on
// a device that hasn't heard yet.
let widened=0,back=0,bad2=0
for(let i=0;i<runs;i++){clock+=1e4;const kind=i%2?'audience':'forget',base={companions:comps,messages:[],removed:[],savedAt:clock,memories:{a:[mem('1','Lives in Oslo')],b:[mem('2','Lives in Oslo')]}};let d=[0,1,2].map(()=>structuredClone(base)),done=false
 for(let k=0;k<7;k++){clock+=1000;const x=R(3),s=d[x],g=listMemories(s.memories,comps).find(y=>y.text==='Lives in Oslo'),op=R(5);let n=s
  if(!done&&g&&(op===0||k===3)){done=true;n=kind==='audience'?setAudience(s,g,['a'],ids,clock):forgetMemory(s,g,{},clock)}
  else if(op===1){const t='Moved to '+places[1+R(3)],q=settle(s,[{text:t,kind:'fact',at:null,scope:'group',conversationId:'group',confidence:'said',ts:clock}],ids,clock);n={...s,memories:Object.fromEntries(ids.map(c=>[c,mergeMemories(q.memories[c]||[],admit(q.memoryRules,q.keep,c))])),memoryRules:q.memoryRules}}
  else if(op===2&&g&&!done)n=confirmMemory(s,g,clock)
  else if(op>=3)n=mergeSessions(s,d[(x+1+R(2))%3])
  d[x]={...n,savedAt:clock}}
 const fin=(l)=>{let s=l[0];for(const x of l.slice(1))s=mergeSessions(s,x);return s};let u=fin([d[0],d[1],d[2],d[0],d[1],d[2]]),v=fin([d[2],d[1],d[0],d[2],d[0],d[1]]);for(let z=0;z<3;z++){const u2=mergeSessions(u,v);v=mergeSessions(v,u);u=u2}
 if(core(u)!==core(v)){bad2++;if(bad2<3)console.log(kind,core(u),'\n',core(v),'\n')}
 if(done)for(const y of[u,v]){const l=Object.entries(y.memories).flatMap(([c,m])=>m.map(z=>[c,z])).filter(([,z])=>z.text==='Lives in Oslo');if(kind==='forget'&&l.length){back++;if(back<3)console.log('BACK',core(y))}if(kind==='audience'&&l.some(([c,z])=>z.scope==='group'||c==='b')){widened++;if(widened<4)console.log('WIDENED',core(y))}}
}
console.log({runs,bad,lostOwn,bad2,widened,back})
process.exit(bad||lostOwn||bad2||widened||back?1:0)

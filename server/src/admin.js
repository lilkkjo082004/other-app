// Owner page: AI spending, limits, and alert settings. Locked by the ADMIN_TOKEN
// secret; without one the whole area stays closed. Shows costs, never messages.
import { report, limits, sendToOwner, timeZone, MICRO } from './budget.js';
import { periodsAt } from './tz.js';
import { checkBackups } from './state.js';

const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function allowed(request, env) {
  const want = env.ADMIN_TOKEN || '';
  if (want.length < 24) return null;
  const digest = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = [await digest((request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')), await digest(want)];
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function admin(request, env, path) {
  if (path === '/admin' && request.method === 'GET') {
    const nonce = crypto.randomUUID();
    return new Response(PAGE.replaceAll('__NONCE__', nonce), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; base-uri 'none'` } });
  }
  const ok = await allowed(request, env);
  if (ok === null) return reply({ error: 'Set the ADMIN_TOKEN secret (24+ characters) to use this page.' }, 503);
  if (!ok) return reply({ error: 'That key isn’t right.' }, 401);

  if (path === '/admin/usage' && request.method === 'GET') return reply(await report(env));

  if (path === '/admin/settings' && request.method === 'PUT') {
    const b = await request.json().catch(() => null) || {};
    const next = {};
    for (const [field, key] of [['daily_usd', 'ai_daily_usd'], ['monthly_usd', 'ai_monthly_usd'], ['person_usd', 'ai_caller_daily_usd'], ['guest_usd', 'ai_guest_daily_usd']]) {
      if (b[field] === undefined) continue;
      const n = Number(b[field]);
      if (b[field] === '' || b[field] === null || !Number.isFinite(n) || n < 0 || n > 10000) return reply({ error: 'Limits must be dollar amounts from 0 to 10,000.' }, 400);
      next[key] = Math.round(n * 100) / 100;
    }
    if (b.alert_email !== undefined) next.alert_email = String(b.alert_email).trim().toLowerCase().slice(0, 200);
    if (typeof b.sync_paused === 'boolean') next.sync_paused = b.sync_paused ? '1' : '0';
    if (!Object.keys(next).length) return reply({ error: 'Nothing to change.' }, 400);
    const before = await limits(env);
    await env.store.setConfig(next);
    const after = await limits(env);
    // A new limit means new percentages, so alerts start fresh.
    const p = periodsAt(Date.now(), timeZone(env));
    const stale = [before.daily !== after.daily && `d:${p.day}`, before.monthly !== after.monthly && `m:${p.month}`].filter(Boolean);
    if (stale.length) await env.store.alertsClear(stale);
    return reply(await report(env));
  }

  if (path === '/admin/check-backups' && request.method === 'POST') return reply(await checkBackups(env.store));

  if (path === '/admin/test-alert' && request.method === 'POST') {
    const via = await sendToOwner(env, 'Other: this is a test budget alert. Alerts are working.');
    return via.length ? reply({ ok: true, via }) : reply({ error: 'No alert was delivered. Sign in to the app with the alert email, turn on push notifications there, then try again. Or set the ALERT_WEBHOOK_URL secret.' }, 409);
  }
  return reply({ error: 'not found' }, 404);
}

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Other: AI spending</title>
<style nonce="__NONCE__">
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b0a14;color:#ece9f6;font:15px/1.5 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:28px 18px 60px}
h1{font:600 24px/1.2 Georgia,serif;margin:0 0 4px}h2{font-size:15px;margin:32px 0 10px}p{margin:0 0 12px;color:#b9b3cf}
label{display:block;font-size:13px;color:#b9b3cf}input{display:block;width:100%;margin-top:4px;padding:10px 12px;font:inherit;color:inherit;background:#15132233;border:1px solid #3a3553;border-radius:9px}
button{padding:10px 16px;font:600 14px system-ui;color:#fff;background:#6d4fe0;border:0;border-radius:9px;cursor:pointer}button.alt{background:transparent;border:1px solid #4a4468}:focus-visible{outline:2px solid #a78bfa;outline-offset:2px}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px}progress{width:100%;height:10px;accent-color:#8b6cf6}.near progress{accent-color:#e8a84c}.full progress{accent-color:#e5686f}
.big{font-size:26px;font-weight:650;font-variant-numeric:tabular-nums}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:7px 10px 7px 0;border-bottom:1px solid #262238;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}th:first-child,td:first-child{text-align:left}th{color:#a49dbd;font-weight:500}#msg{min-height:1.5em;color:#f0c27a}[hidden]{display:none}
</style></head><body><main><h1>AI spending</h1><p>Estimated from the token counts Anthropic reports, at list prices. Your Anthropic bill is the final word.</p>
<form id="login"><label>Owner key<input id="key" type="password" autocomplete="off" required></label><p></p><button>Open</button></form><div id="msg" role="status"></div>
<div id="app" hidden><div class="row" id="meters"></div>
<h2>Limits</h2><form id="limits"><div class="row"><label>Per day ($)<input id="d" inputmode="decimal"></label><label>Per month ($)<input id="m" inputmode="decimal"></label><label>Per person, per day ($)<input id="u" inputmode="decimal"></label><label>Per guest, per day ($)<input id="g" inputmode="decimal"></label></div><p>Changes apply right away. 0 turns paid AI off. Background companion activity stops at 80% so conversations get the rest.</p><button>Save limits</button></form>
<h2>Alerts at 80%, 95% and 100%</h2><form id="alerts"><label>Your account email in Other<input id="e" type="email"></label><p id="chan"></p><button>Save email</button> <button type="button" class="alt" id="test">Send a test alert</button></form>
<h2>Sync and the private-chat upgrade</h2><p id="sync"></p><button type="button" class="alt" id="check">Check pre-upgrade backups</button> <button type="button" class="alt" id="pause"></button><p></p><p>Pausing stops all synced saves. Everyone keeps working on their own device, and saves catch up afterwards.</p>
<div id="tables"></div></div></main>
<script nonce="__NONCE__">
const $=(i)=>document.getElementById(i);let key='',paused=false;const usd=(n,d)=>'$'+Number(n||0).toFixed(d??2);
async function api(path,method='GET',body){const r=await fetch(path,{method,headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:body&&JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Something went wrong ('+r.status+').');return j}
const el=(t,x)=>{const n=document.createElement(t);if(x!==undefined)n.textContent=x;return n};
function meter(title,p,tz){const pct=p.limit_usd>0?p.used_usd/p.limit_usd*100:100;const b=el('div');if(pct>=95)b.className='full';else if(pct>=80)b.className='near';const big=el('div',usd(p.used_usd));big.className='big';const pr=el('progress');pr.max=100;pr.value=Math.min(100,pct);pr.setAttribute('aria-label',title);b.append(el('div',title),big,pr,el('p',p.limit_usd>0?Math.round(pct)+'% of '+usd(p.limit_usd)+'. Resets '+new Date(p.resets_at).toLocaleString([], {timeZone:tz,month:'short',day:'numeric',hour:'numeric'}):'Paid AI is off.'));return b}
function table(title,rows,name){if(!rows.length)return;const h=el('h2',title),w=el('div'),t=el('table'),r=el('tr');w.className='wrap';for(const c of [name,'Calls','Cost','Per call'])r.append(el('th',c));t.append(r);for(const x of rows){const q=el('tr');q.append(el('td',x.name??'Not signed in'),el('td',x.calls),el('td',usd(x.cost/${MICRO})),el('td',usd(x.cost/${MICRO}/x.calls,4)));t.append(q)}w.append(t);$('tables').append(h,w)}
function show(s){$('login').hidden=true;$('app').hidden=false;$('meters').replaceChildren(meter('Today',s.day,s.timezone),meter('This month',s.month,s.timezone));$('d').value=s.day.limit_usd;$('m').value=s.month.limit_usd;$('u').value=s.person_daily_limit_usd;$('g').value=s.guests.each_usd;$('e').value=s.alerts_to.email;paused=s.sync.paused;$('sync').textContent=s.sync.upgraded+' accounts upgraded, '+s.sync.waiting+' not yet, '+s.sync.backups+' pre-upgrade backups kept. '+(paused?'Sync is PAUSED.':'Sync is on.')+' Guests have used '+usd(s.guests.used_usd)+' of '+usd(s.guests.limit_usd)+' today.';$('pause').textContent=paused?'Resume sync':'Pause sync';$('chan').textContent=s.alerts_to.webhook?'Alerts also go to your webhook.':'Alerts arrive as push notifications on devices where this account has them turned on.';$('tables').replaceChildren();
table('This month by activity',s.by_feature,'Activity');table('Conversation or background',s.by_kind,'Type');table('By model',s.by_model,'Model');table('By account',s.by_account,'Account');table('By companion',s.by_companion,'Companion');table('By day',s.by_day,'Day');table('By month',s.by_month,'Month');
if(s.alerts.length){$('tables').append(el('h2','Recent alerts'));for(const a of s.alerts)$('tables').append(el('p',new Date(a.ts).toLocaleString()+': '+a.level+'% of '+(a.period[0]=='m'?'month':'day')+(a.delivered?', sent by '+a.delivered:', NOT delivered yet')))}}
const act=(f)=>async(e)=>{e&&e.preventDefault();$('msg').textContent='';try{await f()}catch(x){$('msg').textContent=x.message}};
$('login').onsubmit=act(async()=>{key=$('key').value.trim();show(await api('/admin/usage'))});
$('limits').onsubmit=act(async()=>{if(!confirm('Change limits to $'+$('d').value+' a day and $'+$('m').value+' a month?'))return;show(await api('/admin/settings','PUT',{daily_usd:$('d').value,monthly_usd:$('m').value,person_usd:$('u').value,guest_usd:$('g').value}));$('msg').textContent='Limits saved.'});
$('alerts').onsubmit=act(async()=>{show(await api('/admin/settings','PUT',{alert_email:$('e').value}));$('msg').textContent='Alert email saved.'});
$('check').onclick=act(async()=>{const r=await api('/admin/check-backups','POST');$('msg').textContent=r.damaged?r.damaged+' of '+r.checked+' backups are damaged.':r.checked+' backups checked, all intact.'});
$('pause').onclick=act(async()=>{if(!confirm(paused?'Resume sync for everyone?':'Pause sync for everyone?'))return;show(await api('/admin/settings','PUT',{sync_paused:!paused}))});
$('test').onclick=act(async()=>{const r=await api('/admin/test-alert','POST');$('msg').textContent='Test alert sent by '+r.via.join(' and ')+'.'});
</script></body></html>`;

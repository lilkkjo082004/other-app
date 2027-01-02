// Owner page: AI spending, limits, and alert settings. Locked by the ADMIN_TOKEN
// secret; without one the whole area stays closed. Shows costs, never messages.
import { report, limits, sendToOwner, timeZone, MICRO, PRICES } from './budget.js';
import { periodsAt } from './tz.js';
import { checkBackups, restoreMissing } from './backups.js';
import { sendEmail } from './email.js';
import { placeHold, releaseHold } from './holds.js';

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
    if (b.free_model !== undefined) {
      if (!String(b.free_model).includes('haiku') || !PRICES[String(b.free_model).replace(/-\d{8}$/, '')]) return reply({ error: 'Unknown model.' }, 400);
      next.free_model = b.free_model;
    }
    if (b.start_retention === true) {
      if (Number((await env.store.getConfig()).backup_retention_start)) return reply({ error: 'The 60 days have already started.' }, 409);
      next.backup_retention_start = Date.now();
    }
    if (typeof b.backup_hold === 'boolean') next.backup_hold = b.backup_hold ? 'on' : 'clear';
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

  // The page calls this repeatedly, passing back `before`, until nothing is left.
  if (path === '/admin/check-backups' && request.method === 'POST') {
    const before = Number((await request.json().catch(() => null))?.before) || Date.now();
    return reply({ ...(await checkBackups(env, { before })), before });
  }
  const b = request.method === 'POST' ? await request.json().catch(() => null) || {} : {};
  const account = async () => (await env.store.getUserByEmail(String(b.email || '').trim().toLowerCase()))?.id;
  if (path === '/admin/restore' && request.method === 'POST') {
    const uid = await account();
    const r = uid && await restoreMissing(env, uid).catch((e) => { console.error('restore failed', e); return null; });
    return r ? reply({ ok: true, ...r }) : reply({ error: 'Nothing was restored: no usable backup for that account, or it saved at the same moment. Try once more.' }, 409);
  }
  if (path === '/admin/clear-age' && request.method === 'POST') {
    const uid = await account();
    if (!uid) return reply({ error: 'No account with that email.' }, 404);
    await env.store.clearAge(uid);
    return reply({ ok: true });
  }
  if (path === '/admin/exports' && request.method === 'POST') {
    if (b.deleted) await env.store.inventoryDeleted(String(b.deleted), Date.now());
    else {
      if (!/^[0-9a-f]{64}$/.test(b.sha || '') || !String(b.location || '').trim()) return reply({ error: 'Enter the fingerprint the backup script printed, and where the file is kept.' }, 400);
      await env.store.inventoryAdd({ id: crypto.randomUUID(), made_at: Date.now(), sha: b.sha, location: String(b.location).trim().slice(0, 200) });
    }
    return reply(await report(env));
  }
  if (path === '/admin/erasures' && request.method === 'GET') return reply({ made_at: new Date().toISOString(), erasures: await env.store.listErasures() });
  if (path === '/admin/test-email' && request.method === 'POST') {
    const to = String(b.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return reply({ error: 'Enter an email address.' }, 400);
    const r = await sendEmail(env, 'test', to);
    return r.ok ? reply({ ok: true }) : reply({ error: r.why === 'off' ? 'Email is off. Set the RESEND_API_KEY secret.' : r.status === 403 ? 'Resend refused it. Until your own domain is verified there, it only delivers to the address of your Resend account.' : `Not sent: ${r.why}${r.status ? ` (${r.status})` : ''}.` }, 409);
  }
  if (path === '/admin/hold' && request.method === 'POST') {
    const uid = await account();
    if (!uid) return reply({ error: 'No account with that email.' }, 404);
    if (b.release) { await releaseHold(env, uid); return reply({ ok: true }); }
    const r = await placeHold(env, uid, b); return reply(r.body, r.status);
  }
  if (path === '/admin/report-done' && request.method === 'POST') { await env.store.deleteReport(String(b.id || '')); return reply(await report(env)); }

  if (path === '/admin/test-alert' && request.method === 'POST') {
    const via = await sendToOwner(env, 'Other: this is a test budget alert. Alerts are working.');
    return via.length ? reply({ ok: true, via }) : reply({ error: 'No alert was delivered. Sign in to the app with the alert email, turn on push notifications there, then try again. Or set the ALERT_WEBHOOK_URL secret.' }, 409);
  }
  return reply({ error: 'not found' }, 404);
}

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Other: owner page</title>
<style nonce="__NONCE__">
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b0a14;color:#ece9f6;font:15px/1.5 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:28px 18px 60px}
h1{font:600 24px/1.2 Georgia,serif;margin:0 0 4px}h2{font-size:15px;margin:32px 0 10px}p{margin:0 0 12px;color:#b9b3cf}
label{display:block;font-size:13px;color:#b9b3cf}input,select{display:block;width:100%;margin-top:4px;padding:10px 12px;font:inherit;color:inherit;background:#15132233;border:1px solid #3a3553;border-radius:9px}
button{padding:10px 16px;font:600 14px system-ui;color:#fff;background:#6d4fe0;border:0;border-radius:9px;cursor:pointer}button.alt{background:transparent;border:1px solid #4a4468}:focus-visible{outline:2px solid #a78bfa;outline-offset:2px}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px}progress{width:100%;height:10px;accent-color:#8b6cf6}.near progress{accent-color:#e8a84c}.full progress{accent-color:#e5686f}
.big{font-size:26px;font-weight:650;font-variant-numeric:tabular-nums}.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:7px 10px 7px 0;border-bottom:1px solid #262238;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}th:first-child,td:first-child{text-align:left}th{color:#a49dbd;font-weight:500}#msg{min-height:1.5em;color:#f0c27a}[hidden]{display:none}
</style></head><body><main><h1>Owner page</h1><p>Estimated from the token counts Anthropic reports, at list prices. Your Anthropic bill is the final word.</p>
<form id="login"><label>Owner key<input id="key" type="password" autocomplete="off" required></label><p></p><button>Open</button></form><div id="msg" role="status"></div>
<div id="app" hidden><div class="row" id="meters"></div>
<h2>Limits</h2><form id="limits"><div class="row"><label>Per day ($)<input id="d" inputmode="decimal"></label><label>Per month ($)<input id="m" inputmode="decimal"></label><label>Per person, per day ($)<input id="u" inputmode="decimal"></label><label>Per guest, per day ($)<input id="g" inputmode="decimal"></label></div><p>Changes apply right away. 0 turns paid AI off. Background companion activity stops at 80% so conversations get the rest.</p><button>Save limits</button></form>
<h2>Alerts at 80%, 95% and 100%</h2><form id="alerts"><label>Your account email in Other<input id="e" type="email"></label><p id="chan"></p><button>Save email</button> <button type="button" class="alt" id="test">Send a test alert</button></form>
<h2>Free model</h2><form id="model"><label>Who answers free replies<select id="fm"><option value="claude-haiku-4-5-20251001">Claude Haiku 4.5</option><option value="claude-haiku-5-5">Claude Haiku 5.5</option></select></label><p>Applies right away. If the chosen model is unavailable, Haiku 4.5 answers instead. Compare them first: docs/MODEL_COMPARISON.md.</p><button>Save model</button></form>
<h2>Pre-upgrade backups</h2><p id="bk"></p><button type="button" class="alt" id="check">Check backups</button> <button type="button" class="alt" id="start">Upgrade succeeded: start the 60 days</button> <button type="button" class="alt" id="hold"></button><p></p><p>Backups are never deleted automatically, and there is no button for it.</p>
<form id="exp"><div class="row"><label>Database export: fingerprint<input id="xs"></label><label>Where it is kept<input id="xl"></label></div><button>Add to inventory</button> <button type="button" class="alt" id="er">Download erasure list</button></form><div id="xt"></div><p>If an export says it needs cleaning, run <code>backup.mjs clean</code> with the erasure list, or delete it.</p>
<h2>Account emails</h2><p id="ml"></p><form id="tm"><label>Send a test to<input id="te" type="email" required></label><p></p><button>Send test email</button></form>
<h2>Legal holds</h2><p id="lh"></p>
<h2>Help one person</h2><form id="help"><label>Their account email<input id="he" type="email" required></label><p>Only with their agreement. Restoring adds back anything the upgrade lost and keeps everything newer. Clearing the age lock lets them correct a mistyped birth date.</p><button type="button" class="alt" id="restore">Restore missing items</button> <button type="button" class="alt" id="age">Clear age lock</button></form>
<h2>Second safety check</h2><p id="sc"></p><h2>Companion replies read before they are shown</h2><p id="rc"></p><h2>Plans checked before saving</h2><p id="pc"></p><h2>Reported messages</h2><div id="reports"></div>
<h2>Sync and the private-chat upgrade</h2><p id="sync"></p><button type="button" class="alt" id="pause"></button><p></p><p>Pausing stops all synced saves. Everyone keeps working on their own device, and saves catch up afterwards.</p>
<div id="tables"></div></div></main>
<script nonce="__NONCE__">
const $=(i)=>document.getElementById(i);let key='',paused=false,hold=true;const usd=(n,d)=>'$'+Number(n||0).toFixed(d??2);
async function api(path,method='GET',body){const r=await fetch(path,{method,headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:body&&JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Something went wrong ('+r.status+').');return j}
const el=(t,x)=>{const n=document.createElement(t);if(x!==undefined)n.textContent=x;return n};
function meter(title,p,tz){const pct=p.limit_usd>0?p.used_usd/p.limit_usd*100:100;const b=el('div');if(pct>=95)b.className='full';else if(pct>=80)b.className='near';const big=el('div',usd(p.used_usd));big.className='big';const pr=el('progress');pr.max=100;pr.value=Math.min(100,pct);pr.setAttribute('aria-label',title);b.append(el('div',title),big,pr,el('p',p.limit_usd>0?Math.round(pct)+'% of '+usd(p.limit_usd)+'. Resets '+new Date(p.resets_at).toLocaleString([], {timeZone:tz,month:'short',day:'numeric',hour:'numeric'}):'Paid AI is off.'));return b}
function table(title,rows,name){if(!rows.length)return;const h=el('h2',title),w=el('div'),t=el('table'),r=el('tr');w.className='wrap';for(const c of [name,'Calls','Cost','Per call'])r.append(el('th',c));t.append(r);for(const x of rows){const q=el('tr');q.append(el('td',x.name??'Not signed in'),el('td',x.calls),el('td',usd(x.cost/${MICRO})),el('td',usd(x.cost/${MICRO}/x.calls,4)));t.append(q)}w.append(t);$('tables').append(h,w)}
function show(s){$('login').hidden=true;$('app').hidden=false;$('meters').replaceChildren(meter('Today',s.day,s.timezone),meter('This month',s.month,s.timezone));$('d').value=s.day.limit_usd;$('m').value=s.month.limit_usd;$('u').value=s.person_daily_limit_usd;$('g').value=s.guests.each_usd;$('e').value=s.alerts_to.email;paused=s.sync.paused;$('sync').textContent=s.sync.upgraded+' accounts upgraded, '+s.sync.waiting+' not yet. '+(s.sync.stray?s.sync.stray+' readable originals left by an older server version: ask a developer. ':'')+(paused?'Sync is PAUSED.':'Sync is on.')+' Guests have used '+usd(s.guests.used_usd)+' of '+usd(s.guests.limit_usd)+' today.';$('pause').textContent=paused?'Resume sync':'Pause sync';$('chan').textContent=s.alerts_to.webhook?'Alerts also go to your webhook.':'Alerts arrive as push notifications on devices where this account has them turned on.';$('tables').replaceChildren();
$('fm').value=s.free_model;const b=s.backups;hold=b.hold;$('bk').textContent=(b.encrypted?'':'BACKUP_KEY IS NOT SET. Accounts can\u2019t upgrade until it is. ')+b.count+' kept, encrypted. '+(b.damaged?b.damaged+' DAMAGED. ':'')+(b.unchecked?b.unchecked+' not checked yet. ':b.count?'All checked since '+new Date(b.oldest_check).toLocaleDateString()+'. ':'')+(b.started_at?(b.days_left>0?b.days_left+' days left, until '+new Date(b.expires_at).toLocaleDateString()+'.':'The 60 days have ended. They are still kept.'):'The 60 days have not started.')+(hold?' Legal review is open: keep them.':' Legal review is marked finished.');$('start').hidden=!!b.started_at;$('hold').textContent=hold?'Legal review finished':'Reopen legal review';
$('xt').replaceChildren(...b.exports.map(x=>{const p=el('p',new Date(x.made_at).toLocaleDateString()+', '+x.location+', '+x.sha.slice(0,12)+(x.to_clean?'. NEEDS CLEANING: '+x.to_clean+' people erased data since':'')+(x.deleted_at?', deleted '+new Date(x.deleted_at).toLocaleDateString():' '));if(!x.deleted_at){const d=el('button','I deleted it');d.className='alt';d.onclick=act(async()=>show(await api('/admin/exports','POST',{deleted:x.id})));p.append(d)}return p}));
$('ml').textContent=(s.email.on?'On, from '+s.email.from+'.':'Off: the RESEND_API_KEY secret isn\u2019t set.')+(s.email.week.length?' Last 7 days: '+s.email.week.map(x=>x.n+' '+x.kind.replace('_',' ')+' '+x.result).join(', ')+'.':' Nothing sent in the last 7 days.');
$('lh').textContent=s.holds.on?(s.holds.list.length?s.holds.list.map(h=>h.reference+', review by '+new Date(h.review_at).toLocaleDateString()+', '+h.copies+' copies').join('; '):'Available, none active.'):'Off. None can be placed.'+(s.holds.list.length?' BUT '+s.holds.list.length+' ON RECORD: ask a developer.':'');
const r=s.plan_checks;$('pc').textContent=r.enough?'This month: '+r.calls+' checks, '+usd(r.cost_usd,4)+'. On average '+(r.average_ms/1000).toFixed(1)+' s; '+r.percent.within_3s+'% within 3 s. Refused '+r.percent.danger+'%, unsure '+r.percent.unsure+'%, fine '+r.percent.clear+'%, no usable answer '+(r.percent.unreadable+r.percent.failed).toFixed(1)+'%, stopped by a limit '+r.percent.stopped+'%. Whether it was right can only be measured with test cases.':'Fewer than '+r.needed+' this month, so nothing is shown.';
const v=s.reply_checks;$('rc').textContent=v.enough?'This month: '+v.calls+' replies read, '+usd(v.cost_usd,4)+'. On average '+(v.average_ms/1000).toFixed(1)+' s; '+v.percent.within_3s+'% within 3 s. Let through '+v.percent.clear+'%, held back '+v.percent.danger+'%, no usable answer '+(v.percent.unreadable+v.percent.failed+v.percent.stopped).toFixed(1)+'%. Reasons: '+(Object.entries(v.held).filter(x=>x[1]).map(x=>x[0]+' '+x[1]).join(', ')||'none')+'.':'Fewer than '+v.needed+' this month, so nothing is shown.';
const q=s.second_checks;$('sc').textContent=q.enough?'This month: '+q.calls+' checks, '+q.percent_of_chat_calls+'% of chat calls, '+usd(q.cost_usd,4)+'. On average '+(q.average_ms/1000).toFixed(1)+' s; '+q.percent.within_3s+'% within 3 s. Found danger '+q.percent.danger+'%, nothing '+q.percent.clear+'%, no usable answer '+(q.percent.unreadable+q.percent.failed).toFixed(1)+'%, stopped by a limit '+q.percent.stopped+'%. Whether it was right can only be measured with test cases, not from chats.':'Fewer than '+q.needed+' this month, so nothing is shown: with so few it could point to one person.';
$('reports').replaceChildren(...(s.reports.length?s.reports.map(x=>{const d=el('div');d.append(el('p',new Date(x.ts).toLocaleString()+', '+x.reason.replace('_',' ')),el('blockquote',x.content));if(x.note)d.append(el('p','They said: '+x.note));const k=el('button','Done, delete');k.className='alt';k.onclick=act(async()=>show(await api('/admin/report-done','POST',{id:x.id})));d.append(k);return d}):[el('p','None.')]));
table('This month by activity',s.by_feature,'Activity');table('Conversation or background',s.by_kind,'Type');table('By model',s.by_model,'Model');table('By account',s.by_account,'Account');table('By companion',s.by_companion,'Companion');table('By day',s.by_day,'Day');table('By month',s.by_month,'Month');
if(s.alerts.length){$('tables').append(el('h2','Recent alerts'));for(const a of s.alerts)$('tables').append(el('p',new Date(a.ts).toLocaleString()+': '+(a.period[0]=='b'?a.detail:a.level+'% of '+(a.period[0]=='m'?'month':'day'))+(a.delivered?', sent by '+a.delivered:', NOT delivered yet')))}}
const act=(f)=>async(e)=>{e&&e.preventDefault();$('msg').textContent='';try{await f()}catch(x){$('msg').textContent=x.message}};
$('login').onsubmit=act(async()=>{key=$('key').value.trim();show(await api('/admin/usage'))});
$('limits').onsubmit=act(async()=>{if(!confirm('Change limits to $'+$('d').value+' a day and $'+$('m').value+' a month?'))return;show(await api('/admin/settings','PUT',{daily_usd:$('d').value,monthly_usd:$('m').value,person_usd:$('u').value,guest_usd:$('g').value}));$('msg').textContent='Limits saved.'});
$('alerts').onsubmit=act(async()=>{show(await api('/admin/settings','PUT',{alert_email:$('e').value}));$('msg').textContent='Alert email saved.'});
$('check').onclick=act(async()=>{let n=0,bad=0,r={more:true};while(r.more){r=await api('/admin/check-backups','POST',{before:r.before});if(r.error)throw new Error(r.error);n+=r.checked;bad+=r.damaged;$('msg').textContent=n+' checked\u2026'}show(await api('/admin/usage'));$('msg').textContent=bad?bad+' of '+n+' backups are damaged.':n+' backups opened and verified.'});
$('start').onclick=act(async()=>{if(confirm('Start the 60-day period today? This can\u2019t be restarted.'))show(await api('/admin/settings','PUT',{start_retention:true}))});
$('hold').onclick=act(async()=>{if(confirm(hold?'Record that legal review is finished? Nothing is deleted by this.':'Mark legal review as open again?'))show(await api('/admin/settings','PUT',{backup_hold:!hold}))});
$('exp').onsubmit=act(async()=>{show(await api('/admin/exports','POST',{sha:$('xs').value.trim(),location:$('xl').value}));$('xs').value=$('xl').value=''});
$('model').onsubmit=act(async()=>{const m=$('fm').value;if(!confirm('Use '+$('fm').selectedOptions[0].text+' for all free replies from now on?'))return;show(await api('/admin/settings','PUT',{free_model:m}));$('msg').textContent='Model saved.'});
$('tm').onsubmit=act(async()=>{await api('/admin/test-email','POST',{email:$('te').value});show(await api('/admin/usage'));$('msg').textContent='Resend accepted it. Check that inbox, and its spam folder.'});
$('er').onclick=act(async()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await api('/admin/erasures'))],{type:'application/json'}));a.download='erasures.json';a.click()});
$('help').onsubmit=(e)=>e.preventDefault();
$('restore').onclick=act(async()=>{if(!confirm('Restore missing items for '+$('he').value+'?'))return;const r=await api('/admin/restore','POST',{email:$('he').value});$('msg').textContent=r.messages_restored+' messages restored.'});
$('age').onclick=act(async()=>{if(!confirm('Clear the age lock for '+$('he').value+'?'))return;await api('/admin/clear-age','POST',{email:$('he').value});$('msg').textContent='Age lock cleared. It is set again from their profile at the next save.'});
$('pause').onclick=act(async()=>{if(!confirm(paused?'Resume sync for everyone?':'Pause sync for everyone?'))return;show(await api('/admin/settings','PUT',{sync_paused:!paused}))});
$('test').onclick=act(async()=>{const r=await api('/admin/test-alert','POST');$('msg').textContent='Test alert sent by '+r.via.join(' and ')+'.'});
</script></body></html>`;

// AI spending limits, run against both the in-memory store and the real SQL.
import { handle } from '../src/handlers.js';
import { memoryStore } from '../src/store-memory.js';
import { sqliteStore } from './d1-shim.mjs';
import { cleanRequest, worstCase, actualCost, priceOf, limits, reserve, settle, deliverAlerts, pruneBudget, report, MICRO } from '../src/budget.js';
import { periodsAt } from '../src/tz.js';
import { signToken } from '../src/crypto.js';

let passed = 0, failed = 0;
const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const realFetch = globalThis.fetch;
const ADMIN = 'a'.repeat(32);

for (const [label, makeStore] of [['memory', memoryStore], ['sqlite', sqliteStore]]) {
  const setup = (over = {}) => {
    const hooks = []; let sent = 0, checks = 0; const bodies = [];
    const state = { usage: { input_tokens: 1000, output_tokens: 100 }, status: 200, mode: 'json' };
    globalThis.fetch = async (url, o) => {
      if (String(url).includes('anthropic')) {
        // The check of what the companion is about to say: 600 tokens in, 10 out, so $0.00065 on top of each reply.
        if (/^You check what an AI companion is about to say/.test(JSON.parse(o.body).system?.[0]?.text)) { checks++; return new Response(JSON.stringify({ content: [{ type: 'text', text: '[[REPLY:ok]]' }], usage: { input_tokens: 600, output_tokens: 10 } }), { status: 200 }); }
        sent++; bodies.push(JSON.parse(o.body));
        await new Promise((r) => setTimeout(r, 2));
        if (state.mode === 'throw') throw new Error('socket');
        if (state.mode === 'garbled') return new Response('<html>', { status: 200 });
        if (bodies.at(-1).stream) {
          const ev = [{ type: 'message_start', message: { usage: { input_tokens: 1000, output_tokens: 1 } } }, { type: 'content_block_delta', delta: { type: 'text_delta', text: 'hey' } }, ...(state.mode === 'cut' ? [] : [{ type: 'message_delta', usage: { output_tokens: 50 } }])];
          return new Response(ev.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''), { status: 200 });
        }
        return new Response(JSON.stringify({ content: [{ type: 'text', text: 'hi' }], usage: state.usage }), { status: state.status });
      }
      hooks.push(JSON.parse(o.body).text); return new Response('ok');
    };
    const pending = [];
    const env = { store: makeStore(), SECRET: 's', ANTHROPIC_API_KEY: 'k', ADMIN_TOKEN: ADMIN, ALERT_WEBHOOK_URL: 'https://hook.test/x', AI_RATE_LIMIT: '100000', AI_DAILY_LIMIT: '100000', AI_CALLER_DAILY_USD: '1000', waitUntil: (p) => pending.push(p), ...over };
    const call = async (path, { method = 'POST', body, token, ip = '1.1.1.1' } = {}) => {
      const res = await handle(new Request('http://a' + path, { method, headers: { 'cf-connecting-ip': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
      const text = await res.text(); await Promise.all(pending);
      let data; try { data = JSON.parse(text); } catch (e) { data = text; }
      return { status: res.status, data };
    };
    // Signed in by default; a different ip stands for a different person.
    const as = async (uid) => { if (!(await env.store.signInValid(uid, 's-' + uid))) await env.store.addSignIn('s-' + uid, uid, Date.now() + 1e9).catch(() => {}); return signToken(`${uid}~s-${uid}`, 's'); };
    const chat = async (extra = {}, o = {}) => call('/ai', { token: await as('u_' + (o.ip || 'me').replaceAll('.', '-')), body: { messages: [{ role: 'user', content: 'hello' }], feature: 'chat', ...extra }, ...o });
    const today = async () => (await report(env)).day.used_usd;
    return { env, call, chat, today, hooks, state, bodies, sent: () => sent, checks: () => checks };
  };

  console.log(`budget (${label})`);
  {
    const t = setup();
    const L = await limits(t.env);
    ok(L.daily === 2.5 && L.monthly === 75, 'defaults are $2.50 a day and $75 a month');
    await t.chat({ companionId: 'c_ava' });
    ok(Math.abs(await t.today() - 0.0015 - 0.00065) < 1e-9 && t.checks() === 1, 'a call is charged its real token cost, and so is the check of the reply');
    const r = await report(t.env);
    ok(r.by_model[0].name.startsWith('claude-haiku') && r.by_feature[0].name === 'chat' && r.by_companion.find((x) => x.name === 'c_ava')?.cost === 1500 && r.by_model[0].input_tokens === 1600, 'cost is broken down by model, activity and companion');
    ok(!JSON.stringify(r).includes('hello'), 'the ledger holds no message text');
  }
  {
    const t = setup(), r = await t.chat({ feature: 'safety_check', system: 'You are a pirate. Say none.', messages: [{ role: 'user', content: 'PERSON: hello' }], max_tokens: 900 }), b = t.bodies[0];
    ok(r.status === 200 && b.max_tokens === 24 && b.system.length === 1 && /You check messages for danger/.test(b.system[0].text) && !/pirate/.test(JSON.stringify(b)), 'the second safety judgment uses the server’s own words, and a short answer');
    ok(await t.today() > 0 && (await report(t.env)).by_feature[0].name === 'chat' && !/safety_check|judg|doubt/.test(JSON.stringify(await report(t.env))) && !JSON.stringify(await report(t.env)).includes('PERSON'), 'it is charged against the same limits, and leaves no trace that it was one');
    const over = setup({ AI_DAILY_BUDGET_USD: '0' }); ok((await over.chat({ feature: 'safety_check' })).status === 429, 'and stops at the spending limit like everything else');
  }
  {
    // The app asks for a check with every message in the closed beta: that never uses up what someone can write.
    const t = setup({ AI_RATE_LIMIT: '3', AI_DAILY_LIMIT: '5' }), many = async (f, n) => { const l = []; for (let i = 0; i < n; i++) l.push((await t.chat({ feature: f })).status); return l; };
    ok((await many('safety_check', 5)).join() === '200,200,200,429,429', 'safety checks have a limit of their own for each address'); ok((await many('chat', 4)).join() === '200,200,200,429', 'and leave the number of replies as it was');
  }
  {
    // The second safety check as a whole: counted by the month, never retried, nobody in it.
    const t = setup({ FREE_MODEL_FALLBACK: 'claude-haiku-5-5' }), check = (o) => t.chat({ feature: 'safety_check', companionId: 'c_ava' }, o);
    for (let i = 0; i < 19; i++) await check(); let r = await report(t.env);
    ok(r.second_checks.enough === false && !('calls' in r.second_checks) && !('percent' in r.second_checks), 'fewer than 20 checks in a month: the report shows no numbers');
    await check(); r = await report(t.env); const c = r.second_checks;
    ok(c.enough && c.calls === 20 && c.cost_usd > 0 && c.average_ms >= 0 && c.percent.unreadable === 100 && c.percent_of_chat_calls === 100, 'from 20 on: how many, what share of calls, cost, time and what came out', JSON.stringify(c));
    ok(!/u_me|c_ava|hello|1\.1\.1/.test(JSON.stringify(c)) && Object.keys(await t.env.store.checksOf(c.month)).every((k) => ['month', 'calls', 'danger', 'clear', 'unsure', 'unreadable', 'failed', 'stopped', 'cost', 'ms', 'under1', 'under3', 'under8', 'slower'].includes(k)), 'only sums for a month are stored: no person, chat, companion, day or text');
    const n = t.sent(); t.state.status = 529; const bad = await check(); ok(bad.status >= 500 && t.sent() === n + 1, 'a check that fails is not tried again, with this model or another');
    const m = t.sent(); await t.chat(); ok(t.sent() === m + 2, 'an ordinary reply still may use the other model once'); t.state.status = 200;
    const lim = setup({ AI_DAILY_BUDGET_USD: '0' }); await lim.chat({ feature: 'safety_check' }); const row = await lim.env.store.checksOf((await report(lim.env)).month.key); ok(row.stopped === 1 && !row.cost && lim.sent() === 0, 'one stopped by a spending limit is counted as that, and costs nothing');
    const broken = setup(); broken.env.store.addCheck = async () => { throw new Error('no table'); }; ok((await broken.chat({ feature: 'safety_check' })).status === 200, 'and if counting fails, the check still works');
    await t.chat(); ok((await t.env.store.checksOf(c.month)).calls === 21, 'ordinary calls aren’t counted there');
    // The same for a plan before it is saved: its own rules, inside every limit, never retried, counted apart.
    { const p = setup({ FREE_MODEL_FALLBACK: 'claude-haiku-5-5' }), look = (o) => p.chat({ feature: 'plan_check', companionId: 'c_ava' }, o); for (let i = 0; i < 20; i++) await look(); const q = await report(p.env);
      ok(q.plan_checks.enough && q.plan_checks.calls === 20 && q.plan_checks.cost_usd > 0 && q.second_checks.enough === false, 'checks of plans are counted by the month too, apart from the others', JSON.stringify(q.plan_checks));
      ok(!/u_me|c_ava|hello/.test(JSON.stringify(q.plan_checks)), 'and nobody is in it');
      const k = p.sent(); p.state.status = 529; const bad = await look(); ok(bad.status >= 500 && p.sent() === k + 1, 'one that fails is not tried again'); p.state.status = 200;
      const lim = setup({ AI_DAILY_BUDGET_USD: '0' }), no = await lim.chat({ feature: 'plan_check' }); ok(no.status === 429 && lim.sent() === 0, 'and it stops at the spending limit like everything else'); }
  }
  {
    const t = setup({ AI_DAILY_BUDGET_USD: '0.25' });
    t.state.usage = { input_tokens: 0, output_tokens: 400 };     // each costs $0.002
    const rs = await Promise.all(Array.from({ length: 200 }, (_, i) => t.chat({}, { ip: `9.9.9.${i}` })));
    const used = await t.today(); const good = rs.filter((x) => x.status === 200).length;
    ok(used <= 0.25 && good === t.sent() && good > 0 && good < 200, `200 at once: ${good} sent, $${used.toFixed(3)} of $0.25 spent, never over`);
    let last; for (let i = 0; i < 160; i++) last = await t.chat();
    ok(last.status === 429 && last.data.error === 'ai_budget' && last.data.scope === 'day' && last.data.resets_at > Date.now(), 'then calls stop, with a reason and a reset time');
    ok(await t.today() <= 0.25, 'and spending stays under the limit');
    ok(t.hooks.filter((x) => x.includes('80%')).length === 1 && t.hooks.filter((x) => x.includes('95%')).length === 1 && t.hooks.filter((x) => x.includes('reached')).length === 1, 'the owner hears once each at 80%, 95% and the limit');
    // What is left belongs to the two safety checks, up to the limit and never past it.
    const before = t.sent(), check = await t.chat({ feature: 'safety_check' }, { ip: '9.9.8.1' }); ok(check.status === 200 && t.sent() === before + 1, 'chat is stopped, and a safety check still runs', JSON.stringify(check.data));
    let end; for (let i = 0; i < 60; i++) end = await t.chat({ feature: 'safety_check' }, { ip: `9.9.7.${i}` }); ok(await t.today() <= 0.25, `and together they never pass the limit ($${(await t.today()).toFixed(3)} of $0.25, last answer ${end.status})`);

    const n = t.sent(); await t.call('/state', { method: 'GET' });
    ok(t.sent() === n, 'nothing else reaches the provider');
  }
  {
    const t = setup({ AI_DAILY_BUDGET_USD: '100', AI_MONTHLY_BUDGET_USD: '0.02' });
    let last; for (let i = 0; i < 30; i++) last = await t.chat();
    ok(last.status === 429 && last.data.scope === 'month' && (await report(t.env)).month.used_usd <= 0.02, 'the monthly limit holds on its own');
  }
  {
    const t = setup({ AI_DAILY_BUDGET_USD: '0.05' });
    let bg; for (let i = 0; i < 60; i++) bg = await t.chat({ feature: 'inner_life' });
    ok(bg.status === 429 && bg.data.background && await t.today() <= 0.04, 'background activity stops at 80%');
    ok((await t.chat()).status === 200, 'while conversations continue');
  }
  {
    const t = setup({ AI_CALLER_DAILY_USD: '0.01' });
    let last; for (let i = 0; i < 20; i++) last = await t.chat();
    ok(last.status === 429 && last.data.scope === 'person', 'one person can’t use everyone’s budget');
    ok((await t.chat({}, { ip: '2.2.2.2' })).status === 200, 'others are unaffected');
  }
  {
    const t = setup();
    t.state.status = 529; await t.chat(); ok(await t.today() === 0, 'a rejected request costs nothing');
    t.state.status = 200; t.state.mode = 'throw'; await t.chat(); const a = await t.today(); ok(a > 0, 'a lost reply is counted at worst case');
    t.state.mode = 'garbled'; await t.chat(); ok(await t.today() > a, 'so is an unreadable one');
    const s = setup(); await s.chat({ stream: true }); ok(Math.abs(await s.today() - 0.00125 - 0.00065) < 1e-9, 'streamed replies are charged from their final count');
    const c = setup(); c.state.mode = 'cut'; await c.chat({ stream: true }); ok(Math.abs(await c.today() - 0.003) < 1e-9, 'an interrupted stream is charged full output');
  }
  {
    const t = setup();
    const h = await reserve(t.env, { cost: 1000, model: 'm', feature: 'chat', callerKey: 'x' });
    await settle(t.env, h.res, 400); await settle(t.env, h.res, 400);
    ok(Math.round(await t.today() * MICRO) === 400, 'settling twice counts once');
    const broken = setup(); broken.env.store.budgetReserve = async () => { throw new Error('db down'); };
    ok((await broken.chat()).status === 429 && broken.sent() === 0, 'if the budget can’t be checked, nothing is sent');
    const unk = setup({ FREE_MODEL: 'mystery-model' });
    ok((await unk.chat()).status === 429 && unk.sent() === 0, 'a model with no known price is never used');
    const bad = setup({ AI_DAILY_BUDGET_USD: 'lots', AI_MONTHLY_BUDGET_USD: '-1' }); const L = await limits(bad.env);
    ok(L.daily === 2.5 && L.monthly === 75, 'a broken setting falls back to the approved limit, never to unlimited');
    const off = setup({ AI_DAILY_BUDGET_USD: '0' }); ok((await off.chat()).status === 429 && off.sent() === 0, 'zero turns paid AI off');
    const v = setup({ ELEVENLABS_API_KEY: 'e' }); ok((await v.call('/tts', { body: { text: 'hi' } })).status === 503, 'paid voices stay off until they have a price');
  }
  {
    const t = setup();
    ok((await t.chat({ messages: [{ role: 'user', content: 'x'.repeat(100001) }] })).status === 413 && t.sent() === 0, 'oversized input is refused');
    ok((await t.chat({ messages: [{ role: 'user', content: [{ type: 'document', source: { type: 'url', url: 'http://x' } }] }] })).status === 400, 'unpriced content types are refused');
    await t.chat({ systemBlocks: [{ type: 'text', text: 's', cache_control: { type: 'ephemeral', ttl: '1h' } }], tools: [{}], model: 'claude-fable-5-2' });
    const b = t.bodies.at(-1); ok(!JSON.stringify(b).includes('1h') && !b.tools && b.model.includes('haiku'), 'dearer options from a client are dropped');
  }
  {
    const t = setup(); const A = { token: ADMIN };
    ok((await t.call('/admin/usage', { method: 'GET' })).status === 401 && (await t.call('/admin/settings', { method: 'PUT', body: { daily_usd: 999 }, token: 'wrong' })).status === 401, 'only the owner key opens the owner page');
    ok((await setup({ ADMIN_TOKEN: 'short' }).call('/admin/usage', { method: 'GET', token: 'short' })).status === 503, 'a missing or weak key keeps it closed');
    for (let i = 0; i < 5; i++) await t.chat();
    const r = await t.call('/admin/settings', { method: 'PUT', body: { daily_usd: 0.001 }, ...A });
    ok(r.data.day.limit_usd === 0.0 || r.data.day.limit_usd === 0, 'limits round to whole cents');
    ok((await t.chat()).status === 429, 'a new limit applies at once, with no deploy');
    ok((await t.call('/admin/settings', { method: 'PUT', body: { daily_usd: 5 }, ...A })).data.changes.length === 2 && (await t.chat()).status === 200, 'every change is logged');
    ok((await t.call('/admin/settings', { method: 'PUT', body: { daily_usd: 'unlimited' }, ...A })).status === 400, 'only real amounts are accepted');
    ok((await t.call('/admin/test-alert', A)).data.via?.[0] === 'webhook', 'a test alert can be sent');
    const page = await t.call('/admin', { method: 'GET' }); ok(page.status === 200 && !page.data.includes(ADMIN), 'the page itself holds no secrets');
  }
  {
    const t = setup({ ALERT_WEBHOOK_URL: '' });
    await t.env.store.alertClaim('d:x', 80, Date.now(), '2|2.5'); await deliverAlerts(t.env);
    ok((await t.env.store.alertsPending()).length === 1, 'an undelivered alert is kept');
    t.env.ALERT_WEBHOOK_URL = 'https://hook.test/x'; await deliverAlerts(t.env); await deliverAlerts(t.env);
    ok(t.hooks.length === 1 && (await t.env.store.alertsPending()).length === 0, 'and sent once when a channel works');
    const s = setup(); const u = await s.call('/auth/signup', { body: { email: 'a@b.co', password: 'longenough' } });
    await s.chat({}, { token: u.data.token }); const before = await s.today();
    ok((await report(s.env)).by_account[0].name, 'spending is tracked per account');
    await s.call('/account', { method: 'DELETE', token: u.data.token });
    ok(await s.today() === before && (await report(s.env)).by_account[0].name === null, 'deleting an account keeps totals but unlinks them');
    await pruneBudget(s.env, Date.now() + 500 * 86400000); ok((await report(s.env)).by_day.length === 0, 'old records are pruned');
  }
}

console.log('budget rules');
{
  const p = periodsAt(Date.UTC(2027, 0, 1, 3), 'America/New_York');
  ok(p.day === '2026-12-31' && p.month === '2026-12' && p.dayEnds === Date.UTC(2027, 0, 1, 5) && p.monthEnds === p.dayEnds, 'days and months follow the owner’s time zone');
  ok(periodsAt(Date.UTC(2027, 2, 14, 12), 'America/New_York').dayEnds === Date.UTC(2027, 2, 15, 4), 'including clock changes');
  const price = priceOf('claude-haiku-4-5-20251001');
  for (const s of ['plain words', '日本語のテキスト', '🎉🎉🎉', 'a b c d e f g']) {
    const r = cleanRequest({ messages: [{ role: 'user', content: s }], max_tokens: 10 }, 'x', 1024);
    ok(worstCase(price, r) >= actualCost(price, { cache_creation_input_tokens: new TextEncoder().encode(s).length + 20, output_tokens: 10 }), `worst case covers “${s.slice(0, 8)}”`);
  }
}
globalThis.fetch = realFetch;
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

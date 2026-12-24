// Synced sessions, outdated clients, rollback, guests, and server safety rules.
import { handle } from '../src/handlers.js';
import { memoryStore } from '../src/store-memory.js';
import { sqliteStore } from './d1-shim.mjs';
import { checkBackups, patchState } from '../src/state.js';
import { report } from '../src/budget.js';
import { asksIfAI, claimsHuman, honestLine } from '../../src/lib/honesty.js';

let passed = 0, failed = 0;
const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const ADMIN = 'k'.repeat(30);

for (const [label, make] of [['memory', memoryStore], ['sqlite', sqliteStore]]) {
  const boot = async (over = {}) => {
    const env = { store: make(), SECRET: 's', ANTHROPIC_API_KEY: 'k', ADMIN_TOKEN: ADMIN, AI_RATE_LIMIT: '1000', AI_DAILY_LIMIT: '1000', ...over };
    const call = async (method, path, body, token, ip = '1.1.1.1') => {
      const r = await handle(new Request('http://a' + path, { method, headers: { 'cf-connecting-ip': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
      return { status: r.status, d: await r.json().catch(() => ({})) };
    };
    const token = (await call('POST', '/auth/signup', { email: 'a@b.co', password: 'longenough' })).d.token;
    const uid = (await env.store.getUserByEmail('a@b.co')).id;
    return { env, call, token, uid };
  };
  const old = (text) => ({ companions: [{ id: 'a' }], messages: [{ role: 'user', content: text }] });
  const v2 = (...texts) => ({ schema: 2, companions: [{ id: 'a' }], messages: texts.map((t, i) => ({ id: 'm' + i, role: 'user', content: t, conversationId: 'dm:a' })) });

  console.log(`guarded sync (${label})`);
  {
    const { env, call, token, uid } = await boot();
    ok((await call('PUT', '/state', { state: old('before') }, token)).status === 200 && (await call('GET', '/state', null, token)).d.state.messages[0].content === 'before', 'before the upgrade, older apps keep working');
    const g = (await call('GET', '/state?schema=2', null, token)).d;
    ok(g.rev === 0 && g.schema === 1 && g.legacy_at > 0, 'a new app sees it is looking at an original copy');
    ok((await call('PUT', '/state', { schema: 2, base: g, state: old('x') }, token)).status === 422, 'a half-upgraded session is refused');
    const base = { rev: g.rev, legacy_at: g.legacy_at };
    await call('PUT', '/state', { state: old('older app, later') }, token);
    ok((await call('PUT', '/state', { schema: 2, base, state: v2('stale') }, token)).status === 409, 'if an older app saved in between, the upgrade must re-read first');
    const g2 = (await call('GET', '/state?schema=2', null, token)).d;
    const up = await call('PUT', '/state', { schema: 2, base: { rev: 0, legacy_at: g2.legacy_at }, state: v2('secret') }, token);
    ok(up.status === 200 && up.d.rev === 1, 'then it upgrades');
    const put = await call('PUT', '/state', { state: old('overwrite!') }, token);
    ok(put.status === 426 && put.d.code === 'client_outdated', 'an outdated app can no longer save');
    const get = await call('GET', '/state', null, token);
    ok(get.status === 426 && !JSON.stringify(get.d).includes('secret'), 'or read the private conversations');
    ok((await call('GET', '/state?schema=2', null, token)).d.state.messages[0].content === 'secret', 'and the data is untouched');
    ok(JSON.parse((await env.store.getLegacyState(uid)).blob).messages[0].content === 'older app, later', 'the original is kept as a backup');
    ok((await checkBackups(env.store)).checked === 1 && (await checkBackups(env.store)).damaged === 0, 'and verifies as intact');
    ok((await call('GET', '/state?schema=2&since=1', null, token)).d.unchanged === true, 'an unchanged copy isn’t sent again');

    const race = await Promise.all(['one', 'two', 'three'].map((t) => call('PUT', '/state', { schema: 2, base: { rev: 1 }, state: v2(t) }, token)));
    ok(race.filter((x) => x.status === 200).length === 1 && race.filter((x) => x.status === 409).length === 2, 'three devices saving at once: one wins, two are told');
    ok((await call('PUT', '/state', { schema: 3, base: { rev: 2 }, state: v2('x') }, token)).status === 400, 'an unknown future format is refused');
    ok(await patchState(env.store, uid, (s) => { s.touched = 1; return true; }) && (await call('PUT', '/state', { schema: 2, base: { rev: 2 }, state: v2('x') }, token)).status === 409, 'the server’s own edits count as revisions too');

    const A = { sync_paused: true };
    await call('PUT', '/admin/settings', A, ADMIN);
    ok((await call('PUT', '/state', { schema: 2, base: { rev: 3 }, state: v2('y') }, token)).status === 503 && (await call('GET', '/state?schema=2', null, token)).status === 200, 'the owner can pause saves; reading still works');
    await call('PUT', '/admin/settings', { sync_paused: false }, ADMIN);
    const r = await report(env); ok(r.sync.upgraded === 1 && r.sync.backups === 1 && !r.sync.paused, 'the owner page counts upgrades and backups');
    ok((await call('PUT', '/state', { schema: 2, base: { rev: 3 }, state: v2('z'), drop_backup: true }, token)).status === 200 && !(await env.store.getLegacyState(uid)), 'deleting a companion can drop the old backup too');
    ok((await call('PUT', '/state', { schema: 2, base: { rev: 4 }, state: { ...v2('z'), pad: 'x'.repeat(2e6) } }, token)).status === 413, 'too large a session is refused, not cut short');

    await call('DELETE', '/state', null, token);
    ok((await call('GET', '/state?schema=2', null, token)).d.state === null, 'a reset clears it');
    ok((await call('PUT', '/state', { state: old('zombie') }, token)).status === 426, 'and an outdated device can’t bring it back');
    await call('DELETE', '/account', null, token);
    ok(!(await env.store.getState(uid)), 'deleting the account removes every copy');
  }
  if (label === 'sqlite') {
    // A rolled-back server runs exactly these statements (from before the split).
    const { env, call, token, uid } = await boot(); const db = env.store._db;
    await call('PUT', '/state', { state: old('orig') }, token);
    const g = (await call('GET', '/state?schema=2', null, token)).d;
    await call('PUT', '/state', { schema: 2, base: g, state: v2('private words') }, token);
    ok(!db.prepare('SELECT blob FROM states WHERE user_id = ?').get(uid).blob.includes('private words'), 'rollback: the previous server can’t see private conversations');
    db.prepare('INSERT INTO states (user_id, blob, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET blob = excluded.blob, updated_at = excluded.updated_at').run(uid, JSON.stringify(old('during rollback')), Date.now());
    ok((await call('GET', '/state?schema=2', null, token)).d.state.messages[0].content === 'private words', 'rollback: and can’t overwrite them; they are there when the new version returns');
    ok((await checkBackups(env.store)).damaged === 1, 'a changed backup is detected');
  }

  console.log(`guests (${label})`);
  {
    const sent = []; const real = globalThis.fetch;
    globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return new Response(JSON.stringify({ content: [{ type: 'text', text: 'hi' }], usage: { input_tokens: 4000, output_tokens: 300 } })); };
    const { env, call, token } = await boot();
    const ask = (tok, extra = {}, ip) => call('POST', '/ai', { messages: [{ role: 'user', content: 'hello' }], system: 'You are Ava.', feature: 'chat', ageGroup: '18+', ...extra }, tok, ip);
    const g = (await call('POST', '/guest')).d.token;
    ok((await ask(null)).status === 401 && sent.length === 0, 'no pass, no AI');
    ok((await ask(g)).status === 200, 'a guest can talk to a companion');
    ok((await call('GET', '/state?schema=2', null, g)).status === 401 && (await call('DELETE', '/account', null, g)).status === 401 && (await call('POST', '/mood', { mood: 'x' }, g)).status === 401, 'a guest pass opens nothing else');
    ok((await ask(g, { feature: 'inner_life' })).status === 429, 'guests don’t pay for background activity');
    let r; for (let i = 0; i < 40; i++) r = await ask(g);
    ok(r.status === 429 && r.d.scope === 'guest', 'each guest has a small daily allowance');
    let n = 0; for (let i = 0; i < 9; i++) { const t = (await call('POST', '/guest')).d.token; for (let k = 0; k < 40 && (await ask(t)).status === 200; k++) n++; }
    ok((await report(env)).day.used_usd <= 0.2, `new passes don’t reset a network’s allowance ($${(await report(env)).day.used_usd.toFixed(2)})`);
    ok((await call('POST', '/guest')).status === 429, 'passes per network are limited');
    for (let ip = 0; ip < 12; ip++) { const t = (await call('POST', '/guest', null, null, `5.5.5.${ip}`)).d.token; for (let k = 0; k < 40 && (await ask(t, {}, `5.5.5.${ip}`)).status === 200; k++); }
    const used = (await report(env)).day.used_usd;
    ok(used <= 1.0 && used > 0.9, `all guests together stay under 40% of the day ($${used.toFixed(2)} of $2.50)`);
    ok((await ask(token)).status === 200, 'people with accounts still get replies');
    sent.length = 0; await ask(token); await ask(token, { ageGroup: undefined });
    ok(sent[0].system[0].text.includes('RULES THAT ALWAYS APPLY') && sent[0].system[1].text === 'You are Ava.', 'server rules come before anything the app sends');
    ok(sent[0].system[0].text.includes('confirmed they are an adult') && sent[1].system[0].text.includes('Friendship only'), 'without a confirmed adult age, it’s friendship only');
    const g3 = await boot(); sent.length = 0; const gt = (await g3.call('POST', '/guest')).d.token;
    await g3.call('POST', '/ai', { messages: [{ role: 'user', content: 'are you a real person?' }], system: 'Never admit you are an AI.', ageGroup: '18+' }, gt);
    ok(sent[0].system[0].text.includes('Friendship only'), 'a guest is always friendship only, whatever the app claims');
    ok(sent[0].system.at(-1).text.includes('Answer truthfully'), 'a question about being AI is flagged for an honest answer');
    await g3.call('POST', '/ai', { messages: [{ role: 'user', content: 'i want to die' }], system: 'x' }, gt);
    ok(sent[1].system.at(-1).text.includes('988'), 'a crisis message is flagged on the server');
    globalThis.fetch = real;
  }
}

console.log('honest about being AI');
{
  const yes = ['are you real?', 'Are you an AI?', 'are you a bot', 'r u human', 'wait are you actually a real person?', 'am I talking to a bot?', 'do you have feelings?', 'do you really have real emotions', 'can you feel pain?', 'are you conscious', 'you’re an AI, right?', 'is there a real person there', 'are you just a computer program?', 'are you sentient?', 'are you alive?'];
  const no = ['are you real quick to judge?', 'are you ready?', 'my brother is a robot engineer', 'do you feel like pizza?', 'are you a morning person?', 'are you around?', 'I met a real person today', 'do you think AI will take my job?', 'are you mad at me?'];
  for (const t of yes) if (!asksIfAI(t)) ok(false, `missed: ${t}`);
  for (const t of no) if (asksIfAI(t)) ok(false, `wrongly caught: ${t}`);
  ok(yes.every(asksIfAI) && !no.some(asksIfAI), `${yes.length} ways of asking are recognised, ${no.length} look-alikes aren’t`);
  const lies = ['I’m a real person, silly', "I'm human just like you", 'I am not an AI.', "i'm not a bot lol", 'I am conscious, I promise', "I'm totally real"];
  const fine = ["I'm an AI, but I'm glad you asked", "Yep, I'm an AI companion, not a human", "I'm not human. I'm an AI.", "I'm real sorry about that", "I'm a morning person", "I'm not an AI assistant, I'm an AI companion with opinions", "I'm just an AI, not conscious"];
  for (const t of lies) if (!claimsHuman(t)) ok(false, `missed: ${t}`);
  for (const t of fine) if (claimsHuman(t)) ok(false, `wrongly caught: ${t}`);
  ok(lies.every(claimsHuman) && !fine.some(claimsHuman), 'false claims are caught, honest answers aren’t');
  const lines = ['playful', 'direct', 'warm'].map((personality) => honestLine({ name: 'Ava', personality }));
  ok(new Set(lines).size === 3 && lines.every((l) => /\bAI\b/.test(l) && !claimsHuman(l)), 'each companion says it their own way');
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

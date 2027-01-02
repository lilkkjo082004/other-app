// The closed beta's invite codes, at the server's own door.   node test/invites.mjs
import { handle } from '../src/handlers.js';
import { memoryStore } from '../src/store-memory.js';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '  ✓' : '  ✗', m); };
const boot = (over = {}) => { const env = { store: memoryStore(), SECRET: 's', BETA_ONLY: '1', BETA_CODES: 'quiet-otter-41, blue-comet-77 short', ...over }; let ip = 0; return { env, post: async (path, body, from, token) => { const r = await handle(new Request('http://x' + path, { method: 'POST', headers: { 'cf-connecting-ip': from || `1.1.${ip >> 8}.${ip++ & 255}`, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) }), env); return { status: r.status, d: await r.json() }; } }; };
const who = { email: 'a@b.co', password: 'a long password' };
{ const t = boot();
  for (const [b, m] of [[undefined, 'nothing'], [{}, 'no code'], [{ invite: 'wrong-code-00' }, 'a wrong code'], [{ invite: 'quiet-otter' }, 'half a code'], [{ invite: 'short' }, 'a code that is too short to be one'], [{ invite: '' }, 'an empty code'], [{ invite: ['quiet-otter-41', 'x'] }, 'a list']]) { const r = await t.post('/guest', b); ok(r.status === 403 && r.d.code === 'invite' && !r.d.token, `${m}: no guest pass`); }
  ok((await t.post('/auth/signup', who)).status === 403 && !(await t.env.store.getUserByEmail(who.email)), 'no code: no account is made');
  ok((await t.post('/guest', { invite: 'quiet-otter-41' })).d.token && (await t.post('/guest', { invite: ' Blue-Comet-77 ' })).d.token, 'each code works, in capitals and with spaces too');
  ok((await t.post('/auth/signup', { ...who, invite: 'blue-comet-77' })).status === 200, 'and lets somebody make an account');
  t.env.BETA_CODES = ''; ok((await t.post('/auth/login', who)).status === 200, 'who has an account signs in without a code');
  ok((await t.post('/guest', { invite: 'blue-comet-77' })).status === 403 && (await t.post('/guest', { invite: '' })).status === 403, 'with no codes set, nobody new gets in'); }
{ const t = boot(); let last; for (let i = 0; i < 11; i++) last = await t.post('/guest', { invite: `guess-number-${i}` }, '9.9.9.9'); ok(last.status === 429 && (await t.post('/guest', { invite: 'quiet-otter-41' }, '9.9.9.9')).status === 429, 'codes can’t be guessed: tries are counted for each network'); }
for (const off of ['0', '', undefined]) { const t = boot({ BETA_ONLY: off }); ok((await t.post('/guest')).d.token && (await t.post('/auth/signup', who)).status === 200, `BETA_ONLY ${JSON.stringify(off)}: open to everyone, as before`); }
// The same through worker.js, the program that really runs. It hands settings on one by one, and once left both of these
// out: every test above passed while the live server would have let everybody in (outside review, 2026-12-31).
{ const worker = (await import('../src/worker.js')).default, { sqliteStore } = await import('./d1-shim.mjs');
  const server = (over = {}) => { const env = { DB: sqliteStore()._d1, AUTH_SECRET: 's'.repeat(40), ADULTS_ONLY: '0', BETA_ONLY: '1', BETA_CODES: 'quiet-otter-41', ...over }; let ip = 0; return async (path, body) => (await worker.fetch(new Request('http://x' + path, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `10.1.0.${++ip}` }, body: JSON.stringify(body) }), env, { waitUntil() {} })).status; };
  const t = server(); ok(await t('/guest', {}) === 403 && await t('/guest', { invite: 'wrong-code-00' }) === 403 && await t('/auth/signup', who) === 403, 'the running server: no code or a wrong one, nobody gets in');
  ok(await t('/guest', { invite: 'quiet-otter-41' }) === 200 && await t('/auth/signup', { ...who, invite: 'quiet-otter-41' }) === 200, 'and the right code opens it');
  for (const off of [undefined, '']) { const u = server({ BETA_ONLY: off }); ok(await u('/guest', {}) === 403 && await u('/auth/signup', who) === 403, `BETA_ONLY ${JSON.stringify(off)} there: closed, never open by mistake`); }
  for (const off of [undefined, '']) { const u = server({ ADULTS_ONLY: off }); ok(await u('/guest', { invite: 'quiet-otter-41' }) === 403 && await u('/guest', { invite: 'quiet-otter-41', adult: true }) === 200, `ADULTS_ONLY ${JSON.stringify(off)} there: adults only, never open to all by mistake`); }
  const open = server({ BETA_ONLY: '0' }); ok(await open('/guest', {}) === 200 && await open('/auth/signup', who) === 200, 'only a clear "0" opens it to everyone');
  // Every setting the server's code reads has to be handed on, whichever is added next.
  const src = new URL('../src/', import.meta.url), { readdirSync } = await import('node:fs'), code = readFileSync(new URL('worker.js', src), 'utf8'), given = code.slice(code.indexOf('return handle(request, {'), code.indexOf('async scheduled'));
  const read = new Set(readdirSync(src).filter((f) => f.endsWith('.js') && f !== 'worker.js').flatMap((f) => [...readFileSync(new URL(f, src), 'utf8').matchAll(/\benv\.([A-Z][A-Z0-9_]+)\b/g)].map((m) => m[1]))), lost = [...read].filter((k) => !new RegExp(`\\b${k}:`).test(given));
  ok(read.size > 25 && !lost.length, `every setting the server reads is handed on (${read.size})${lost.length ? ': missing ' + lost : ''}`);
  ok(![code, readFileSync(new URL('handlers.js', src), 'utf8')].some((x) => /url: env\.ALLOWED_ORIGIN/.test(x)) && (code.match(/url: env\.APP_URL/g) || []).length === 2, 'a notification opens the app, not the list of allowed sites'); }
// The first beta is for adults only (owner, 2027-01-02): every door, and whoever is already inside.
{ const t = boot({ ADULTS_ONLY: '1', AI_DAILY_BUDGET_USD: '2.5', AI_MONTHLY_BUDGET_USD: '75', ANTHROPIC_API_KEY: 'k' }), code = { invite: 'quiet-otter-41' }; let asked = 0; const real = globalThis.fetch; globalThis.fetch = async () => { asked++; return new Response(JSON.stringify({ content: [{ type: 'text', text: '[[CARE:none]]' }], usage: { input_tokens: 9, output_tokens: 3 }, stop_reason: 'end_turn' }), { headers: { 'content-type': 'application/json' } }); };
  const closed = (r) => r.status === 403 && r.d.code === 'adults_only', body = (ageGroup, feature = 'chat') => ({ system: 's', messages: [{ role: 'user', content: 'hi' }], max_tokens: 50, feature, ...(ageGroup ? { ageGroup } : {}) });
  for (const adult of [undefined, false, 'true', 1]) ok(closed(await t.post('/guest', { ...code, adult })) && closed(await t.post('/auth/signup', { ...who, ...code, adult })), `adult: ${JSON.stringify(adult)}: no pass and no account`);
  const g = (await t.post('/guest', { ...code, adult: true })).d.token, a = (await t.post('/auth/signup', { ...who, ...code, adult: true })).d.token; ok(g && a, 'somebody who says they are an adult gets in');
  ok(closed(await t.post('/ai', body('under18'), undefined, g)) && closed(await t.post('/ai', body(), undefined, g)) && asked === 0, 'a guest the app knows is under 18, or says nothing about, reaches no AI'); ok((await t.post('/ai', body('18+'), undefined, g)).status === 200, 'an adult guest does');
  ok((await t.post('/ai', body('under18', 'safety_check'), undefined, g)).status === 200, 'the safety check is open to everyone');
  const put = (profile, messages = []) => handle(new Request('http://x/state', { method: 'PUT', headers: { authorization: 'Bearer ' + a }, body: JSON.stringify({ state: { profile, messages, companions: [], conversations: {} }, schema: 1 }) }), t.env);
  const uid = (await t.env.store.getUserByEmail(who.email)).id; ok((await t.post('/ai', body('18+'), undefined, a)).status === 200, 'a new account that hasn’t synced goes by what the app says'); await t.env.store.setAdultOn(uid, '2030-06-01');
  ok(closed(await t.post('/ai', body('18+'), undefined, a)) && closed(await t.post('/ai', body('18+', 'inner_life'), undefined, a)), 'an account with a birthday under 18 reaches no companion, whatever the app claims'); ok((await t.post('/ai', body('18+', 'safety_check'), undefined, a)).status === 200, 'but the safety check, yes');
  const get = (path, method = 'GET') => handle(new Request('http://x' + path, { method, headers: { authorization: 'Bearer ' + a } }), t.env); ok((await t.post('/auth/login', who)).status === 200 && (await get('/account/export')).status === 200 && (await get('/state')).status !== 403, 'they still sign in, download');
  ok((await get('/state', 'DELETE')).status === 200 && closed(await t.post('/ai', body('18+'), undefined, a)), 'erasing the synced copy works and lifts nothing');
  const del = await handle(new Request('http://x/account', { method: 'DELETE', headers: { authorization: 'Bearer ' + a, 'content-type': 'application/json' }, body: JSON.stringify({ password: who.password }) }), t.env); ok(del.status === 200 && !(await t.env.store.getUserByEmail(who.email)), 'and they can delete the account');
  globalThis.fetch = real; }
const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8'), yml = readFileSync(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8');
ok(/^BETA_ONLY = "1"$/m.test(toml) && !/^BETA_CODES/m.test(toml), 'a deploy that says nothing is the closed beta, and no code is in the repository');
ok((yml.match(/inputs\.audience == 'public' && '0' \|\| '1'/g) || []).length === 2, 'only a release marked public opens the server and the app');
ok(/^ADULTS_ONLY = "1"$/m.test(toml) && /--var ADULTS_ONLY:1\b/.test(yml) && /VITE_ADULTS_ONLY: '1'/.test(yml), 'every deploy and release is for adults only');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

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
  const server = (over = {}) => { const env = { DB: sqliteStore()._d1, AUTH_SECRET: 's'.repeat(40), BETA_ONLY: '1', BETA_CODES: 'quiet-otter-41', ...over }; let ip = 0; return async (path, body) => (await worker.fetch(new Request('http://x' + path, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `10.1.0.${++ip}` }, body: JSON.stringify(body) }), env, { waitUntil() {} })).status; };
  const t = server(); ok(await t('/guest', {}) === 403 && await t('/guest', { invite: 'wrong-code-00' }) === 403 && await t('/auth/signup', who) === 403, 'the running server: no code or a wrong one, nobody gets in');
  ok(await t('/guest', { invite: 'quiet-otter-41' }) === 200 && await t('/auth/signup', { ...who, invite: 'quiet-otter-41' }) === 200, 'and the right code opens it');
  for (const off of [undefined, '']) { const u = server({ BETA_ONLY: off }); ok(await u('/guest', {}) === 403 && await u('/auth/signup', who) === 403, `BETA_ONLY ${JSON.stringify(off)} there: closed, never open by mistake`); }
  const open = server({ BETA_ONLY: '0' }); ok(await open('/guest', {}) === 200 && await open('/auth/signup', who) === 200, 'only a clear "0" opens it to everyone');
  // Every setting the server's code reads has to be handed on, whichever is added next.
  const src = new URL('../src/', import.meta.url), { readdirSync } = await import('node:fs'), code = readFileSync(new URL('worker.js', src), 'utf8'), given = code.slice(code.indexOf('return handle(request, {'), code.indexOf('async scheduled'));
  const read = new Set(readdirSync(src).filter((f) => f.endsWith('.js') && f !== 'worker.js').flatMap((f) => [...readFileSync(new URL(f, src), 'utf8').matchAll(/\benv\.([A-Z][A-Z0-9_]+)\b/g)].map((m) => m[1]))), lost = [...read].filter((k) => !new RegExp(`\\b${k}:`).test(given));
  ok(read.size > 25 && !lost.length, `every setting the server reads is handed on (${read.size})${lost.length ? ': missing ' + lost : ''}`);
  ok(![code, readFileSync(new URL('handlers.js', src), 'utf8')].some((x) => /url: env\.ALLOWED_ORIGIN/.test(x)) && (code.match(/url: env\.APP_URL/g) || []).length === 2, 'a notification opens the app, not the list of allowed sites'); }
const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8'), yml = readFileSync(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8');
ok(/^BETA_ONLY = "1"$/m.test(toml) && !/^BETA_CODES/m.test(toml), 'a deploy that says nothing is the closed beta, and no code is in the repository');
ok((yml.match(/inputs\.audience == 'public' && '0' \|\| '1'/g) || []).length === 2, 'only a release marked public opens the server and the app');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

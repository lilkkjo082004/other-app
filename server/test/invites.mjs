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
const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8'), yml = readFileSync(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8');
ok(/^BETA_ONLY = "1"$/m.test(toml) && !/^BETA_CODES/m.test(toml), 'a deploy that says nothing is the closed beta, and no code is in the repository');
ok((yml.match(/inputs\.audience == 'public' && '0' \|\| '1'/g) || []).length === 2, 'only a release marked public opens the server and the app');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

// Account email, password recovery, erasure and legal holds, on both stores.
// Resend is pretend here; docs/EMAIL_SETUP.md covers testing the real one.
import { handle } from '../src/handlers.js';
import { memoryStore } from '../src/store-memory.js';
import { sqliteStore } from './d1-shim.mjs';
import { compose, emailReady } from '../src/email.js';
import { backupUpkeep } from '../src/backups.js';
let passed = 0, failed = 0; const ok = (c, m) => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m); };
const ADMIN = 'k'.repeat(30), logs = []; console.error = (...a) => logs.push(a.map(String).join(' '));

for (const [label, make] of [['memory', memoryStore], ['sqlite', sqliteStore]]) {
  const boot = async (over = {}) => {
    const mail = [], pending = [], x = { mode: 'ok', calls: 0 };
    globalThis.fetch = async (u, o) => { if (!String(u).includes('api.resend.com')) throw new Error('unexpected call ' + u); x.calls++; x.auth = o.headers.authorization; x.keys = [...(x.keys || []), o.headers['idempotency-key']]; if (x.mode === 'down') return new Response('{}', { status: 500 }); if (x.mode === 'refuse') return new Response('{"name":"validation_error"}', { status: 403 }); mail.push(JSON.parse(o.body)); return new Response('{"id":"1"}'); };
    const env = { store: make(), SECRET: 's', BACKUP_KEY: 'b'.repeat(40), ADMIN_TOKEN: ADMIN, RESEND_API_KEY: 're_secret', EMAIL_FROM: 'Other <hi@mail.example.com>', APP_URL: 'https://app.example/other/', AUTH_RATE_LIMIT: '1000', SIGNUP_DAILY: '1000', waitUntil: (p) => pending.push(p), ...over };
    const call = async (method, path, body, token, ip = '1.1.1.1', extra = {}) => { const r = await handle(new Request('http://evil.example' + path, { method, headers: { 'cf-connecting-ip': ip, ...(token ? { authorization: 'Bearer ' + token } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined }), env); return { status: r.status, d: await r.json().catch(() => ({})) }; };
    const flush = async () => { while (pending.length) await pending.shift(); };
    const last = (word) => { const m = [...mail].reverse().find((z) => z.text.includes(`#${word}=`)); return m && m.text.match(new RegExp(`#${word}=([\\w-]+)`))[1]; };
    // An account from before account email was switched on: not confirmed yet.
    const key = env.RESEND_API_KEY; env.RESEND_API_KEY = '';
    const token = (await call('POST', '/auth/signup', { email: 'a@b.co', password: 'first password' })).d.token; env.RESEND_API_KEY = key;
    return { env, call, flush, last, mail, x, token, uid: (await env.store.getUserByEmail('a@b.co')).id };
  };
  const me = async (t, tok) => (await t.call('GET', '/account', null, tok)).status;

  console.log(`password recovery (${label})`);
  {
    const t = await boot(); let ip = 0; const from = () => `2.2.2.${++ip}`;
    const known = await t.call('POST', '/auth/forgot', { email: ' A@b.co ' }, null, from(), { host: 'evil.example' }), other = await t.call('POST', '/auth/forgot', { email: 'nobody@b.co' }, null, from()); 
    ok(JSON.stringify(known) === JSON.stringify(other) && known.status === 200, 'the answer is the same whether or not the account exists');
    await t.flush(); const sent = t.mail.filter((m) => /Reset/.test(m.subject));
    ok(sent.length === 1 && sent[0].to[0] === 'a@b.co', 'only a real account gets a link');
    ok(sent[0].text.includes('https://app.example/other/#reset=') && !JSON.stringify(sent).includes('evil'), 'the link uses the configured address, never the request’s');
    const link = t.last('reset'); ok(link.length === 43, 'a link holds 256 random bits');
    if (t.env.store._db) { const row = t.env.store._db.prepare("SELECT * FROM email_tokens WHERE kind = 'reset'").get(); ok(!JSON.stringify(t.env.store._db.prepare('SELECT * FROM email_tokens').all()).includes(link) && row.hash.length === 64 && Math.abs(row.expires_at - Date.now() - 1.8e6) < 5000, 'only its hash is stored, for 30 minutes'); }
    ok((await t.call('POST', '/auth/reset', { token: link, password: 'password1' }, null, from())).d.code === 'weak' && (await t.call('POST', '/auth/reset', { token: link, password: 'short' }, null, from())).d.code === 'weak', 'a weak password is refused without using up the link');
    ok((await t.call('POST', '/auth/verify', { token: link }, null, from())).status === 400, 'a reset link can’t be used for anything else');
    await t.call('POST', '/auth/forgot', { email: 'a@b.co' }, null, from()); await t.flush(); const second = t.last('reset');
    const phone = (await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' })).d.token;
    const race = await Promise.all([1, 2, 3].map((i) => t.call('POST', '/auth/reset', { token: link, password: `new password ${i}` }, null, from()))); await t.flush();
    const won = race.findIndex((r) => r.status === 200) + 1;
    ok(race.filter((r) => r.status === 200).length === 1, 'three tries at once: the link works exactly once');
    ok(!race.some((r) => r.d.token), 'and nobody is signed in by it');
    ok(await me(t, t.token) === 401 && await me(t, phone) === 401, 'every existing sign-in ends');
    ok((await t.call('POST', '/auth/reset', { token: second, password: 'another password' }, null, from())).status === 400, 'so does every other outstanding link');
    ok((await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' })).status === 401 && (await t.call('POST', '/auth/login', { email: 'a@b.co', password: `new password ${won}` })).status === 200, 'only the new password works');
    ok(/was changed/.test(t.mail.at(-1).subject) && !/password \d|#/.test(t.mail.at(-1).text), 'the owner is told, with no password or link in the email');
    ok((await t.call('POST', '/auth/reset', { token: 'x'.repeat(43), password: 'another password' }, null, from())).status === 400 && (await t.call('POST', '/auth/reset', { password: 'another password' }, null, from())).status === 400, 'made-up links fail');
  }
  {
    const t = await boot(), real = Date.now; await t.call('POST', '/auth/forgot', { email: 'a@b.co' }); await t.flush(); const link = t.last('reset');
    Date.now = () => real() + 31 * 60_000; const late = await t.call('POST', '/auth/reset', { token: link, password: 'another password' }); Date.now = real;
    ok(late.status === 400, 'a link stops working after 30 minutes');
    const n = t.mail.length; let r; for (let i = 0; i < 9; i++) r = await t.call('POST', '/auth/forgot', { email: 'a@b.co' }, null, `3.3.3.${i}`); await t.flush();
    ok(r.status === 200 && t.mail.length === n + 2, 'one account gets at most 3 an hour, from anywhere, and the reply doesn’t show it');
    for (let i = 0; i < 12; i++) r = await t.call('POST', '/auth/forgot', { email: `x${i}@b.co` }, null, '4.4.4.4'); ok(r.status === 429, 'one network can’t ask endlessly');
    ok((await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' })).status === 200, 'none of this locks the account');
    for (let i = 0; i < 12; i++) r = await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'guess' }, null, '5.5.5.5'); ok(r.status === 429 && (await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' }, null, '6.6.6.6')).status === 200, 'guessing passwords is slowed down, without locking the owner out');
    const before = t.x.calls; t.env.store.getUserByEmail = async () => { throw new Error('db down'); }; r = await t.call('POST', '/auth/forgot', { email: 'a@b.co' }, null, '7.7.7.7'); await t.flush(); ok(r.status === 200 && t.x.calls === before, 'a hidden failure doesn’t show either');
  }

  console.log(`account email (${label})`);
  {
    const t = await boot(); await t.call('POST', '/auth/verify/send', null, t.token); await t.flush(); ok(/Confirm/.test(t.mail[0].subject) && (await t.call('GET', '/account', null, t.token)).d.verified === false, 'someone can ask for a confirmation email');
    const v = t.last('verify'); ok((await t.call('POST', '/auth/reset', { token: v, password: 'another password' })).status === 400, 'a confirmation link can’t reset a password');
    ok((await t.call('POST', '/auth/verify', { token: v })).status === 200 && (await t.call('GET', '/account', null, t.token)).d.verified && (await t.call('POST', '/auth/verify', { token: v })).status === 400, 'confirming works, once');
    const n = t.mail.length; await t.call('POST', '/auth/verify/send', null, t.token); await t.flush(); ok(t.mail.length === n, 'a confirmed address isn’t asked again');
    ok((await t.call('POST', '/auth/password', { current: 'wrong', password: 'second password' }, t.token)).status === 403, 'changing a password needs the current one');
    const phone = (await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' })).d.token, c = await t.call('POST', '/auth/password', { current: 'first password', password: 'second password' }, t.token); await t.flush();
    ok(c.status === 200 && await me(t, c.d.token) === 200 && await me(t, phone) === 401 && /was changed/.test(t.mail.at(-1).subject), 'it signs out other devices, keeps this one, and sends a notice');
    const all = (await t.call('POST', '/auth/logout-all', null, c.d.token)).d.token; await t.flush(); ok(/signed out/.test(t.mail.at(-1).subject), 'signing out everywhere sends a notice');
    ok(t.x.auth === 'Bearer re_secret' && !JSON.stringify([t.mail, logs]).includes('re_secret'), 'the key goes only to Resend');
    t.x.mode = 'down'; let k = t.x.calls; const bad = await t.call('POST', '/admin/test-email', { email: 'x@y.co' }, ADMIN); ok(bad.status === 409 && t.x.calls === k + 2 && t.x.keys.at(-1) === t.x.keys.at(-2), 'a failed email is retried once, with the same key so it can’t arrive twice, then reported');
    t.x.mode = 'refuse'; ok(/domain is verified/.test((await t.call('POST', '/admin/test-email', { email: 'x@y.co' }, ADMIN)).d.error), 'the owner page explains when Resend needs a domain');
    t.x.mode = 'ok'; ok((await t.call('POST', '/admin/test-email', { email: 'x@y.co' }, ADMIN)).status === 200, 'and can send a real test');
    ok(!logs.join().match(/a@b\.co|x@y\.co|#reset|#verify/) && !JSON.stringify((await t.call('GET', '/admin/usage', null, ADMIN)).d.email).includes('a@b.co'), 'logs and reports never hold an address or link');
    for (let i = 0; i < 150; i++) await t.call('POST', '/auth/signup', { email: `s${i}@b.co`, password: 'some password' }, null, `8.8.${i}.1`); await t.flush();
    const m = t.mail.length; await t.call('POST', '/auth/forgot', { email: 'a@b.co' }, null, '9.9.9.9'); await t.flush(); ok(t.mail.length === m + 1 && t.mail.filter((z) => /Confirm|Finish/.test(z.subject)).length <= 50, 'a flood of sign-ups can’t use up the emails kept for resets');
    ok(!emailReady({ RESEND_API_KEY: 'k', EMAIL_FROM: 'Other <a@b.co>', APP_URL: 'http://plain.example' }), 'links must be https');
    for (const kind of ['verify', 'reset', 'changed', 'signed_out', 'deleted', 'finish', 'exists', 'move', 'moving', 'moved']) { const e = compose(kind, /verify|reset/.test(kind) ? 'https://a/#x' : null); if (/<img|companion|chat|http:\/\//i.test(e.html + e.text)) ok(false, kind + ' has something it shouldn’t'); }
    ok(true, 'no email mentions companions or chats, or loads an image');
    const mine = (await t.call('GET', '/account/export', null, all)).d; ok(mine.account.email === 'a@b.co' && Array.isArray(mine.moods) && !JSON.stringify(mine).match(/pw_hash|pw_salt/) && (await t.call('GET', '/account/export')).status === 401, 'people can download what the server holds, without password data');
    await t.call('DELETE', '/account', null, all); await t.flush(); ok(/deleted/.test(t.mail.at(-1).subject) && t.mail.at(-1).to[0] === 'a@b.co', 'deleting an account sends a last notice');
    const off = await boot({ RESEND_API_KEY: '' }); ok((await off.call('POST', '/auth/forgot', { email: 'a@b.co' })).d.code === 'no_email' && (await off.call('POST', '/auth/forgot', { email: 'nobody@b.co' })).status === 503 && off.x.calls === 0, 'with no key, it says so, the same for everyone');
  }

  console.log(`private sign-up (${label})`);
  {
    const t = await boot(); let ip = 0; const from = () => `12.0.0.${++ip}`, up = (email, password = 'some password') => t.call('POST', '/auth/signup', { email, password }, null, from()), done = (token, password = 'some password') => t.call('POST', '/auth/signup/finish', { token, password }, null, from());
    const taken = await up('A@b.co '), fresh = await up('new@b.co'); await t.flush();
    ok(taken.status === 200 && JSON.stringify(taken).replace('a@b.co', '') === JSON.stringify(fresh).replace('new@b.co', ''), 'sign-up answers the same for a taken and a free address');
    ok(/already have/.test(t.mail.find((m) => m.to[0] === 'a@b.co').subject) && /Finish/.test(t.mail.find((m) => m.to[0] === 'new@b.co').subject), 'only the mailbox owner learns which');
    ok(!(await t.env.store.getUserByEmail('new@b.co')) && (await t.call('POST', '/auth/login', { email: 'new@b.co', password: 'some password' })).status === 401, 'no account exists until the link is used');
    const link = t.last('finish'); ok((await done(link, 'not that one')).d.code === 'wrong_password', 'the link alone isn’t enough: it needs the password');
    const race = await Promise.all([done(link), done(link)]), won = race.find((r) => r.status === 200); ok(race.filter((r) => r.status === 200).length === 1 && await me(t, won.d.token) === 200 && (await t.call('GET', '/account', null, won.d.token)).d.verified, 'it works once, signs in, and the address counts as confirmed');
    await up('victim@b.co', 'planted password'); await t.flush(); const planted = t.last('finish'); await up('victim@b.co', 'their own password'); await t.flush(); const own = t.last('finish');
    ok((await done(planted, 'their own password')).status === 403 && (await done(own, 'their own password')).status === 200 && (await done(planted, 'planted password')).status === 400, 'nobody can plant an account under someone else’s address');
    await up('slow@b.co'); await t.flush(); const guess = t.last('finish'); let r; for (let i = 0; i < 6; i++) r = await done(guess, 'guess ' + i); ok(r.d.code === 'bad_link' && (await done(guess)).status === 400, 'five wrong passwords end a link');
    await up('late@b.co'); await t.flush(); const old = t.last('finish'), real = Date.now; Date.now = () => real() + 25 * 3_600_000; r = await done(old); Date.now = real; ok(r.status === 400, 'a link stops working after a day');
    const n = t.mail.length; for (let i = 0; i < 6; i++) r = await up('flood@b.co'); await t.flush(); ok(t.mail.length === n + 3 && r.status === 200, 'one address gets at most 3 an hour, and the reply doesn’t show it');
    if (t.env.store._db) { await up('raw@b.co'); await t.flush(); ok(!JSON.stringify(t.env.store._db.prepare('SELECT * FROM email_requests').all()).includes(t.last('finish')), 'only a hash of the link is stored'); }
    const store = t.env.store.emailFree; t.env.store.emailFree = async () => { throw new Error('db down'); }; r = await up('x@b.co'); await t.flush(); t.env.store.emailFree = store; ok(r.status === 200, 'a hidden failure doesn’t show either');
    const off = await boot({ RESEND_API_KEY: '' }), dup = await off.call('POST', '/auth/signup', { email: 'a@b.co', password: 'some password' }); ok(dup.status === 409 && !/exists|taken/i.test(dup.d.error) && off.x.calls === 0, 'with email off, a refusal doesn’t state that an account exists');
    const few = await boot({ RESEND_API_KEY: '', SIGNUP_DAILY: '3' }); for (let i = 0; i < 4; i++) r = await few.call('POST', '/auth/signup', { email: 'a@b.co', password: 'some password' }); ok(r.status === 429, 'and one network can’t keep testing addresses');
  }

  console.log(`changing the email on an account (${label})`);
  {
    const off = await boot({ RESEND_API_KEY: '' }), move = (t, email, password = 'first password', tok = t.token) => t.call('POST', '/auth/email', { email, password }, tok);
    await off.call('PUT', '/state', { schema: 2, base: { rev: 0 }, state: { schema: 2, companions: [{ id: 'a' }], messages: [] } }, off.token);
    ok((await off.call('POST', '/auth/email', { email: 'x@b.co', password: 'first password' })).status === 401 && (await move(off, 'x@b.co', 'guess')).status === 403 && (await move(off, 'nonsense')).status === 400 && (await move(off, ' A@B.co')).status === 400, 'needs a sign-in, the password, and a different, real-looking address');
    const phone = (await off.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' })).d.token, fixed = await move(off, 'Right@b.co');
    ok(fixed.status === 200 && fixed.d.email === 'right@b.co' && await me(off, fixed.d.token) === 200 && await me(off, phone) === 401, 'with email off, a mistyped address can be corrected at once; other devices are signed out');
    ok((await off.env.store.getUserById(off.uid)).email === 'right@b.co' && !(await off.env.store.isVerified(off.uid)) && (await off.env.store.getState(off.uid)).blob.includes('"a"') && (await off.call('POST', '/auth/login', { email: 'a@b.co', password: 'first password' })).status === 401, 'same account, same data, still unconfirmed, and the old address no longer signs in');
    await off.call('POST', '/auth/signup', { email: 'other@b.co', password: 'some password' }); const clash = await move(off, 'other@b.co', undefined, fixed.d.token); ok(clash.d.code === 'cannot_use' && (await off.env.store.getUserById(off.uid)).email === 'right@b.co', 'an address in use is refused in neutral words, and nothing changes');
    await off.env.store.setVerified(off.uid); ok((await move(off, 'y@b.co', undefined, fixed.d.token)).d.code === 'no_email', 'a confirmed address can’t be changed while email is off');

    const t = await boot(); await t.env.store.setVerified(t.uid); await t.call('POST', '/auth/signup', { email: 'taken@b.co', password: 'some password' }); await t.flush(); await t.call('POST', '/auth/signup/finish', { token: t.last('finish'), password: 'some password' });
    const confirm = (token, password = 'first password', ip = '1.1.1.1') => t.call('POST', '/auth/email/confirm', { token, password }, null, ip);
    const a = await move(t, 'taken@b.co'), b = await move(t, 'next@b.co'); await t.flush(); ok(JSON.stringify(a).replace('taken', '') === JSON.stringify(b).replace('next', '') && /already have/.test(t.mail.findLast((m) => m.to[0] === 'taken@b.co').subject), 'with email on, the answer never says whether an address is taken');
    ok((await t.env.store.getUserById(t.uid)).email === 'a@b.co' && t.mail.some((m) => m.to[0] === 'a@b.co' && /asked to change/.test(m.subject)), 'nothing changes yet, and the current address gets a warning');
    const link = t.last('move'); ok((await confirm(link, 'guess')).status === 403 && await me(t, t.token) === 200, 'a stranger who gets a misaddressed link can’t use it without the password');
    ok((await confirm(link)).d.email === 'next@b.co' && await me(t, t.token) === 401 && await t.env.store.isVerified(t.uid), 'confirming moves the account and ends every sign-in'); await t.flush();
    ok((await confirm(link)).status === 400, 'the link works once');
    const undo = t.last('undo'), told = t.mail.find((m) => /was changed/.test(m.subject)); ok(told.to[0] === 'a@b.co' && !told.text.includes('next@b.co'), 'the old address is told, with a way back, but not the new address');
    await t.call('POST', '/auth/signup', { email: 'a@b.co', password: 'squatter pass' }, null, '20.0.0.1'); await t.flush(); ok(/already have/.test(t.mail.at(-1).subject), 'nobody else can claim the old address meanwhile');
    // Suppose it was a thief: they change the password and move again.
    let tok = (await t.call('POST', '/auth/login', { email: 'next@b.co', password: 'first password' })).d.token; tok = (await t.call('POST', '/auth/password', { current: 'first password', password: 'thief password' }, tok)).d.token;
    await move(t, 'third@b.co', 'thief password', tok); await t.flush(); ok((await confirm(t.last('move'), 'thief password', '20.0.0.2')).status === 200, '(a second change goes through)'); await t.flush(); const undo2 = t.last('undo');
    const thief = (await t.call('POST', '/auth/login', { email: 'third@b.co', password: 'thief password' })).d.token;
    ok((await t.call('POST', '/auth/email/undo', { token: undo }, null, '20.0.0.3')).status === 200 && (await t.env.store.getUserById(t.uid)).email === 'a@b.co' && await me(t, thief) === 401, 'the owner’s undo link still works, and signs the thief out'); await t.flush();
    ok((await t.call('POST', '/auth/email/undo', { token: undo2 }, null, '20.0.0.4')).status === 400, 'the thief’s own undo link is dead');
    ok((await t.call('POST', '/auth/reset', { token: t.last('reset'), password: 'safe again now' }, null, '20.0.0.5')).status === 200 && (await t.call('POST', '/auth/login', { email: 'a@b.co', password: 'safe again now' })).status === 200, 'and a reset link follows, so the owner is back in');

    const u = await boot(); await move(u, 'mine@b.co'); await u.flush(); ok(!u.mail.some((m) => m.to[0] === 'a@b.co'), 'an address never confirmed may be a stranger’s, so it gets no email');
    const stale = u.last('move'); await move(u, 'mine2@b.co'); await u.flush(); ok((await u.call('POST', '/auth/email/confirm', { token: stale, password: 'first password' })).status === 400, 'only the newest link works');
    const live = u.last('move'), np = (await u.call('POST', '/auth/password', { current: 'first password', password: 'second password' }, u.token)).d.token; ok((await u.call('POST', '/auth/email/confirm', { token: live, password: 'second password' })).status === 400, 'changing the password cancels a pending change');
    await move(u, 'mine3@b.co', 'second password', np); await u.flush(); ok((await u.call('GET', '/account/export', null, np)).d.email_changes[0].email === 'mine3@b.co', 'a pending change is in the person’s own download');
    const gone = u.last('move'); await u.call('DELETE', '/account', null, np); ok((await u.call('POST', '/auth/email/confirm', { token: gone, password: 'second password' })).status === 400 && (!u.env.store._db || !u.env.store._db.prepare('SELECT COUNT(*) AS n FROM email_requests').get().n), 'and is erased with the account');
    ok(!logs.join().match(/next@|mine|#undo|#move|#finish/), 'logs never hold an address or link');
  }

  console.log(`erasure and legal holds (${label})`);
  {
    const s = (...x) => ({ schema: 2, companions: [{ id: 'a' }], messages: x.map((c, i) => ({ id: 'm' + i, role: 'user', content: c, conversationId: 'dm:a' })) });
    const setup = async (over) => { const t = await boot(over); await t.call('PUT', '/state', { state: { companions: [{ id: 'a' }], messages: [{ role: 'user', content: 'old words' }] } }, t.token); const g = (await t.call('GET', '/state?schema=2', null, t.token)).d; await t.call('PUT', '/state', { schema: 2, base: g, state: s('private words') }, t.token); return t; };
    const t = await setup(), store = t.env.store;
    await store.inventoryAdd({ id: 'x1', made_at: Date.now() - 1000, sha: 'a'.repeat(64), location: 'safe' });
    ok((await t.call('POST', '/admin/hold', { email: 'a@b.co', reference: 'Letter from counsel', days: 30 }, ADMIN)).status === 403 && !(await store.getHold(t.uid)), 'legal holds are off, and can’t be placed');
    await t.call('DELETE', '/account', null, t.token);
    ok(!(await store.getBackup(t.uid)) && !(await store.getState(t.uid)) && !(await store.getUserById(t.uid)) && !(await store.isVerified(t.uid)), 'deleting an account removes the account, its data and its backup');
    const u = (await t.call('GET', '/admin/usage', null, ADMIN)).d.backups; ok(u.exports[0].to_clean === 1, 'an older database export is flagged for cleaning');
    await backupUpkeep(t.env); ok((await store.alertsPending()).some((a) => /erased/.test(a.detail)), 'and the owner is reminded');
    const list = (await t.call('GET', '/admin/erasures', null, ADMIN)).d.erasures; ok(list.length === 1 && list[0].what === 'account' && Object.keys(list[0]).sort().join() === 'at,user_id,what', 'the erasure list holds random ids, nothing personal');
    const h = await setup({ LEGAL_HOLD_KEY: 'h'.repeat(40) }), H = (b) => h.call('POST', '/admin/hold', { email: 'a@b.co', ...b }, ADMIN);
    ok((await H({ days: 30 })).status === 400 && (await H({ reference: 'Letter from counsel, 5 Jan', days: 400 })).status === 400, 'even when enabled, a hold needs a written authorization and a review date within 90 days');
    ok((await H({ reference: 'Letter from counsel, 5 Jan', days: 5 })).status === 200, 'then it covers one account');
    const other = ((await h.call('POST', '/auth/signup', { email: 'c@d.co', password: 'some password' })) && await h.flush(), (await h.call('POST', '/auth/signup/finish', { token: h.last('finish'), password: 'some password' })).d.token); await h.call('PUT', '/state', { schema: 2, base: { rev: 0 }, state: s('bystander') }, other); await h.call('DELETE', '/account', null, other);
    ok((await h.env.store.listHolds())[0].copies === 1 && (await h.env.store.listHolds()).length === 1, 'nobody else’s data is kept');
    await h.call('DELETE', '/account', null, h.token);
    ok(!(await h.env.store.getState(h.uid)) && !(await h.env.store.getBackup(h.uid)) && (await h.env.store.listHolds())[0].copies === 2, 'their deletion still empties every active system; one locked copy is set aside');
    if (h.env.store._db) ok(!Buffer.from(h.env.store._db.prepare('SELECT data FROM held_records').all().map((r) => Buffer.from(r.data)).reduce((a, b) => Buffer.concat([a, b]))).toString('latin1').includes('private words'), 'which is encrypted');
    await backupUpkeep(h.env); ok((await h.env.store.alertsPending()).some((a) => /review/.test(a.detail)), 'the owner is told when a review is due');
    const lost = await setup({ LEGAL_HOLD_KEY: 'h'.repeat(40) }); await lost.call('POST', '/admin/hold', { email: 'a@b.co', reference: 'Letter from counsel', days: 5 }, ADMIN); lost.env.LEGAL_HOLD_KEY = '';
    ok((await lost.call('DELETE', '/account', null, lost.token)).status === 500 && await lost.env.store.getUserById(lost.uid), 'if a hold can’t be honored, deletion stops and says so');
    lost.env.LEGAL_HOLD_KEY = 'h'.repeat(40); await lost.call('POST', '/admin/hold', { email: 'a@b.co', release: true }, ADMIN); ok((await lost.env.store.listHolds()).length === 0 && (await lost.call('DELETE', '/account', null, lost.token)).status === 200, 'releasing a hold destroys its copies');
  }
}
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

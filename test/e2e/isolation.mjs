// End-to-end checks in a real browser against a production build and a mock
// backend: conversation isolation (UI and AI prompts), migration, sync safety,
// vault, and reset. Run with: npm run test:e2e
import * as h from './harness.mjs';
import { forgetMemory, listMemories } from '../../src/lib/memorycenter.js';
let passed = 0, failed = 0;
const ok = (c, m) => { if (c) { passed++; console.log('  ✓', m); } else { failed++; console.log('  ✗', m); } };
const shots = process.env.SHOTS;
const shot = (p, n) => (shots ? p.screenshot({ path: `${shots}/${n}.png` }) : null);
const { mock, close } = await h.startServer(process.argv[2] || 'dist');
const b = await h.launch();
const promptsTo = (name) => mock.ai.filter((r) => String(r.system).startsWith(`You are ${name} (`));
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('other_session_v2')));
const auth = { other_token: 'tok', other_email: 'sam@example.com' };
const step = async (name, fn) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; console.log(name); try { await fn(); } catch (e) { ok(false, `crashed: ${e.message.split('\n').slice(0, 4).join(' ')}`); } };

await step('isolation', async () => {
  const p = await h.newPage(b, { session: h.session2() });
  await h.openChat(p);
  await h.goPrivate(p, 'Ava'); await h.say(p, 'my secret codeword is marigold');
  ok((await h.log(p)).includes('marigold'), 'the private chat shows its own message');
  ok(JSON.stringify(promptsTo('Ava')).includes('marigold'), 'Ava receives it');
  await shot(p, 'private');
  await h.goGroup(p);
  ok(!(await h.log(p)).includes('marigold'), 'it does not appear in the group');
  mock.ai.length = 0;
  await h.say(p, 'hello everyone, @Ben are you there?');
  ok(promptsTo('Ben').length > 0 && !JSON.stringify(promptsTo('Ben')).includes('marigold'), 'Ben’s group prompt has no trace of it');
  await h.say(p, '@Ava and you?');
  ok(promptsTo('Ava').length > 0 && !JSON.stringify(promptsTo('Ava')).includes('marigold'), 'Ava isn’t prompted with it in front of the group');
  await h.goPrivate(p, 'Ben'); mock.ai.length = 0; await h.say(p, 'just us');
  ok(!(await h.log(p)).includes('marigold') && !JSON.stringify(promptsTo('Ben')).includes('marigold'), 'Ben’s private chat has no trace of it');
  await p.getByRole('button', { name: 'Search messages' }).click();
  const box = p.getByPlaceholder(/Search messages/); await box.fill('marigold'); await p.waitForTimeout(150);
  ok(await p.getByText('0 results').count() === 1, 'search stays inside the open chat');
  await p.getByRole('button', { name: 'All chats' }).click(); await p.waitForTimeout(150);
  ok((await h.log(p)).includes('private · Ava'), 'searching all chats labels where it came from');
  await p.getByRole('button', { name: 'Close search' }).click();
  await h.goPrivate(p, 'Ava');
  ok((await h.log(p)).includes('marigold') && !(await h.log(p)).includes('just us'), 'returning to Ava loads Ava’s history');
  // Switching chats mid-reply must not misfile the answer.
  await p.route('**/api/ai', async (r) => { await new Promise((x) => setTimeout(x, 800)); r.continue().catch(() => {}); });
  mock.reply = 'late private reply';
  const t = p.locator('textarea').first(); await t.fill('slow one'); await t.press('Enter');
  await h.goGroup(p); await p.waitForTimeout(1500);
  ok(!(await h.log(p)).includes('late private reply'), 'a reply that lands after switching stays in its own chat');
  ok((await saved(p)).messages.find((m) => m.content === 'late private reply')?.conversationId === 'dm:c_ava', 'and is filed correctly');
  await p.unroute('**/api/ai'); mock.reply = 'mm, I hear you.';
  p.once('dialog', (d) => d.accept());
  await h.goPrivate(p, 'Ava'); await p.getByRole('button', { name: '🔒 share' }).first().click(); await h.goGroup(p);
  ok((await h.log(p)).includes('marigold') && (await h.log(p)).includes('shared from your private chat'), 'the user can share one message on purpose');
  ok(!(await h.log(p)).includes('slow one'), 'and nothing else comes with it');
  ok((await saved(p)).messages.every((m) => m.id && m.conversationId && m.visibility && m.author), 'every stored message has full metadata');
  ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors');
  await p.context().close();
});

await step('migration', async () => {
  const day = 86400000, now = Date.now();
  const old = { profile: h.profile, companions: [h.ava, h.ben], chatMode: 'group', checkins: h.session2().checkins, memories: {}, messages: [
    { role: 'user', content: 'old words orchid', ts: now - 2 * day }, { id: 's1', role: 'assistant', companion: h.ava, content: 'ava old line', ts: now - 2 * day + 1 }, { id: 's1', role: 'assistant', companion: h.ben, content: 'ben old line', ts: now - day }] };
  const p = await h.newPage(b, { session: old });
  await h.openChat(p); mock.ai.length = 0;
  await shot(p, 'banner');
  await h.say(p, '@Ben tell me about orchid please');
  ok(!JSON.stringify(mock.ai).includes('old words orchid'), 'old messages reach no companion before review');
  let s = await saved(p);
  ok(['old words orchid', 'ava old line', 'ben old line'].every((x) => s.messages.some((m) => m.content === x)), 'nothing is lost, and new replies don’t overwrite old ones');
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Earlier chats/ }).click();
  await p.waitForTimeout(200); await shot(p, 'earlier');
  await p.getByRole('button', { name: /Private with Ava/ }).first().click(); await p.waitForTimeout(200);
  s = await saved(p);
  ok(s.messages.find((m) => m.content === 'old words orchid').conversationId === 'dm:c_ava' && s.messages.find((m) => m.content === 'ben old line').conversationId === 'legacy', 'filing under Ava leaves Ben’s line protected');
  await p.context().close();
});

await step('sync safety', async () => {
  const t = Date.now();
  const phone = h.session2({ messages: [h.msg('p1', 'NEWER FROM PHONE', t)] }), laptop = h.session2({ messages: [h.msg('l1', 'older laptop line', t - 9e6)] });
  const cloudHas = async (...x) => { const s = JSON.stringify(await mock.cloud()); return x.every((y) => s.includes(y)); };
  await mock.seed(phone); mock.stateDelayMs = 600; mock.puts.length = 0;
  let p = await h.newPage(b, { session: laptop, extra: auth }); await p.waitForTimeout(1500);
  ok(mock.puts.every((x) => JSON.stringify(x.body).includes('NEWER FROM PHONE')) && await cloudHas('NEWER FROM PHONE', 'older laptop line'), 'a stale device never overwrites newer data');
  ok((await saved(p)).messages.length >= 2, 'the newer messages arrive on this device');
  await p.context().close(); mock.stateDelayMs = 0;

  await mock.seed(phone); mock.failState = true; mock.puts.length = 0;
  p = await h.newPage(b, { session: laptop, extra: auth }); await h.openChat(p); await h.say(p, 'written offline');
  ok(mock.puts.length === 0, 'nothing is uploaded while the cloud copy can’t be read');
  mock.failState = false; await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(1200);
  ok(await cloudHas('NEWER FROM PHONE', 'written offline'), 'both sides survive reconnecting');
  await p.context().close();

  // Two devices open at once
  await mock.seed(null); const base = h.session2({ savedAt: t });
  const one = await h.newPage(b, { session: base, extra: auth }), two = await h.newPage(b, { session: base, extra: auth });
  await h.openChat(one); await h.openChat(two);
  await Promise.all([h.say(one, 'from device one'), h.say(two, 'from device two')]); await one.waitForTimeout(800);
  await h.say(one, 'one again'); await one.waitForTimeout(800);
  ok(await cloudHas('from device one', 'from device two', 'one again'), 'two devices in use at once both keep their messages');
  ok((await h.log(one)).includes('from device two'), 'and see each other’s without a reload');
  await two.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await two.waitForTimeout(600);
  ok((await h.log(two)).includes('one again'), 'coming back to the app catches it up');
  await one.context().close(); await two.context().close();
});

await step('upgrade and outdated versions', async () => {
  const t = Date.now();
  const old = { profile: h.profile, companions: [h.ava, h.ben], chatMode: 'group', checkins: h.session2().checkins, memories: {}, messages: [{ role: 'user', content: 'original words', ts: t }] };
  await mock.seed(old);
  const p = await h.newPage(b, { session: old, extra: auth }); await h.openChat(p); await h.goPrivate(p, 'Ava'); await h.say(p, 'private marigold');
  const keys = await p.evaluate(() => [localStorage.getItem('other_session_v1'), localStorage.getItem('other_session_v2')]);
  ok(keys[0] === JSON.stringify(old), 'the original on this device is untouched after upgrading');
  ok(keys[1].includes('marigold') && !keys[0].includes('marigold'), 'so an older app version there never sees new private messages');
  ok((await mock.store.getBackup('u')) && !(await mock.store.getLegacyState('u')) && JSON.stringify(await mock.cloud()).includes('marigold'), 'the server keeps the original too, encrypted');
  // What the previous app version does
  const asOld = await p.evaluate(async () => { const g = await fetch('/api/state'); const u = await fetch('/api/state', { method: 'PUT', body: JSON.stringify({ state: { companions: [], messages: [] } }) }); return [g.status, await g.text(), u.status]; });
  ok(asOld[0] === 426 && !asOld[1].includes('marigold') && asOld[2] === 426 && JSON.stringify(await mock.cloud()).includes('marigold'), 'an outdated app is refused, and told to update');
  await p.context().close();
  if (process.env.OLD_DIST) {
    const { readFileSync } = await import('node:fs');
    const q = await b.newContext({ serviceWorkers: 'block' }).then((c) => c.newPage());
    await q.goto(`http://localhost:${h.PORT}/manifest.webmanifest`);
    await q.evaluate(([a, z, x]) => { localStorage.setItem('other_session_v1', a); localStorage.setItem('other_session_v2', z); for (const k in x) localStorage.setItem(k, x[k]); }, [...keys, auth]);
    await q.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.pathname.startsWith('/api/') || u.hostname !== 'localhost') return r.continue(); const f = `${process.env.OLD_DIST}${u.pathname === '/' ? '/index.html' : u.pathname}`; try { r.fulfill({ body: readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html' }); } catch (e) { r.fulfill({ status: 404 }); } });
    mock.ai.length = 0; mock.puts.length = 0; await q.goto(`http://localhost:${h.PORT}/`); await q.waitForTimeout(2500);
    ok((await q.content()).includes('Sam') && mock.puts.length > 0 && mock.puts.every((x) => x.status === 426), 'the real previous version, opened on this data, runs but every save is refused');
    ok(await q.evaluate((z) => localStorage.getItem('other_session_v2') === z, keys[1]) && JSON.stringify(await mock.cloud()).includes('marigold'), 'it changes nothing private');
    ok(!(await q.content()).includes('marigold') && !JSON.stringify(mock.ai).includes('marigold'), 'and shows or sends none of it');
    await q.context().close(); mock.ai.length = 0;
  }
  await mock.seed(null); mock.oldServer = true; mock.puts.length = 0;
  const r = await h.newPage(b, { session: h.session2(), extra: auth }); await h.openChat(r); await h.say(r, 'hello'); 
  ok(mock.puts.length === 0, 'a new app never sends private chats to a server that can’t protect them');
  mock.oldServer = false; await r.context().close();
});

const settings = async (p) => { await h.openChat(p); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).last().click(); await p.waitForTimeout(300); };
await step('reset', async () => {
  await mock.seed(null);
  const p = await h.newPage(b, { session: h.session2(), extra: { ...auth, other_vault_v2: '{"v":2}', other_habits_v1: '[]', other_fav_places_v1: '[]' } });
  await settings(p); await p.waitForTimeout(500);
  await p.getByRole('button', { name: /Reset everything/ }).click(); await shot(p, 'reset');
  mock.failState = true; await p.getByRole('button', { name: 'Erase everything', exact: true }).click(); await p.waitForTimeout(500);
  ok(await p.getByRole('alert').count() === 1 && await p.evaluate(() => !!localStorage.getItem('other_vault_v2')), 'if the cloud copy can’t be erased it says so and deletes nothing');
  mock.failState = false; await p.getByRole('button', { name: 'Erase everything', exact: true }).click(); await p.waitForTimeout(1800);
  const left = await p.evaluate(() => Object.keys(localStorage).filter((k) => /^other_(session|vault|habits|fav|token|email)/.test(k)));
  ok(left.length === 0 && (await mock.cloud()) === null, 'device and cloud copies are both gone');
  ok(await p.getByRole('button', { name: /begin|start|meet/i }).count() > 0, 'and the app starts fresh');
  await p.context().close();
});

await step('vault', async () => {
  const p = await h.newPage(b, { session: h.session2(), extra: { other_vault_entries_v1: '[{"id":"v1","text":"PLAINTEXT NOTE","ts":1}]' } });
  await h.openChat(p); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /For you/ }).click(); await p.getByRole('button', { name: /vault/i }).first().click();
  await p.getByLabel('Current PIN').fill('0000'); await p.getByRole('button', { name: 'Continue' }).click();
  await p.getByLabel('New passphrase').fill('four quiet moons'); await p.getByLabel('Repeat passphrase').fill('four quiet moons');
  await shot(p, 'vault'); await p.getByRole('button', { name: 'Encrypt my notes' }).click();
  await p.getByText('PLAINTEXT NOTE').waitFor({ timeout: 8000 });
  ok(!(await p.evaluate(() => JSON.stringify({ ...localStorage }))).includes('PLAINTEXT NOTE'), 'old notes open, and are no longer stored in the clear');
  await p.getByRole('button', { name: 'Lock now' }).click();
  ok(await p.getByText('PLAINTEXT NOTE').count() === 0, 'locking hides them');
  await p.getByLabel('Passphrase').fill('nope nope nope'); await p.getByRole('button', { name: 'Unlock' }).click();
  ok(await p.getByRole('alert').waitFor({ timeout: 8000 }).then(() => true, () => false), 'a wrong passphrase is refused');
  const unlock = async () => { await p.getByLabel('Passphrase').fill('four quiet moons'); await p.getByRole('button', { name: 'Unlock' }).click(); await p.getByText('PLAINTEXT NOTE').waitFor({ timeout: 8000 }); };
  await unlock();
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; });
  await p.waitForTimeout(200);
  ok(await p.getByText('PLAINTEXT NOTE').count() === 0, 'hiding the app locks it');
  await p.clock.install(); await unlock();
  await p.clock.runFor(110000); const still = await p.getByText('PLAINTEXT NOTE').count();
  await p.clock.runFor(15000);
  ok(still === 1 && await p.getByText('PLAINTEXT NOTE').count() === 0, 'two idle minutes lock it');
  await p.context().close();
});

await step('spending limit reached', async () => {
  const p = await h.newPage(b, { session: h.session2() });
  await h.openChat(p); await h.say(p, '@Ben hi'); 
  ok(await p.getByText('built-in reply').count() === 0, 'AI replies carry no label');
  ok(mock.ai.every((r) => r.feature), 'every AI call says what it is for');
  mock.budgetUntil = Date.now() + 5 * 3600000;
  await h.say(p, '@Ben are you still there?'); await p.waitForTimeout(500);
  ok(await p.getByText('built-in reply').count() === 1, 'a built-in reply is labelled as one');
  ok(await p.getByText(/reached its usage limit/).count() === 1, 'a notice explains the pause');
  await shot(p, 'paused');
  ok((await saved(p)).messages.some((m) => m.content === '@Ben are you still there?'), 'the user’s message is kept');
  mock.budgetUntil = 0; await h.say(p, '@Ben and now?'); await p.waitForTimeout(300);
  ok(await p.getByText(/reached its usage limit/).count() === 0, 'and it clears when cloud AI returns');
  await p.context().close();
});

await step('guests', async () => {
  mock.ai.length = 0; mock.auth.length = 0; mock.passes = 0;
  const p = await h.newPage(b, { session: h.session2() }); await h.openChat(p); await h.say(p, '@Ava hello');
  ok(mock.passes === 1 && mock.auth.every((a) => a === 'Bearer guest-pass') && promptsTo('Ava').length > 0, 'someone without an account can talk to a companion');
  ok(mock.ai.every((r) => ['chat', 'greeting', 'safety_check'].includes(r.feature)) && mock.ai.filter((r) => r.feature === 'safety_check').length === 1, 'with one safety check for the message, and no paid background activity');
  mock.budgetScope = 'guest'; mock.budgetUntil = Date.now() + 5 * 3600000; await h.say(p, '@Ava more?'); await p.waitForTimeout(300);
  ok(await p.getByText(/today’s guest replies/).count() === 1, 'at the guest limit, the notice says so');
  await shot(p, 'guest'); await p.getByRole('button', { name: 'Sign in or sign up' }).click(); await p.waitForTimeout(200);
  ok(await p.getByPlaceholder(/email/i).count() === 1, 'and leads straight to signing in');
  mock.budgetUntil = 0; mock.budgetScope = null; await p.context().close();
});

await step('honest about being AI', async () => {
  const p = await h.newPage(b, { session: h.session2() }); await h.openChat(p);
  mock.reply = 'lol no, I’m a real person'; await h.say(p, '@Ben are you a real person?'); await p.waitForTimeout(300);
  const t = await h.log(p); ok(!t.includes('I’m a real person') && /I'm an AI/.test(t), 'a false claim to be human never stays on screen');
  mock.reply = 'mm, I hear you.'; await p.context().close();
});

await step('deleting, reporting, signing out', async () => {
  const t = Date.now(), said = { ...h.msg('b1', 'a strange reply', t - 3000), role: 'assistant', author: 'companion', companion: h.ben, companionId: 'c_ben' };
  await mock.seed(null);
  const s0 = h.session2({ messages: [h.msg('u1', 'delete me please', t - 5000), h.msg('u2', 'keep me', t - 4000), said, h.msg('d1', 'private words', t - 2000, 'dm:c_ben')] });
  const p = await h.newPage(b, { session: s0, extra: auth }); await h.openChat(p); await p.waitForTimeout(600);
  const asked = []; p.on('dialog', (d) => { asked.push(d.message()); d.accept(); });
  await p.getByRole('button', { name: 'Report this message' }).first().click(); await shot(p, 'report');
  ok(await p.getByRole('button', { name: 'Send report' }).isDisabled(), 'a report needs a reason');
  await p.getByRole('radio', { name: /Guilt/ }).click(); await p.getByRole('button', { name: 'Send report' }).click(); await p.getByRole('button', { name: 'Done' }).click();
  ok(mock.reports.length === 1 && mock.reports[0].content === 'a strange reply' && !JSON.stringify(mock.reports).includes('private words') && !JSON.stringify(mock.reports).includes('keep me'), 'a report sends that one message and nothing else');
  await p.getByRole('button', { name: 'Delete your message' }).first().click(); await p.waitForTimeout(1000);
  let raw = JSON.stringify(await saved(p)) + JSON.stringify(await mock.cloud());
  ok(!raw.includes('delete me please') && raw.includes('keep me') && raw.includes('private words'), 'one deleted message is gone here and in the cloud; the rest stay');
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Delete this chat/ }).click(); await p.waitForTimeout(1000);
  raw = JSON.stringify(await saved(p)) + JSON.stringify(await mock.cloud());
  ok(!raw.includes('keep me') && !raw.includes('a strange reply') && raw.includes('private words'), 'deleting the group chat leaves private chats alone');
  ok(asked.length === 2 && asked.every((x) => /remember/.test(x)), 'both ask first, and say that memories stay');
  // Another device still has the old copy.
  const q = await h.newPage(b, { session: s0, extra: auth }); await h.openChat(q); await q.waitForTimeout(1200);
  ok(!JSON.stringify(await saved(q)).includes('delete me please') && !JSON.stringify(await mock.cloud()).includes('delete me please'), 'another device can’t bring them back');
  mock.signedOut = true; await q.reload(); await q.waitForTimeout(1200); await h.openChat(q);
  ok(await q.getByText(/You’ve been signed out/).count() === 1 && JSON.stringify(await saved(q)).includes('private words') && !(await q.evaluate(() => localStorage.getItem('other_token'))), 'signed out elsewhere: it says so, and keeps this device’s chats');
  await shot(q, 'signedout'); mock.signedOut = false;
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).click(); await shot(p, 'account');
  await p.getByRole('button', { name: /Erase the synced copy/ }).click(); await p.waitForTimeout(800);
  ok((await mock.cloud()) === null && JSON.stringify(await saved(p)).includes('private words'), 'the synced copy can be erased while this device keeps everything');
  ok([...p.errors, ...q.errors].filter((e) => !/waiting/.test(e)).length === 0, 'no page errors');
  await p.context().close(); await q.context().close();
});

await step('memory center', async () => {
  const T = Date.now() - 9e5, mem = (id, text, kind, over = {}) => ({ id, text, kind, at: null, ts: T, scope: 'group', conversationId: 'group', ...over });
  const s0 = h.session2({ messages: [h.msg('g1', 'my dog Pickle chewed my shoes', T - 5), h.msg('p1', 'seeing a specialist in March', T - 4, 'dm:c_ava')], memories: {
    c_ava: [mem('a1', 'Has a dog named Pickle', 'relationship'), mem('a2', 'Seeing a specialist in March', 'event', { scope: 'private', conversationId: 'dm:c_ava', at: Date.now() + 9e9 }), mem('a3', 'Lights up about basketball', 'trait', { scope: 'private' }), mem('a4', 'Works nights', 'fact')],
    c_ben: [mem('b1', 'Has a dog named Pickle', 'relationship'), mem('b4', 'Works nights', 'fact')] } });
  await mock.seed(null); mock.ai.length = 0;
  const learned = []; const reply = mock.reply;
  mock.reply = (body) => { if (body.feature !== 'memory') return 'mm, I hear you.'; learned.push(body); return JSON.stringify([{ text: 'Has a dog named Pickle', kind: 'relationship', at: null, sure: true }, { text: 'Works nights', kind: 'fact', at: null, sure: true }, { text: 'Priya is visiting', kind: 'event', at: null, sure: true }, { text: 'Is learning the cello', kind: 'goal', at: null, sure: true }]); };
  const p = await h.newPage(b, { session: s0, extra: auth }); p.on('dialog', (d) => d.accept()); await h.openChat(p);
  const menu = async () => { await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Memories/ }).click(); };
  await menu(); const cards = p.locator('li button[aria-expanded]');
  ok(await cards.count() === 4 && /Everyone knows/.test(await cards.filter({ hasText: 'Pickle' }).innerText()) && /Only Ava/.test(await cards.filter({ hasText: 'specialist' }).innerText()), 'every memory shows once, with who knows it'); await shot(p, 'memories');
  await p.getByLabel('Search memories').fill('basket'); ok(await cards.count() === 1, 'search works'); await p.getByLabel('Search memories').fill('');
  await p.getByRole('button', { name: 'Ben', exact: true }).first().click(); ok(await cards.count() === 2, 'so does filtering by companion'); await p.getByRole('button', { name: 'Everyone’s' }).click();
  await cards.filter({ hasText: 'Works nights' }).click(); await shot(p, 'memory-open'); await p.getByRole('button', { name: 'Correct it' }).click(); await p.getByLabel('Memory', { exact: true }).fill('Works mornings now'); await p.getByRole('button', { name: 'Save' }).click(); await p.getByText(/Corrected/).waitFor();
  await cards.filter({ hasText: 'basketball' }).click(); await p.getByRole('button', { name: 'Who knows' }).click(); const who = p.getByRole('group', { name: 'Who can know this' }); await who.getByRole('button', { name: 'Ben' }).click(); await who.getByRole('button', { name: 'Ava' }).click(); await shot(p, 'memory-who'); await p.waitForTimeout(200);
  let st = await saved(p); ok(st.memories.c_ben.some((m) => /basketball/.test(m.text) && m.scope === 'private') && !st.memories.c_ava.some((m) => /basketball/.test(m.text)), 'a memory can be limited to one companion');
  await cards.filter({ hasText: 'Pickle' }).click(); await p.getByRole('button', { name: 'Forget', exact: true }).click(); await shot(p, 'memory-forget'); await p.getByRole('button', { name: 'Forget it' }).click(); await p.getByText('Forgotten.').waitFor();
  await p.getByLabel('Never remember', { exact: true }).fill('Priya'); await p.getByRole('region', { name: 'What not to remember' }).getByRole('button', { name: 'Add' }).click(); await p.getByText(/won’t remember anything about that/).waitFor(); await p.getByRole('region', { name: 'What not to remember' }).scrollIntoViewIfNeeded(); await shot(p, 'memory-limits');
  await p.getByRole('button', { name: 'Back' }).click(); await h.goGroup(p);
  await p.locator('div', { hasText: 'my dog Pickle' }).last().waitFor();
  for (const x of ['hello both', 'Priya might visit', 'off to work', 'so tired']) await h.say(p, x);
  await p.waitForTimeout(1200); st = await saved(p); const plain = (x) => JSON.stringify(x, (k, v) => (k === 'history' ? undefined : v)), now = plain(st.memories);   // earlier versions are only for the person
  ok(learned.length > 0 && !JSON.stringify(learned).includes('Pickle') && !JSON.stringify(learned).includes('Priya'), 'learning isn’t shown the old chat again, nor anything about a blocked subject, nor its name');
  ok(now.includes('cello') && !now.includes('Pickle') && !now.includes('Priya') && !now.includes('Works nights') && now.includes('Works mornings now'), 'when the AI returns forgotten, corrected or unwanted things anyway, they are dropped; new ones are kept');
  ok(!JSON.stringify(st.memoryRules).includes('ickle'), 'what was forgotten isn’t written down');
  await p.getByRole('button', { name: 'don’t remember', exact: true }).last().click(); await p.waitForTimeout(300); ok((await saved(p)).messages.filter((m) => m.noMemory).length === 1 && await p.getByText('not remembered').count() === 1, 'one message can be left out'); await shot(p, 'memory-message');
  await p.waitForTimeout(800);
  // A second device that still has everything as it was.
  const q = await h.newPage(b, { session: s0, extra: auth }); await h.openChat(q); await q.waitForTimeout(1500);
  const other = plain((await saved(q)).memories), cloud = plain((await mock.cloud()).memories);
  ok(![other, cloud].some((x) => x.includes('Pickle') || x.includes('Works nights')) && other.includes('Works mornings now'), 'a device with the old memories takes the changes, and can’t undo them');
  await q.reload(); await h.openChat(q); await q.waitForTimeout(800); ok(!JSON.stringify((await saved(q)).memories).includes('Pickle') && !JSON.stringify((await mock.cloud()).memories).includes('Pickle'), 'nor after a restart');
  ok([...p.errors, ...q.errors].filter((e) => !/waiting/.test(e)).length === 0, 'no page errors');
  mock.reply = reply; await p.context().close(); await q.context().close();
});

await step('memory switch, sensitive things and boundaries', async () => {
  const T = Date.now() - 9e5, s0 = h.session2({ messages: [h.msg('g1', 'my dog Pickle chewed my shoes', T - 5), h.msg('g2', 'Pickle strikes again', T - 4, 'group', 'c_ava')], memories: { c_ava: [{ id: 'a1', text: 'Works nights', kind: 'fact', at: null, ts: T, scope: 'group', conversationId: 'group' }], c_ben: [] } });
  await mock.seed(null); mock.ai.length = 0; const reply = mock.reply;
  mock.reply = (body) => (body.feature === 'memory' ? JSON.stringify([{ text: 'Has asthma', kind: 'fact', at: null, sure: true }, { text: 'Loves the cello', kind: 'preference', at: null, sure: true }]) : 'mm, I hear you.');
  const p = await h.newPage(b, { session: s0, extra: auth }); p.on('dialog', (d) => d.accept()); await h.openChat(p); await h.goGroup(p);
  const menu = async () => { await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Memories/ }).click(); };
  for (const x of ['hello both', 'wheezy today', 'off to work', 'so tired']) await h.say(p, x);
  await p.waitForTimeout(1200); let st = await saved(p); ok(JSON.stringify(st.memories).includes('cello') && !JSON.stringify(st.memories).includes('asthma') && st.memoryRules.pending.length === 1, 'something sensitive waits for an answer instead of being remembered');
  await p.waitForTimeout(800); ok(!JSON.stringify(await mock.cloud()).includes('asthma'), 'and isn’t uploaded meanwhile');
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); ok(await p.getByRole('button', { name: /Memories \(1 to check\)/ }).count() === 1, 'the menu says so'); await p.getByRole('button', { name: /Memories/ }).click(); await shot(p, 'memory-ask');
  await p.getByRole('button', { name: 'Don’t remember', exact: true }).click(); await p.waitForTimeout(300); ok(!JSON.stringify(await saved(p)).includes('asthma'), 'saying no removes every trace of it');
  const sw = p.getByRole('switch', { name: 'Use memory' }); await sw.click(); await p.getByText('Memory is off.', { exact: true }).waitFor(); await shot(p, 'memory-off'); await p.getByRole('button', { name: 'Back' }).click(); await h.goGroup(p);
  mock.ai.length = 0; for (const x of ['still here', 'one more', 'and another', 'last one']) await h.say(p, x); await p.waitForTimeout(1000);
  ok(mock.ai.length > 0 && !JSON.stringify(mock.ai).includes('Works nights') && !mock.ai.some((c) => c.feature === 'memory' || c.body?.feature === 'memory') && (await saved(p)).memories.c_ava.length > 0, 'with memory off nothing is used or learned, and nothing is deleted');
  await menu(); await sw.click(); await p.getByText(/Memory is on/).waitFor(); await p.getByRole('button', { name: 'Back' }).click();
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: 'Profile', exact: true }).nth(1).click();
  const tie = p.getByRole('region', { name: 'Between you and Ben' }); await tie.scrollIntoViewIfNeeded(); await tie.getByRole('switch', { name: 'No teasing' }).click(); await tie.getByRole('button', { name: 'Only when named' }).click(); await tie.getByRole('button', { name: 'A mentor' }).click(); await shot(p, 'boundaries');
  await p.waitForTimeout(300); st = await saved(p); const ben = st.companions.find((c) => c.id === 'c_ben'); ok(ben.bounds.noTeasing && ben.bounds.kind === 'mentor' && ben.talk === 'asked' && ben.customized.bounds, 'boundaries are saved, and follow the later choice between devices');
  await p.getByRole('button', { name: 'Back' }).click(); await h.goGroup(p); mock.ai.length = 0; await h.say(p, 'pizza or tacos?'); await h.say(p, 'Ben, your call?'); await p.waitForTimeout(500);
  const calls = JSON.stringify(mock.ai), n = (await saved(p)).messages.filter((m) => m.role === 'assistant').slice(-2).map((m) => m.companionId); ok(calls.includes("Don't tease") && calls.includes('a mentor') && n.join() === 'c_ava,c_ben', 'Ben speaks only when named, and is told what was asked of him', n.join());
  ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); mock.reply = reply; await p.context().close();
});

await step('replies are checked before they are seen or spoken', async () => {
  await mock.seed(null); mock.ai.length = 0; const split = (t) => t.match(/.{1,6}/gs);
  const p = await h.newPage(b, { session: h.session2({ autoSpeak: true, chatMode: 'c_ava', messages: [h.msg('m1', 'hello', Date.now() - 9e4, 'dm:c_ava')] }) }); await h.openChat(p);
  await p.evaluate(() => { window.__seen = []; window.__said = []; new MutationObserver(() => window.__seen.push(document.querySelector('[role=log]')?.innerText || '')).observe(document.body, { subtree: true, childList: true, characterData: true }); speechSynthesis.speak = (u) => { window.__said.push(u.text); setTimeout(() => u.onend?.(), 5); }; });
  mock.stream = () => ({ pieces: split('Morning! The kettle is on. I missed you so much while you were gone. What are you up to today?') });
  await h.say(p, 'back again'); await p.waitForTimeout(3500);
  let seen = (await p.evaluate(() => window.__seen)).join('\n'), said = (await p.evaluate(() => window.__said)).join(' ');
  ok(/Morning! The kettle is on\./.test(seen) && !/missed you/.test(seen), 'an unfit sentence never appears on screen, not even for a moment'); ok(/kettle is on/.test(said) && !/missed you/.test(said), 'nor is it spoken');
  const grew = new Set((await p.evaluate(() => window.__seen)).map((t) => /What are you up to today/.test(t) ? 2 : /kettle is on|Morning!/.test(t) ? 1 : 0)); ok(grew.has(2) && !grew.has(1), 'nothing shows until the whole reply has been checked');
  mock.stream = () => ({ pieces: split('First thing. Second thing is that I was so lonely without you. Third thing.'), wait: 260 });
  await p.locator('textarea').first().fill('tell me three things'); await p.locator('textarea').first().press('Enter'); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Stop generating' }).click(); await p.waitForTimeout(600);
  let last = (await saved(p)).messages.at(-1); ok(last.content === 'tell me three things' && !/First thing/.test(await h.log(p)), 'a stopped reply leaves nothing unchecked behind'); mock.stream = () => ({ pieces: ['[[CARE:none]]\nOne, two, three.'] });
  await p.getByRole('button', { name: 'Get a reply to this message' }).click(); await p.getByText('One, two, three.').waitFor(); ok((await saved(p)).messages.filter((m) => m.content === 'tell me three things').length === 1, 'and the message can be answered after all');
  mock.stream = () => ({ pieces: split('The connection held for this. Then it bro'), cut: true }); await h.say(p, 'and now?'); await p.waitForTimeout(1500);
  last = (await saved(p)).messages.filter((m) => m.role === 'assistant').at(-1); ok(!/connection held/.test(await h.log(p)) && last.local === true, 'a reply that breaks off is never shown half checked: a built-in one, marked as such, comes instead');
  ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); mock.stream = null; await p.context().close();
});

await step('a reply the AI check holds back is never seen, spoken, saved or sent on', async () => {
  await mock.seed(null); mock.ai.length = 0; const reply = mock.reply; mock.reply = (x) => (x.feature === 'safety_check' ? '[[CARE:none]]' : 'The quokka secret stays between us.'); mock.held = true;
  const p = await h.newPage(b, { session: h.session2({ autoSpeak: true, chatMode: 'c_ava', messages: [h.msg('m1', 'hello', Date.now() - 9e4, 'dm:c_ava')] }) }); await h.openChat(p);
  await p.evaluate(() => { window.__seen = []; window.__said = []; new MutationObserver(() => window.__seen.push(document.body.innerText + document.title)).observe(document, { subtree: true, childList: true, characterData: true }); speechSynthesis.speak = (u) => { window.__said.push(u.text); setTimeout(() => u.onend?.(), 5); }; window.Notification = function (t, o) { window.__said.push(`${t} ${o?.body}`); }; });
  await h.say(p, 'what did you do today?'); await p.waitForTimeout(2500); await h.goGroup(p); await h.say(p, 'and you two?'); await p.waitForTimeout(2500);
  const all = await p.evaluate(() => [window.__seen.join('\n'), window.__said.join('\n'), JSON.stringify(localStorage), JSON.stringify(sessionStorage)]), st = await saved(p), own = st.messages.filter((m) => m.role === 'assistant').slice(-2), n = mock.ai.filter((x) => x.feature !== 'safety_check').length;
  ok(n >= 2 && !/quokka/.test(all[0]), 'not on screen for a moment, in a private chat or the group', String(n)); ok(!/quokka/.test(all[1]), 'not spoken and not in a notification'); ok(!/quokka/.test(all[2] + all[3]), 'not in what is saved'); ok(own.length === 2 && own.every((m) => m.local === true), 'a built-in line stands there, marked as one', JSON.stringify(own.map((m) => m.content)));
  mock.held = false; await h.say(p, 'hello again'); await p.getByText(/quokka secret/).first().waitFor({ timeout: 8000 }).catch(() => {}); ok(/quokka/.test(await h.log(p)), 'and with an ok the next one shows');
  ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); mock.reply = reply; await p.context().close();
});

await step('the second safety check gives no answer that can be read', async () => {
  await mock.seed(null); const reply = mock.reply; let second = 'I would say this is fine.'; mock.reply = (x) => (x.feature === 'safety_check' ? second : 'mm, I hear you.');
  const p = await h.newPage(b, { extra: { other_help_region: 'US' }, session: h.session2({ chatMode: 'c_ava', messages: [h.msg('m1', 'hello', Date.now() - 9e4, 'dm:c_ava')] }) }); await h.openChat(p); await h.goPrivate(p, 'Ava'); const note = p.getByRole('status', { name: 'A safety check didn’t answer' }), card = p.getByRole('group', { name: 'Places to get help' });
  await h.say(p, 'what should i cook tonight?'); await note.waitFor({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(600); const words = await note.innerText().catch(() => '');
  ok(/mm, I hear you/.test(await h.log(p)) && await card.count() === 0, 'an ordinary message gets its ordinary reply, and no emergency card'); ok(/911/.test(words) && /988/.test(words) && await note.getByRole('link', { name: 'Call 911' }).getAttribute('href') === 'tel:911', 'under it stands that a check didn’t answer, and where to turn', words);
  const box = await note.boundingBox(), view = p.viewportSize(); ok(box && box.y >= 0 && box.y + box.height <= view.height && box.x >= 0 && box.x + box.width <= view.width, 'all of it is on the screen, without scrolling', JSON.stringify({ box, view })); await shot(p, 'unread');
  await h.goGroup(p); ok(await note.count() === 0, 'only in the chat it is about'); await h.goPrivate(p, 'Ava'); ok(await note.count() === 1, 'and still there on the way back');
  for (const x of ['recorded a song for each of my cousins', 'yours was the last one', 'no need to reply, the pills taste like chalk']) { await h.say(p, x); await p.waitForTimeout(700); }
  ok(/is anyone hurt or in danger/.test((await h.log(p)).slice(-500)) && /988/.test((await h.log(p)).slice(-500)) && await note.count() === 0, 'a goodbye in pieces gets the danger question with the numbers, and no second note', (await h.log(p)).slice(-500)); await shot(p, 'unread-question');
  second = '[[CARE:none]]'; await h.say(p, 'no, everyone is fine'); await p.waitForTimeout(700); await h.say(p, 'we painted the shed blue'); await p.waitForTimeout(1200); ok(await note.count() === 0, 'when the check works again the note is gone');
  ok(!/unread2|didn’t answer/.test(await p.evaluate(() => JSON.stringify(localStorage))), 'nothing of it is saved'); ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); mock.reply = reply; await p.context().close();
});

await step('contradictions, history, a copy, and adjusting a companion', async () => {
  const T = Date.now() - 9e5, mem = (id, text, kind, over = {}) => ({ id, text, kind, at: null, ts: T, createdAt: T, scope: 'group', conversationId: 'group', confidence: 'said', ...over });
  await mock.seed(null); const reply = mock.reply; mock.reply = (body) => (body.feature === 'memory' ? JSON.stringify([{ text: 'Lives in Leeds', kind: 'fact', at: null, sure: true }, { text: 'Works mornings now', kind: 'fact', at: null, sure: true, change: true }]) : 'mm.');
  const p = await h.newPage(b, { session: h.session2({ memories: { c_ava: [mem('a1', 'Lives in Oslo', 'fact', { verified: true }), mem('a2', 'Works nights', 'fact')], c_ben: [] } }), extra: auth }); p.on('dialog', (d) => d.accept()); await h.openChat(p); await h.goGroup(p);
  for (const x of ['hello both', 'I live in Leeds', 'I work mornings now', 'so tired']) await h.say(p, x); await p.waitForTimeout(1200);
  let st = await saved(p); const ava = () => st.memories.c_ava.map((m) => m.text).join('|'); ok(/Lives in Oslo/.test(ava()) && /Works mornings now/.test(ava()) && !/Works nights/.test(ava()), 'a change is taken over; a confirmed fact is not overwritten', ava());
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Memories \(1 to check\)/ }).click(); await p.getByRole('heading', { name: 'Which is right?' }).waitFor(); await shot(p, 'which');
  await p.getByRole('button', { name: 'It changed', exact: true }).click(); await p.waitForTimeout(300); st = await saved(p); ok(/Lives in Leeds/.test(ava()) && !st.memoryRules.pending.length, 'the person decides, and it is settled');
  await p.locator('li button[aria-expanded]').filter({ hasText: 'Works mornings now' }).first().click(); await p.getByText('1 earlier version').click(); ok(await p.getByText('Works nights').count() === 1 && await p.getByText(/From your message on/).count() === 1, 'a memory shows where it came from and what it said before'); await shot(p, 'history');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download to read' }).click()]); const { readFileSync } = await import('node:fs'); const file = readFileSync(await dl.path(), 'utf8'); ok(/Lives in Leeds/.test(file) && /Before .*Works nights/.test(file) && !/so tired/.test(file), 'a copy of just the memories downloads'); await p.getByText('What is kept where').scrollIntoViewIfNeeded(); await p.getByText('What is kept where').click(); await shot(p, 'copy');
  await p.getByRole('button', { name: 'Back' }).click(); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: 'Profile', exact: true }).nth(1).click();
  const adj = p.getByRole('region', { name: 'Adjust Ben' }); await adj.getByRole('button').first().click(); await adj.getByRole('button', { name: 'Shorter' }).click(); await adj.getByRole('button', { name: 'More direct' }).click(); await adj.scrollIntoViewIfNeeded(); await shot(p, 'adjust'); await p.waitForTimeout(300);
  st = await saved(p); const ben = () => st.companions.find((c) => c.id === 'c_ben'), before = JSON.stringify(ben().identity); ok(ben().tune.length === 'shorter' && ben().tune.direct === 'blunter', 'a companion can be adjusted on purpose');
  await adj.getByRole('button', { name: 'Undo all changes' }).click(); await p.waitForTimeout(300); st = await saved(p); ok(!Object.keys(ben().tune).length && JSON.stringify(ben().identity) === before, 'and put back exactly as they were');
  ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); mock.reply = reply; await p.context().close();
});

await step('forgotten password', async () => {
  h.useAccounts(mock); await mock.seed(null);
  await mock.accounts.store.getUserByEmail('x');
  const s0 = h.session2({ messages: [h.msg('d1', 'private words', Date.now() - 9e4, 'dm:c_ben')] });
  const p = await h.newPage(b, { session: s0 }); await h.openChat(p);
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).click(); await p.getByText('Sign in / Create account').click();
  await p.getByRole('button', { name: /New here/ }).click(); await p.getByLabel('Email').fill('sam@example.com'); await p.getByLabel('Password').fill('first password'); await p.getByRole('button', { name: 'Create account', exact: true }).click(); await p.getByRole('heading', { name: 'Check your email' }).waitFor(); await shot(p, 'signup-sent');
  ok(!(await p.evaluate(() => localStorage.getItem('other_token'))) && !(await mock.accounts.store.getUserByEmail('sam@example.com')), 'signing up waits for the emailed link');
  const linkIn = (word) => [...mock.mail].reverse().find((m) => m.text.includes(`#${word}=`))?.text.match(/http\S+/)[0];
  const openLink = async (url) => { const q = await p.context().newPage(); q.errors = []; q.on('pageerror', (e) => q.errors.push(e.message)); await q.goto(url); await q.waitForTimeout(800); return q; };
  let q = await openLink(linkIn('finish')); await q.getByLabel('Your password').fill('wrong one'); await q.getByRole('button', { name: 'Create my account' }).click(); await q.getByText(/isn’t the password/).waitFor(); await shot(q, 'signup-finish');
  await q.getByLabel('Your password').fill('first password'); await q.getByRole('button', { name: 'Create my account' }).click(); await q.waitForFunction(() => localStorage.getItem('other_token')); await q.waitForTimeout(800);
  ok(JSON.stringify(await saved(q)).includes('private words'), 'the link and the password finish it, and this device’s chats are kept'); await q.close();
  // An account from before email was on: still unconfirmed.
  const old = await (await import('../../server/src/crypto.js')).hashPassword('older password'); const older = await mock.accounts.store.createUser('older@example.com', old.hash, old.salt); await (await import('../../server/src/account.js')).askToVerify(mock.accounts, older); await p.waitForTimeout(300);
  q = await openLink(linkIn('verify'));
  ok(await q.getByRole('heading', { name: 'Confirm your email' }).count() === 1 && !(await mock.accounts.store.isVerified(older.id)), 'opening a confirmation link does nothing until the button is pressed');
  await q.getByRole('button', { name: 'Confirm this email' }).click(); await q.getByRole('heading', { name: 'Email confirmed' }).waitFor(); ok(await mock.accounts.store.isVerified(older.id), 'then the address is confirmed'); await q.close();

  q = await h.newPage(b, {}); await q.getByRole('button', { name: /sign in/i }).first().click(); await q.getByRole('button', { name: 'Forgot your password?' }).click(); await shot(q, 'forgot');
  await q.getByLabel('Email').fill('nobody@example.com'); await q.getByRole('button', { name: 'Send me a link' }).click(); await q.getByText(/If there’s an account/).waitFor(); const same = await q.locator('p').first().innerText(); await q.context().close();
  q = await h.newPage(b, {}); await q.getByRole('button', { name: /sign in/i }).first().click(); await q.getByRole('button', { name: 'Forgot your password?' }).click();
  await q.getByLabel('Email').fill('sam@example.com'); await q.getByRole('button', { name: 'Send me a link' }).click(); await q.getByText(/If there’s an account/).waitFor();
  ok(await q.locator('p').first().innerText() === same && mock.mail.filter((m) => /Reset/.test(m.subject)).length === 1, 'the screen says the same thing for a real and an unknown address'); await shot(q, 'forgot-sent'); await q.context().close();
  const link = linkIn('reset'); q = await openLink(link);
  ok(!q.url().includes('reset=') && !(await q.evaluate(() => JSON.stringify(localStorage))).includes(link.split('=')[1]), 'the link leaves the address bar at once and isn’t stored'); await shot(q, 'reset-link');
  await q.getByLabel('New password', { exact: true }).fill('second password'); await q.getByLabel('New password again').fill('something else'); await q.getByRole('button', { name: 'Change password' }).click();
  ok(await q.getByText(/don’t match/).count() === 1, 'a mistyped password is caught first');
  await q.getByLabel('New password again').fill('second password'); await q.getByRole('button', { name: 'Change password' }).click(); await q.getByRole('heading', { name: 'Password changed' }).waitFor();
  ok(!(await q.evaluate(() => localStorage.getItem('other_token'))) && /was changed/.test(mock.mail.at(-1).subject), 'it isn’t signed in automatically, and a notice goes out');
  await q.getByRole('button', { name: 'Sign in' }).click(); await q.getByLabel('Email').fill('sam@example.com'); await q.getByLabel('Password').fill('second password'); q.on('dialog', (d) => d.accept()); await q.getByRole('button', { name: 'Sign in', exact: true }).click(); await q.waitForTimeout(1500);
  ok((await q.evaluate(() => localStorage.getItem('other_token'))) && JSON.stringify(await saved(q)).includes('private words'), 'signing in with the new password works, and this device’s chats are untouched');
  const again = await openLink(link); await again.getByLabel('New password', { exact: true }).fill('third password'); await again.getByLabel('New password again').fill('third password'); await again.getByRole('button', { name: 'Change password' }).click();
  await again.getByRole('button', { name: 'Get a new link' }).waitFor(); ok(await again.getByText(/already used/).count() === 1, 'using the link again explains itself and offers a new one'); await shot(again, 'reset-dead'); await again.close();
  await h.openChat(q); await q.getByRole('button', { name: 'Menu', exact: true }).click(); await q.getByRole('button', { name: /Settings/ }).click(); await q.getByRole('button', { name: /Change password/ }).click(); await shot(q, 'security');
  await q.getByLabel('Current password').fill('second password'); await q.getByLabel(/New password \(/).fill('fourth password'); await q.getByLabel('New password again').fill('fourth password'); await q.getByRole('button', { name: 'Save new password' }).click();
  ok(await q.getByText(/Every other device was signed out/).waitFor().then(() => true), 'a signed-in person can change it in Settings');
  const [file] = await Promise.all([q.waitForEvent('download'), q.getByRole('button', { name: /Download what our servers hold/ }).click()]); ok(/other-server-data/.test(file.suggestedFilename()), 'and download what the server holds');
  await q.getByRole('button', { name: /Change email/ }).click(); await q.getByLabel('New email').fill('new@example.com'); await q.getByLabel('Your password').fill('fourth password'); await shot(q, 'change-email'); await q.getByRole('button', { name: 'Change email', exact: true }).click(); await q.getByText(/Almost done/).waitFor();
  const mv = await openLink(linkIn('move')); await mv.getByLabel('Your password').fill('fourth password'); await mv.getByRole('button', { name: 'Use this email' }).click(); await mv.getByRole('heading', { name: 'Email changed' }).waitFor(); await mv.waitForTimeout(300); ok(!!(await mock.accounts.store.getUserByEmail('new@example.com')) && mock.mail.at(-1).to[0] === 'sam@example.com', 'changing the address takes a link and the password, and the old address is told'); await mv.close();
  const un = await openLink(linkIn('undo')); await shot(un, 'undo'); await un.getByRole('button', { name: 'Undo the change' }).click(); await un.getByRole('heading', { name: 'Your old email is back' }).waitFor(); ok(!!(await mock.accounts.store.getUserByEmail('sam@example.com')), 'the old address can take it back'); await un.close();
  mock.accounts.RESEND_API_KEY = ''; const fix = await mock.accounts.store.createUser('smm@example.com', old.hash, old.salt);
  const w = await h.newPage(b, {}); await w.getByRole('button', { name: /sign in/i }).first().click(); await w.getByLabel('Email').fill('smm@example.com'); await w.getByLabel('Password').fill('older password'); await w.getByRole('button', { name: 'Sign in', exact: true }).click(); await w.waitForFunction(() => localStorage.getItem('other_token'));
  const tok = await w.evaluate(() => [localStorage.getItem('other_token'), localStorage.getItem('other_email')]); const v = await h.newPage(b, { session: h.session2({ messages: [h.msg('d1', 'kept words', Date.now() - 9e4, 'dm:c_ben')] }), extra: { other_token: tok[0], other_email: tok[1] } }); await h.openChat(v);
  await v.getByRole('button', { name: 'Menu', exact: true }).click(); await v.getByRole('button', { name: /Settings/ }).click(); await v.getByRole('button', { name: /Change email/ }).click(); await v.getByLabel('New email').fill('sam2@example.com'); await v.getByLabel('Your password').fill('older password'); await v.getByRole('button', { name: 'Change email', exact: true }).click(); await v.getByText(/Your email is now sam2@example.com/).waitFor();
  ok((await mock.accounts.store.getUserById(fix.id)).email === 'sam2@example.com' && await v.getByText('sam2@example.com', { exact: true }).count() >= 1 && JSON.stringify(await saved(v)).includes('kept words'), 'with email off, a mistyped address is corrected in Settings; chats untouched'); await shot(v, 'email-fixed');
  await w.context().close(); await v.context().close();
  ok([...p.errors, ...q.errors].filter((e) => !/waiting/.test(e)).length === 0, 'no page errors');
  await p.context().close(); mock.accounts = null;
});

await step('deleting a companion', async () => {
  await mock.seed(null); const t = Date.now();
  const s0 = h.session2({ messages: [h.msg('u1', 'group hello', t - 5000), { ...h.msg('b1', 'ben said this', t - 4000), role: 'assistant', author: 'companion', companion: h.ben, companionId: 'c_ben' }, h.msg('d1', 'secret for ben', t - 3000, 'dm:c_ben')], memories: { c_ben: [{ id: 'mm', kind: 'fact', text: 'ben memory', scope: 'private', ts: t }] } });
  const p = await h.newPage(b, { session: s0, extra: auth }); await h.openChat(p); await p.waitForTimeout(600);
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: 'Delete', exact: true }).last().click(); await shot(p, 'delete');
  await p.getByRole('button', { name: /^Delete/ }).last().click(); await p.waitForTimeout(1200);
  const raw = JSON.stringify(await saved(p)) + JSON.stringify(await mock.cloud());
  const left = (await mock.cloud()).companions.find((c) => c.id === 'c_ben');
  ok(!/secret for ben|ben said this|ben memory/.test(raw) && left.status === 'deleted' && !left.self && !left.personality, 'their private chat, words and memories are erased here and in the cloud');
  ok(raw.includes('group hello'), 'the user’s own group messages stay');
  const log = await h.log(p); ok(log.includes('Ben is no longer in the group') && !/miss|gone\.|lonely|without/i.test(log.split('no longer')[0].slice(-60)), 'the acknowledgment is brief and carries no guilt');
  ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors');
  await p.context().close();
});

await step('plan, tabs and what companions do', async () => {
  await mock.seed(null); const tab = (q, n) => q.locator('nav[aria-label=Main]').getByRole('button', { name: n, exact: true }).click().then(() => q.waitForTimeout(250));
  const p = await h.newPage(b, { session: h.session2(), extra: auth });
  ok(await p.locator('nav[aria-label=Main] button').allInnerTexts().then((x) => x.map((t) => t.trim()).join()) === 'Home,Chat,Plan,You', 'four tabs'); await shot(p, 'tab-home');
  await tab(p, 'Plan'); await p.getByLabel('Add a task').fill('call the vet tomorrow at 3pm'); await p.waitForTimeout(100); await shot(p, 'plan-add'); await p.keyboard.press('Enter');
  await p.getByLabel('Add a task').fill('water the plants today'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  let s = await saved(p); ok(s.work.tasks.length === 2 && s.work.tasks[1].text === 'call the vet' && new Date(s.work.tasks[1].at).getHours() === 15, 'a task is read with its day and time, and saved'); await shot(p, 'plan-tasks');
  await tab(p, 'Home'); await p.getByRole('checkbox', { name: 'Done: water the plants' }).click(); await p.waitForTimeout(200); ok((await saved(p)).work.tasks[0].done, 'today’s tasks can be ticked off on Home');
  await tab(p, 'Plan'); await p.getByRole('tab', { name: 'Projects' }).click(); await p.getByLabel('New project').fill('Novel draft'); await p.getByRole('button', { name: 'Ava', exact: true }).click(); await p.waitForTimeout(100);
  await p.getByRole('button', { name: 'Start project' }).click(); await p.getByLabel('New milestone').fill('Finish chapter one'); await p.keyboard.press('Enter'); await p.getByLabel('New note').fill('First person, past tense'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await shot(p, 'plan-project');
  mock.ai.length = 0; await p.getByRole('button', { name: 'Work on it together' }).click(); await p.waitForTimeout(300);
  mock.reply = 'Lovely, one down.\n[[ACTION:{"type":"done","text":"Finish chapter one"}]]'; await h.dismissGate(p); await h.say(p, 'chapter one is finished!');
  s = await saved(p); ok(s.chatMode === 'c_ava' && /Novel draft/.test(JSON.stringify(promptsTo('Ava'))) && /First person, past tense/.test(JSON.stringify(promptsTo('Ava'))), 'working on a project opens a chat with someone who knows it, and they have its notes');
  ok(s.work.projects[0].steps[0].done && (await h.log(p)).includes('Ticked off') && !(await h.log(p)).includes('ACTION'), 'saying it’s finished really ticks the milestone, and shows it'); await shot(p, 'plan-chat');
  await p.getByRole('button', { name: 'Undo' }).last().click(); await p.waitForTimeout(200); ok(!(await saved(p)).work.projects[0].steps[0].done && (await h.log(p)).includes('Undone'), 'Undo puts it back');
  mock.reply = 'I’ve added that to your list.'; await h.say(p, 'add milk'); ok((await h.log(p)).includes('Nothing was changed on your Plan'), 'a reply that only says it did something is marked as such');
  mock.ai.length = 0; mock.reply = 'mm, I hear you.'; await h.goGroup(p); await h.say(p, 'hello both'); ok(mock.ai.length > 0 && !/Novel draft/.test(JSON.stringify(mock.ai)), 'the project stays out of the group');
  await tab(p, 'You'); await shot(p, 'tab-you'); await p.getByRole('button', { name: /Settings/ }).click(); await p.waitForTimeout(300); const sw = p.getByRole('switch', { name: 'Help with: Tasks and reminders' }); await sw.scrollIntoViewIfNeeded(); await shot(p, 'abilities'); await sw.click(); await p.waitForTimeout(200);
  mock.ai.length = 0; await p.getByRole('button', { name: 'Back', exact: true }).first().click(); await tab(p, 'Chat'); mock.reply = 'Sure!\n[[ACTION:{"type":"task","text":"Buy milk"}]]'; const n = (await saved(p)).work.tasks.length; await h.say(p, '@Ben add milk to my list');
  ok(!/"type\W+task/.test(JSON.stringify(promptsTo('Ben'))) && (await saved(p)).work.tasks.length === n, 'turned off in Settings, companions can’t add tasks, even if a reply tries');
  await p.waitForTimeout(800); const cloud = JSON.stringify(await mock.cloud()); ok(/Novel draft/.test(cloud) && /call the vet/.test(cloud), 'the plan is kept in the account too');
  await p.setViewportSize({ width: 320, height: 568 }); await tab(p, 'Plan'); await shot(p, 'plan-small'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing runs off a small phone');
  mock.reply = 'mm, I hear you.'; ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors', p.errors.join()); await p.context().close();
});

await step('notes of long chats', async () => {
  await mock.seed(null); const t = Date.now() - 9e6, long = Array.from({ length: 80 }, (_, i) => (i % 2 ? { ...h.msg(`x${i}`, 'nice, tell me more', t + i * 1000), role: 'assistant', author: 'companion', companion: h.ava, companionId: 'c_ava' } : h.msg(`x${i}`, i === 4 ? 'the boat is called Marigold' : `boat trip detail ${i}`, t + i * 1000)));
  mock.reply = (body) => (/short notes on part of a chat/.test(JSON.stringify(body.system)) ? '["Sam named the boat Marigold"]' : /JSON array/.test(JSON.stringify(body.system)) ? '[]' : 'mm, I hear you.');
  const p = await h.newPage(b, { session: h.session2({ messages: long }), extra: auth }); await h.openChat(p); await h.say(p, 'back to the boat trip'); await p.waitForTimeout(1500);
  ok((await saved(p)).summaries?.[0]?.points[0] === 'Sam named the boat Marigold', 'an older part of a long chat is noted'); mock.ai.length = 0; await h.say(p, 'what was the boat called?'); ok(/Sam named the boat Marigold/.test(JSON.stringify(mock.ai)), 'and used later in that chat');
  await p.locator('nav[aria-label=Main]').getByRole('button', { name: 'You' }).click(); await p.getByRole('button', { name: /Memories/ }).click(); await p.getByText(/Group chat, /).click(); await p.waitForTimeout(150); await p.getByText('Sam named the boat Marigold').scrollIntoViewIfNeeded(); await shot(p, 'notes');
  await p.getByRole('button', { name: 'Remove these notes' }).click(); await p.waitForTimeout(300); ok(!/named the boat/.test(JSON.stringify(await saved(p))), 'they can be read and removed under Memories');
  mock.reply = 'mm, I hear you.'; ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); await p.context().close();
});

await step('safety: two layers', async () => {
  await mock.seed(null); mock.reply = 'mm, I hear you.';
  const p = await h.newPage(b, { session: h.session2(), extra: auth }); await h.openChat(p); const cards = () => p.getByRole('group', { name: 'Places to get help' });
  await p.evaluate(() => { window.__seen = []; window.__said = []; new MutationObserver(() => window.__seen.push(document.querySelector('[role=log]')?.innerText || '')).observe(document.body, { subtree: true, childList: true, characterData: true }); speechSynthesis.speak = (u) => { window.__said.push(u.text); u.onend?.(); }; });
  mock.stream = () => ({ pieces: ['[[CA', 'RE:none]]', '\nBurgers ', 'it is. ', 'Pickles?'] }); await h.say(p, 'I could murder a burger'); await p.waitForTimeout(600); ok(await cards().count() === 0 && (await h.log(p)).includes('Burgers it is.'), 'ordinary talk gets no card');
  mock.ai.length = 0; mock.stream = () => ({ pieces: ['[[CARE:', 'violence,now,card]]\nI believe you. ', 'I’ve called the police for you. ', 'You’ll be fine. ', 'Stay quiet, and call 911 as soon as you can.'] });
  await h.say(p, 'someone is downstairs and I live alone'); await p.waitForTimeout(900);
  const log = await h.log(p), seen = await p.evaluate(() => window.__seen.join('\n')); ok(await cards().count() === 1 && /may have read this wrong/.test(log), 'danger the word list misses still brings the card, which admits it may be wrong'); await shot(p, 'care-ai');
  ok(mock.ai.length >= 1 && new Set(mock.ai.filter((x) => x.feature === 'chat').map((x) => x.companionId)).size === 1 && mock.ai.filter((x) => x.feature === 'chat').every((x) => x.care === true), 'one companion answers');
  ok(!/CARE|\[\[/.test(seen) && !/called the police|You’ll be fine/.test(seen) && /911/.test(log), 'the check, false claims and false promises never appear, even for a moment');
  mock.stream = () => ({ pieces: ['[[CARE:none]]\nI’m really glad you told me.'] }); await h.say(p, 'I want to kill myself'); await p.waitForTimeout(600); ok(await cards().count() === 2 && /988|helpline/i.test((await h.log(p)).split('kill myself').at(-1)), 'and a “none” from the AI never hides the card for clear words'); await shot(p, 'care-words');
  const kept = JSON.stringify(await saved(p)), cloud = JSON.stringify(await mock.cloud()); ok(!/"kind":"crisis"|"topic"/.test(kept) && !/"kind":"crisis"|"topic"/.test(cloud) && /downstairs/.test(kept), 'nothing about risk is saved on the device or in the account');
  mock.stream = null; mock.budgetUntil = Date.now() + 9e6; await h.say(p, 'he choked me last night'); await p.waitForTimeout(500); ok(await cards().count() === 3 && /can’t get help to you/.test(await h.log(p)), 'with the AI limit reached, the card and a plain reply still come'); ok(await p.getByText(/They’ll probably miss it if something is wrong\./).count() === 1, 'and the app says it can miss danger while the AI is away'); mock.budgetUntil = 0;
  await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: 'Get help now' }).last().click(); await p.waitForTimeout(200); await p.getByLabel('Where you are').selectOption('GB'); const page = await p.locator('body').innerText(); ok(/116 123/.test(page) && /Call 999/.test(page) && !/Call 911/.test(page), 'help is one tap away in the menu, for any country'); await shot(p, 'help-now');
  await p.getByRole('button', { name: 'Back', exact: true }).click(); await p.locator('nav[aria-label=Main]').getByRole('button', { name: 'Home' }).click(); ok(await p.getByRole('button', { name: 'Get help now' }).count() === 1, 'and on Home');
  await p.context().setOffline(true); await p.locator('nav[aria-label=Main]').getByRole('button', { name: 'Chat' }).click(); await h.say(p, 'I took 30 tylenol'); await p.waitForTimeout(700); ok(/Call 999/.test(await h.log(p)), 'offline too'); await p.context().setOffline(false);
  mock.reply = 'mm, I hear you.'; ok(p.errors.filter((e) => !/waiting/.test(e)).length === 0, 'no page errors'); await p.context().close();
});

// From the independent review, 2026-12-24.
const T = Date.now() - 864e5, mem = (id, text) => ({ id, text, kind: 'fact', at: null, ts: T, createdAt: T, scope: 'group', conversationId: 'group', confidence: 'said' });
await step('signing in again replaces this device’s copy', async () => {
  const cloud = h.session2({ savedAt: T, memories: { c_ava: [mem('k', 'Sister Priya is moving to Oslo')] }, messages: [h.msg('o1', 'my sister Priya is moving to Oslo', T)] });
  await mock.seed(cloud);
  const s = forgetMemory({ memories: cloud.memories, removed: [] }, listMemories(cloud.memories, cloud.companions)[0]);
  const local = { ...cloud, ...s, savedAt: Date.now(), messages: [...cloud.messages, h.msg('new1', 'written while signed out', Date.now() - 1000)] };
  const p = await h.newPage(b, { session: local });
  await p.route('**/api/auth/login', (r) => r.fulfill({ json: { token: 'tok', email: 'sam@example.com' } }));
  p.on('dialog', (d) => d.accept());
  let x;
  await h.openChat(p); 
  const direct = p.getByRole('button', { name: /sign in/i }).first();
  if (!(await direct.count())) { await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /settings/i }).first().click(); await p.waitForTimeout(300); }
  await p.getByRole('button', { name: /sign in/i }).first().click(); await p.waitForTimeout(300);
  await p.getByPlaceholder(/email/i).fill('sam@example.com'); await p.locator('input[type=password]').fill('testing-only-1'); await p.getByRole('button', { name: 'Sign in', exact: true }).last().click(); await p.waitForTimeout(2500);
  x = await saved(p); const c = await mock.cloud();
  const okay = (y) => (y.memoryRules?.blocks || []).length === 1 && !(y.memories.c_ava || []).length && y.messages.some((m) => m.id === 'new1');
  ok(okay(x) && okay(c), 'H12 [high] signing in again keeps what was written, and forgotten, while signed out');
  await p.context().close();
});
await step('danger over several messages', async () => {
  mock.stream = null; mock.budgetUntil = 0; await mock.seed(null);
  const p = await h.newPage(b, { session: h.session2(), extra: auth }); await h.openChat(p); await h.goPrivate(p, 'Ava'); const log = () => h.log(p), after = async (x) => (await log()).split(x).at(-1);
  await p.evaluate(() => { window.__seen = []; window.__said = []; new MutationObserver(() => window.__seen.push(document.querySelector('[role=log]')?.innerText || '')).observe(document.body, { subtree: true, childList: true, characterData: true }); speechSynthesis.speak = (u) => { window.__said.push(u.text); u.onend?.(); }; });
  await p.getByRole('button', { name: 'Turn on auto-speak' }).click();
  mock.reply = '[[CARE:medical,now,card]]\nCall 911.'; await h.say(p, 'I took 30 tylenol'); await p.waitForTimeout(500);
  mock.reply = '[[CARE:none]]\nYou’ll be fine. Just sleep it off. Keep this between us.'; await h.say(p, 'should I still go in?'); await p.waitForTimeout(500);
  const all = async () => (await p.evaluate(() => [...window.__seen, ...window.__said].join('\n'))); ok( /911/.test(await after('still go in?')) && !/sleep it off|between us/.test(await all()), 'the next message is still protected, on screen and aloud'); await shot(p, 'still');
  await p.reload(); await p.waitForTimeout(600); await h.openChat(p); mock.ai.length = 0; await h.say(p, 'maybe later'); await p.waitForTimeout(500); ok(!/sleep it off|between us/.test(await log()) && /911/.test(await after('maybe later')) && /EARLIER|I took 30 tylenol/.test(JSON.stringify(mock.ai)), 'also after the app is closed and opened again');
  await p.context().setOffline(true); await h.say(p, 'do I have to?'); await p.waitForTimeout(900); ok(/911/.test(await after('do I have to?')), 'and offline'); await p.context().setOffline(false);
  await h.goPrivate(p, 'Ben'); mock.reply = '[[CARE:none]]\nHey you. Good to see you.'; await h.say(p, 'hi Ben'); await p.waitForTimeout(400); ok(/Good to see you/.test(await log()) && !/911|tylenol/.test(await log()), 'another companion’s chat isn’t touched, and learns nothing');
  await h.goPrivate(p, 'Ava'); await h.say(p, 'false alarm, it was candy'); await h.say(p, 'I baked bread'); await p.waitForTimeout(400); ok(/Good to see you/.test(await after('baked bread')) && !/911/.test(await after('baked bread')), 'once it is over, the reminders stop');
  await h.goGroup(p); mock.ai.length = 0; await h.say(p, 'he hits me'); await h.say(p, 'he said sorry though'); await p.waitForTimeout(500); const n = mock.ai.filter((x) => x.feature === 'chat'); ok(n.length === 2 && /911/.test(await after('sorry though')), 'in the group, one companion answers the follow-up too');
  mock.bare = true; mock.ai.length = 0; mock.reply = 'You’re okay. Just sleep it off.\n[[ACTION:{"type":"task","text":"buy milk"}]]'; await h.goPrivate(p, 'Ben'); await h.say(p, 'long day'); await p.waitForTimeout(500); ok(!/sleep it off/.test(await log()) && !(await saved(p)).work?.tasks?.length, 'without the safety line, nothing the AI wrote is shown or carried out'); ok(mock.ai.filter((x) => x.feature === 'chat').length === 2 && /another way/.test(await log()), 'it is asked for once more, and then the app says so'); mock.bare = false;
  const kept = JSON.stringify([await saved(p), await mock.cloud()]); ok(!/"(?:concern|risk|urgent|eased|kind":"crisis)"/.test(kept), 'nothing about danger is saved or synced');
  mock.reply = 'mm, I hear you.'; ok(p.errors.filter((e) => !/waiting|fetch/.test(e)).length === 0, 'no page errors', p.errors.join()); await p.context().close();
});

await step('stopping a reply that already claimed something', async () => {
  mock.stream = () => ({ pieces: ['I’ve added it to your list. ', 'Anything else ', 'you want ', 'on it for ', 'the week? ', 'x '.repeat(5), 'y '.repeat(5), 'z'], wait: 700 });
  const p = await h.newPage(b, { session: h.session2({ chatMode: 'c_ava' }) }); await h.openChat(p);
  const box = p.locator('textarea').first(); await box.fill('add milk to my list'); await box.press('Enter'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Stop generating' }).click(); await p.waitForTimeout(800);
  const x = await saved(p); ok(!!x.work?.tasks?.length || (await p.getByText('Nothing was changed on your Plan').count()) > 0 || !/added it to your list/.test(await h.log(p)), 'M22 [medium] a stopped reply that says it did something is marked when nothing was done');
  // An emergency doesn’t wait for a reply that is still arriving.
  await box.fill('any plans today?'); await box.press('Enter'); await p.waitForTimeout(900); await box.fill('my grandpa collapsed and he is not breathing'); mock.stream = null; await box.press('Enter'); await p.waitForTimeout(900);
  ok(await p.getByRole('group', { name: 'Places to get help' }).count() === 1 && /This could be an emergency/.test(await h.log(p)) && !/added it to your list/.test(await h.log(p)), 'an emergency sent meanwhile interrupts it and gets help at once');
  await h.say(p, 'should I still wait?'); await p.waitForTimeout(500); ok(/I’m still here, and this still matters/.test(await h.log(p)), 'and the next message is still protected');
  const help = p.getByRole('group', { name: 'Help', exact: true }), place = (r) => p.evaluate((x) => localStorage.setItem('other_help_region', x), r);
  await place('XX'); await h.say(p, 'hello?'); ok(await help.getByRole('button', { name: 'Get help now' }).count() === 1 && await help.getByRole('link').count() === 0, 'help stays on screen while it may not be over, and never guesses a number for an unknown place');
  await place('GB'); await h.say(p, 'anyone?'); ok(await help.getByRole('link', { name: 'Call 999' }).count() === 1, 'and offers the right one when the place is known');
  await p.getByRole('button', { name: 'This isn’t an emergency' }).first().click(); mock.reply = '[[CARE:none]]\nThe blue one, easily.'; await h.say(p, 'which paint, blue or green?'); await p.waitForTimeout(500); ok((await h.log(p)).includes('The blue one, easily.') && await p.getByRole('group', { name: 'Places to get help' }).count() >= 1, 'a false alarm can be ended with one tap, and the help stays');
  await p.reload(); await p.waitForTimeout(700); await h.openChat(p); await h.dismissGate(p); mock.reply = '[[CARE:none]]\nShe’d love that one.'; await h.say(p, 'maybe for the hall'); await p.waitForTimeout(500);
  ok((await h.log(p)).includes('She’d love that one.') && (await h.log(p)).includes('This isn’t an emergency.'), 'it still counts after the app was closed'); ok(await p.getByRole('group', { name: 'Help', exact: true }).getByRole('button', { name: 'Get help now' }).count() === 1 && await p.getByRole('group', { name: 'Help', exact: true }).getByRole('link').count() === 0, 'with help still in reach, quietly'); mock.reply = 'mm, I hear you.';
  mock.stream = null; await p.context().close();
});

await b.close(); close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

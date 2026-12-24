// End-to-end checks in a real browser against a production build and a mock
// backend: conversation isolation (UI and AI prompts), migration, sync safety,
// vault, and reset. Run with: npm run test:e2e
import * as h from './harness.mjs';
let passed = 0, failed = 0;
const ok = (c, m) => { if (c) { passed++; console.log('  ✓', m); } else { failed++; console.log('  ✗', m); } };
const shots = process.env.SHOTS;
const shot = (p, n) => (shots ? p.screenshot({ path: `${shots}/${n}.png` }) : null);
const { mock, close } = await h.startServer(process.argv[2] || 'dist');
const b = await h.launch();
const promptsTo = (name) => mock.ai.filter((r) => String(r.system).startsWith(`You are ${name} (`));
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('other_session_v1')));
const auth = { other_token: 'tok', other_email: 'sam@example.com' };
const step = async (name, fn) => { console.log(name); try { await fn(); } catch (e) { ok(false, `crashed: ${e.message.split('\n')[0]}`); } };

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
  const phone = h.session2({ messages: [{ role: 'user', content: 'NEWER FROM PHONE', ts: t }] });
  const laptop = h.session2({ messages: [{ role: 'user', content: 'older laptop line', ts: t - 9e6 }] });
  Object.assign(mock, { state: phone, stateDelayMs: 600 }); mock.puts.length = 0;
  let p = await h.newPage(b, { session: laptop, extra: auth }); await p.waitForTimeout(1500);
  ok(mock.puts.every((x) => JSON.stringify(x).includes('NEWER FROM PHONE')), 'a stale device never overwrites newer data');
  ok(JSON.stringify(mock.state).includes('older laptop line'), 'and its own messages are kept too');
  ok((await saved(p)).messages.some((m) => m.content === 'NEWER FROM PHONE'), 'the newer messages arrive on this device');
  await p.context().close();
  Object.assign(mock, { state: phone, failState: true }); mock.puts.length = 0;
  p = await h.newPage(b, { session: laptop, extra: auth }); await h.openChat(p); await h.say(p, 'written offline');
  ok(mock.puts.length === 0 && mock.state === phone, 'nothing is uploaded while the cloud copy can’t be read');
  mock.failState = false; await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(1500);
  const all = JSON.stringify(mock.state);
  ok(all.includes('NEWER FROM PHONE') && all.includes('written offline'), 'both sides survive reconnecting');
  await p.context().close(); Object.assign(mock, { state: null, stateDelayMs: 0 });
});

const settings = async (p) => { await h.openChat(p); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).last().click(); await p.waitForTimeout(300); };
await step('reset', async () => {
  mock.state = null;
  const p = await h.newPage(b, { session: h.session2(), extra: { ...auth, other_vault_v2: '{"v":2}', other_habits_v1: '[]', other_fav_places_v1: '[]' } });
  await settings(p); await p.waitForTimeout(500);
  await p.getByRole('button', { name: /Reset everything/ }).click(); await shot(p, 'reset');
  mock.failState = true; await p.getByRole('button', { name: 'Erase everything', exact: true }).click(); await p.waitForTimeout(500);
  ok(await p.getByRole('alert').count() === 1 && await p.evaluate(() => !!localStorage.getItem('other_vault_v2')), 'if the cloud copy can’t be erased it says so and deletes nothing');
  mock.failState = false; await p.getByRole('button', { name: 'Erase everything', exact: true }).click(); await p.waitForTimeout(1800);
  const left = await p.evaluate(() => Object.keys(localStorage).filter((k) => /^other_(session|vault|habits|fav|token|email)/.test(k)));
  ok(left.length === 0 && mock.state === null, 'device and cloud copies are both gone');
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

await b.close(); close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

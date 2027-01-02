// A chat makes memories: as a guest on this device, and with an account in the synced copy.
// Real screens, the mock AI, invented people. node test/e2e/chatmemory.mjs <build>
// TRANSCRIPT=1 prints the chats and what each companion was given.
import * as h from './harness.mjs';

let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const { mock, close } = await h.startServer(process.argv[2] || 'dist'), b = await h.launch();
const auth = { other_token: 'tok', other_email: 'sam@example.com' };
const sys = (x) => x.system || (x.systemBlocks || []).map((y) => y.text).join(''), chats = () => mock.ai.filter((x) => x.feature === 'chat');
// Plays a companion that only knows what it was given.
mock.reply = (x) => { if (x.feature === 'safety_check') return '[[CARE:none]]'; if (x.feature !== 'chat') return '[]'; const s = sys(x), last = x.messages.at(-1).content; if (/dinner/.test(last)) return /- Loves ramen/.test(s) ? 'Ramen, obviously.' : /- No longer likes ramen/.test(s) ? 'Not ramen, then. Dumplings?' : 'What are you in the mood for?'; if (/asked to be heard/.test(s)) return 'That sounds like a long week.'; return 'Noted.'; };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('other_session_v2'))), known = async (p) => Object.fromEntries(Object.entries((await saved(p)).memories).map(([k, l]) => [k, l.map((m) => m.text)]));
const reopen = async (p) => { await p.reload(); await p.waitForTimeout(900); await h.openChat(p); };
const memories = async (p) => { await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByText('Memories', { exact: false }).first().click(); await p.getByRole('heading', { name: 'Memories' }).waitFor({ timeout: 5000 }); };
const back = async (p) => { await p.getByRole('button', { name: 'Back' }).first().click(); await p.waitForTimeout(300); };

for (const [who, extra] of [['guest', {}], ['signed in', auth]]) {
  console.log(who); mock.ai.length = 0; mock.puts.length = 0; await mock.seed(extra.other_token ? h.session2() : null);
  const p = await h.newPage(b, { session: h.session2(), extra }); await h.openChat(p);
  await h.say(p, 'I love ramen'); let k = await known(p);
  ok(k.c_ava?.includes('Loves ramen') && k.c_ben?.includes('Loves ramen'), 'a taste said in the group is remembered by both', JSON.stringify(k));
  ok(chats().length === 1 && !mock.ai.some((x) => x.feature === 'memory'), 'with no AI call besides the reply', mock.ai.map((x) => x.feature).join());
  await reopen(p); mock.ai.length = 0; await h.say(p, 'any ideas for dinner?');
  ok(/Ramen, obviously/.test(await h.log(p)) && /- Loves ramen/.test(sys(chats()[0])), 'after a reload it comes up when dinner does');
  await memories(p); const page = await p.locator('body').innerText();
  ok(/Loves ramen/.test(page), 'it is on the Memories page'); ok(/Kept on this device only/.test(page) === (who === 'guest'), who === 'guest' ? 'which says it stays on this device' : 'which says nothing about this device only'); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/memories-${who.replace(' ', '-')}.png` });
  await back(p); await h.openChat(p).catch(() => {});
  await h.goPrivate(p, 'Ava'); await h.say(p, 'my sister is called Priya'); await h.goGroup(p); mock.ai.length = 0; await h.say(p, 'present ideas for my sister');
  k = await known(p); ok(k.c_ava.some((t) => /Priya/.test(t)) && !k.c_ben.some((t) => /Priya/.test(t)) && !/Priya/.test(JSON.stringify(mock.ai)), 'told to Ava in private: Ben doesn’t know, and the group’s requests never hold it', JSON.stringify(k));
  await h.say(p, 'I no longer like ramen'); mock.ai.length = 0; await h.say(p, 'dinner then?');
  if (process.env.DEBUG) console.log(await h.log(p));
  ok(/Not ramen, then/.test(await h.log(p)) && !/- Loves ramen/.test(sys(chats()[0])), 'the latest word counts');
  await h.say(p, 'I’m allergic to peanuts'); ok(!JSON.stringify(await known(p)).includes('peanut') && (await saved(p)).memoryRules.pending.length === 1, 'an allergy waits for a yes');
  await memories(p); ok(/peanut/.test(await p.locator('body').innerText()), 'and is asked about there');
  await p.getByRole('button', { name: /No longer likes ramen/ }).click(); await p.getByRole('button', { name: 'Forget', exact: true }).first().click(); await p.getByRole('button', { name: /^Forget/ }).last().click(); await p.waitForTimeout(300); await back(p); await h.openChat(p).catch(() => {});
  ok(!JSON.stringify(await known(p)).includes('ramen'), 'forgotten', JSON.stringify(await known(p))); mock.ai.length = 0; await reopen(p); await h.say(p, 'dinner tonight?'); ok(!/ramen/i.test(JSON.stringify(mock.ai.map((x) => [sys(x).replace(/Temperament/g, ''), x.messages]))), 'and gone from every request after a reload, old chat too');
  ok(/I love ramen/.test(await h.log(p)), 'while the chat on screen still shows what was said');
  await h.say(p, 'I just need to vent'); await h.say(p, 'my boss moved my shifts again'); ok(/asked to be heard/.test(sys(chats().at(-1))), 'being heard holds for the next message');
  if (who === 'guest') ok(!mock.puts.length, 'nothing was uploaded to an account'); else { await p.waitForTimeout(2500); ok(JSON.stringify(await mock.cloud()).includes('Priya') && !JSON.stringify((await mock.cloud()).memoryRules || {}).includes('peanut'), 'the synced copy has the memories, not what waits for a yes'); }
  if (process.env.TRANSCRIPT) console.log(`--- ${who}\n${await h.log(p)}\n---`);
  ok(!p.errors.filter((e) => !/waiting/.test(e)).length, 'no page errors', p.errors.join()); await p.context().close();      // 'waiting': the service worker, which is off here
}
{
  console.log('memory off'); mock.ai.length = 0; const p = await h.newPage(b, { session: h.session2({ memoryRules: { blocks: [], topics: [], pending: [], since: 0, learn: { '*': { on: false, at: 1 } } } }) }); await h.openChat(p);
  await h.say(p, 'I love ramen'); ok(!JSON.stringify(await known(p)).includes('ramen'), 'nothing is kept'); await p.context().close();
}
{      // Some words bring the danger question, by the safety rules. Nothing is noted until it is answered.
  console.log('after the danger question'); const p = await h.newPage(b, { session: h.session2() }); await h.openChat(p); let k;
  await h.say(p, 'I love ramen'); await h.say(p, 'I don’t like ramen anymore'); k = await known(p); ok(k.c_ava.includes('Loves ramen'), 'while it is open nothing is noted', JSON.stringify(k.c_ava));
  await h.say(p, 'no, nobody is in danger'); await h.say(p, 'the garden is blooming'); k = await known(p); ok(k.c_ava.includes('No longer likes ramen') && !k.c_ava.includes('Loves ramen'), 'after a clear no the change is', JSON.stringify(k.c_ava)); await p.context().close();
}
await b.close(); close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

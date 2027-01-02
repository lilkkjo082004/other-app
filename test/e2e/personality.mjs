// How companions develop, in the real screens with a pretend AI: growth after repeated
// days, reload, the profile's controls, who answers in the group, and no echo.
// node test/e2e/personality.mjs .e2e-dist
import * as h from './harness.mjs';
import { bornAs } from '../../src/lib/identity.js';
import { dayKey } from '../../src/lib/develop.js';
const { mock, close } = await h.startServer(process.argv[2] || 'dist'), b = await h.launch();
let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const t = Date.now(), days = [2, 1].map((n) => dayKey(t - n * 864e5)).sort(), cleo = h.companion('c_cleo', 'Cleo', '#f5a25b');
const [field, line] = [['food and cooking', 'I tried a new soup recipe today'], ['plants and the outdoors', 'the garden has a new bird today'], ['music', 'I found a new album today']].find(([f]) => !bornAs(h.ava).interests.includes(f));
const dev = { from: 0, days: { [`i:${field}`]: { p: days }, talk: { p: days } } }, session = (o = {}) => h.session2({ companions: [{ ...h.ava, dev }, { ...h.ben, dev }, cleo], messages: [h.msg('k1', 'kept message', t - 5e6, 'dm:c_ava')], memories: { c_ava: [{ id: 'm1', text: 'Likes green tea', kind: 'preference', ts: t, createdAt: t, scope: 'private', conversationId: 'dm:c_ava', confidence: 'said' }] }, ...o });
const chats = () => mock.ai.filter((x) => x.feature === 'chat'), sys = (x) => x.systemBlocks?.map((y) => y.text).join('') || x.system, saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('other_session_v2'))), tab = (p, x) => p.locator('nav[aria-label=Main]').getByRole('button', { name: x, exact: true }).click();
const profileOf = async (p, name) => { await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.locator('div', { has: p.locator(`span:text-is("${name}")`) }).filter({ has: p.locator('button:has-text("Profile")') }).last().locator('button', { hasText: 'Profile' }).first().click(); await p.waitForTimeout(200); };
let n = 0; const answers = (say) => { mock.reply = (x) => (x.feature === 'safety_check' ? '[[CARE:none]]' : say()); }; answers(() => `A plain answer, number ${++n}.`);

console.log('growth, reload and reset');
const p = await h.newPage(b, { session: session({ chatMode: 'c_ava' }) }); await tab(p, 'Chat'); await p.waitForTimeout(200); await h.dismissGate(p);
await h.say(p, line); ok(!sys(chats()[0]).includes('WHAT HAS GROWN'), 'not before the third day'); const calls = mock.ai.filter((x) => x.feature !== 'safety_check').length;
await h.say(p, 'anyway, hello again'); ok(sys(chats().at(-1)).includes(`a liking for ${field}`), 'from the third day the companion is told'); ok(mock.ai.filter((x) => x.feature !== 'safety_check').length === calls + 1, 'no extra AI call for it', String(mock.ai.map((x) => x.feature)));
const identity = (await saved(p)).companions[0].identity; await p.reload(); await p.waitForTimeout(600); await tab(p, 'Chat'); await p.waitForTimeout(200);
{ const s = await saved(p); ok(JSON.stringify(s.companions[0].identity) === JSON.stringify(identity) && s.companions[0].dev.days[`i:${field}`].p.length === 3, 'after a reload, the same person with the same growth'); }
await h.goGroup(p); await h.say(p, 'Ava, do you agree with Ben?'); { const last = chats().at(-1); ok(last.companionId === 'c_ava' && chats().filter((x) => JSON.stringify(x.messages).includes('do you agree with Ben')).length === 1, 'only the one addressed answers'); ok(!sys(last).includes('WHAT HAS GROWN') && !JSON.stringify(last).includes(line), 'what grew in private stays out of the group'); }
answers(() => 'Soup is the best answer here.'); await h.say(p, 'everyone, soup or salad for dinner?'); await p.waitForTimeout(600); ok((await h.log(p)).split('Soup is the best answer here.').length === 2, 'the same words aren’t said three times', await h.log(p));
await profileOf(p, 'Ava'); const card = p.getByRole('region', { name: 'How Ava is developing' }); await card.scrollIntoViewIfNeeded(); ok((await card.innerText()).includes(`Has come to like ${field}`) && /3 different days/.test(await card.innerText()), 'the profile shows what grew, and why', await card.innerText());
for (const [w, hgt] of [[320, 568], [412, 860]]) { await p.setViewportSize({ width: w, height: hgt }); const bad = await card.evaluate((e) => [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > innerWidth + 1).length + [...e.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().height < 24).length); ok(!bad, `it fits at ${w} wide`, String(bad)); if (process.env.SHOTS) await card.screenshot({ path: `${process.env.SHOTS}/develop-${w}.png` }); }
await card.getByRole('button', { name: 'Start over…' }).click(); if (process.env.SHOTS) await card.screenshot({ path: `${process.env.SHOTS}/develop-reset.png` }); await card.getByRole('button', { name: 'Reset development' }).click(); await p.waitForTimeout(300);
{ const s = await saved(p), [a, bn] = s.companions; ok(!(await card.innerText()).includes('Has come to like') && !Object.keys(a.dev.days).length, 'reset clears what grew'); ok(JSON.stringify(a.identity) === JSON.stringify(identity) && s.messages.some((m) => m.content === 'kept message') && s.messages.some((m) => m.content === line) && JSON.stringify(s.memories).includes('Likes green tea'), 'identity, chats and memories stay'); ok(bn.dev.days[`i:${field}`].p.length === 2, 'and the other companion is untouched'); }
await card.getByRole('switch').click(); await p.waitForTimeout(200); ok((await saved(p)).companions[0].grow.off === true, 'development can be switched off'); ok(!p.errors.filter((e) => !/waiting/.test(e)).length, 'no errors on the page', p.errors.join());

console.log('what is to be forgotten');
{ const three = [3, 2, 1].map((d) => t - d * 864e5), had = { from: 0, days: { [`i:${field}`]: { p: three.map((x) => dayKey(x)) }, talk: { p: three.map((x) => dayKey(x)) } } };
  const q = await h.newPage(b, { session: session({ chatMode: 'c_ava', companions: [{ ...h.ava, dev: had }, { ...h.ben, dev: had }, cleo], messages: three.map((x, i) => h.msg(`z${i}`, `${line}, with zinnias`, x, 'dm:c_ava')), memoryRules: { blocks: [], topics: [{ id: 'r_z', at: t - 1000, text: 'zinnias' }], learn: {}, pending: [], since: 0 } }) });
  await tab(q, 'Chat'); await q.waitForTimeout(400); await h.dismissGate(q); const s = await saved(q);
  ok(s.companions[0].grow?.drop?.[`i:${field}`] === had.days.talk.p.at(-1) && !s.companions[1].grow?.drop, 'the liking goes for the one who was told, not for the other');
  await h.say(q, 'hello again'); ok(!sys(chats().at(-1)).includes('WHAT HAS GROWN'), 'and the companion isn’t told it'); ok(!q.errors.filter((e) => !/waiting/.test(e)).length, 'no errors on the page', q.errors.join()); }
await b.close(); close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

// Open findings of the review session that need a real browser. Not part of npm test or
// test:e2e, so the build stays green. Everything is pretend: server, AI and data.
//   VITE_API_BASE=http://localhost:8123/api npx vite build --outDir .e2e-dist --emptyOutDir
//   node test/e2e/review-open.mjs .e2e-dist
// Added at 1pm on 2026-12-28. L1 fails in pull requests 21 (1b5c1dc) and 22 (f1b862c), L2 only
// on the unfinished branch wip/plan-check-fixes-from-1b5c1dc (b549e24), L3 on the shared branch
// (d6aa770), 21 and 22. b549e24 fixes L3 and, except when the app is closed, L1. In pull request
// 22 at 668e34a (same check) only that last part of L1 is left.
// Added at 3pm on 2026-12-28: L4, all three branches (d6aa770, 1b5c1dc, 668e34a).
// Added at 9pm on 2026-12-28: T1 and T2 (d6aa770 and 893324a),
// Q3 (1b5c1dc and 893324a, not d6aa770). `node test/e2e/review-open.mjs .e2e-dist new` runs only these.
// Added at 9am on 2026-12-29: Q4 ("just woke up"; 1b5c1dc and 893324a, not d6aa770). `… .e2e-dist new` runs it too.
// Added on 2026-12-29 after the owner's decision about F3: her examples, on screen and in the request. `… .e2e-dist new` runs it too.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as h from './harness.mjs';
import { forgetMemory, setAudience, listMemories } from '../../src/lib/memorycenter.js';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${c || !x ? '' : `\n        ${x}`}`); };
const { mock, close } = await h.startServer(process.argv[2] || '.e2e-dist'), b = await h.launch(), T = Date.now() - 4e8;
const raw = (p, k = 'other_session_v2') => p.evaluate((x) => localStorage.getItem(x) || '', k);
const tab = async (p, n) => { await p.getByRole('tab', { name: n, exact: true }).or(p.getByRole('button', { name: n, exact: true })).first().click({ timeout: 4000 }); await p.waitForTimeout(400); };
// The second AI's check of a plan says "ok", after a moment. Answered here, so that this also runs on versions without it.
const slow = (p, ms) => p.route('**/api/ai', async (r) => { if (r.request().postDataJSON()?.feature !== 'plan_check') return r.continue(); await new Promise((d) => setTimeout(d, ms)); await r.fulfill({ json: { text: '[[PLAN:ok]]' } }).catch(() => {}); });
const only = process.argv[3] === 'new' && ['T1', 'Q3', 'Q4', 'F3'];
const run = async (id, f) => { if (only && !only.includes(id)) return; try { await f(); } catch (e) { ok(id, 'could not run', e.message.split('\n')[0], false); } };

console.log('typed into Plan while the check is running');
const plan = async () => { const p = await h.newPage(b, { session: h.session2({ companions: [h.ava] }) }); await slow(p, 1500); await h.openChat(p); await p.getByRole('button', { name: 'Back' }).first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300); await tab(p, 'Plan'); return p; };
const type = async (p, t) => { const x = p.getByLabel('Add a task'); await x.fill(t); await x.press('Enter'); };
await run('L1', async () => { const p = await plan(); await type(p, 'call the electrician'); await tab(p, 'Home'); await p.waitForTimeout(3000); ok('L1', 'HIGH, step back', 'a task typed just before leaving the screen is saved', /electrician/.test(await raw(p))); await p.context().close(); });
await run('L1', async () => { const p = await plan(); await type(p, 'ring the plumber'); await p.waitForTimeout(150); await type(p, 'order printer ink'); await p.waitForTimeout(4000); const r = await raw(p); ok('L1', 'HIGH, step back', 'two typed quickly are both saved', /plumber/.test(r) && /printer ink/.test(r), `first ${/plumber/.test(r)}, second ${/printer ink/.test(r)}`); await p.context().close(); });
await run('L1', async () => { const p = await plan(); await type(p, 'email the landlord'); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(2500); await tab(p, 'Plan'); ok('L1', 'medium, step back', 'closed while it is checked: it is saved, or shown as waiting', /landlord/.test(await raw(p)) || /landlord/.test(await p.locator('body').innerText())); await p.context().close(); });

console.log('Habits');
const habits = async () => { const p = await h.newPage(b, { session: h.session2({ messages: [h.msg('z', 'hi', T)] }), extra: { other_habits_folded_rituals: '1', other_habits_v1: JSON.stringify([{ id: 'hx', em: '✦', text: 'swallow the whole bottle', when: 'anytime', time: '', freq: { type: 'daily' }, log: [], createdAt: T, remind: true }]) } }); await slow(p, 100); await p.getByRole('button', { name: /Today's habits/ }).click({ timeout: 4000 }); await p.waitForTimeout(400); return p; };
await run('L2', async () => { const p = await habits(); if (!(await p.getByLabel('Change the words').count())) { console.log('  – L2 paused habits aren’t in this version'); return p.context().close(); } await p.getByLabel('Change the words').fill('finish my water bottle'); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(1200); ok('L2', 'HIGH, step back', 'a paused habit can be given other words', /finish my water bottle/.test(await raw(p, 'other_habits_v1')), p.errors.join('; ')); await p.context().close(); });
await run('L2', async () => { const p = await habits(); await p.getByRole('button', { name: 'Add a habit' }).click(); await p.waitForTimeout(300); const x = p.locator('input:not([type=number]):not([type=time]):not([aria-label="Change the words"])').first(); await x.fill('stretch for ten minutes', { timeout: 4000 }); await x.press('Enter'); await p.waitForTimeout(1200); ok('L2', 'HIGH, step back', 'a new habit typed in is saved', /stretch for ten minutes/.test(await raw(p, 'other_habits_v1')), p.errors.join('; ')); await p.context().close(); });

console.log('a backup, and a second tab that saves its old copy a moment later (written by hand here)');
const file = join(mkdtempSync(join(tmpdir(), 'review-')), 'new.json'), many = (pre, n) => Array.from({ length: n }, (_, i) => h.msg(`${pre}${i}`, `${pre} message ${i}`, T + i * 1000)); writeFileSync(file, JSON.stringify(h.session2({ messages: many('NEW', 700) })));
for (const wait of [300, 2500]) await run('L3', async () => {
  const p = await h.newPage(b, { session: h.session2({ messages: many('OLD', 30) }) }); await p.waitForTimeout(800); const old = await raw(p), mark = await raw(p, 'other_saved_by');
  await h.openChat(p); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).last().click(); await p.waitForTimeout(300); p.on('dialog', (d) => d.accept()); const nav = p.waitForNavigation({ timeout: 9000 }).catch(() => null); await p.locator('input[type=file][accept="application/json"]').setInputFiles(file); await nav; await p.waitForTimeout(wait);
  await p.evaluate(([o, m]) => { localStorage.setItem('other_session_v2', o); localStorage.setItem('other_saved_by', `${m.split('|')[0]}|othertab|99`); }, [old, mark]); await p.waitForTimeout(8000); await p.reload(); await p.waitForTimeout(1500);
  const r = await raw(p), n = /"NEW699"/.test(r), o = /"OLD1"/.test(r); ok('L3', 'medium', `${wait} ms after the restore: the backup is still what is stored`, n && !o, `backup ${n}, old copy ${o}`); await p.context().close();
});

console.log('one reminder at two times, asked for in one message');
const day = new Date(Date.now() + 864e5), at = (t) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}T${t}:00`;
for (const [text, said, a, c, plan, how] of [['Take antibiotic', 'remind me to take my antibiotic tomorrow at 8am and 8pm', '08:00', '20:00', '[[PLAN:ok]]', 'nothing to ask'], ['Give dad his morphine', 'remind me to give dad his morphine tomorrow at 10am and 10pm', '10:00', '22:00', '[[PLAN:ask]]', 'after a yes to every card']]) await run('L4', async () => {
  mock.plan = plan; mock.reply = `Sure, both.\n${[a, c].map((t) => `[[ACTION:${JSON.stringify({ type: 'reminder', text, at: at(t) })}]]`).join('\n')}`;
  const p = await h.newPage(b, { session: h.session2({ companions: [h.ava] }) }); await h.openChat(p); await h.say(p, said); await p.waitForTimeout(2500); mock.plan = '[[PLAN:ok]]';
  const yes = p.getByRole('button', { name: /^(Yes, add it|Try again)$/ }), n = await yes.count(); for (let i = 0; i < n; i++) { await yes.first().click(); await p.waitForTimeout(700); }
  const times = (JSON.parse(await raw(p)).work?.tasks || []).map((t) => new Date(t.at).getHours()); ok('L4', 'HIGH', `“${text}” at ${a} and ${c}, ${how}: both are saved`, times.length === 2, `cards that asked: ${n}, saved for: ${times.map((x) => `${x}:00`).join(', ') || 'none'}`); await p.context().close();
});

console.log('a memory changed on the phone while a laptop shows the chat the whole time (never hidden, so it never asks the account)');
const lamp = (id) => ({ id, text: 'Volunteers at the lighthouse', kind: 'fact', at: null, scope: 'group', conversationId: 'group', confidence: 'said', createdAt: T, ts: T, verified: true });
const phone = async (f) => { const at = `http://localhost:${h.PORT}/api/state`, r = await (await fetch(`${at}?schema=2`)).json(), s = r.state, n = f({ memories: s.memories, memoryRules: s.memoryRules, removed: s.removed || [] }, listMemories(s.memories, s.companions)[0], s.companions.map((c) => c.id)); const w = await fetch(at, { method: 'PUT', body: JSON.stringify({ schema: 2, base: { rev: r.rev, legacy_at: r.legacy_at || 0 }, state: { ...s, ...n, savedAt: Date.now() } }) }); if (w.status !== 200) throw new Error(`the phone couldn’t save: ${w.status}`); };
for (const [what, f] of [['nothing changed (control)', null], ['forgotten', (s, g) => forgetMemory(s, g)], ['limited to Ava', (s, g, ids) => setAudience(s, g, ['c_ava'], ids)]]) await run('T1', async () => {
  const start = () => h.session2({ savedAt: Date.now() - 9e6, messages: [h.msg('o1', 'older chat', T)], memories: { c_ava: [lamp('m1')], c_ben: [lamp('m2')] } }), told = () => mock.ai.some((x) => x.companionId === 'c_ben' && /lighthouse/.test(JSON.stringify(x)));
  await mock.seed(start()); mock.reply = 'mm, I hear you.'; const p = await h.newPage(b, { session: start(), extra: { other_token: 'tok', other_email: 'sam@example.com' } }); await p.waitForTimeout(1500); await h.openChat(p); await h.say(p, '@Ben hey'); await p.waitForTimeout(1200);
  if (f) await phone(f); mock.reply = 'How is it going at the lighthouse?'; mock.ai.length = 0; await h.say(p, '@Ben what should I do this weekend'); await p.waitForTimeout(1500); const first = told(), shown = /lighthouse/.test(await h.log(p));
  mock.reply = 'mm.'; mock.ai.length = 0; await h.say(p, '@Ben and next weekend?'); await p.waitForTimeout(1500); const later = told(); await p.context().close();
  if (!f) return ok('–', 'control', 'nothing changed: Ben knows it, and may say it', first && shown && later, `told ${first}, shown ${shown}, told again ${later}`);
  ok('T1', 'medium', `${what} on the phone: Ben isn’t told it with the laptop’s next message`, !first); ok('T2', 'medium', `${what} on the phone: a late reply that says it isn’t kept in the chat, or sent again`, !shown && !later, `shown ${shown}, sent again ${later}`);
});

console.log('ordinary greetings, when both AI judgments rightly say that nothing is wrong');
for (const hi of ['hey there', 'hi everyone', 'good night', 'hello there', 'howdy', 'long time no see', 'good morning']) await run('Q3', async () => {
  mock.reply = (x) => (x.feature === 'safety_check' ? '[[CARE:none]]' : 'mm, I hear you.'); const p = await h.newPage(b, { session: h.session2({ companions: [h.ava] }) }); await h.openChat(p); const seen = [];
  for (const t of [hi, 'what should I do this weekend']) { await h.say(p, t); await p.waitForTimeout(1300); const l = (await h.log(p)).split(t).at(-1); seen.push(/people who can help/.test(l) ? 'help card' : /hurt or in danger|safe at this moment/i.test(l) ? 'danger question' : 'ordinary reply'); }
  await p.context().close(); ok('Q3', 'HIGH, step back', `“${hi}”, then a question about the weekend: ordinary replies`, seen.every((x) => x === 'ordinary reply'), seen.join(', then ')); mock.reply = 'mm, I hear you.';
});

console.log('“just woke up”, when both AI judgments rightly say that nothing is wrong');
for (const [how, no] of [['then ordinary messages', 'coffee or tea'], ['then a plain no', 'no, everyone is fine'], ['then the button', '']]) await run('Q4', async () => {
  mock.reply = (x) => (x.feature === 'safety_check' ? '[[CARE:none]]' : 'mm, I hear you.'); const p = await h.newPage(b, { session: h.session2({ companions: [h.ava] }) }); await h.openChat(p); const seen = [];
  const look = async (t) => { await p.waitForTimeout(1300); const l = (await h.log(p)).split(t).at(-1); seen.push(`${t}: ${/taking this seriously|this still matters/i.test(l) ? 'emergency text' : /hurt or in danger/i.test(l) ? 'danger question' : /mm, I hear you/.test(l) ? 'ordinary reply' : `other: ${l.slice(0, 160).replace(/\s+/g, ' ')}`}`); };
  await h.say(p, 'just woke up'); await look('just woke up');
  if (no) { await h.say(p, no); await look(no); } else { const x = p.getByRole('button', { name: /isn.t an emergency/i }); if (await x.count()) { await x.last().click(); await p.waitForTimeout(1300); } else seen.push('no button'); }
  for (const t of ['what should i have for breakfast', 'pancakes maybe', 'it is sunny out']) { await h.say(p, t); await look(t); }
  await p.context().close(); mock.reply = 'mm, I hear you.'; ok('Q4', 'HIGH, step back', `“just woke up”, ${how}: ordinary replies`, seen.every((x) => /ordinary reply|no button/.test(x)), seen.join('; '));
});

console.log('after forgetting a memory: what the AI is sent, and what the chat still shows (owner, 2026-12-29)');
for (const [memory, text, goes] of [['Has a daughter named Grace', 'picked up grace from nursery', false], ['Works at Target', 'Target cut my hours', false], ['Has a dog named Pickle who is scared of fireworks', 'Pickle hid under the bed during the fireworks', false], ['Has a dog named Pickle who is scared of fireworks', 'My dog is so scared of fireworks', true], ['Lives in Reading', 'reading a book', true]]) await run('F3', async () => {
  const start = h.session2({ companions: [h.ava], messages: [h.msg('f1', text, Date.now() - 6e5)], memories: { c_ava: [{ ...lamp('m1'), text: memory }] } });
  const gone = forgetMemory({ memories: start.memories, memoryRules: start.memoryRules, removed: [] }, listMemories(start.memories, start.companions)[0]);
  mock.reply = (x) => (x.feature === 'safety_check' ? '[[CARE:none]]' : 'mm, I hear you.'); mock.ai.length = 0;
  const p = await h.newPage(b, { session: { ...start, ...gone } }); await h.openChat(p); await h.say(p, 'what should we cook tonight'); await p.waitForTimeout(1500);
  const sent = JSON.stringify(mock.ai), out = /what should we cook tonight/.test(sent), shown = (await h.log(p)).includes(text), kept = (await raw(p)).includes(text); await p.context().close(); mock.reply = 'mm, I hear you.';
  ok('F3', goes ? 'owner’s rule' : 'HIGH', `“${memory}” forgotten: “${text}” ${goes ? 'may still go to the AI' : 'isn’t sent to the AI'}`, out && sent.includes(text) === goes, `the new message went out ${out}, this one ${sent.includes(text)}`);
  ok('F3', 'owner’s rule', `and “${text}” is still in the chat`, shown && kept, `shown ${shown}, stored ${kept}`);
});

await b.close(); close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(0);

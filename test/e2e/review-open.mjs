// Open findings of the review session that need a real browser. Not part of npm test or
// test:e2e, so the build stays green. Everything is pretend: server, AI and data.
//   VITE_API_BASE=http://localhost:8123/api npx vite build --outDir .e2e-dist --emptyOutDir
//   node test/e2e/review-open.mjs .e2e-dist
// Added at 1pm on 2026-12-28. L1 fails in pull requests 21 (1b5c1dc) and 22 (f1b862c), L2 only
// on the unfinished branch wip/plan-check-fixes-from-1b5c1dc (b549e24), L3 on the shared branch
// (d6aa770), 21 and 22. b549e24 fixes L3 and, except when the app is closed, L1. In pull request
// 22 at 668e34a (same check) only that last part of L1 is left.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as h from './harness.mjs';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${c || !x ? '' : `\n        ${x}`}`); };
const { close } = await h.startServer(process.argv[2] || '.e2e-dist'), b = await h.launch(), T = Date.now() - 4e8;
const raw = (p, k = 'other_session_v2') => p.evaluate((x) => localStorage.getItem(x) || '', k);
const tab = async (p, n) => { await p.getByRole('tab', { name: n, exact: true }).or(p.getByRole('button', { name: n, exact: true })).first().click({ timeout: 4000 }); await p.waitForTimeout(400); };
// The second AI's check of a plan says "ok", after a moment. Answered here, so that this also runs on versions without it.
const slow = (p, ms) => p.route('**/api/ai', async (r) => { if (r.request().postDataJSON()?.feature !== 'plan_check') return r.continue(); await new Promise((d) => setTimeout(d, ms)); await r.fulfill({ json: { text: '[[PLAN:ok]]' } }).catch(() => {}); });
const run = async (id, f) => { try { await f(); } catch (e) { ok(id, 'could not run', e.message.split('\n')[0], false); } };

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

await b.close(); close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(0);

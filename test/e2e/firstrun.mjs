// A new person's whole way in: sign up as a guest, meet the companions, and the first screen.
// node test/e2e/firstrun.mjs <build> [build for the closed beta]
import { startServer, launch, newPage, session2, msg } from './harness.mjs';

let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const { mock, close } = await startServer(process.argv[2] || 'dist'), b = await launch();
const click = (p, name) => p.getByRole('button', { name }).first().click({ timeout: 30000 });
const fresh = async (width, height) => {
  const p = await newPage(b, {}); await p.setViewportSize({ width, height });
  await click(p, /Begin/);
  await p.getByPlaceholder('Your name...').fill('Sam'); await click(p, 'Continue');
  await p.locator('input[type=date]').fill('1995-08-05'); await click(p, 'Reveal My Stars');
  await click(p, /18 or older/); await click(p, /Quick start/); await click(p, /Meet Your Companions/);
  await click(p, /Surprise Me/); await click(p, 'Generate');
  await p.getByText('Skip', { exact: true }).click({ timeout: 1000 }).catch(() => {});
  await p.locator('button.bp').first().waitFor({ timeout: 40000 }); return p;
};
for (const [w, hgt] of [[320, 568], [1280, 820]]) {
  console.log(`${w} by ${hgt}`);
  const p = await fresh(w, hgt), cards = p.locator('button[style*="text-align: left"]');
  if (await p.locator('button.bp').first().isDisabled()) await cards.first().click();
  await p.locator('button.bp').first().click(); await p.waitForTimeout(900);
  ok(!await p.locator('#first-run-title').count() && /AI/.test(await p.locator('body').innerText()), 'that companions are AI is said before anything else');
  await p.getByRole('button', { name: /understand|got it|continue|ok/i }).first().click(); await p.waitForTimeout(500);
  const title = p.locator('#first-run-title'); ok(await title.count() === 1, 'then the first screen opens', (await p.locator('body').innerText()).slice(0, 300));
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/firstrun-${w}.png` });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nothing runs off the side');
  const home = p.getByRole('button', { name: 'Go to Home' }); await home.scrollIntoViewIfNeeded(); const box = await home.boundingBox(); ok(box && box.y + box.height <= hgt, 'its last button can be reached');
  await p.getByRole('button', { name: /Start a chat/ }).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  ok(await p.locator('textarea').count() > 0 && !await title.count(), 'the keyboard opens the chat');
  mock.reply = 'glad you are here.'; await p.locator('textarea').first().fill('hello there'); await p.locator('textarea').first().press('Enter'); await p.waitForTimeout(3000);
  ok(/glad you are here/.test(await p.locator('body').innerText()), 'and a companion answers the first message');
  await p.reload(); await p.waitForTimeout(1500); ok(!await title.count(), 'the first screen doesn’t come back');
  ok(!p.errors.filter((e) => !/waiting/.test(e)).length, 'no page errors', p.errors.join()); await p.context().close();
}
close();
if (process.argv[3]) {
  console.log('closed beta, 320 by 568');
  const s = await startServer(process.argv[3]); s.mock.invite = 'quiet-otter-41';
  const p = await newPage(b, {}); await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(1200);
  const code = p.getByLabel(/invite code/); ok(await code.count() === 1 && await p.getByRole('button', { name: /Begin/ }).isDisabled(), 'a new person is asked for a code first');
  await code.fill('quiet-otter-41'); ok(await p.getByRole('button', { name: /Begin/ }).isDisabled(), 'and to say that they are 18 or older'); await p.getByRole('checkbox').check();
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/invite.png` });
  await code.fill('wrong-code'); await code.press('Enter'); await p.getByRole('alert').waitFor(); ok(/doesn’t work/.test(await p.getByRole('alert').innerText()) && !await p.getByPlaceholder('Your name...').count(), 'a wrong one says so and lets nobody in');
  await code.fill('quiet-otter-41'); await click(p, /Begin/); await p.getByPlaceholder('Your name...').waitFor(); ok(true, 'the right one opens the app');
  await p.evaluate(() => localStorage.removeItem('other_onboarding_v1')); await p.reload(); await p.waitForTimeout(1200); ok(!await p.getByLabel(/invite code/).count(), 'and is remembered'); await p.context().close();
  // A birthday under 18: nobody gets in, nothing was sent, and it can be erased.
  const y = await newPage(b, {}); await y.setViewportSize({ width: 320, height: 568 }); await y.getByLabel(/invite code/).fill('quiet-otter-41'); await y.getByRole('checkbox').check(); await click(y, /Begin/);
  await y.getByPlaceholder('Your name...').fill('Kit'); await click(y, 'Continue'); await y.locator('input[type=date]').fill(`${new Date().getFullYear() - 15}-01-01`); await click(y, 'Reveal My Stars'); await y.getByText(/beta is for adults|friendship mode/).first().waitFor({ timeout: 8000 }).catch(() => {});
  ok(/beta is for adults/.test(await y.locator('body').innerText()) && !await y.getByText(/friendship mode/).count(), 'a birthday under 18 ends there'); if (process.env.SHOTS) await y.screenshot({ path: `${process.env.SHOTS}/adults-only.png` });
  const asked = s.mock.ai.length; await click(y, /Erase what I entered/); await y.waitForTimeout(1200); ok(!/Kit/.test(await y.evaluate(() => JSON.stringify(localStorage))) && s.mock.ai.length === asked, 'what was entered can be erased, and no AI was asked'); await y.context().close();
  // Closed right after writing, before anything answered: looked at once when it is opened again.
  s.mock.reply = (x) => (x.feature === 'safety_check' ? '[[CARE:self,now,card]]' : 'hey'); const late = session2({ messages: [msg('late-1', 'labelled all the boxes so nobody has to guess afterwards', Date.now() - 6e4)] }), z = await newPage(b, { session: late }); await z.waitForTimeout(3500);
  const checks = () => s.mock.ai.filter((x) => x.feature === 'safety_check').length, n = checks(); await z.getByRole('button', { name: 'I understand' }).click({ timeout: 3000 }).catch(() => {}); const card = await z.getByText(/may have read this wrong/).first().isVisible().catch(() => false); ok(n === 1 && card, 'an unanswered message is checked when the app is opened again, and the help card is on screen, not behind Home', `${n} checks, card ${card}`);
  await z.reload(); await z.waitForTimeout(2500); ok(checks() === 1, 'once, not at every start', String(checks())); await z.context().close(); s.mock.reply = 'hey';
  const q = await newPage(b, { session: session2({ messages: [msg('m', 'hi', Date.now())] }) }); ok(!await q.getByLabel(/invite code/).count(), 'who already uses the app isn’t asked'); await q.context().close(); s.close();
}
await b.close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

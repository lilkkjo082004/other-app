// A new person's whole way in: sign up as a guest, meet the companions, and the first screen.
// node test/e2e/firstrun.mjs <build> [build for the closed beta]
import { startServer, launch, newPage, session2, msg } from './harness.mjs';

let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const { mock, close } = await startServer(process.argv[2] || 'dist'), b = await launch();
const click = (p, name) => p.getByRole('button', { name }).first().click({ timeout: 30000 });
const fresh = async (width, height, astrology) => {
  const p = await newPage(b, {}); await p.setViewportSize({ width, height });
  await click(p, /Begin/);
  await p.getByPlaceholder('Your name...').fill('Sam'); await click(p, 'Continue');
  await p.locator('input[type=date]').fill('1995-08-05'); await click(p, 'Continue');
  await click(p, /18 or older/); await click(p, /Quick start/);
  if (astrology) { await click(p, 'Explore astrology matching'); await click(p, /Meet Your Companions/); }
  else await click(p, 'Skip astrology matching');
  await click(p, /Surprise Me/); await click(p, 'Generate');
  await p.getByText('Skip', { exact: true }).click({ timeout: 1000 }).catch(() => {});
  await p.locator('button.bp').first().waitFor({ timeout: 40000 }); return p;
};
for (const [w, hgt] of [[320, 568], [1280, 820]]) {
  console.log(`${w} by ${hgt}`);
  const astrology = w !== 320, p = await fresh(w, hgt, astrology), cards = p.locator('button[style*="text-align: left"]');
  if (await p.locator('button.bp').first().isDisabled()) await cards.first().click();
  await p.locator('button.bp').first().click(); await p.waitForTimeout(900);
  ok(!await p.locator('#first-run-title').count() && /AI/.test(await p.locator('body').innerText()), 'that companions are AI is said before anything else');
  await p.getByRole('button', { name: /understand|got it|continue|ok/i }).first().click(); await p.waitForTimeout(500);
  const title = p.locator('#first-run-title'); ok(await title.count() === 1, 'then the first screen opens', (await p.locator('body').innerText()).slice(0, 300));
  ok(await p.getByRole('button', { name: /Explore The Space/ }).count() === 1, 'the companion world is a first-use option');
  ok(await p.evaluate(() => JSON.parse(localStorage.other_session_v2).profile.astrologyMatching) === astrology, 'the matching choice is saved');
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/firstrun-${w}.png` });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nothing runs off the side');
  const home = p.getByRole('button', { name: 'Go to Home' }); await home.scrollIntoViewIfNeeded(); const box = await home.boundingBox(); ok(box && box.y + box.height <= hgt, 'its last button can be reached');
  await p.getByRole('button', { name: /Start a chat/ }).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  ok(await p.locator('textarea').count() > 0 && !await title.count(), 'the keyboard opens the chat');
  mock.reply = 'glad you are here.'; await p.locator('textarea').first().fill('hello there'); await p.locator('textarea').first().press('Enter'); await p.waitForTimeout(3000);
  ok(/glad you are here/.test(await p.locator('body').innerText()), 'and a companion answers the first message');
  await p.reload(); await p.waitForTimeout(1500); ok(!await title.count(), 'the first screen doesn’t come back');
  ok(await p.getByRole('button', { name: 'The Space', exact: true }).count() === 1, 'Home gives the world a prominent entry');
  ok(await p.getByText('Simulated activities', { exact: true }).count() === 1, 'companion status is explicitly simulated');
  ok(await p.evaluate(() => JSON.parse(localStorage.other_session_v2).profile.astrologyMatching) === astrology, 'matching preference survives reload');
  ok(!p.errors.filter((e) => !/waiting/.test(e)).length, 'no page errors', p.errors.join()); await p.context().close();
}
close();
if (process.argv[3]) {
  console.log('closed beta, 320 by 568');
  const s = await startServer(process.argv[3]); s.mock.invite = 'quiet-otter-41';
  const p = await newPage(b, {}); await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(1200);
  const code = p.getByLabel(/invite code/); ok(await code.count() === 1 && await p.getByRole('button', { name: /Begin/ }).isDisabled(), 'a new person is asked for a code first');
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/invite.png` });
  await code.fill('wrong-code'); await code.press('Enter'); await p.getByRole('alert').waitFor(); ok(/doesn’t work/.test(await p.getByRole('alert').innerText()) && !await p.getByPlaceholder('Your name...').count(), 'a wrong one says so and lets nobody in');
  await code.fill('quiet-otter-41'); await click(p, /Begin/); await p.getByPlaceholder('Your name...').waitFor(); ok(true, 'the right one opens the app');
  await p.evaluate(() => localStorage.removeItem('other_onboarding_v1')); await p.reload(); await p.waitForTimeout(1200); ok(!await p.getByLabel(/invite code/).count(), 'and is remembered'); await p.context().close();
  const q = await newPage(b, { session: session2({ messages: [msg('m', 'hi', Date.now())] }) }); ok(!await q.getByLabel(/invite code/).count(), 'who already uses the app isn’t asked'); await q.context().close(); s.close();
}
await b.close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

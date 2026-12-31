// A new person's whole way in: sign up as a guest, meet the companions, and the first screen.
// node test/e2e/firstrun.mjs <build>
import { startServer, launch, newPage, dismissGate, PORT } from './harness.mjs';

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
await b.close(); close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

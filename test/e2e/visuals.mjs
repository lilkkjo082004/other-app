// The visual update, in the real app: the release switch, the choice of body,
// and the room.  node test/e2e/visuals.mjs <build without it> <build with it>
import { startServer, launch, newPage, profile, openChat, ava, ben, PORT } from './harness.mjs';

let passed = 0, failed = 0;
const ok = (c, m, extra = '') => { if (c) { passed++; console.log('  ✓', m); } else { failed++; console.log('  ✗', m, extra); } };
const [off, on] = process.argv.slice(2);
const session = (over = {}) => ({ schema: 2, savedAt: 1, profile, companions: [{ ...ava, blob: 0.3, voice: { kind: 'browser', tone: 'warm' } }, { ...ben, personality: 'introspective, old soul' }], messages: [{ id: 'm1', role: 'user', content: 'hello there', ts: 1, conversationId: 'group', conversationType: 'group', visibility: 'group', author: 'user', sharedWith: [] }], memories: { c_ava: [{ id: 'k1', kind: 'fact', text: 'likes tea', scope: 'group', ts: 1 }] }, bonds: { 'c_ava|c_ben': { n: 5 } }, chatMode: 'group', lore: [], jokes: [], ...over });
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.other_session_v2));
const space = async (p) => { await p.locator('text=The Space').first().click(); await p.waitForTimeout(2200); };
// Everything that must survive, ignoring clocks the app updates by itself.
const keep = (c) => { const { id, name, pronouns, zodiac, personality, quirk, color, colorName, voice, voiceIdx, blob, purchased, bornAt, self } = c; return JSON.stringify({ id, name, pronouns, zodiac, personality, quirk, color, colorName, voice, voiceIdx, blob, purchased, bornAt, self }); };
// The harness blocks service workers, which the update check complains about.
const errs = (p) => p.errors.filter((e) => !/waiting/.test(e));
const browser = await launch();

console.log('switch off (what a release builds today)');
{
  const srv = await startServer(off), p = await newPage(browser, { session: session() });
  const entry = p.getByRole('button', { name: /^The Space/ });
  ok(await entry.count() === 1 && !await p.locator('[data-room-preview]').count(), 'Home has the world entry but no gated artwork when the visual switch is off'); await entry.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(2200);
  ok(await p.locator('.sp-scene').count() === 0 && await p.locator('text=tap to pet').count() === 1, 'The Space is the current one');
  await p.getByRole('button', { name: 'profile' }).first().dispatchEvent('click'); await p.waitForTimeout(500);
  ok(await p.getByRole('radiogroup').count() === 0 && await p.locator('button[title="Amethyst"]').count() === 0, 'no new choices or colours appear'); ok(!errs(p).length, 'no page errors', p.errors); srv.close();
}
console.log('switch on');
{
  const srv = await startServer(on), first = session(), before = first.companions.map(keep); const p = await newPage(browser, { session: first });
  const preview = p.locator('[data-room-preview][data-preview-ready=true]');
  await preview.waitFor({ state: 'visible', timeout: 20000 });
  ok(await preview.evaluate((c) => c.width > 10 && c.height > 10 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0)), 'Home renders the saved room’s artwork');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Home preview does not create horizontal overflow');
  ok(!((await saved(p))?.spacePos?._room), 'viewing Home does not create or save a room');
  await space(p);
  ok(await p.locator('.sp-body').count() === 2, 'both companions are in the room'); ok((await saved(p)).companions.every((c) => !c.look), 'existing companions are not redesigned, and nothing is written to them');
  const open = async (n) => { if (await p.locator('.sp-card button[aria-pressed="false"]', { hasText: n }).count()) await p.locator('.sp-card button', { hasText: n }).first().click(); await p.getByRole('button', { name: `Open ${n}'s profile` }).click(); await p.waitForTimeout(500); };
  await open('Ava'); const radio = (n) => p.getByRole('radio', { name: n });
  ok(await radio(/Original round/).getAttribute('aria-checked') === 'true', 'their profile shows the original shape as chosen');
  await radio(/Personality shape/).click(); await p.waitForTimeout(400); const s1 = await saved(p), look = s1.companions[0].look; ok(look?.style === 'new', 'choosing the new shape saves it'); ok(!s1.companions[1].look, 'for that companion only');
  await radio(/Original round/).click(); await p.waitForTimeout(400); ok((await saved(p)).companions[0].look.style === 'original', 'going back works'); await radio(/Personality shape/).click(); await p.waitForTimeout(400);
  const s2 = await saved(p); ok(JSON.stringify(s2.companions[0].look) === JSON.stringify(look), 'switching again brings back the same shape');
  ok(s2.companions.map(keep).join() === before.join(), 'identity, personality, colour, voice and purchase are unchanged'); const kept = [s2.memories.c_ava?.some((m) => m.text === 'likes tea'), s2.bonds['c_ava|c_ben']?.n >= 5, s2.messages.some((m) => m.id === 'm1')]; ok(kept.every(Boolean), 'memories, bonds and messages are unchanged', JSON.stringify([kept, s2.bonds, s2.memories]));
  await p.reload(); await p.waitForTimeout(700); ok((await saved(p)).companions[0].look.style === 'new', 'the choice survives a reload'); await space(p);
  await p.getByRole('button', { name: /^Ava,/ }).focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(400); const pos = (await saved(p)).spacePos; ok(Number.isFinite(pos?._room?.pos?.c_ava?.gx) && !pos.c_ava, 'room positions are kept apart from the old screen positions'); ok(!errs(p).length, 'no page errors', p.errors);
  const session2 = await saved(p); srv.close(); await new Promise((r) => setTimeout(r, 200));
  // Rollback: a build without the visuals opens the same data.
  const back = await startServer(off), q = await newPage(browser, { session: session2 }); await space(q); const boxes = await q.locator('button:text-is("profile")').evaluateAll((b) => b.map((x) => x.getBoundingClientRect().x)); ok(boxes.length === 2 && boxes[0] !== boxes[1] && !errs(q).length, 'turning the switch off again opens the same data safely', q.errors); await q.waitForTimeout(300); ok((await saved(q)).companions[0].look.style === 'new', 'and keeps the choice for later'); back.close();
}
console.log('the room: view, zoom and decorating');
{
  const srv = await startServer(on), p = await newPage(browser, { session: session() }); await space(p); const btn = (n) => p.getByRole('button', { name: n, exact: true });
  const scale = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.sp-scene')).transform).a), room = async () => (await saved(p)).spacePos?._room, settle = () => p.waitForTimeout(900);
  ok(await p.evaluate(() => { const s = document.querySelector('.sp-stage').getBoundingClientRect(), r = [...document.querySelectorAll('.sp-scene>canvas')].sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0].getBoundingClientRect(); return r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1; }), 'on a phone, the whole room shows on arrival');
  const s0 = await scale(); await btn('Zoom in').click(); await settle(); const s1 = await scale(); ok(s1 > s0 * 1.2, 'the zoom button zooms in'); await btn('Fit room').click(); await settle(); ok(await scale() < s1 && await btn('Fit room').isDisabled(), 'Fit room shows the whole room'); await btn('Zoom in').click(); await settle(); await p.locator('.sp-stage').focus(); await p.keyboard.press('0'); await settle(); ok(await scale() < s1, 'zero on the keyboard shows the whole room again');
  const size = await p.locator('.sp-tools button').first().boundingBox(); ok(size.width >= 44 && size.height >= 44, 'zoom buttons are full-size touch targets');
  await p.locator('.sp-card button').first().click(); await p.waitForTimeout(300); const acts = p.locator('.sp-acts button:visible'), seen = await acts.evaluateAll((l) => l.every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 44; })); ok(await acts.count() >= 6 && seen, 'every activity is on screen at once, at touch size'); await acts.filter({ hasText: 'Read' }).click(); await p.waitForTimeout(400); ok(await acts.filter({ hasText: 'Read' }).getAttribute('aria-pressed') === 'true', 'and shows what they are doing'); await p.locator('.sp-card button').first().click();
  await btn('View').click(); await p.getByRole('radio', { name: 'Hidden' }).click(); ok(await p.locator('.sp-tag').count() === 0, 'names can be hidden'); await p.getByRole('radio', { name: 'When selected' }).click(); ok(await p.locator('.sp-tag').count() === 0, 'or wait until someone is selected'); await p.getByRole('radio', { name: 'Always' }).click(); ok(await p.locator('.sp-tag, .sp-say').count() === 2, 'or always show, unless a speech bubble is there'); await p.getByRole('radio', { name: 'Hidden' }).click(); await p.getByRole('radio', { name: 'Night' }).click(); await p.getByRole('radio', { name: 'Off' }).click();
  const r1 = await room(); ok(r1.names === 'hidden' && r1.light === 'night' && r1.motion === false, 'view choices are saved');
  await btn('Immersive view').click(); await settle(); ok(await p.locator('.sp-roster').count() === 0 && await btn('Leave the immersive view').isVisible(), 'the immersive view hides everything but the room, with a way out'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.locator('.sp-roster').count() === 1, 'Escape leaves it too');
  await btn('Decorate').click(); await p.waitForTimeout(900); const layout0 = JSON.stringify((await room()).layout);
  await btn('Add the Sunlit cushion').or(p.locator('.sp-piece').nth(4)).first().click(); await p.waitForTimeout(500); ok(await btn('Undo').isEnabled() && await btn('Remove').isVisible(), 'a new piece appears, already selected');
  await p.locator('.sp-tray').evaluate((e) => { e.scrollTop = 9999; }); ok(await btn('Save room').isVisible() && await p.locator('.sp-bar').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'the toolbar stays put while the collection scrolls');
  const picks = await p.locator('.sp-pick').count(); await btn('Undo').click(); await p.waitForTimeout(400); ok(await p.locator('.sp-pick').count() === picks - 1, 'undo takes it back'); await btn('Redo').click(); await p.waitForTimeout(400); ok(await p.locator('.sp-pick').count() === picks, 'redo returns it');
  await p.locator('.sp-pick').last().focus(); await p.keyboard.press('Delete'); await p.waitForTimeout(400); ok(await p.locator('.sp-pick').count() === picks - 1, 'the keyboard removes it');
  await p.locator('.sp-pick').nth(1).focus(); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400); await btn('Cancel').click(); await p.waitForTimeout(700); ok(JSON.stringify((await room()).layout) === layout0, 'cancelling leaves the room as it was');
  await btn('Decorate').click(); await p.waitForTimeout(700); const rug = p.locator('.sp-pick').nth(10), b0 = await rug.boundingBox();
  // Drag a cushion by its middle, wherever the layout put it.
  await p.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await p.mouse.down(); await p.mouse.move(b0.x + b0.width / 2 - 30, b0.y + b0.height / 2 - 8, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(500); ok(await btn('Undo').isEnabled(), 'dragging a piece moves it');
  await btn('Save room').click(); await p.waitForTimeout(700); const after = JSON.stringify((await room()).layout); ok(after !== layout0, 'and saving keeps it'); await p.reload(); await p.waitForTimeout(700); await space(p); await btn('View').click(); await btn('Done').click(); await p.keyboard.press('Tab'); await p.waitForTimeout(500); ok(JSON.stringify((await room()).layout) === after, 'the room is the same after a reload');
  await btn('Decorate').click(); await p.waitForTimeout(700); await p.getByRole('tab', { name: 'Whole rooms' }).click(); const rooms = p.locator('.sp-room'), n = await rooms.count(); let fine = true;
  for (let i = 0; i < n; i++) { await rooms.nth(i).click(); await p.waitForTimeout(1100); if (await p.locator('.sp-note').count() || await p.locator('.sp-pick').count() < 8) fine = false; } ok(n >= 1 && fine, `every whole room opens without a warning (${n})`);
  await btn('Save room').click(); await p.waitForTimeout(700); ok((await room()).pos && await p.locator('.sp-body').count() === 2, 'companions move in'); ok(!errs(p).length, 'no page errors', errs(p)); srv.close(); await new Promise((r) => setTimeout(r, 200));
}
{
  const srv = await startServer(on), p = await newPage(browser, { session: session() }); await p.emulateMedia({ reducedMotion: 'reduce' }); await space(p);
  // Each may take a new place at once when they start something; nobody may drift.
  const look = () => p.evaluate(() => [...document.querySelectorAll('.sp-body')].map((e) => [e.getAttribute('aria-label'), e.style.transform, e.parentElement.style.transform].join())); const jumps = {}; let still = 0; for (let i = 0; i < 10; i++) { const a = await look(); await p.waitForTimeout(300); const b = await look(); a.forEach((x, k) => { const doing = (s) => s.split('Press')[0]; if (doing(x) === doing(b[k])) { if (x === b[k]) still++; else jumps[k] = (jumps[k] || 0) + 1; } }); }
  ok(still >= 12 && Object.values(jumps).every((n) => n <= 1), 'with reduced motion, bodies hold still', `${still} still, moved: ${JSON.stringify(jumps)}`); ok(await p.evaluate(() => ![...document.querySelectorAll('.sp-stage *')].some((e) => /sptwinkle|spsway|spdrape|spflame|seasonalDrift/.test(getComputedStyle(e).animationName))), 'and the room\u2019s own animations are off'); srv.close();
}
console.log('two devices, one account');
{
  const srv = await startServer(on), { mock } = srv, extra = { other_token: 'tok', other_email: 'sam@example.com' }; await mock.seed(session());
  const phone = await newPage(browser, { session: session(), extra }), laptop = await newPage(browser, { session: session(), extra }); await phone.waitForTimeout(1200);
  await openChat(laptop); await openChat(phone); const btn = (p, n) => p.getByRole('button', { name: n, exact: true });
  const toSpace = async (p) => { await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.waitForTimeout(250); await p.locator('text=The Space').first().click(); await p.waitForTimeout(2200); };
  const wake = async (p) => { await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('online')); }); await p.waitForTimeout(1500); };
  await toSpace(laptop); await toSpace(phone);
  await btn(phone, 'Decorate').click(); await phone.waitForTimeout(800); await phone.getByRole('tab', { name: 'Whole rooms' }).click(); await phone.getByRole('button', { name: /Midnight/ }).click(); await phone.waitForTimeout(1500); await btn(phone, 'Save room').click(); await phone.waitForTimeout(2500);
  ok((await mock.cloud()).spacePos?._room?.layout?.walls === 'midnight-library', 'a room decorated on the phone reaches the cloud');
  // The laptop had The Space open all along, and saves where companions walk.
  await laptop.getByRole('button', { name: /^Ben,/ }).focus(); await laptop.keyboard.press('ArrowUp'); await laptop.waitForTimeout(3000);
  ok((await mock.cloud()).spacePos._room.layout.walls === 'midnight-library', 'the laptop saving afterwards doesn\u2019t undo it'); await wake(laptop);
  ok((await saved(laptop)).spacePos._room.layout.walls === 'midnight-library', 'and the laptop shows the new room');
  await laptop.locator('.sp-card button', { hasText: 'Ava' }).first().click(); await laptop.getByRole('button', { name: /Open Ava/ }).click(); await laptop.waitForTimeout(500); await laptop.getByRole('radio', { name: /Personality shape/ }).click(); await laptop.waitForTimeout(2500);
  await phone.getByRole('button', { name: /^Ben,/ }).focus(); await phone.keyboard.press('ArrowUp'); await phone.waitForTimeout(3000); await wake(phone);
  const cloud = await mock.cloud(); ok(cloud.companions[0].look?.style === 'new' && !cloud.companions[1].look && cloud.spacePos._room.layout.walls === 'midnight-library', 'a shape chosen on the laptop survives the phone saving, and so does the room');
  ok((await saved(phone)).companions[0].look?.style === 'new', 'and the phone shows it'); ok(!errs(phone).length && !errs(laptop).length, 'no page errors', [...errs(phone), ...errs(laptop)]);
  // Offline on the phone: decorate, then come back.
  await phone.context().setOffline(true); await btn(phone, 'Decorate').click(); await phone.waitForTimeout(700); await phone.locator('.sp-pick').last().focus(); await phone.keyboard.press('Delete'); await phone.waitForTimeout(400); const count = await phone.locator('.sp-pick').count(); await btn(phone, 'Save room').click(); await phone.waitForTimeout(1200);
  await phone.context().setOffline(false); await wake(phone); await phone.waitForTimeout(1500); ok((await mock.cloud()).spacePos._room.layout.items.length === count, 'a room changed offline arrives once the phone is back online');
  await phone.context().close(); await laptop.context().close(); srv.close(); await new Promise((r) => setTimeout(r, 200));
  // The same account on a build without the new visuals.
  const plain = await startServer(off), before = cloud.spacePos._room; await plain.mock.seed({ ...cloud, savedAt: Date.now() }); const p = await newPage(browser, { session: session(), extra }); await p.waitForTimeout(1200); await openChat(p); await toSpace(p);
  const pet = p.locator('button:text-is("profile")').first(), b = await pet.boundingBox(); if (b) { await p.mouse.move(b.x + b.width / 2, b.y - 60); await p.mouse.down(); await p.mouse.move(b.x + 60, b.y - 120, { steps: 6 }); await p.mouse.up(); } await p.waitForTimeout(3000);
  const after = (await plain.mock.cloud()); ok(after.spacePos?._room?.layout?.walls === before.layout.walls && after.companions[0].look?.style === 'new' && Object.keys(after.spacePos).some((k) => k !== '_room'), 'a device without the new look moves companions and keeps the room and shapes', JSON.stringify(after.spacePos).slice(0, 200)); plain.close();
}
await browser.close(); console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

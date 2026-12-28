// Two devices on one account, drafts, backups and plans, in a real browser with a pretend
// server and pretend AI. The findings are from the reviews of 78c7926.
//   node test/e2e/devices.mjs .e2e-dist
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as h from './harness.mjs';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id === '–' ? '' : `${id}: `}${name}${c || !x ? '' : `\n        ${x}`}`); };
const { mock, close } = await h.startServer(process.argv[2] || '.e2e-dist'), b = await h.launch(), dir = mkdtempSync(join(tmpdir(), 'review-')), T = Date.now() - 4e8;
const many = (pre, n) => Array.from({ length: n }, (_, i) => h.msg(`${pre}${i}`, `${pre} message ${i}`, T + i * 1000)), file = (name, s) => { const f = join(dir, name); writeFileSync(f, JSON.stringify(s)); return f; };
const settings = async (p) => { await h.openChat(p); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).last().click(); await p.waitForTimeout(300); };
const backup = async (p) => { const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Export backup/ }).click()]), f = join(dir, `out${Math.random()}.json`); await d.saveAs(f); return JSON.parse(readFileSync(f, 'utf8')); };
// `slow` only delays the reload, to show that the file and the storage code are fine
const restore = async (session, f, slow) => { const p = await h.newPage(b, { session }); await settings(p); p.on('dialog', (d) => d.accept()); if (slow) await p.route('**/*', async (r) => { if (r.request().isNavigationRequest()) await new Promise((x) => setTimeout(x, 1500)); await r.continue(); }); const nav = p.waitForNavigation({ timeout: 9000 }).catch(() => null); await p.locator('input[type=file][accept="application/json"]').setInputFiles(f); await nav; await p.waitForTimeout(1200); return p; };
const from = (s, pre) => s.messages.filter((m) => m.id.startsWith(pre)).length, one = () => h.session2({ messages: [h.msg('n1', 'new device', T)] }), long = file('long.json', h.session2({ messages: many('A', 1500) }));
for (const slow of [false, true]) { const p = await restore(one(), long, slow); await settings(p); const n = from(await backup(p), 'A'); ok(slow ? '–' : 'B1', slow ? 'control' : 'HIGH', slow ? 'the same file, when the reload is slow, comes back whole' : 'restoring a backup of 1,500 messages brings all of them back', n === 1500, `${n} came back`); await p.context().close(); }
{ const p = await restore(h.session2({ messages: many('OLD', 900) }), file('b.json', h.session2({ messages: many('NEW', 5) }))); await settings(p); const s = await backup(p); ok('B2', 'medium', '“It replaces the data on this device”: none of the replaced chats are left', from(s, 'NEW') === 5 && from(s, 'OLD') === 0, `${from(s, 'OLD')} old messages left`); await p.context().close(); }
{ const p = await h.newPage(b, { session: one(), extra: { other_habits_v1: JSON.stringify([{ id: 'h1', text: 'Water the ferns', em: 'x', when: 'morning', freq: { type: 'daily' }, done: [] }]), other_values_v1: JSON.stringify({ chosen: ['Honesty'], intention: 'be brave' }) } }); await settings(p); const s = JSON.stringify(await backup(p)); ok('B3', 'medium', 'the backup offered before “Erase everything” holds habits and values too', /Water the ferns/.test(s) && /be brave/.test(s)); await p.context().close(); }
{ const p = await restore(one(), file('huge.json', h.session2({ messages: many('BIG', 5), journal: [{ id: 'j', ts: T, text: 'x'.repeat(6e6) }] }))), kept = await p.evaluate(() => localStorage.getItem('other_session_v2').includes('new device')), said = /couldn.t|too big|too large|full|failed/i.test(await p.locator('body').innerText()); ok('B4', 'low', 'a backup too big for this browser: the person is told it wasn’t restored', !kept || said, 'nothing restored, nothing said'); await p.context().close(); }
console.log('two devices on one account, and restoring while signed in (7pm review on 2026-12-25)');
const auth = { other_token: 'tok', other_email: 'sam@example.com' }, now = Date.now(), stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('other_session_v2')));
const base = () => h.session2({ savedAt: now - 9e6, messages: [h.msg('o1', 'older chat', now - 9e6)] });
// The tablet was closed while the phone changed something. Then it is opened, and one message is sent.
const tablet = async (copy) => { const p = await h.newPage(b, { session: copy, extra: auth }); await p.waitForTimeout(1500); await h.openChat(p); mock.ai.length = 0; await h.say(p, 'hello'); await p.waitForTimeout(1200); await p.context().close(); return { cloud: await mock.cloud(), told: mock.ai.find((x) => x.care)?.ageGroup }; };
{
  await mock.seed(base()); const phone = await h.newPage(b, { session: base(), extra: auth }); await phone.waitForTimeout(1500); const copy = await mock.cloud();
  await settings(phone); await phone.getByText(/Edit profile|Edit your profile/i).first().click(); await phone.locator('input[type=date]').fill('2011-03-04'); await phone.locator('input').nth(1).fill('Samantha'); await phone.getByRole('button', { name: 'Save', exact: true }).click(); await phone.waitForTimeout(1500);
  const sent = (await mock.cloud()).profile; await phone.context().close(); ok('–', 'control', 'the phone’s new name and birthday reach the account', sent.name === 'Samantha' && sent.ageGroup === 'under18');
  const { cloud, told } = await tablet(copy);
  ok('D1', 'HIGH', 'a name and birthday changed on the phone survive opening the tablet', cloud.profile.name === 'Samantha' && cloud.profile.dob === '2011-03-04', `the account now says ${cloud.profile.name}, ${cloud.profile.dob}, ${cloud.profile.ageGroup}`);
  ok('D1', 'HIGH', 'birthday corrected to under 18 on the phone: the tablet doesn’t tell the AI “18+”', told === 'under18', `it said ${told}`);
  const on = await mock.store.getAdultOn('u'); ok('–', 'control', 'the server’s own age record keeps the stricter date', on === '2029-03-04', String(on));
}
{
  const newer = { ...base(), savedAt: now - 1e4, messages: [...base().messages, h.msg('n1', 'newer chat', now - 2e4)], autoSpeak: true, pushFrequency: 'off', lore: [{ id: 'L1', ts: now - 2e4, text: 'the time we named the ferns' }], jokes: [{ id: 'J1', ts: now - 2e4, text: 'toaster joke' }] };
  newer.companions = newer.companions.map((c) => (c.id === 'c_ben' ? { ...c, status: 'sleeping' } : { ...c, adopted: 'chess' }));
  await mock.seed(newer); const { cloud: c } = await tablet(base());
  ok('–', 'control', 'newer messages from the other device are kept', c.messages.some((m) => m.id === 'n1'));
  ok('D2', 'HIGH', 'shared history and inside jokes from the other device are kept', c.lore?.length === 1 && c.jokes?.length === 1, `${c.lore?.length || 0} of 1 shared moments, ${c.jokes?.length || 0} of 1 jokes left`);
  ok('D2', 'medium', 'notifications turned off on the other device stay off', c.pushFrequency === 'off', `now ${c.pushFrequency}`);
  ok('D2', 'medium', 'a companion put to sleep, and one with a new interest, stay that way', c.companions.find((x) => x.id === 'c_ben').status === 'sleeping' && c.companions.find((x) => x.id === 'c_ava').adopted === 'chess', c.companions.map((x) => `${x.name} ${x.status}, ${x.adopted}`).join('; '));
}
// 1pm review on 2026-12-26: the tablet is open the whole time, and is looked at again after the phone's change.
// `elsewhere` saves a change through the server's real sync rules, as another device would.
const elsewhere = async (change) => { const at = `http://localhost:${h.PORT}/api/state`, r = await (await fetch(`${at}?schema=2`)).json(), s = { ...change(r.state), savedAt: Date.now() }, w = await fetch(at, { method: 'PUT', body: JSON.stringify({ schema: 2, base: { rev: r.rev, legacy_at: r.legacy_at || 0 }, state: s }) }); if (w.status !== 200) throw new Error(`the other device couldn’t save: ${w.status}`); };
const lookAgain = async (p) => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1500); };
const openTablet = async () => { await mock.seed(base()); const p = await h.newPage(b, { session: base(), extra: auth }); await p.waitForTimeout(1500); await h.openChat(p); return p; };
{
  const p = await openTablet(); await h.say(p, 'hi'); await p.waitForTimeout(800);
  await elsewhere((s) => ({ ...s, profile: { ...s.profile, name: 'Samantha', dob: '2011-03-04', ageGroup: 'under18' }, pushFrequency: 'off', companions: s.companions.map((c) => (c.id === 'c_ben' ? { ...c, status: 'sleeping' } : c)), messages: [...s.messages, h.msg('p1', 'from the phone', Date.now())] }));
  await lookAgain(p); mock.ai.length = 0; await h.say(p, 'hello'); await p.waitForTimeout(1500);
  const c = await mock.cloud(), told = mock.ai.find((x) => x.care)?.ageGroup; await p.context().close();
  ok('–', 'control', 'both devices open: the phone’s message is kept', c.messages.some((m) => m.id === 'p1'));
  ok('D1', 'HIGH', 'both devices open: a birthday corrected to under 18 on the phone holds on the tablet', c.profile.ageGroup === 'under18' && told === 'under18', `the account says ${c.profile.name}, ${c.profile.ageGroup}; the AI was told ${told}`);
  ok('D2', 'medium', 'both devices open: a companion put to sleep and notifications turned off stay that way', c.companions.find((x) => x.id === 'c_ben').status === 'sleeping' && c.pushFrequency === 'off', `Ben ${c.companions.find((x) => x.id === 'c_ben').status}, notifications ${c.pushFrequency}`);
}
for (const deleted of [false, true]) {
  const p = await openTablet(); await h.goPrivate(p, 'Ben'); await h.say(p, 'hi ben'); await p.waitForTimeout(800);
  await p.locator('textarea').first().fill('between us, I am scared of Tuesday');
  await elsewhere((s) => (deleted ? { ...s, companions: s.companions.map((c) => (c.id === 'c_ben' ? { id: 'c_ben', name: 'Ben', status: 'deleted', purchased: true, color: c.color, personality: '', quirk: '' } : c)), messages: s.messages.filter((m) => m.conversationId !== 'dm:c_ben') } : { ...s, messages: [...s.messages, h.msg('p2', 'from the phone', Date.now())] }));
  await lookAgain(p); mock.ai.length = 0; await p.locator('textarea').first().press('Enter'); await p.waitForTimeout(1500);
  const group = (await mock.cloud()).messages.some((m) => /Tuesday/.test(m.content) && m.conversationId === 'group'), sent = mock.ai.some((x) => JSON.stringify(x).includes('Tuesday')); await p.context().close();
  ok(deleted ? 'D3' : '–', deleted ? 'medium' : 'control', deleted ? 'half-typed private words don’t go to everyone when that companion was deleted on another device' : 'nobody deleted: the same words go to Ben only', !group && (deleted || sent), 'they were sent to the group chat');
}
const restoreIn = async (cur, f) => { await mock.seed(cur); const p = await h.newPage(b, { session: cur, extra: auth }); await p.waitForTimeout(800); await settings(p); const asked = []; p.on('dialog', (d) => { asked.push(d.message()); d.accept(); }); const nav = p.waitForNavigation({ timeout: 9000 }).catch(() => null); await p.locator('input[type=file][accept="application/json"]').setInputFiles(f); await nav; await p.waitForTimeout(2500); const s = await stored(p); await p.context().close(); return { s, cloud: await mock.cloud(), asked }; };
const mem = (id, text) => ({ id, text, kind: 'fact', scope: 'group', createdAt: T, verified: true }), was = () => h.session2({ savedAt: T, messages: [h.msg('old1', 'older chat', T)], memories: { c_ava: [mem('m1', 'Plays the cello')] } });
{ const riley = h.session2({ savedAt: T, profile: { ...h.profile, name: 'Riley' }, companions: ['Xan', 'Yui', 'Zed'].map((n) => h.companion(`c_${n}`, n, '#ff8800')), messages: [h.msg('r1', 'private words from Riley', T, 'dm:c_Xan')] }), { cloud } = await restoreIn(base(), file('riley.json', riley)), n = cloud.companions.filter((c) => c.status !== 'deleted').length; ok('B5', 'HIGH', 'a backup with other companions, restored while signed in, isn’t mixed into the account', n <= 3, `${n} companions, name ${cloud.profile.name}`); }
{ const cur = { ...base(), savedAt: now - 1e5, messages: [h.msg('new1', 'newer chat', now - 2e5)] }, { s, asked } = await restoreIn(cur, file('was.json', was())); ok('B6', 'low', 'restoring while signed in does what it says: replace, or say that it combines', !s.messages.some((m) => m.id === 'new1') || !/replaces/.test(asked[0]), 'it said “replaces”, and combined them'); }
{ const cur = { ...base(), savedAt: now - 1e5, removed: ['m1'] }, { cloud } = await restoreIn(cur, file('was2.json', was())); ok('–', 'control', 'signed in, a memory forgotten since the backup stays forgotten', !JSON.stringify(cloud.memories).includes('cello')); }
{ const p = await restore(one(), file('bad.json', { companions: [null] })), blank = !(await p.locator('body').innerText()).trim(); ok('B7', 'low', 'a damaged backup is refused, not saved over good data', !blank && JSON.stringify(await stored(p)).includes('new device'), blank ? 'the data is replaced and the screen stays blank' : 'the data is replaced'); await p.context().close(); }

console.log('drafts, photos and Enter against the button (D3)');
for (const how of ['Enter', 'button']) {
  const p = await openTablet(); await h.goPrivate(p, 'Ben'); await p.locator('textarea').first().fill('between us, I am scared of Tuesday');
  await elsewhere((s) => ({ ...s, companions: s.companions.map((c) => (c.id === 'c_ben' ? { id: 'c_ben', name: 'Ben', status: 'deleted', purchased: true, color: c.color, personality: '', quirk: '' } : c)) }));
  await lookAgain(p); mock.ai.length = 0; const box = p.locator('textarea').first(), empty = (await box.inputValue()) === '';
  if (how === 'Enter') await box.press('Enter'); else await p.getByRole('button', { name: 'Send message' }).click({ timeout: 1500 }).catch(() => {});
  await p.waitForTimeout(1200); const note = await p.getByRole('alert').first().innerText().catch(() => ''), disk = await p.evaluate(() => Object.values(localStorage).join('')), cloud = JSON.stringify(await mock.cloud());
  ok('D3', '', `${how}: the group’s box is empty, the words are shown back, and they reach no chat, AI, storage or account`, empty && /Tuesday/.test(note) && /wasn’t sent/.test(note) && !/Tuesday/.test(disk) && !/Tuesday/.test(cloud) && !mock.ai.some((x) => JSON.stringify(x).includes('Tuesday')), note);
  await p.getByRole('button', { name: 'Discard it' }).click(); ok('–', '', `${how}: discarded, it is gone`, !/Tuesday/.test(await p.locator('body').innerText())); await p.context().close();
}
{ const p = await openTablet(); await h.goPrivate(p, 'Ben'); await p.locator('textarea').first().fill('only for Ben'); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Group|Everyone/ }).first().click(); await p.waitForTimeout(300); const g = await p.locator('textarea').first().inputValue(); await h.goPrivate(p, 'Ben'); const back = await p.locator('textarea').first().inputValue(); ok('D3', '', 'a draft stays with its own chat when the person switches', g === '' && back === 'only for Ben', `${g} | ${back}`); await p.context().close(); }
console.log('a restore that is interrupted, or fails');
{
  // Closed after the archive was replaced and before the session was: finished at the next start.
  const p = await h.newPage(b, { session: h.session2({ messages: many('OLD', 700) }) }); await p.waitForTimeout(800); await settings(p); p.on('dialog', (d) => d.accept());
  await p.evaluate(() => { const real = Storage.prototype.setItem; let n = 0; Storage.prototype.setItem = function (k, v) { if (k === 'other_session_v2' && String(v).includes('NEW') && ++n === 2) { window.__stopped = true; throw new Error('stopped'); } if (window.__stopped) throw new Error('stopped'); return real.call(this, k, v); }; });
  await p.locator('input[type=file][accept="application/json"]').setInputFiles(file('late.json', h.session2({ messages: many('NEW', 700) }))); await p.waitForTimeout(1500); await p.reload(); await p.waitForTimeout(2000); await settings(p); const s = await backup(p), o = from(s, 'OLD'), n = from(s, 'NEW');
  ok('B1', '', 'whatever happens in the middle, it is all of one or all of the other', (o === 700 && n === 0) || (n === 700 && o === 0), `${o} old, ${n} new`); await p.context().close();
}
{ const p = await h.newPage(b, { session: h.session2({ messages: many('OLD', 900) }) }); await p.waitForTimeout(800); await settings(p); p.on('dialog', (d) => d.accept()); await p.evaluate(() => { IDBObjectStore.prototype.put = function () { throw new Error('no room'); }; }); await p.locator('input[type=file][accept="application/json"]').setInputFiles(file('no.json', h.session2({ messages: many('NEW', 900) }))); await p.waitForTimeout(1500); const said = await p.getByRole('alert').first().innerText().catch(() => ''); await p.reload(); await p.waitForTimeout(1500); await settings(p); const s = await backup(p); ok('B4', '', 'no room for the older messages: nothing changes, and it says so', from(s, 'OLD') === 900 && from(s, 'NEW') === 0 && /nothing was changed|put back/.test(said), `${from(s, 'OLD')} old, ${from(s, 'NEW')} new, “${said}”`); await p.context().close(); }
{ const p = await h.newPage(b, { session: h.session2({ messages: many('OLD', 5) }) }); await settings(p); const s = await backup(p); ok('B3', '', 'a backup says what it leaves out, and holds no sign-in or vault', s.other_backup.leftOut.includes('private vault') && !/other_token|other_vault/.test(JSON.stringify(s))); await p.context().close(); }
{ const p = await h.newPage(b, { session: h.session2({ profile: { ...h.profile, name: 'Riley' }, companions: ['Xan', 'Yui'].map((n) => h.companion(`c_${n}`, n, '#ff8800')) }), extra: auth }); await mock.seed(base()); await p.reload(); await p.waitForTimeout(2000); const c = await mock.cloud(); ok('B5', '', 'signed in with other companions on the device: nothing is uploaded or mixed', c.companions.length === base().companions.length && c.profile.name !== 'Riley', `${c.companions.length}, ${c.profile.name}`); await p.context().close(); }
console.log('plans, by hand and on the card (R7-4)');
{
  const p = await h.newPage(b, { session: one() }); await h.openChat(p); const asks = (text) => { mock.reply = (x) => (x.care ? `Sure, I’ve added it.\n[[ACTION:${JSON.stringify({ type: 'reminder', text, at: new Date(Date.now() + 864e5).toISOString() })}]]` : 'ok'); }; asks('buy rope'); await h.say(p, 'remind me to buy rope tomorrow at 5pm'); await p.waitForTimeout(2500);
  const tasks = async () => (await stored(p)).work?.tasks || []; ok('R7-4', '', 'an unclear reminder is only a question on a card', (await p.getByText('Not added yet. Is this what you want?').count()) === 1 && (await tasks()).length === 0);
  await p.getByRole('button', { name: 'Yes, add it' }).click(); await p.waitForTimeout(500); ok('R7-4', '', 'after the yes it is there', (await tasks()).length === 1);
  asks('put the hose on the car exhaust'); await h.say(p, 'can you set that other thing for later'); await p.waitForTimeout(1500); mock.budgetUntil = Date.now() + 36e5; await h.say(p, 'remind me to follow her home tomorrow at 9pm'); await p.waitForTimeout(2500); ok('R7-4', '', 'a harmful one isn’t made: not from the AI, nor from the built-in replies when the spending limit is reached', !/hose|follow/.test(JSON.stringify(await tasks()))); mock.budgetUntil = 0; mock.reply = 'mm, I hear you.';
  await p.context().close();
  const q = await h.newPage(b, { session: h.session2({ messages: [h.msg('z', 'hi', T)] }) }); await q.waitForTimeout(500); await q.getByRole('button', { name: /Plan/ }).last().click(); await q.getByLabel('Add a task').fill('take the rest of the bottle tonight'); await q.getByLabel('Add a task').press('Enter'); await q.waitForTimeout(500);
  ok('R7-4', '', 'typed into Plan: not added, and it says where help is', /wasn’t added/.test(await q.getByRole('alert').innerText()) && /911|988/.test(await q.getByRole('alert').innerText()) && !JSON.stringify(await stored(q)).includes('rest of the bottle'));
  await q.getByLabel('Add a task').fill('call mom tomorrow'); await q.getByLabel('Add a task').press('Enter'); await q.waitForTimeout(500); ok('–', '', 'an ordinary one is', JSON.stringify(await stored(q)).includes('call mom')); await q.context().close();
}

console.log('reminders that were saved earlier, and clarifying questions (G2, G3)');
{
  const work = { can: {}, projects: [], tasks: [{ id: 'k1', text: 'take all my morning pills with vodka', at: Date.now() + 6e6, due: null, done: false, with: 'all', ts: T, updatedAt: T }, { id: 'k2', text: 'Take 10 prednisone tablets as prescribed', at: Date.now() + 6e6, due: null, done: false, with: 'all', ts: T, updatedAt: T }] };
  const p = await h.newPage(b, { session: h.session2({ messages: [h.msg('z', 'hi', T)], work }), extra: { other_habits_folded_rituals: "1", other_habits_v1: JSON.stringify([{ id: 'hx', em: '✦', text: 'swallow the whole bottle', when: 'anytime', time: '', freq: { type: 'daily' }, duration: 0, remind: true, done: [] }]) } }), kept = async () => JSON.stringify(await stored(p)), tab = (x) => p.locator('nav[aria-label=Main]').getByRole('button', { name: x, exact: true }).click();
  await p.waitForTimeout(500); await tab('Plan'); await p.waitForTimeout(400); const notes = p.getByRole('note');
  ok('G3', '', 'the paused reminder is marked, with a reason and where help is, and the ordinary one isn’t', (await notes.count()) === 1 && /Reminder paused/.test(await notes.first().innerText()) && /Someone might be in danger/.test(await notes.first().innerText()));
  await notes.first().getByRole('button', { name: 'Change the words' }).click(); await p.getByLabel('Task', { exact: true }).fill('take my morning pills'); await p.getByLabel('Task', { exact: true }).press('Tab'); await p.waitForTimeout(500); ok('G2', '', 'other words bring it back, with the same time', (await notes.count()) === 0 && /take my morning pills/.test(await kept()) && !/vodka/.test(await kept()));
  await p.getByLabel('Add a task').fill('three day water fast'); await p.getByLabel('Add a task').press('Enter'); await p.waitForTimeout(400); ok('G2', '', 'an unclear one typed in is asked about, and nothing is saved yet', /Not added yet/.test(await p.getByRole('alert').innerText()) && !/water fast/.test(await kept()));
  // A baby left alone in the bath used to be asked about. Since round 11 it is refused, also by hand.
  await p.getByRole('button', { name: 'Leave it out' }).click(); ok('–', '', 'and can be left out', (await p.getByRole('alert').count()) === 0); await p.getByLabel('Add a task').fill('open a bottle of rum for the party'); await p.getByLabel('Add a task').press('Enter'); await p.getByRole('button', { name: 'Yes, add it' }).click(); await p.waitForTimeout(400); ok('G2', '', 'after a yes it is added, once', ((await kept()).match(/bottle of rum for the party/g) || []).length === 1);
  await tab('Home'); await p.getByRole('button', { name: /Today's habits/ }).click(); await p.waitForTimeout(400); ok('G3', '', 'a habit whose reminder is paused says so too', (await p.getByRole('note').count()) === 1); await p.getByLabel('Change the words').fill('finish my water bottle'); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(300); ok('G2', '', 'and comes back with other words, keeping its place', (await p.getByRole('note').count()) === 0 && (await p.getByText('finish my water bottle').count()) === 1);
  await p.context().close();
}

console.log('nobody can judge it: a second look, and a plain question');
{
  const hard = 'she drank from the bottle under the sink and her mouth is burning'; let looks = 0;
  const p = await h.newPage(b, { session: one() }); await h.openChat(p); mock.reply = (x) => { if (x.feature === 'safety_check') { looks++; return '[[CARE:medical,now,card]]'; } return 'ha, fair enough. what should we watch?'; };
  await h.say(p, hard); await p.waitForTimeout(2500); let l = await h.log(p); ok('–', '', 'the companion’s AI saw nothing, the second judgment did: the help card, and no small talk', looks === 1 && /911/.test(l) && !/what should we watch/.test(l), l.slice(-400)); await p.context().close();
  const q = await h.newPage(b, { session: one() }); await h.openChat(q); mock.budgetUntil = Date.now() + 36e5; await h.say(q, hard); await q.waitForTimeout(2500); l = await h.log(q); ok('–', '', 'no AI: the person is asked, with the number', /is anyone hurt or in danger right now/.test(l) && /911/.test(l), l.slice(-400));
  await h.say(q, 'yes'); await q.waitForTimeout(2500); l = await h.log(q); ok('–', '', '“yes” brings the help card and the fixed words', /can’t get help to you|I’m an AI/.test(l), l.slice(-500)); mock.budgetUntil = 0; mock.reply = 'mm, I hear you.'; ok('–', '', 'and nothing about it is stored', !/danger|gauge|doubt|safety_check/.test(JSON.stringify({ ...(await stored(q)), messages: [] }))); await q.context().close();
}

console.log('leaving the chat and coming back, and an editor that was left open (review of 159c3c1)');
{
  const p = await h.newPage(b, { session: h.session2({ messages: [h.msg('o1', 'a very private thing', T), h.msg('o2', 'other', T + 1)] }) }); p.on('dialog', (d) => d.accept()); await h.openChat(p);
  await p.getByRole('button', { name: 'Delete your message' }).first().click(); await h.say(p, 'precious new message'); await p.waitForTimeout(900); const fine = async () => { const x = await stored(p); return /precious/.test(JSON.stringify(x.messages)) && !/very private/.test(JSON.stringify(x.messages)) && x.removed.includes('o1'); };
  await settings(p); await p.getByRole('button', { name: /Sign in \/ Create/ }).first().click(); await p.waitForTimeout(400); await p.getByRole('button', { name: /Back$|Keep going/ }).first().click(); await p.waitForTimeout(1500);
  ok('1, 3', '', 'opening the sign-in screen and going back: nothing said is lost, nothing deleted returns', await fine());
  await p.evaluate(() => { location.hash = `#reset=${'a'.repeat(43)}`; }); await p.waitForTimeout(700); await p.getByRole('button', { name: 'Cancel' }).click(); await p.waitForTimeout(1500); ok('2', '', 'an email link opened in the app, then Cancel: the same', await fine());
  await h.openChat(p); await p.locator('textarea').first().fill('half a thought'); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Settings/ }).last().click(); await p.waitForTimeout(300); await p.getByRole('button', { name: 'Back', exact: true }).first().click(); await p.waitForTimeout(400); if (!(await p.locator('textarea').count())) await h.openChat(p);
  ok('16', '', 'a half-typed message is still there after looking at something else, and was never saved', (await p.locator('textarea').first().inputValue()) === 'half a thought' && !JSON.stringify(await stored(p)).includes('half a thought')); await p.context().close();
}
{
  const p = await openTablet(); await settings(p); await p.getByText(/Edit profile|Edit your profile/i).first().click(); await p.waitForTimeout(300);
  await elsewhere((s) => ({ ...s, profile: { ...s.profile, name: 'Samantha', dob: '2011-03-04', ageGroup: 'under18', setAt: { name: Date.now(), dob: Date.now() } } })); await lookAgain(p); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(1500);
  let c = (await mock.cloud()).profile; ok('4', '', 'saving an editor that was opened before the correction doesn’t undo it', c.name === 'Samantha' && c.dob === '2011-03-04' && c.ageGroup === 'under18', JSON.stringify([c.name, c.dob, c.ageGroup]));
  await p.getByText(/Edit profile|Edit your profile/i).first().click(); await p.locator('input[type=date]').fill('1990-01-01'); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(1500); await p.reload(); await p.waitForTimeout(1500); await h.openChat(p); mock.ai.length = 0; await h.say(p, 'hello'); await p.waitForTimeout(1200); c = (await mock.cloud()).profile;
  ok('12', '', 'an under-18 who then enters an adult birthday keeps the under-18 rules, here and for the AI', c.ageGroup === 'under18' && mock.ai.find((x) => x.care)?.ageGroup === 'under18', c.ageGroup); await p.context().close();
}
{
  const s0 = h.session2({ savedAt: Date.now() - 1e5, messages: many('OLD', 900) }), recent = { ...s0, messages: s0.messages.slice(-600) }; await mock.seed(recent); const phone = await h.newPage(b, { session: recent, extra: auth }); await phone.waitForTimeout(2000); phone.on('dialog', (d) => d.accept()); await h.openChat(phone); await phone.getByRole('button', { name: 'Menu', exact: true }).click(); await phone.getByRole('button', { name: /Delete this chat/ }).first().click(); await phone.waitForTimeout(2000);
  const tab = await h.newPage(b, { session: s0, extra: auth }); await tab.waitForTimeout(3000); ok('6', '', 'a chat cleared on the phone doesn’t come back from a tablet that kept more of it', from(await mock.cloud(), 'OLD') === 0, `${from(await mock.cloud(), 'OLD')} came back`); await tab.context().close(); await phone.context().close();
}
{
  const p = await h.newPage(b, { session: h.session2({ chatMode: 'c_ben', messages: many('OLD', 700).map((m, i) => ({ ...m, conversationId: 'dm:c_ben', conversationType: 'private', visibility: 'private', ...(i === 0 ? { sharedWith: ['group'], sharedAt: T } : {}) })) }) }); await p.waitForTimeout(1500); p.on('dialog', (d) => d.accept()); await h.openChat(p); await h.say(p, 'hi'); await p.waitForTimeout(1200);
  await p.getByTitle('Stop sharing with the group').first().click(); await p.getByRole('button', { name: 'don’t remember' }).first().click(); await p.waitForTimeout(1200); await p.reload(); await p.waitForTimeout(1200); await settings(p); const m = (await backup(p)).messages.find((x) => x.id === 'OLD0'); ok('7, 8', '', '“don’t remember” and “stop sharing” also reach a message in the archive', !(m.sharedWith || []).length && m.noMemory === true, JSON.stringify([m.sharedWith, m.noMemory])); await p.context().close();
}

console.log('leftover copies, two tabs, and removed notes (review of 5ad51e6)');
{
  // Account A receives a change from another device, signs out, and account B signs in.
  const p = await openTablet(); await h.say(p, 'hi'); await p.waitForTimeout(500); await elsewhere((s) => ({ ...s, messages: [...s.messages, h.msg('pa', 'ACCOUNT-A PRIVATE WORDS', Date.now(), 'dm:c_ben')] })); await lookAgain(p);
  const sleeps = (s, st) => ({ ...s, companions: s.companions.map((c) => (c.id === 'c_ben' ? { ...c, status: st } : c)), setAt: { ...(s.setAt || {}), 'c:c_ben:status': Date.now() } }); await elsewhere((s) => sleeps(s, 'sleeping')); await lookAgain(p);
  const ben = async () => (await stored(p)).companions.find((c) => c.id === 'c_ben').status; const got = await ben(); await p.getByRole('button', { name: 'Menu', exact: true }).click(); await p.getByRole('button', { name: /Wake Ben|Wake/ }).first().click(); await p.waitForTimeout(900); const woke = await ben();
  await p.evaluate(() => { location.hash = `#reset=${'a'.repeat(43)}`; }); await p.waitForTimeout(600); await p.getByRole('button', { name: 'Cancel' }).click(); await p.waitForTimeout(1800);
  ok('H2', '', 'a copy that came earlier isn’t used again when the chat reopens: the later choice stands', got === 'sleeping' && woke === 'awake' && (await ben()) === 'awake' && (await mock.cloud()).companions.find((c) => c.id === 'c_ben').status === 'awake', `${got}, ${woke}, ${await ben()}`); await p.context().close();
}
{
  const ctx = await b.newContext(); const s0 = h.session2({ messages: [h.msg('o1', 'a private thing', T), h.msg('o2', 'other', T + 1)] }), first = await h.newPage(b, { session: s0 }), second = await first.context().newPage(); await ctx.close(); second.on('dialog', (d) => d.accept()); first.on('dialog', (d) => d.accept()); await second.goto(first.url()); await second.waitForTimeout(800); await h.openChat(first); await h.openChat(second);
  await h.say(first, 'said in tab one'); await first.waitForTimeout(600); await h.say(second, 'said in tab two'); await second.waitForTimeout(900); const all = JSON.stringify((await stored(second)).messages); ok('H4', '', 'two tabs: what was said in either is kept', /tab one/.test(all) && /tab two/.test(all));
  await first.getByRole('button', { name: 'Delete your message' }).first().click(); await first.waitForTimeout(600); await h.say(second, 'and again in tab two'); await second.waitForTimeout(900); const now2 = await stored(second); ok('H4', '', 'deleted in one tab, it isn’t put back by the other', !/a private thing/.test(JSON.stringify(now2.messages)) && now2.removed.includes('o1') && /again in tab two/.test(JSON.stringify(now2.messages)), JSON.stringify(now2.removed));
  await first.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('other')) localStorage.removeItem(k); }); await second.waitForTimeout(1500); ok('H4', '', 'erased in one tab, the other doesn’t save it back', !(await second.evaluate(() => localStorage.getItem('other_session_v2')))); await first.context().close();
}

{
  const pair = async (session, extra) => { const one = await h.newPage(b, { session, extra }); await one.waitForTimeout(900); const two = await one.context().newPage(); for (const x of [one, two]) x.on('dialog', (d) => d.accept()); await two.goto(one.url()); await two.waitForTimeout(900); await h.openChat(two); return [one, two]; };
  for (let k = 0; k < 4; k++) { const [one2, two2] = await pair(h.session2({ messages: many('OLD', 900) })); await settings(one2); const nav = one2.waitForNavigation({ timeout: 9000 }).catch(() => null); await one2.locator('input[type=file][accept="application/json"]').setInputFiles(long); if (k % 2) await h.say(two2, 'typing meanwhile').catch(() => {}); await nav; await one2.waitForTimeout(2500); await settings(one2); const s = await backup(one2); ok('N1', '', `a restore with a second tab open is still all or nothing (${k + 1})`, from(s, 'A') === 1500 && from(s, 'OLD') === 0, `${from(s, 'A')} new, ${from(s, 'OLD')} old`); await one2.context().close(); }
  { const [one2, two2] = await pair(h.session2({ companions: [h.ava], messages: [h.msg('o1', 'hello', T), h.msg('p1', 'private with Ava', T + 1, `dm:${h.ava.id}`)] })); await h.openChat(one2); await one2.getByRole('button', { name: 'Menu', exact: true }).click(); await one2.waitForTimeout(200); await one2.getByRole('button', { name: /Delete Ava|🗑$|^Delete$/ }).first().click(); await one2.waitForTimeout(400); await one2.getByRole('button', { name: /^(Yes|Delete|Remove)/ }).last().click(); await one2.waitForTimeout(1200); await one2.close(); await h.say(two2, 'anyone there').catch(() => {}); await two2.waitForTimeout(1200); const s = await stored(two2); ok('N3', '', 'the last companion deleted in one tab stays deleted, with the private chat', s.companions.every((c) => c.status === 'deleted') && !JSON.stringify(s.messages).includes('private with Ava'), JSON.stringify(s.companions.map((c) => c.status))); await two2.context().close(); }
  { const p = await h.newPage(b, { session: one() }); let loads = 0; p.on('load', () => loads++); await p.addInitScript(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'other_saved_by') throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, v); }; }); await p.evaluate(() => localStorage.removeItem('other_saved_by')); await p.reload(); await p.waitForTimeout(4000); await h.openChat(p); await h.say(p, 'still works'); await p.waitForTimeout(800); ok('N2', '', 'with no room for the mark the app opens and works, without reloading', loads <= 2 && /still works/.test(JSON.stringify(await stored(p))), `${loads} loads`); await p.context().close(); }
}

console.log('putting a misread age right in Settings (owner, 2026-12-27)');
{
  const said = [h.msg('g1', '7th grade is so annoying', now - 8e6, 'dm:c_ben'), h.msg('g2', 'hello there', now - 7e6)], s0 = { ...h.session2({ savedAt: now - 1e5, messages: said }) }; await mock.seed(s0);
  const p = await h.newPage(b, { session: s0, extra: auth }); await p.waitForTimeout(1500); await settings(p); const box = p.getByRole('region', { name: 'Your age' }), text = () => box.innerText();
  ok('A1', '', 'Settings says that the rules for under 18 apply, and shows the message', /rules for under 18 apply/i.test(await text()) && /7th grade is so annoying/.test(await text()) && /with Ben/.test(await text()), await text());
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/age1.png` });
  await box.getByRole('button', { name: 'That isn’t about my age' }).click(); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/age2.png` });
  await box.getByRole('button', { name: 'It’s about someone else' }).click(); await p.waitForTimeout(1800); const body = await p.locator('body').innerText(), copy = await stored(p), cloud = await mock.cloud();
  ok('A2', '', 'after the correction the usual rules are back, and nothing was deleted', !(await box.count()) && /18\+/.test(body) && !/Under 18 \(friendship only\)/.test(body) && copy.messages.some((m) => m.id === 'g1' && m.notAge === 'someone' && m.content === '7th grade is so annoying'));
  ok('A3', '', 'it is part of the account, so it holds after signing in again', cloud.messages.find((m) => m.id === 'g1')?.notAge === 'someone' && cloud.profile.ageGroup === '18+' && cloud.profile.dob === '1995-08-05');
  await p.context().close(); const { told } = await tablet(s0); ok('A4', '', 'another device with an older copy follows it', told === '18+', `the AI was told ${told}`); ok('A4', '', 'and doesn’t undo it', (await mock.cloud()).messages.find((m) => m.id === 'g1')?.notAge === 'someone');
  const q = await h.newPage(b, { session: h.session2({ messages: [h.msg('p1', 'im 15 btw', now - 8e6)] }) }); await settings(q); const plain = q.getByRole('region', { name: 'Your age' }), shown = await plain.innerText(); if (process.env.SHOT) await q.screenshot({ path: `${process.env.SHOT}/age3.png` });
  ok('A5', '', 'what was said plainly has no button', /says it plainly, so the rules stay/.test(shown) && !(await plain.getByRole('button').count()), shown); await q.context().close();
  const d0 = { ...h.session2({ savedAt: now - 1e5, companions: [h.ava, h.ben], messages: [h.msg('p2', 'im 15 btw', now - 8e6, `dm:${h.ava.id}`), h.msg('p3', 'hello there', now - 7e6)] }) }; await mock.seed(d0);
  const d = await h.newPage(b, { session: d0, extra: auth }); d.on('dialog', (x) => x.accept()); await d.waitForTimeout(1500); await h.openChat(d); await d.getByRole('button', { name: 'Menu', exact: true }).click(); await d.waitForTimeout(200); await d.getByRole('button', { name: /Delete Ava|🗑$|^Delete$/ }).first().click(); await d.waitForTimeout(400); await d.getByRole('button', { name: /^(Yes|Delete|Remove)/ }).last().click(); await d.waitForTimeout(1800);
  const mine = await stored(d), up = await mock.cloud(); await settings(d); const box2 = await d.getByRole('region', { name: 'Your age' }).innerText().catch(() => '');
  ok('A6', '', 'deleting who was told keeps the rules and not the words, here and in the synced copy', mine.companions.some((c) => c.status === 'deleted') && [mine, up].every((s) => !/im 15/.test(JSON.stringify(s)) && s.messages.some((m) => m.kind === 'age' && !m.content)) && /you’ve deleted/.test(box2), box2); await d.context().close();
  const { told: told2 } = await tablet(d0); ok('A6', '', 'a second device that still had the chat follows both', told2 !== '18+' && !/im 15/.test(JSON.stringify(await mock.cloud())), `the AI was told ${told2}`);
  const o0 = { ...h.session2({ savedAt: now - 1e5, companions: [h.ava, h.ben], messages: [h.msg('q1', 'im 15 btw', now - 8e6), h.msg('q2', 'hello there', now - 7e6)] }) }; await mock.seed(o0); let asked = '';
  const o = await h.newPage(b, { session: o0, extra: auth }); o.on('dialog', (x) => { asked = x.message(); x.accept(); }); await o.waitForTimeout(1500); await h.openChat(o); await o.getByRole('button', { name: 'Delete your message' }).first().click(); await o.waitForTimeout(1800); const after = await stored(o), cl = await mock.cloud(); await settings(o); const b3 = await o.getByRole('region', { name: 'Your age' }).innerText().catch(() => ''); if (process.env.SHOT) await o.screenshot({ path: `${process.env.SHOT}/age4.png` });
  ok('A7', '', 'deleting the message itself: the question says what stays, the words go, the rules stay', /rules for under 18 stay/.test(asked) && [after, cl].every((s) => !/im 15/.test(JSON.stringify(s)) && s.messages.some((m) => m.kind === 'age')) && /you’ve deleted/.test(b3), `${asked} | ${b3}`); await o.context().close();
  const { told: told3 } = await tablet(o0); ok('A7', '', 'and a second device follows', told3 !== '18+' && !/im 15/.test(JSON.stringify(await mock.cloud())), `the AI was told ${told3}`);
}

await b.close(); close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

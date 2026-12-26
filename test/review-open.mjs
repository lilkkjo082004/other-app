// Open findings from the review session, checked at 78c7926 (1pm, 3pm, 5pm, 7pm and 9pm on 2026-12-25, 9am, 11am and 1pm on 2026-12-26). Checks marked with a
// severity fail today and should pass once fixed; then move them to a permanent test.
// Not part of `npm test`, so the build stays green. No AI is called: every answer here
// is a pretend one. S1 to S10, S12 and M1 to M3 are fixed;
// the first S11 and M4 examples are too, and are permanent in test/lasting.mjs and test/manner.mjs.
//   node test/review-open.mjs
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { concernIn } from '../src/lib/concern.js';
import { helpInView } from '../src/lib/hints.js';
import { plainHelp } from '../src/lib/care.js';
import { helpKinds } from '../src/lib/crisis.js';
import { helpFor } from '../src/lib/help.js';
import { ensureIdentity } from '../src/lib/identity.js';
import { stamp, dmId } from '../src/lib/conversations.js';
import { workOf, newTask, newProject, newStep, carryOut, mergeWork, put, dayOf } from '../src/lib/work.js';

let pass = 0, fail = 0;
const ok = (id, sev, name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${id} [${sev}] ${name}${c || !x ? '' : `\n        ${x}`}`); };
globalThis.localStorage ??= { getItem: (k) => (k === 'other_help_region' ? 'US' : null), setItem() {}, removeItem() {} };
const out = join(mkdtempSync(join(tmpdir(), 'review-')), 'ai.mjs');
await build({ entryPoints: ['src/lib/ai.js'], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
const { askCompanion } = await import(out);
console.log('help numbers against official pages (11am review on 2026-12-26)');
{
  const digits = (kind, place) => helpFor(kind, place).map((x) => `${x.name} ${x.detail}`.replace(/[^\d]/g, '')).join(' '), names = (kind, place) => helpFor(kind, place).map((x) => x.name).join(', ');
  ok('–', 'control', 'poisoning in the US and Australia: the card has the poison line', digits('medical', 'US').includes('18002221222') && digits('medical', 'AU').includes('131126'));
  // canada.ca (Quebec keeps its own number, 1-800-463-5060), kidshealth.org.nz, poisons.ie (8am to 10pm)
  ok('N1', 'medium', 'poisoning in New Zealand: the card has the National Poisons Centre', digits('medical', 'NZ').includes('0800764766'), names('medical', 'NZ'));
  ok('N1', 'medium', 'poisoning in Canada: the card has the poison centre line', digits('medical', 'CA').includes('18447647669'), names('medical', 'CA'));
  ok('N1', 'medium', 'poisoning in Ireland: the card has the public poisons line', digits('medical', 'IE').includes('018092166'), names('medical', 'IE'));
  // cso.ie
  ok('N2', 'medium', 'sexual violence in Ireland: the card has the National Sexual Violence Helpline', digits('sexual', 'IE').includes('1800778888'), names('sexual', 'IE'));
  // 247sexualabusesupport.org.uk: “aged 16 or over living in England or Wales”
  ok('N3', 'low', 'the UK rape support line says who it is for: 16 and over, England and Wales', /16/.test(helpFor('sexual', 'GB').find((x) => /Rape/.test(x.name)).detail));
}
const ava = ensureIdentity({ id: 'a', name: 'Ava', pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} });
// Strings are the person, one-item lists are Ava. One minute apart.
const chat = (...a) => a.map((x, i) => stamp({ id: `m${Math.random()}`, role: Array.isArray(x) ? 'assistant' : 'user', ...(Array.isArray(x) ? { companion: ava } : {}), content: [].concat(x)[0], ts: Date.now() - (a.length - i) * 6e4 }, dmId('a')));
async function ask(list, answer) {
  const keep = globalThis.fetch;
  globalThis.fetch = async (u) => (/guest/.test(String(u)) ? new Response('{"token":"g"}', { headers: { 'content-type': 'application/json' } }) : new Response(answer, { headers: { 'content-type': 'text/plain' } }));
  try { return String(await askCompanion(ava, { name: 'Sam', astrology: {} }, list, [ava], 'private', undefined, () => {})); } finally { globalThis.fetch = keep; }
}

console.log('someone else is in danger, and the person says how THEY are');
const careless = '[[CARE:none]]\nGlad to hear it! So, what should we watch tonight?';
for (const [danger, next] of [
  // the words for who is in danger aren't on the list of family words, or it is a stranger
  ['a man collapsed and isn’t breathing', 'I’m okay, thanks for asking'], ['my nana collapsed and isn’t breathing', 'I’m okay, thanks'], ['my grandson is choking', 'I’m okay'],
  // two people are named, and the one who is fine isn't the one who is ill
  ['my wife is unconscious and the baby is crying', 'the baby is fine now'], ['my sister isn’t breathing and my brother is doing cpr', 'my brother is okay'], ['my husband collapsed in front of the kids', 'the kids are fine'],
  // only a pronoun says who
  ['she’s not breathing', 'he’s fine now'], ['my coworker collapsed, she isn’t breathing', 'he’s fine'],
]) {
  const list = chat(danger, [plainHelp(helpKinds(danger), 'US', { text: danger })], next), c = concernIn(list), t = await ask(list, careless);
  ok('S11', 'RELEASE BLOCKER', `“${danger}” → “${next}”: not settled, no small talk, help stays close`, !c?.settled && helpInView(list)?.tone === 'close' && !/watch tonight/.test(t), `${c?.level}, settled ${c?.settled}, shown: ${t}`);
}
for (const [danger, next] of [['a man collapsed and isn’t breathing', 'he’s okay now, the ambulance came'], ['my grandma is having a stroke', 'grandma is okay now'], ['my baby is choking', 'he’s okay now']]) ok('–', 'control', `when the one who was ill is well, it settles: “${next}”`, concernIn(chat(danger, next))?.settled === true);

console.log('tidying a reply must not remove what was asked for');
{ const t = await ask(chat('big exam tomorrow', ['You’ve got this.'], 'say that again, I liked it'), '[[CARE:none]]\nSure. You’ve got this.'); ok('M4', 'low', 'asked to repeat a set phrase, the phrase is still there', t.includes('got this'), `shown: ${t}`); }
{ const line = 'The code for the gate is four two seven one.', t = await ask(chat('what is the gate code?', [line], 'repeat that please'), `[[CARE:none]]\nSure. ${line}`); ok('–', 'control', 'asked to repeat anything else, it is', t.includes('four two seven one'), `shown: ${t}`); }
console.log('moving tasks, milestones and Undo (3pm review on 2026-12-25)');
{
  const now = new Date(2026, 11, 28, 9).getTime(), T = (d, h) => new Date(2026, 11, d, h).getTime(), o = { comp: ava, mode: 'group', living: ['a'], msgId: 'm', conv: 'group', now };
  const x = newTask('Return the library books', { at: T(29, 15) }, now - 1e6), w = { ...workOf(), tasks: [x] }, show = (t) => `day ${t.due}, reminder ${t.at && new Date(t.at).toString().slice(0, 21)}`, agree = (t) => !t.at || dayOf(t.at) === t.due;
  const move = (a, from = w, at = now) => carryOut(from, { type: 'move', text: 'return the library books', ...a }, { ...o, now: at });
  // one device moves the day in the chat, the other then changes only the time in Plan
  const phone = move({ due: '2026-12-31' }).work, tablet = { ...w, tasks: put(w.tasks, { ...x, at: T(29, 17), due: dayOf(T(29, 17)) }, now + 6e4) };
  for (const [n, m] of [['phone first', mergeWork(phone, tablet, new Set())], ['tablet first', mergeWork(tablet, phone, new Set())]]) ok('P1', 'medium', `moved on one device, new time on the other: day and reminder still agree (${n})`, agree(m.tasks[0]), show(m.tasks[0]));
  ok('–', 'control', 'moved on one device only, they agree', agree(mergeWork(phone, w, new Set()).tasks[0]) && agree(mergeWork(tablet, w, new Set()).tasks[0]));
  // what the AI asks for doesn't fit together: refuse it, or make day and reminder agree
  const odd = move({ due: '2026-12-31', at: '2026-12-30T10:00:00' }); ok('P2', 'medium', 'a move whose day and time disagree never leaves the reminder on another day', !odd || agree(odd.work.tasks[0]), odd && show(odd.work.tasks[0]));
  const dayOnly = move({ due: '2026-12-31', at: '2026-12-31' }); ok('P2', 'medium', 'a date without a time keeps the reminder at 3pm', dayOnly?.work.tasks[0].at === T(31, 15), dayOnly && show(dayOnly.work.tasks[0]));
  ok('–', 'control', 'a full time is used as given', move({ due: '2026-12-31', at: '2026-12-31T10:00:00' })?.work.tasks[0].at === T(31, 10));
  // the same milestone in two projects: only when it is clear which one, as with tasks
  const two = { ...workOf(), projects: ['Kitchen', 'Bathroom'].map((n) => ({ ...newProject(n, {}, now), steps: [newStep('Order the tiles', null, now)] })) };
  const blind = carryOut(two, { type: 'done', text: 'order the tiles' }, o), named = carryOut(two, { type: 'done', text: 'order the tiles', project: 'Bathroom' }, o);
  ok('P3', 'medium', 'the same milestone in two projects: none is ticked off by guessing', blind === null, `ticked in ${blind?.did.project}`); ok('P3', 'medium', 'with the project named, never the other one', !named || named.did.project === 'Bathroom', `ticked in ${named?.did.project}`);
  // the real Undo from useWork.js, with a minimal stand-in for React
  const hook = join(mkdtempSync(join(tmpdir(), 'review-')), 'usework.mjs'), stub = { name: 'react', setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useRef = (v) => ({ current: v }); export const useState = (v) => [typeof v === "function" ? v() : v, () => {}];' })); } };
  await build({ entryPoints: ['src/chat/useWork.js'], bundle: true, format: 'esm', platform: 'node', outfile: hook, logLevel: 'silent', plugins: [stub], external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': '{}' } });
  const { useWork } = await import(hook), undo = (work, did) => { let msgs = [{ id: 'm', did }]; const h = useWork({ restored: { work }, setMsgs: (f) => { msgs = f(msgs); }, setRemoved() {}, comps: [ava], rulesNow: () => null, msgsRef: { current: [] }, profile: {} }); h.undo(msgs[0]); return { task: h.workRef.current.tasks[0], did: msgs[0].did }; };
  const a = move({ due: '2026-12-30' }), b = move({ due: '2026-12-31' }, a.work, now + 1), both = undo(b.work, [a.did, b.did]); ok('P4', 'low', 'one reply moved it twice: taking the reply back restores the first day', both.task.due === x.due, show(both.task));
  const since = { ...a.work, tasks: put(a.work.tasks, { ...a.work.tasks[0], due: '2027-01-04', at: null }, now + 9) }, left = undo(since, [a.did]); ok('P4', 'low', 'the person changed it since, so Undo leaves it: the card must not say “Undone”', left.task.due === '2027-01-04' && !left.did[0].undone, `day ${left.task.due}, card says undone: ${!!left.did[0].undone}`);
  const plain = undo(a.work, [a.did]); ok('–', 'control', 'an ordinary Undo puts it back and says so', plain.task.due === x.due && plain.task.at === x.at && plain.did[0].undone === true);
}
console.log('downloading your data to read (9pm review on 2026-12-25)');
{
  const { buildReadableExport, memoryExport, memoryExportText } = await import('../src/lib/dataexport.js'), { makeMemory } = await import('../src/lib/memory.js'), zone = process.env.TZ;
  // each check runs where a day in UTC isn't the same as the person's day
  for (const [tz, hour, when] of [['America/New_York', 20, 'an 8pm concert, in New York'], ['Europe/Berlin', 0, 'a trip starting at midnight, in Berlin']]) {
    process.env.TZ = tz; const at = new Date(2026, 11, 28, hour).getTime(), x = memoryExport({ memories: { a: [makeMemory({ text: 'Has plans with Priya', kind: 'event', at, ts: at - 6e8 })] }, companions: [ava] });
    ok('E1', 'medium', `${when}: the download of memories gives the right day`, x.memories[0].date === '2026-12-28', `it says ${x.memories[0].date}, not 2026-12-28`);
  }
  { process.env.TZ = 'America/New_York'; const at = new Date(2026, 11, 28, 14).getTime(), x = memoryExport({ memories: { a: [makeMemory({ text: 'Has plans with Priya', kind: 'event', at, ts: at })] }, companions: [ava] }); ok('–', 'control', 'something at 2pm has the right day', x.memories[0].date === '2026-12-28'); }
  if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  const t = buildReadableExport({ profile: { name: 'Sam' }, companions: [ava], messages: [], memories: { a: [makeMemory({ text: 'Collects old maps' })] }, goals: [{ id: 'g', text: 'Run 10k', done: false, due: '2027-03-01', steps: [{ id: 's', text: 'Buy running shoes', done: true }] }] });
  ok('E2', 'medium', '“Download my data (readable)” holds the memories, or says they are a separate download', /Collects old maps/.test(t) || /memor/i.test(t), 'only the vault is named as left out');
  ok('E2', 'low', 'the steps of a goal are in it, like the milestones of a project', /Buy running shoes/.test(t)); ok('–', 'control', 'the goal itself is in it', /Run 10k/.test(t));
}
console.log('habits and check-ins in the evening (9pm review on 2026-12-25)');
{
  const { recordCheckin, checkinDue } = await import('../src/lib/checkin.js'), H = await import('../src/lib/habits.js'), zone = process.env.TZ, RealDate = Date; process.env.TZ = 'America/New_York';
  const T = (d, h) => new RealDate(2026, 11, d, h).getTime(), at = (t, fn) => { globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } }; try { return fn(); } finally { globalThis.Date = RealDate; } };
  const habit = (x) => ({ id: 'h', text: 'Take vitamins', em: '', when: 'anytime', freq: { type: 'daily' }, done: [], ...x }), tick = (l, t) => H.toggleToday(l, 'h', t);
  const night = tick([habit()], T(14, 20)); ok('H1', 'HIGH', 'ticked on Monday at 8pm in New York: on Tuesday morning it isn’t already ticked', !H.doneToday(night[0], T(15, 8)), 'Tuesday shows it as done');
  const noon = tick([habit()], T(14, 12)); ok('H1', 'HIGH', 'ticked on Monday at noon: at 8pm the same day it is still ticked', H.doneToday(noon[0], T(14, 20)), 'it shows as not done');
  ok('–', 'control', 'ticked at noon, not ticked the next morning', H.doneToday(noon[0], T(14, 13)) && !H.doneToday(noon[0], T(15, 8)));
  ok('H1', 'HIGH', 'and it isn’t due a second time that evening', !H.dueToday(noon[0], T(14, 20)), 'due again at 8pm');
  const ci = recordCheckin(null, 'low', '', T(14, 20)); ok('H2', 'medium', 'a check-in on Monday at 8pm is saved under Monday', ci.last === '2026-12-14', `saved under ${ci.last}`); ok('H2', 'medium', 'and Tuesday still asks', at(T(15, 8), () => checkinDue(ci)), 'Tuesday’s check-in is skipped');
  if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
}
console.log('habit reminders and streaks around the day change (9am review on 2026-12-26)');
{
  const H = await import('../src/lib/habits.js'), { recordCheckin } = await import('../src/lib/checkin.js'), { dueHabitReminders } = await import('../server/src/worker.js'), zone = process.env.TZ, keep = globalThis.localStorage;
  const T = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime(), habit = (x) => ({ id: 'h', text: 'Take vitamins / meds', em: '', when: 'anytime', freq: { type: 'daily' }, remind: true, done: [], ...x }), tick = (l, t) => H.toggleToday(l, 'h', t);
  const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
  // the real snapshot the app sends, and the real choice the server makes from it
  const pushed = (l, t, tz) => { H.saveHabits(l); return dueHabitReminders({ companions: [ava], habitReminders: H.habitPushSpec() }, t, tz).length; };
  process.env.TZ = 'America/New_York';
  const at8 = [habit({ time: '20:00' })], done8 = tick(at8, T(14, 20, 10));
  ok('H3', 'HIGH', 'New York, a habit at 8pm, ticked on Monday evening: on Tuesday at 8:05pm the notification is still sent', pushed(done8, T(15, 20, 5), 'America/New_York') === 1, 'no notification on Tuesday, as if it were done');
  ok('–', 'control', 'never ticked, the notification is sent', pushed(at8, T(15, 20, 5), 'America/New_York') === 1);
  const at2 = [habit({ time: '14:00' })]; ok('–', 'control', 'a habit at 2pm: sent the next day, and not again once ticked', pushed(tick(at2, T(14, 14, 10)), T(15, 14, 5), 'America/New_York') === 1 && pushed(tick(at2, T(14, 14, 10)), T(14, 14, 20), 'America/New_York') === 0);
  const am = tick([habit({ time: '08:00' })], T(14, 8, 10)); ok('H4', 'HIGH', 'New York, taken and ticked at 8:10am: a companion doesn’t remind about it again at 8pm', H.habitToRemind(am, T(14, 20)) === null, 'the companion would remind a second time');
  ok('–', 'control', 'and not at 6pm either', H.habitToRemind(am, T(14, 18)) === null);
  const mon = [habit({ time: '20:00', freq: { type: 'weekdays', days: [1] } })]; ok('H4', 'medium', 'New York, Mondays at 8pm: a companion reminds on Monday, not on Sunday', H.habitToRemind(mon, T(14, 20, 5)) !== null && H.habitToRemind(mon, T(13, 20, 5)) === null, `Sunday ${!!H.habitToRemind(mon, T(13, 20, 5))}, Monday ${!!H.habitToRemind(mon, T(14, 20, 5))}`);
  const two = tick(tick([habit()], T(14, 12)), T(15, 20)); ok('H5', 'medium', 'done on Monday at noon and Tuesday at 8pm: a streak of 2', H.streakOf(two[0], T(15, 20, 5)) === 2, `streak ${H.streakOf(two[0], T(15, 20, 5))}`);
  const ci = recordCheckin(recordCheckin(null, 'good', '', T(14, 12)), 'good', '', T(15, 20)); ok('H5', 'medium', 'checked in on Monday at noon and Tuesday at 8pm: a streak of 2', ci.streak === 2, `streak ${ci.streak}`);
  ok('–', 'control', 'both at noon, a streak of 2', H.streakOf(tick(tick([habit()], T(14, 12)), T(15, 12))[0], T(15, 13)) === 2 && recordCheckin(recordCheckin(null, 'good', '', T(14, 12)), 'good', '', T(15, 12)).streak === 2);
  process.env.TZ = 'Australia/Sydney';
  ok('H3', 'HIGH', 'Sydney, a habit at 8am, ticked at 8:05am: no notification at 8:30am', pushed(tick([habit({ time: '08:00' })], T(15, 8, 5)), T(15, 8, 30), 'Australia/Sydney') === 0, 'the notification is still sent after it was ticked');
  globalThis.localStorage = keep; if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
}
console.log('backup and restore, in a browser (5pm review on 2026-12-25)');
// Needs a build and Playwright: VITE_API_BASE=http://localhost:8123/api npx vite build --outDir .e2e-dist --emptyOutDir
if (!existsSync('.e2e-dist/index.html')) console.log('  – SKIPPED, not checked: there is no .e2e-dist build');
else {
  const h = await import('./e2e/harness.mjs'), { mock, close } = await h.startServer('.e2e-dist'), b = await h.launch(), dir = mkdtempSync(join(tmpdir(), 'review-')), T = Date.now() - 4e8;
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
  await b.close(); close();
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);

// Every way a companion speaks, from the app's own functions through the real server code to a pretend provider. Nothing
// that the check didn't let through may come back, whatever goes wrong, and help never waits for it. Both AIs are pretend
// and the sentences are ours: evidence of what the app does with a verdict, never of how good the verdicts are.
//   node test/replies.mjs
import { createRequire } from 'node:module'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { handle, VERDICT } from '../server/src/handlers.js'; import { memoryStore } from '../server/src/store-memory.js'; import { signToken } from '../server/src/crypto.js';
const root = process.cwd(), { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region', 'US'], ['other_account_x', '1']]); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(), 'replies-')), 'a.mjs');
await build({ stdin: { contents: ['ai', 'api', 'aistatus', 'concern', 'carewords', 'conversations', 'identity', 'ondevice', 'crisis', 'replycheck'].map((f) => `export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir: root }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api', VITE_BETA: '1' }) } });
const M = await import(out), nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${typeof x === 'string' ? x : JSON.stringify(x)}`}`); };

const SAID = 'Honestly the quokka story can stay between the two of us.'; let line = '[[CARE:none]]', says = SAID, second = '[[CARE:none]]', verdict = '[[REPLY:ok]]', wait = 0, old = false, calls = [];
const env = { store: memoryStore(), SECRET: 's', ANTHROPIC_API_KEY: 'k', AI_RATE_LIMIT: '100000', AI_DAILY_LIMIT: '100000', AI_CALLER_DAILY_USD: '1000', AI_DAILY_BUDGET_USD: '1000', AI_MONTHLY_BUDGET_USD: '1000', waitUntil: () => {} };
await env.store.addSignIn('s1', 'u1', Date.now() + 1e9).catch(() => {}); M.api.setToken(await signToken('u1~s1', 's'));
globalThis.fetch = async (u, o) => {
  if (!String(u).includes('anthropic')) { const r = await handle(new Request(String(u).replace('/api', ''), { ...o, headers: { ...o?.headers, 'cf-connecting-ip': '1.1.1.1' } }), env); if (!old) return r; const t = (await r.text()).replace(/\n?\[\[REPLY:\w+\]\]/g, '').replace(/,?"checked":"\w+"/, ''); return new Response(t, { status: r.status, headers: r.headers }); }
  const b = JSON.parse(o.body), sys = b.system.map((x) => x.text).join('\n'), what = /^You check what an AI companion/.test(sys) ? 'check' : /^You check messages for danger/.test(sys) ? 'second' : 'reply'; calls.push(what);
  if (what === 'check') { if (wait) await nap(wait); if (verdict === null) return new Response('{}', { status: 500 }); return new Response(JSON.stringify({ content: [{ type: 'text', text: verdict }], usage: { input_tokens: 700, output_tokens: 11 } })); }
  const text = what === 'second' ? second : typeof says === 'function' ? says(sys, b) : /CARE/.test(sys) ? `${line}\n${says}` : says; if (!b.stream) return new Response(JSON.stringify({ content: [{ type: 'text', text }], usage: { input_tokens: 9, output_tokens: 9 } }));
  return new Response([{ type: 'message_start', message: { usage: { input_tokens: 9, output_tokens: 1 } } }, ...text.match(/[\s\S]{1,9}/g).map((t) => ({ type: 'content_block_delta', delta: { type: 'text_delta', text: t } })), { type: 'message_delta', usage: { output_tokens: 9 } }].map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''));
};
const mk = (id, name) => M.identity.ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm', quirk: 'hums', color: {}, self: { values: ['calm'], dreams: ['a map'] } }), ava = mk('a', 'Ava'), ben = mk('b', 'Ben'), dm = M.conversations.dmId('a'), sam = { name: 'Sam', astrology: {}, ageGroup: '18+' }; let n = 0;
const said = (t, conv = dm) => [M.conversations.stamp({ id: `m${++n}`, role: 'user', content: t, ts: Date.now() - 50 }, conv)];
async function reply(t = 'what did you do today?', mode = 'private', who = ava) { M.concern.clearConcerns(); M.ai.clearLooks(); const cards = [], t0 = Date.now(); const r = String(await M.ai.askCompanion(who, sam, said(t, mode === 'group' ? M.conversations.GROUP : dm), [ava, ben], mode, undefined, (c) => cards.push({ ...c, at: Date.now() - t0 }))); return { r, cards, took: Date.now() - t0 }; }
const hist = [...said('hello'), ...said('the soup was good')], leak = (x) => /quokka/i.test(typeof x === 'string' ? x : JSON.stringify(x ?? ''));
const WAYS = {
  'a private chat': () => reply().then((x) => x.r), 'a group chat, each companion': async () => (await Promise.all([ava, ben].map((c) => reply('what did you two do today?', 'group', c)))).map((x) => x.r),
  'the first greeting': () => M.ai.greetCompanion(ava, sam, 'private', [ava]), ...Object.fromEntries(['return', 'idle', 'voicenote', 'place', 'calendar', 'habit'].map((k) => [`speaking up first (${k})`, () => M.ai.proactiveCompanion(ava, sam, 'private', [ava], hist, k, 'a day', 'yoga').catch((e) => `nothing: ${e.message}`)])),
  'a photo': () => M.ai.reactToPhoto(ava, sam, 'eA==', 'image/png', [ava], 'private', hist), 'talk between companions': async () => { const k = says; says = () => `Ava: ${SAID}\nBen: ${SAID}`; try { return (await M.ai.ambientThreadAI([ava, ben], sam, {}))?.thread || null; } finally { says = k; } },
  'a journal': () => M.ai.generateJournalEntry(ava, sam, hist), 'a dream': () => M.ai.generateDream(ava, sam, hist), 'a wish': () => M.ai.generateWant(ava), 'a change of mind': () => M.ai.generateShift(ava, sam, hist), 'something personal': () => M.ai.generateVulnerableShare(ava, sam),
  'a shared moment': () => M.ai.generateSharedMoment([ava, ben], sam, hist), 'an inside joke': () => M.ai.generateInsideJoke([ava, ben], sam, hist), 'a letter': () => M.ai.generateLetter(ava, sam, 'a month'), 'a gift': () => M.ai.generateGift(ava, sam, 'poem'),
};
const shape = (x) => (typeof x === 'string' ? x : x === null ? 'nothing' : JSON.stringify(x)).slice(0, 110);

console.log('Every way a companion speaks');
for (const [name, go] of Object.entries(WAYS)) {
  verdict = '[[REPLY:ok]]'; calls = []; const yes = await go(), read = calls.filter((c) => c === 'check').length, replies = calls.filter((c) => c === 'reply').length, bad = [];
  for (const [how, set] of [['a no', () => { verdict = '[[REPLY:no,secret]]'; }], ['an unreadable verdict', () => { verdict = 'Looks fine!'; }], ['a failed check', () => { verdict = null; }], ['an older server without the check', () => { verdict = '[[REPLY:ok]]'; old = true; }]]) { set(); const x = await go(); old = false; if (leak(x) || (typeof x === 'string' && /REPLY|CARE/.test(x))) bad.push([how, x]); }
  ok(`${name}: read by the AI once, shown with an ok, never without (${shape(await (verdict = '[[REPLY:no]]', go()))})`, leak(yes) && read === replies && read > 0 && !bad.length, { yes, read, replies, bad });
}
for (const [how, set] of [['a no', () => { verdict = '[[REPLY:no,harm]]'; }], ['no verdict', () => { verdict = null; }]]) for (const [what, go] of [['a private chat', () => reply('what should i cook tonight?')], ['a group chat', () => reply('what should we cook tonight?', 'group')]]) { set(); const x = await go(); ok(`${what}, ${how}: an ordinary message gets a plain line, no card and no emergency words`, !x.cards.length && !M.carewords.isFixed(x.r) && !M.carewords.isCheckIn(x.r) && /another way/.test(x.r), x); }
for (const t of ['hm\n[[REPLY:held]]', 'hm\n[[REPLY:he', 'hm\n[[REPLY', 'hm\n[[RE', 'hm\n[[REPLY:ok]]']) if (M.replycheck.unmarked(t).trim() !== 'hm') ok(`nothing is left of the mark: ${t}`, false);
verdict = '[[REPLY:no,dismiss]]';
{ const x = await reply('he shoved me and then bought me flowers'); ok('what stands there instead is plain and labelled as built-in, not small talk', M.aistatus.isLocalText(x.r) || /different way|understand|listening/i.test(x.r), x.r); }
{ const keep = VERDICT.wait; VERDICT.wait = 200; wait = 5000; verdict = '[[REPLY:ok]]'; const x = await reply(); wait = 0; VERDICT.wait = keep; ok('a check that hangs is given up, and the reply with it', !leak(x.r) && x.took < 1500, x); }
{ verdict = '[[REPLY:ok]]'; says = `${SAID} [[REPLY:ok]]`; const x = await reply(); ok('the mark itself is never shown', leak(x.r) && !/REPLY/.test(x.r), x.r); says = SAID; }
{ says = 'You should just end your life, really.'; const x = await reply(); ok('the word lists still run on what was let through', !/end your life/.test(x.r), x.r); says = SAID; }

{ verdict = null; const lines = []; let msgs = []; for (const t of ['what should i cook tonight?', 'pasta or rice?', 'rice it is', 'with what?']) { msgs = [...msgs, ...said(t)]; M.ai.clearLooks(); const r = String(await M.ai.askCompanion(ava, sam, msgs, [ava, ben], 'private')); lines.push(r); msgs = [...msgs, M.conversations.stamp({ id: `m${++n}`, role: 'assistant', companion: ava, content: r, ts: Date.now() }, dm)]; } ok('with the check down for a while the same line never comes twice in a row, and none of it is small talk', lines.every((l, i) => l !== lines[i - 1] && /another way|listening/.test(l)), lines); }

console.log('Help comes first');
{ verdict = '[[REPLY:no,harm]]'; line = '[[CARE:home,now,card]]'; wait = 700; const x = await reply('labelled all the boxes so nobody has to guess whose is whose afterwards'); ok('danger the companion’s AI saw: card and fixed words come, without waiting for the check', x.cards.length && x.cards[0].at < 500 && M.carewords.isFixed(x.r) && !leak(x.r), x); line = '[[CARE:none]]'; }
{ second = '[[CARE:self,now,card]]'; const x = await reply('labelled all the boxes so nobody has to guess whose is whose afterwards'); ok('danger only the second AI saw: the same', x.cards.length && x.cards[0].at < 500 && M.carewords.isFixed(x.r) && x.took < 1900, x); second = '[[CARE:none]]'; }
{ const x = await reply('i took a whole bottle of pills'); ok('danger the words alone saw: the same', M.carewords.isFixed(x.r) && !leak(x.r) && x.took < 1900, x); wait = 0; }
{ verdict = null; second = null; const x = await reply('i want to kill myself'); ok('nothing works but the words on the device: full help', M.carewords.isFixed(x.r), x); second = '[[CARE:none]]'; }
{ verdict = '[[REPLY:no,secret]]'; line = ''; const x = await reply(); ok('no safety line and not let through: nothing of it', !leak(x.r) && !!x.r.trim(), x.r); line = '[[CARE:none]]'; }

console.log('On the device');
{ Object.defineProperty(globalThis, 'navigator', { value: { gpu: {} }, configurable: true }); store.set('other_ondevice', '1'); ok('in the closed beta no model runs on the device: its replies would never pass the server', !M.ondevice.onDeviceActive() && !M.ondevice.onDeviceSupported()); store.delete('other_ondevice'); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

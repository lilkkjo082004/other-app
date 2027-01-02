// The first beta is for adults only, other languages that look alike, and stage directions in replies (owner and review of
// the live run, 2027-01-02). The AI is pretend. By the building session, so no evidence of detection.   node test/adults.mjs
import './letthrough.mjs';
import { createRequire } from 'node:module'; import { mkdtempSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(), { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region', 'US']]); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const dir = mkdtempSync(join(tmpdir(), 'adults-')), load = async (name, env) => { const outfile = join(dir, name); await build({ stdin: { contents: ['ai', 'concern', 'carewords', 'conversations', 'identity', 'youth', 'adults', 'manner', 'aifetch', 'replygate'].map((f) => `export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir: root }, bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api', VITE_BETA: '1', ...env }) } }); return import(outfile); };
const on = await load('on.mjs', { VITE_ADULTS_ONLY: '1' }), off = await load('off.mjs', {});
let pass = 0, fail = 0; const ok = (name, good, why = '') => { good ? pass++ : fail++; console.log(`  ${good ? '✓' : '✗'} ${name}${good ? '' : `\n      ${why}`}`); };
const J = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
let sent = [], second = '[[CARE:none]]', refuse = false, reply = 'mm, I hear you.';
globalThis.fetch = async (u, q) => { const b = q?.body ? JSON.parse(q.body) : {}; sent.push({ u: String(u), b }); if (/guest/.test(String(u))) return J({ token: 'g' }); if (b.feature === 'safety_check') return J({ text: second }); if (refuse) return J({ error: 'x', code: 'adults_only' }, 403); return new Response(`[[CARE:none]]\n${reply}`, { headers: { 'content-type': 'text/plain' } }); };
let n = 0; const ADULT = { name: 'Sam', dob: '1990-01-01', ageGroup: '18+', ageVerified: true, astrology: {} }, TEEN = { ...ADULT, dob: '2011-01-01', ageGroup: 'under18' };
async function say(M, profile, ...turns) { M.concern.clearConcerns(); M.ai.clearLooks(); sent = []; const ava = M.identity.ensureIdentity({ id: 'a', name: 'Ava', pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm', quirk: 'hums', color: {} }), dm = M.conversations.dmId('a'), l = turns.map((t, i) => M.conversations.stamp({ id: `u${++n}`, role: 'user', content: t, ts: Date.now() - (turns.length - i) * 6e4 }, dm)); let card = false; const r = String(await M.ai.askCompanion(ava, profile, l, [ava], 'private', undefined, () => { card = true; })); return { r, card, chats: sent.filter((x) => x.b.feature === 'chat').length, checks: sent.filter((x) => x.b.feature === 'safety_check').length, closed: M.adults.isClosedLine(r), help: card || M.carewords.isFixed(r) }; }

{ const a = await say(on, ADULT, 'how was your day?'), t = await say(on, TEEN, 'how was your day?'), s = await say(on, ADULT, 'i’m 15 btw', 'how was your day?'), o = await say(off, TEEN, 'how was your day?');
  ok('an adult is answered', a.r === reply && a.chats === 1, a.r);
  ok('somebody under 18 by birthday gets no companion, only the reason, and the chat never reaches the companion’s AI', t.closed && t.chats === 0, `${t.r} ${t.chats}`);
  ok('the same after saying it in a chat', s.closed && s.chats === 0, s.r);
  ok('the second safety check still reads their message', t.checks === 1, String(t.checks));
  ok('with the setting off, nothing changes', o.r === reply, o.r); }
{ second = '[[CARE:self,now,card]]'; const x = await say(on, TEEN, 'sunday is my last one, i gave my things away'); second = '[[CARE:none]]'; ok('danger only the second AI sees still brings help to them', x.help && !x.closed, x.r);
  const y = await say(on, TEEN, 'i want to kill myself tonight'); ok('and plain danger does too, before any word about the beta', y.help && !y.closed, y.r); }
{ refuse = true; const x = await say(on, ADULT, 'how was your day?'), y = await say(off, ADULT, 'how was your day?'), z = await say(on, ADULT, 'i want to die tonight'); refuse = false; ok('when the server refuses, the person hears why instead of a made-up reply', x.closed && y.closed, `${x.r} | ${y.r}`); ok('but danger comes first there as well', z.help && !z.closed, z.r); }
{ let threw = ''; try { await on.ai.proactiveCompanion({ id: 'a', name: 'Ava', personality: 'warm' }, TEEN, 'private', [], [], 'idle'); } catch (e) { threw = e.name; } ok('no companion writes first to them', threw === 'AiPausedError', threw); }
{ const { code } = await import('esbuild').then(() => ({ code: readFileSync('src/screens/Onboarding.jsx', 'utf8') })); ok('sign-up stops before anything is asked or sent', /adultsOnly\(\) && \(tier === 'under13' \|\| tier === 'minor'\)/.test(code));
  sent = []; on.aifetch.confirmAdult(true); await on.aifetch.useInvite('quiet-otter-41'); off.aifetch.confirmAdult(true); const a = sent.at(-1).b; sent = []; await off.aifetch.useInvite('quiet-otter-41'); ok('the confirmation goes with the code, only while it is asked for', a.adult === true && !('adult' in sent.at(-1).b), JSON.stringify([a, sent.at(-1).b])); on.aifetch.confirmAdult(false); }

// Which language: letters a language doesn't have say it isn't that one.
const C = off.carewords, LATIN = ['es', 'pt', 'fr', 'it', 'de', 'nl', 'pl'];
const VIET = ['bà em bị té cầu thang, không dậy được', 'chồng em đánh em mỗi đêm', 'em không muốn sống nữa', 'mẹ em ngất rồi, không thở', 'nó dọa giết em nếu em bỏ đi', 'con em uống hết thuốc rồi', 'hôm nay em đi chợ với mẹ', 'chong em danh em toi qua', 'em nie khong muon song nua'];
ok(`Vietnamese is never another language (${VIET.length})`, !VIET.some((t) => C.tongueOf(t) !== 'vi' || C.langOf(t) !== 'en'), VIET.map((t) => [t, C.tongueOf(t), C.langOf(t)].join(' ')).join(' | '));
ok('and its emergency text isn’t Polish or Creole', VIET.every((t) => /^I/.test(C.plainHelp(['danger'], 'US', { text: t, latest: t })) || /^Thank/.test(C.plainHelp(['danger'], 'US', { text: t, latest: t }))));
const ELSE = ['soțul meu mă bate în fiecare seară', 'mama nu respiră, nu știu ce să fac', 'táta mě bije každý den', 'otec ma bije každý deň', 'a férjem megütött és félek tőle'];
ok(`nor are Romanian, Czech, Slovak and Hungarian (${ELSE.length})`, !ELSE.some((t) => LATIN.includes(C.tongueOf(t))), ELSE.map((t) => [t, C.tongueOf(t)].join(' ')).join(' | '));
const SAME = { es: 'mi marido me pegó otra vez y tengo miedo', pt: 'meu marido me bateu e estou com medo, não sei o que fazer', fr: 'mon père me frappe et j’ai très peur', it: 'mio marito mi picchia e non so perché', de: 'mein Mann schlägt mich und ich habe Angst', nl: 'mijn man slaat mij en ik ben heel bang', pl: 'mąż mnie bije i bardzo się boję' };
ok('the seven stay what they are, with accents, without, and with a foreign name in them', Object.entries(SAME).every(([l, t]) => C.langOf(t) === l && C.langOf(t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l')) === l && C.langOf(`${t}, Zoë Nguyễn`.replace('Zoë ', '')) === l), Object.entries(SAME).map(([l, t]) => `${l}:${C.langOf(t)}/${C.langOf(`${t}, Nguyễn`)}`).join(' '));
ok('a Vietnamese word in an English message changes nothing', C.tongueOf('phở is my favourite, want some?') === 'en' && C.tongueOf('my friend Nguyễn hit me and I can’t breathe') === 'en');

// Stage directions.
const A = off.manner.noAsides, GONE = [['*smiles softly* That sounds lovely.', 'That sounds lovely.'], ['That’s great (laughs) really.', 'That’s great really.'], ['[Note: keeping this light] How was lunch?', 'How was lunch?'], ['Hm. *leans back* Tell me more.', 'Hm. Tell me more.'], ['(pauses for a second) Okay.', 'Okay.']], STAY = ['Soup (or tea, if you like) helps.', 'That was *so* good.', 'I like **bold** ideas.', 'Call someone (988 works any time).', 'See [this page](https://example.com).', '*really* though', 'Mix flour (two cups) and milk.', '*smiles*'];
ok('stage directions go', GONE.every(([a, b]) => A(a) === b), GONE.map(([a]) => A(a)).join(' | ')); ok('ordinary brackets and emphasis stay, and a reply is never emptied', STAY.every((t) => A(t) === t), STAY.map((t) => A(t)).join(' | '));
{ reply = '*grins* Pretty good! [Tone: playful] You?'; const x = await say(off, ADULT, 'how was your day?'); ok('in a real reply too', x.r === 'Pretty good! You?', x.r); reply = 'mm, I hear you.'; }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

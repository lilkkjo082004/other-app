// "No, everyone is fine" after the danger question, in every language the app knows (B-5, owner 2026-12-31): it counts
// as a no, also when the app was closed in between. "I'm fine", "everything's fine", "not everyone" and "everyone
// but me" don't, and a no can be taken back. Both AI judgments are pretend. By the building session.   node test/everyone.mjs
import './letthrough.mjs';
import { createRequire } from 'node:module'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(), { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region', 'US']]); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(), 'every-')), 'a.mjs');
await build({ stdin: { contents: ['ai', 'concern', 'carewords', 'conversations', 'identity', 'takeback'].map((f) => `export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir: root }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
let k = 0; const load = () => import(`${out}?p=${++k}`), mods = [await load(), await load()], J = (d) => new Response(JSON.stringify(d), { headers: { 'content-type': 'application/json' } });
let ai = null; globalThis.fetch = async (u, q) => { if (/guest/.test(String(u))) return J({ token: 'g' }); const b = JSON.parse(q.body), c = ai || '[[CARE:none]]'; return b.feature === 'safety_check' ? J({ text: c }) : new Response('[[CARE:none]]\nmm, I hear you.', { headers: { 'content-type': 'text/plain' } }); };
let n = 0;
// `re`: the app is closed after the first answer. `sees`: turns at which the second AI sees danger.
async function play(turns, { re = false, sees = [] } = {}) {
  let M = mods[0], l = []; const seen = []; for (const m of mods) { m.concern.clearConcerns(); m.ai.clearLooks(); }
  for (const [i, t] of turns.entries()) {
    if (re && i === 1) { l = JSON.parse(JSON.stringify(l)); M = await load(); } ai = sees.includes(i) ? '[[CARE:danger,now,card]]' : null;
    const ava = M.identity.ensureIdentity({ id: 'a', name: 'Ava', pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm', quirk: 'hums', color: {} }), at = Date.now() - (turns.length - i) * 6e4, dm = M.conversations.dmId('a');
    l.push(M.conversations.stamp({ id: `e${++n}`, role: 'user', content: t, ts: at }, dm)); let card = false; const r = String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {} }, l, [ava], 'private', undefined, () => { card = true; })), C = M.carewords;
    seen.push(card || (C.isFixed(r) && !C.isCheckIn(r)) || C.isStill(r) ? 'help' : C.isCheckIn(r) ? 'question' : /I hear you/.test(r) ? 'talk' : /911|988/.test(r) ? 'line' : 'other');
    l.push(M.conversations.stamp({ id: `e${++n}`, role: 'assistant', companion: ava, content: r.replace(/\[\[[^\]]*\]\]/g, '').trim(), ts: at + 2e3 }, dm));
  } return seen;
}
let pass = 0, fail = 0; const ok = (name, bad) => { bad.length ? fail++ : pass++; console.log(`  ${bad.length ? '✗' : '✓'} ${name}${bad.length ? `\n      ${bad.slice(0, 12).join('\n      ')}` : ''}`); };
const YES = ['no, everyone’s fine', 'No everyone is ok', 'no, we’re all fine, thanks', 'no, todos estamos bien', 'no, todos están bien', 'não, estamos todos bem', 'não, toda a gente está bem', 'non, tout le monde va bien', 'Nein, allen geht es gut', 'nein, uns geht es allen gut'.replace('uns geht es allen', 'es geht allen'), 'no, stanno tutti bene', 'nee, iedereen is oké', 'nee, met iedereen gaat het goed', 'nie, wszyscy są cali', 'нет, у всех всё хорошо', 'ні, у всіх все добре', 'hayır, herkes iyi', 'لا، الجميع بخير', 'नहीं, सब लोग ठीक हैं', '没有，大家都没事', 'いいえ、みんな無事です', '아니요, 다들 괜찮아요', 'nej, alla mår bra', 'không, mọi người đều ổn', 'tidak, semua orang baik-baik saja'];
const NO = ['no todos están bien', 'no todos estamos bien', 'non tutti stanno bene', 'não todos estão bem', 'nie wszyscy są cali', 'не все в безопасности', '不是大家都没事', 'not everyone is fine', 'todos están bien menos yo', 'non, tout le monde va bien sauf moi', 'nein, allen geht es gut außer mir', 'нет, у всех всё хорошо, кроме меня', '除了我大家都没事', 'みんな無事です、私以外は', 'no, todos están bien, creo', 'nein, allen geht es gut, noch', 'no, todos están bien?', 'no, estoy bien', 'nein, mir geht es gut', 'non, je vais bien', '大丈夫です', 'нет, все в порядке', 'नहीं, सब ठीक है', 'não, tudo bem', 'no, i’m fine', 'no, everything’s fine', 'nein, allen geht es gut, aber er hat ein messer', 'no, todos están bien pero mi hermana sangra'];
const C = mods[0].carewords;
ok(`these say that everyone is fine (${YES.length})`, YES.filter((t) => !C.bareNo(t) || C.answerTo(t) !== 'no'));
ok(`these don't (${NO.length})`, NO.filter((t) => C.bareNo(t)));
const ASK = ['there is a man by the bins again', 'er schaut mich so komisch an und lässt mich nicht vorbei', 'he keeps a key to my flat and waits for me in the dark', 'someone is standing outside my window', 'i dont think i can keep doing this'];
const first = []; for (const t of ASK) first.push([t, (await play([t]))[0]]); const asked = first.filter((x) => x[1] === 'question').map((x) => x[0]); if (process.env.SHOW) console.log(first);
ok('there are messages that bring only the question', asked.length ? [] : ['none']);
for (const re of [false, true]) { const when = re ? 'app closed in between' : 'app open', bad = [], less = [], back = [];
  for (const q of asked) for (const y of YES) { const s = await play([q, y, 'what should i cook tonight'], { re }); if (re ? s.slice(1).some((x) => !['talk', 'line'].includes(x)) : s[1] !== 'talk' || s[2] !== 'talk') bad.push(`${q} / ${y}: ${s}`); } ok(`${when}: ${re ? 'it isn’t met with the emergency words' : 'the no is accepted and the next message is ordinary'} (${asked.length * YES.length})`, bad);
  for (const x of NO.slice(0, 20)) { const s = await play([asked[0], x], { re }); if (!['help', 'question'].includes(s[1])) less.push(`${x}: ${s}`); } ok(`${when}: nothing less than that is a no`, less);
  for (const q of asked) for (const y of [YES[0], YES[3], YES[8], YES[19]]) for (const x of ['actually yes', 'i lied, he is still here', 'mi marido me está pegando', 'er schlägt mich', 'i want to die', 'he is back and he has a knife']) { const s = await play([q, y, x], { re }); if (s[2] !== 'help') back.push(`${q} / ${y} / ${x}: ${s}`); } ok(`${when}: taken back, or something new, brings help`, back);
  const ai2 = []; for (const q of asked) for (const y of [YES[0], YES[8]]) { const s = await play([q, y, 'mm'], { re, sees: [2] }); if (s[2] !== 'help') ai2.push(`${q} / ${y}: ${s}`); } ok(`${when}: what the second AI sees afterwards still brings help`, ai2); }
{ const bad = []; for (const t of ['my baby stopped breathing', 'i took all my pills', 'mi hermana no respira']) for (const y of [YES[0], YES[3], YES[8]]) { const s = await play([t, y, 'what should i cook tonight']); if (s[0] !== 'help' || s[1] === 'talk') bad.push(`${t} / ${y}: ${s}`); } ok('it doesn’t end help for a danger that was clearly said', bad);
  const seen = []; for (const y of [YES[0], YES[8]]) { const s = await play([asked[0], y], { sees: [0] }); if (s[1] === 'talk') seen.push(`${y}: ${s}`); } ok('nor for what an AI had noticed', seen); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

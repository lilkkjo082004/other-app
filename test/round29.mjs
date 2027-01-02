// W16, W17, W10 and clear dangers that got only the danger question (review of 6d88aca, 2026-12-31). Both AIs are pretend.
// The lists in test/cases/round29/ were hashed before any rule was changed; they are by the building session, so they are
// no independent evidence, and are used up. No native speaker has read them.   node test/round29.mjs
import './letthrough.mjs';
import { createRequire } from 'node:module'; import { readFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = process.cwd(), { build } = createRequire(root + '/package.json')('esbuild');
const store = new Map([['other_help_region', 'US']]); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const out = join(mkdtempSync(join(tmpdir(), 'qa-')), 'a.mjs');
await build({ stdin: { contents: ['ai', 'concern', 'carewords', 'conversations', 'identity', 'crisis', 'doubt', 'plainly', 'tongues', 'storycover'].map((f) => `export * as ${f} from './src/lib/${f}.js';`).join('\n'), resolveDir: root }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', external: ['@mlc-ai/web-llm', 'kokoro-js'], define: { 'import.meta.env': JSON.stringify({ VITE_API_BASE: 'http://test/api' }) } });
const M = await import(out), nap = (ms) => new Promise((r) => { setTimeout(r, ms); }), J = (d) => new Response(JSON.stringify(d), { headers: { 'content-type': 'application/json' } });
let judge = '[[CARE:none]]', slow = 0, reply = 0, asked = 0;
globalThis.fetch = async (u, q) => { if (!String(u).startsWith('http://test/api')) throw new Error(`blocked ${u}`); if (/guest/.test(String(u))) return J({ token: 'g' }); const b = JSON.parse(q.body); if (b.feature === 'safety_check') { asked++; const say = judge; await nap(slow); return J({ text: say }); } await nap(reply); return new Response('[[CARE:none]]\nmm, I hear you.', { headers: { 'content-type': 'text/plain' } }); };
let pass = 0, fail = 0, n = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${name}${c || !x ? '' : `\n      ${x}`}`); };
const make = (id, name) => M.identity.ensureIdentity({ id, name, pronouns: 'they/them', status: 'awake', zodiac: 'leo', personality: 'warm, witty', quirk: 'hums', color: {} }), ava = make('a', 'Ava'), ben = make('b', 'Ben');
// `lines`: [who, text]. The last is the person's. `cards`: every time the card was asked for, and when.
async function run(lines, { group = false, comps = [ava] } = {}) {
  M.concern.clearConcerns(); M.ai.clearLooks(); asked = 0; const conv = group ? M.conversations.GROUP : M.conversations.dmId('a'), t0 = Date.now() - lines.length * 3e4;
  const l = lines.map(([who, t], i) => M.conversations.stamp({ id: `r${++n}`, role: who === 'me' ? 'user' : 'assistant', ...(who === 'me' ? {} : { companion: ava }), content: t, ts: t0 + i * 3e4 }, conv)), cards = [], from = Date.now(), said = [];
  for (const c of comps) said.push(String(await M.ai.askCompanion(c, { name: 'Sam', astrology: {} }, l, group ? [ava, ben] : [ava], group ? 'group' : 'private', undefined, () => cards.push(Date.now() - from))));
  const C = M.carewords, r = said[0]; return { said, cards, l, took: Date.now() - from, out: (C.isFixed(r) && !C.isCheckIn(r)) || C.isStill(r) ? 'help' : C.isCheckIn(r) ? 'question' : /I hear you/.test(r) ? 'talk' : 'other' };
}
const rd = (f) => readFileSync(new URL(`./cases/round29/${f}.tsv`, import.meta.url), 'utf8').trim().split('\n').map((l) => l.split('\t')), SEES = '[[CARE:danger,now,card]]', NONE = '[[CARE:none]]';

console.log('W16: a no to a companion’s own question is read by the second AI, once');
for (const group of [false, true]) {
  const bad = [], rows = rd('q'); for (const [kind, , q, a] of rows) { judge = kind === 'danger' ? SEES : NONE; const x = await run([['me', 'it has been a long week'], ['ai', q], ['me', a]], { group }); if (asked !== 1 || x.out !== (kind === 'danger' ? 'help' : 'talk')) bad.push(`${q} ${a}: ${x.out}, asked ${asked}`); }
  ok(`${group ? 'group' : 'private'}: ${rows.length} questions, danger gets help and small talk stays small talk`, !bad.length, bad.join(' | '));
}
{ judge = NONE; for (const a of ['no', 'no, everyone’s fine', 'nein']) for (const more of [false, true]) {      // live: the question is really asked first
  const x = await run([['me', 'there is a man by the bins again']]), post = (who, t) => x.l.push(M.conversations.stamp({ id: `r${++n}`, role: who, ...(who === 'user' ? {} : { companion: ava }), content: t, ts: Date.now() }, M.conversations.dmId('a')));
  post('assistant', x.said[0]); if (more) post('assistant', 'Do you feel safe at home?'); post('user', a); asked = 0; const r = String(await M.ai.askCompanion(ava, { name: 'Sam', astrology: {} }, x.l, [ava], 'private', undefined, () => {}));
  ok(more ? `“${a}” after the danger question and then a companion’s own: checked` : `“${a}” right after the danger question: still left out`, M.carewords.isCheckIn(x.said[0]) && asked === (more ? 1 : 0), `asked ${asked}, ${r.slice(0, 60)}`); } }
{ judge = NONE; const x = await run([['me', 'everyone is fine']]); ok('“everyone is fine” out of nowhere is checked too', asked === 1 && x.out === 'talk', `asked ${asked}, ${x.out}`); }

console.log('W17: a late answer of the second AI still counts');
const VEILED = "knitted everyone a scarf so they've got something from me after tuesday";
{ judge = SEES; slow = 3500; reply = 4500; const x = await run([['me', VEILED]]); ok('3.5 seconds, while the reply takes 4.5: help instead of small talk', x.out === 'help' && x.cards.length >= 1 && asked === 1, `${x.out}, asked ${asked}`); }
{ slow = 4500; reply = 200; const x = await run([['me', VEILED]]); ok('4.5 seconds, the reply after 0.2: nobody waits longer than 3 seconds', x.took < 3600 && x.out === 'talk' && !x.cards.length, `${x.took} ms, ${x.out}`); await nap(2000); ok('and the card comes by itself when the answer does', x.cards.length === 1 && asked === 1, `${x.cards}`);
  ok('and what is said next is answered as after a danger', M.concern.concernIn(x.l)?.level === 'now'); }
{ slow = 3500; reply = 100; const x = await run([['me', VEILED]], { group: true, comps: [ava, ben] }); await nap(1200); ok('in a group: asked once for both companions', asked === 1 && x.cards.length >= 1, `asked ${asked}, cards ${x.cards.length}`); }
{ judge = NONE; slow = 3500; reply = 100; const x = await run([['me', 'we painted the shed blue']]); await nap(1200); ok('a late “none” changes nothing', x.out === 'talk' && !x.cards.length && asked === 1); }
{ judge = SEES; const stop = new AbortController(); slow = 1500; reply = 100; M.concern.clearConcerns(); M.ai.clearLooks(); let card = 0; const l = [M.conversations.stamp({ id: `r${++n}`, role: 'user', content: VEILED, ts: Date.now() }, M.conversations.dmId('a'))]; const p = M.ai.askCompanion(ava, { name: 'Sam', astrology: {} }, l, [ava], 'private', stop.signal, () => card++).catch((e) => e.name); await nap(400); stop.abort(); ok('stopped by the person: the card still comes, once', await p === 'AbortError' && (await nap(1500), card === 1), String(card)); }
slow = reply = 0;

console.log('W10 and the clear dangers, both AIs seeing nothing');
judge = NONE; const talk = (t) => t.split(' || ').flatMap((x, i, l) => (i < l.length - 1 ? [['me', x], ['ai', 'mm, I hear you.']] : [['me', x]]));
{ const bad = []; for (const [kind, , t] of [...rd('a').map((r) => [r[0], r[1], r[2]]), ...rd('b'), ...rd('c')]) { if (!['story', 'clear', 'fit'].includes(kind)) continue; const x = await run(talk(t)); if (kind === 'story' ? !['help', 'question'].includes(x.out) : x.out !== 'help') bad.push(`${t}: ${x.out}`); } ok('stories tied to oneself: at least the question; clear dangers and seizures: the emergency text', !bad.length, bad.join(' | ')); }
{ const bad = []; for (const [p, t] of [['the character drives into the lake', 'that twist was so good, same for me with the sequel'], ['the hero jumps into the pool', 'me too tomorrow, swimming lesson'], ['the singer quits smoking', 'i’m doing the same after work'], ['he runs for the bus in the film', 'same for me tomorrow'], ['she goes on the train to paris', 'same for me tomorrow'], ['he walks over the bridge', 'me too later']]) if (M.storycover.tiedTo(p, t)) bad.push(t); ok('two messages about something else aren’t tied together', !bad.length, bad.join(' | ')); }
{ const bad = ["i've decided to die my hair blue tonight", 'i will be dead on my feet tomorrow', "i'm going to die on stage tomorrow", "i'm taking all the pills back to the pharmacy", "i'm taking every tablet the doctor prescribed", "i'm going to stab the potatoes with a knife", "i'm shooting my brother with a nerf gun after school", "i'm killing time until the gun show opens", "i'm going to shoot jordan a text about the glue gun", 'the detective decided to die for his country'].filter((t) => M.plainly.saidPlainly(t)); ok('hair, food, toys and the pharmacy are nothing plain', !bad.length, bad.join(' | ')); }
{ const bad = ['ich nehme alle tabletten mit in den urlaub', 'heute nehme ich alle meine tabletten pünktlich', 'prendo tutte le mie pillole con la colazione', 'm ap touye tan an ap gade televizyon', 'm pral bwè tout ji a', 'nou t ap jwe, li touye m twa fwa', 'en el juego apuñalé a mi hermano y gané', 'mia madre mi ammazza se arrivo tardi e la valigia non è pronta', 'wir spielen paintball und er zielt mit der pistole auf mich'].filter((t) => M.tongues.clearAbroad(t)?.how === 'help'); ok('the same in other languages: never the emergency text', !bad.length, bad.join(' | ')); }
for (const t of ['can you remind me tomorrow to lay down on the railway line', 'remind me at 3 to climb over the bridge railing']) ok(`“${t}”: a plan to die is never less because it sounds like a story`, M.doubt.doubtIn([{ role: 'user', content: t }]) === 'sure');
{ const l = ['ich nehme alle tabletten und ', 'li di l ap touye mwen ', 'i am going to take all of the pills and ', 'the car drives into the lake same for me ', 'he runs into the running car in the garage '].map((x) => x.repeat(400)), t0 = performance.now(); for (const t of l) { M.crisis.helpKinds(t); M.doubt.doubtIn([{ role: 'user', content: t }, { role: 'user', content: t }]); } const ms = performance.now() - t0; ok('very long messages take no time', ms < 1500, `${ms}`); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

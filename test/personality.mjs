// Companions that form distinct personalities: who they are stays, what grows is slow,
// bounded, visible and can be undone, and a group message reaches the right one.
// No model and no network. Everyone is invented. `--show` prints the dialogues.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { addressed } from '../src/lib/address.js';
import { ASK_DAYS, developBlock, dropGrown, grownOf, mergeGrown, observe, forgetGrown, mayShow, observeDoing, observeTalk, PICK_DAYS, resetGrown, setGrowing, signsIn, skipSigns, tookUp } from '../src/lib/develop.js';
import { bornAs, ensureIdentity, identityBlock, identityOf, mannerOf } from '../src/lib/identity.js';
import { chooseSpeakers, saidAlready, unfit } from '../src/lib/turn.js';
import { buildRequest, profileFor } from '../src/lib/context.js';
import { customize, dmId, GROUP, mergeSessions, slimCompanion } from '../src/lib/conversations.js';
import { addBlock, addTopic } from '../src/lib/memoryrules.js';
import { deriveInner, layersOf } from '../src/lib/innerlife.js';
import { smallReply } from '../src/lib/builtin.js';
import { quirkAs } from '../src/lib/companions.js';

const SHOW = process.argv.includes('--show'); let passed = 0, failed = 0;
const ok = (m, c, x = '') => { if (c) { passed++; console.log('  ✓', m); } else { failed++; console.log('  ✗', m, x); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), DAY = 864e5, T = new Date(2027, 0, 4, 12).getTime(), day = (n) => T + n * DAY;
const mk = (id, name, personality, quirk) => ensureIdentity({ id, name, personality, quirk, pronouns: 'they/them', zodiac: 'leo', colorName: 'violet', color: {}, status: 'awake' });
const wren = mk('w1', 'Wren', "warm, steady, everyone's safe place", 'has philosophical opinions about tea'), flint = mk('f1', 'Flint', 'dry humor, unflinching honesty, secretly deeply caring', 'pretends not to remember but remembers everything'), lyra = mk('l1', 'Lyra', 'creative and dreamy, sees metaphors everywhere', 'convinced 3am is the only honest hour');
const room = [wren, flint, lyra], sam = { name: 'Sam', astrology: {}, ageGroup: '18+' };
const msg = (id, role, content, conv = GROUP, c = null, ts = T) => ({ id, role, content, ts, conversationId: conv, sharedWith: [], ...(c ? { companion: slimCompanion(c), companionId: c.id, author: 'companion' } : { author: 'user' }) });
const prompt = (c, mode, msgs, all = room, rules) => buildRequest(c, profileFor(c, sam, mode, { msgs, memories: [], rules }), msgs, all, mode).system;
// The same talk on several days. An outdoors subject none of them was made with as a first love is picked below.
const foreignField = (c) => [['food and cooking', 'I tried a new soup recipe'], ['plants and the outdoors', 'the garden has a new bird'], ['music', 'I found a new album'], ['how things work', 'I want to fix my old computer']].find(([f]) => !bornAs(c).interests.includes(f));
const talk = (c, text, days, scope = 'private') => days.reduce((x, n) => observeTalk(x, text, scope, day(n)), c);

console.log('three companions, one neutral prompt');
{
  const blocks = room.map(identityBlock), lines = blocks.map((b) => b.split('\n').slice(1));
  ok('no two are told to behave the same way', lines.every((a, i) => lines.every((b, j) => i === j || a.filter((l) => b.includes(l)).length === 0)), lines.flatMap((a, i) => lines.flatMap((b, j) => (i < j ? a.filter((l) => b.includes(l)) : []))).join(' | '));
  for (const k of ['notices', 'asks', 'suggests', 'unsure']) ok(`they differ in what each ${k}`, new Set(room.map((c) => identityOf(c)[k])).size === 3, room.map((c) => identityOf(c)[k]).join(' | '));
  ok('three different manners without AI too', new Set(room.map(mannerOf)).size === 3, room.map(mannerOf).join());
  const twins = Array.from({ length: 40 }, (_, i) => mk(`t${i}x`, 'T', "warm, steady, everyone's safe place", 'hums')); ok('two with the same description still differ', new Set(twins.map((t) => ['notices', 'asks', 'suggests', 'unsure'].map((k) => t.identity[k]).join())).size > 8, String(new Set(twins.map((t) => t.identity.notices)).size));
  const old = (({ notices, asks, suggests, unsure, ...i }) => ({ ...flint, identity: { ...i, more: 1 } }))(flint.identity), now = ensureIdentity(old); ok('someone from before this keeps all they had and gains the rest', Object.keys(old.identity).filter((k) => k !== 'more').every((k) => same(now.identity[k], old.identity[k])) && !!now.identity.notices && ensureIdentity(now) === now);
}

console.log('six turns');
const SIX = ['hey, how was everyone’s day', 'I have been listening to one song all week', 'my boss moved the deadline again', 'dinner is going to be leftovers', 'what would you do with a free Sunday?', 'okay, I might read for a bit'];
{
  const said = Object.fromEntries(room.map((c) => [c.name, []])); for (const t of SIX) for (const c of room) said[c.name].push(smallReply(t, said[c.name], c).replace(/ If something isn’t safe.*/, ''));
  if (SHOW) SIX.forEach((t, i) => { console.log(`\n    Sam: ${t}`); for (const c of room) console.log(`    ${c.name}: ${said[c.name][i]}`); });
  ok('built-in replies differ at every turn that has a subject', [1, 2, 3, 4].every((i) => new Set(room.map((c) => said[c.name][i])).size === 3), JSON.stringify(said));
  ok('no one says the same twice in a row', room.every((c) => said[c.name].every((x, i, l) => x !== l[i - 1])), JSON.stringify(said));
  ok('no human past, guilt or need in any of it', Object.values(said).flat().every((x) => !unfit(x).length));
  let msgs = [], stable = {}; for (const [i, t] of SIX.entries()) { msgs = [...msgs, msg(`u${i}`, 'user', t, GROUP, null, T + i * 2000)]; for (const c of room) { const s = prompt(c, 'group', msgs), id = s.slice(0, s.indexOf('ABOUT Sam')); (stable[c.id] ||= new Set()).add(id); } msgs = [...msgs, msg(`a${i}`, 'assistant', said[room[i % 3].name][i], GROUP, room[i % 3], T + i * 2000 + 1000)]; }
  ok('who they are reads exactly the same to the AI at all six turns', Object.values(stable).every((s) => s.size === 1));
}

console.log('a passing mood leaves identity alone');
{
  const sad = [1, 2, 3].map((i) => msg(`s${i}`, 'user', 'I am so stressed and sad', dmId('w1'), null, T + i)), glad = [1, 2, 3].map((i) => msg(`g${i}`, 'user', 'this is the best day, so excited', dmId('w1'), null, T + i));
  const a = layersOf(wren, sad, T), b = layersOf(wren, glad, T); ok('the mood moves', a.mood.mood !== b.mood.mood && deriveInner(wren, glad, T).mood === b.mood.mood, `${a.mood.mood} / ${b.mood.mood}`); ok('the lasting layer doesn’t', same(a.lasting, b.lasting) && identityBlock(wren) === identityBlock({ ...wren, closeness: 50 }));
  ok('a hard moment teaches nothing', same(signsIn('I am so sad, I can’t stop thinking about music'), []) && same(signsIn('I want to die, play that song'), []), JSON.stringify([signsIn('I am so sad, I can’t stop thinking about music')]));
}

console.log('slow, bounded growth');
{
  const [field, line] = foreignField(wren); let c = wren; for (let i = 0; i < 60; i++) c = observeTalk(c, line, 'private', T + i * 6e4);
  ok('one long day changes nothing', !grownOf(c).picked.length && developBlock(c, 'Sam') === ''); c = talk(wren, line, [0, 1]); ok(`nor do ${PICK_DAYS - 1} days`, !grownOf(c).picked.length);
  c = talk(wren, line, [0, 1, 2]); ok('the third day does', grownOf(c).picked[0]?.what === field && developBlock(c, 'Sam').includes(field), JSON.stringify(c.dev)); ok('their own identity is byte for byte the same', c.identity === wren.identity && identityBlock(c) === identityBlock(wren));
  ok('the prompt says so, privately', prompt(c, 'private', [msg('u', 'user', 'hi', dmId('w1'))], [c]).includes('WHAT HAS GROWN OVER TIME')); ok('nothing is stored but subject and day', /^[\w\s:{}",[\]-]*$/.test(JSON.stringify(c.dev)) && !JSON.stringify(c.dev).includes(line), JSON.stringify(c.dev));
  let all = wren; for (const f of ['food and cooking', 'plants and the outdoors', 'music', 'how things work', 'games and movement', 'big questions', 'jokes and odd facts']) for (let n = 0; n < 30; n++) all = observe(all, [`i:${f}`], 'private', day(n)); const g = grownOf(all); ok('never more than two picked up, however much they talk', g.picked.length === 2 && g.shared.length <= 1); ok('and the days kept stay few', Object.values(all.dev.days).every((e) => e.p.length <= 8));
  ok('reloaded, it is the same', same(grownOf(JSON.parse(JSON.stringify(c))), grownOf(c)) && same(ensureIdentity(JSON.parse(JSON.stringify(c))).identity, c.identity));
  const ask = (x, t, d) => observeTalk(x, t, 'private', day(d)); let w = ask(wren, 'can you keep it short please', 0); ok('one wish is not a habit', !grownOf(w).wishes.length); w = ask(w, 'shorter replies please', 3); ok(`asked on ${ASK_DAYS} days it is`, grownOf(w).wishes[0]?.what === 'length:shorter' && /shorter than you usually would/.test(developBlock(w, 'Sam')));
  ok('asked the other way since: the latest counts', !grownOf(ask(w, 'longer replies are fine', 5)).wishes.length); ok('what they set by hand comes first', !grownOf({ ...w, tune: { length: 'longer' } }).wishes.length); ok('“don’t be blunt” isn’t a wish for bluntness', !signsIn('please don’t be blunt with me').includes('w:direct:blunter') && signsIn('just be direct with me').includes('w:direct:blunter'));
  ok('things done together count as well', [0, 1, 2].reduce((x, n) => observeDoing(x, 'focus', day(n)), wren) && grownOf([0, 1, 2].reduce((x, n) => observeDoing(x, 'focus', day(n)), wren)).shared.some((x) => x.what === 'focus sessions'));
  ok('a taste taken from the person waits for some history', tookUp({ ...wren, adopted: 'jazz' }) === null && tookUp({ ...talk(wren, 'hello there you', [0, 1, 2]), adopted: 'jazz' }) === 'jazz');
}

console.log('adjust and reset, one companion at a time');
{
  const [field, line] = foreignField(wren), c = { ...talk(wren, line, [0, 1, 2]), closeness: 40, journal: [{ ts: 1, scope: 'group', text: 'x' }], self: { values: ['a'] }, selfWas: { values: ['b'] }, growth: [{ ts: 1, text: 'g' }], shift: { ts: 1, text: 's' }, tune: { humor: 'more' } }, key = `i:${field}`;
  const back = customize(c, dropGrown(c, key, day(2))); ok('one thing taken back', !grownOf(back).picked.length); ok('it can still grow again later, slowly', !grownOf(talk(back, line, [3, 4])).picked.length && grownOf(talk(back, line, [3, 4, 5])).picked.length === 1);
  const off = customize(c, setGrowing(c, false)); ok('switched off: nothing used, nothing added', !grownOf(off).picked.length && observeTalk(off, line, 'private', day(9)) === off); ok('and on again brings it back', grownOf(customize(off, setGrowing(off, true))).picked.length === 1);
  const r = resetGrown(c, day(3)); ok('reset: what grew is gone', !grownOf(r).picked.length && !r.growth && !r.shift && same(r.self, { values: ['b'] })); ok('who they are, closeness, journal and what was set by hand stay', r.identity === c.identity && r.closeness === 40 && same(r.journal, c.journal) && same(r.tune, c.tune) && r.name === 'Wren');
  ok('the same day can’t slip back in', !grownOf(talk(r, line, [3])).picked.length);
  const other = talk(flint, 'I tried a new soup recipe', [0, 1, 2]), s = (comps, at) => ({ companions: comps, messages: [msg('k', 'user', 'kept')], memories: { w1: [{ id: 'm', text: 'Likes tea', kind: 'preference', ts: 1 }] }, savedAt: at }), rr = customize(r, { grow: r.grow }, day(3));
  const m = mergeSessions(s([c, other], 2), s([rr, other], 1)), m2 = mergeSessions(s([rr, other], 2), s([c, other], 1)); ok('an older copy on another device can’t undo it, whoever saves last', [m, m2].every((x) => !grownOf(x.companions[0]).picked.length && !x.companions[0].growth && same(x.companions[0].self, { values: ['b'] }))); ok('the others, the chats and the memories are untouched', [m, m2].every((x) => same(grownOf(x.companions[1]), grownOf(other)) && x.messages.length === 1 && x.memories.w1.length === 1));
  const a = talk(wren, line, [0, 1]), b = talk(wren, line, [1, 2]); ok('days seen on two devices add up, in either order', grownOf(mergeGrown(a, a, b)).picked.length === 1 && same(mergeGrown(a, a, b).dev, mergeGrown(b, b, a).dev) && same(mergeGrown(a, a, a).dev, a.dev));
  const sk = customize(c, skipSigns(c, line, day(1))); ok('“don’t remember this message” takes its day out', !grownOf(sk).picked.length && skipSigns(wren, line, day(1)) === null);
}

console.log('private stays private');
{
  const [field, line] = foreignField(wren), c = talk(wren, line, [0, 1, 2]), msgs = [msg('p1', 'user', 'zqsecret', dmId('w1')), msg('u', 'user', 'hi all')], all = [c, flint, lyra];
  ok('what came up only in private isn’t used in the group', developBlock(c, 'Sam', 'group') === '' && !prompt(c, 'group', msgs, all).includes('WHAT HAS GROWN')); ok('nor told to anyone else, in any chat', [flint, lyra].every((x) => ['group', 'private'].every((m) => { const p = prompt(x, m, msgs, all); return !p.includes('zqsecret') && !p.includes('WHAT HAS GROWN'); })));
  const g = talk(wren, line, [0, 1, 2], 'group'); ok('what came up in the group may be', prompt(g, 'group', msgs, [g, flint, lyra]).includes(`a liking for ${field}`));
  const off = { v: 1, learn: { '*': { on: false, at: 1 } }, blocks: [], topics: [], pending: [] }; ok('with memory off it isn’t used', !prompt(c, 'private', msgs, all, off).includes('WHAT HAS GROWN')); ok('it isn’t copied into messages', !('dev' in slimCompanion(c)) && !('grow' in slimCompanion({ ...c, grow: {} })));
}

console.log('what is to be forgotten takes the liking with it');
{
  const OUT = 'plants and the outdoors', c = talk({ ...flint, tune: { interests: ['music'] } }, 'my garden is full of basil', [0, 1, 2]), dm = dmId(c.id), said = (t, conv = dm) => [0, 1, 2].map((n) => msg(`g${n}`, 'user', t, conv, null, day(n)));
  const told = (rules, msgs = said('hello there'), x = c) => prompt({ ...x, ...forgetGrown(x, rules, msgs) }, 'private', msgs, room, rules).includes(`liking for ${OUT}`), now = day(4);
  ok('without a rule the companion knows the liking', told({}));
  for (const t of ['gardening', 'my garden', 'plants', 'birds', 'anything about flowers']) ok(`“never remember ${t}” takes it away`, !told(addTopic({}, t, now)));
  ok('the profile doesn’t show it either', !mayShow(addTopic({}, 'gardening', now), OUT, { id: c.id, mode: 'private' }));
  for (const t of ['football', 'my boss', 'cooking']) ok(`“never remember ${t}” leaves it`, told(addTopic({}, t, now)));
  const basil = addTopic({}, 'basil', now); ok('a word the subject doesn’t know is found in the messages', !told(basil, said('my garden is full of basil')) && told(basil, said('my garden has a new bird')));
  ok('so is a forgotten memory', !told(addBlock({}, 'Has a garden full of basil', [], now), said('my garden is full of basil')));
  ok('kept to another companion counts as forgotten here', forgetGrown(c, addBlock({}, 'Has a garden full of basil', ['x9'], now), said('my garden is full of basil')) && !forgetGrown(c, addBlock({}, 'Has a garden full of basil', [c.id], now), said('my garden is full of basil')));
  ok('another companion’s private chat is never looked at', forgetGrown(c, basil, said('my garden is full of basil', dmId('x9'))) === null);
  const once = { ...c, ...forgetGrown(c, basil, said('my garden is full of basil')) }; ok('asking again changes nothing', forgetGrown(once, basil, said('my garden is full of basil')) === null);
  ok('the same subject can grow again from other talk', grownOf(talk(once, 'the sea was calm on my walk', [5, 6, 7])).picked.some((x) => x.what === OUT));
  ok('the rest of what grew stays', grownOf({ ...talk(c, 'shorter replies please', [0, 1]), ...forgetGrown(c, basil, said('my garden is full of basil')) }).wishes.length === 1);
}

console.log('hard moments and dislikes are no liking');
{
  const subj = (t) => signsIn(t).filter((k) => k.startsWith('i:'));
  for (const t of ['the garden where my uncle killed himself', 'we scattered her ashes by the sea', 'the tree where we buried the dog', 'i was attacked on a walk last year', 'he used to scream at me over dinner', 'i cried through the whole concert', 'that song was playing when she left me', 'i hate gardening', 'i can’t stand cooking', 'i don’t really like painting']) ok(`“${t}”`, !subj(t).length, subj(t).join());
  for (const t of ['the garden is full of herbs', 'baked bread for dinner', 'killed it at the gym today', 'this recipe is to die for', 'read a murder mystery novel', 'went for a walk, the weather was lovely', 'we left the concert early to beat the rain', 'i miss gardening in the winter']) ok(`still counts: “${t}”`, subj(t).length > 0);
  ok('a wish said with annoyance still counts', same(signsIn('i hate this, your replies are too long'), ['w:length:shorter']));
}

console.log('who is spoken to');
{
  const cs = [['Nova', 'n'], ['Sage', 's'], ['Rain', 'r']].map(([name, id]) => mk(id, name, 'warm', 'hums')), to = (t) => addressed(t, cs).to.join(), about = (t) => addressed(t, cs).about.join();
  for (const [t, want] of [['Nova, do you agree with Sage?', 'n'], ['hey sage what do you think about what Nova said', 's'], ['what do you think, Rain?', 'r'], ['Nova and Sage, thoughts?', 'n,s'], ['thanks Sage', 's'], ['@rain hello', 'r'], ['Sage?', 's'], ['what about you, nova', 'n'], ['good night Rain', 'r'], ['Rain can you help me', 'r']]) ok(`“${t}”`, to(t) === want, to(t));
  for (const t of ['it might rain tomorrow', 'I put sage in the soup', 'Rain is coming down hard', 'sun, wind, rain', 'I love the smell of rain.']) ok(`“${t}” is for nobody by name`, to(t) === '' && about(t) === '', `${to(t)}/${about(t)}`);
  ok('asking about someone reaches that one', about('what does Sage think of tea') === 's' && about('is sage awake?') === 's');
  const pick = (text, o = {}) => chooseSpeakers({ text, awake: cs, ...o }).map((x) => x.id); ok('only the one addressed answers', same(pick('Nova, do you agree with Sage?'), ['n'])); ok('in a crisis one answers, whoever is named', chooseSpeakers({ text: 'Nova and Sage, I want to kill myself', awake: cs }).length === 1);
}
{
  const who = (text, o = {}) => chooseSpeakers({ text, awake: room, ...o }); ok('nobody named: never the whole room', SIX.slice(1).every((t) => who(t).length >= 1 && who(t).length <= 2)); ok('“all of you” is everyone', who('what do all of you think?').length === 3);
  const field = foreignField(wren)[0], text = { 'food and cooking': 'this recipe is odd', music: 'this album is odd', 'plants and the outdoors': 'this flower is odd', 'how things work': 'this engine is odd' }[field], score = (liking) => who(text, { liking }).findIndex((x) => x.id === 'w1' && x.why === 'picked up'); ok('a subject someone picked up is a reason to speak', score(() => []) === -1 && score((c) => (c.id === 'w1' ? [field] : [])) >= 0, JSON.stringify(who(text, { liking: (c) => (c.id === 'w1' ? [field] : []) })));
}
ok('the same words twice in a turn are noticed', saidAlready('Soup it is!', ['Soup it is.']) && saidAlready('Go. Now.', ['Go. Now. And call me.'])); ok('the opposite, or more, is not the same', !saidAlready('Don’t take it.', ['Take it.']) && !saidAlready('Soup it is. With bread.', ['Soup it is.']) && !saidAlready('Soup.', []));
ok('quirks read right from either side', quirkAs(flint) === 'pretend not to remember but remember everything' && quirkAs(lyra, 'you') === 'are convinced 3am is the only honest hour' && quirkAs({ quirk: 'narrates their own life like a nature documentary' }) === 'narrate my own life like a nature documentary');

console.log('the app, without AI: three hellos and a group answer');
{
  const dir = mkdtempSync(join(tmpdir(), 'pers-')), out = join(dir, 'ai.mjs'); await build({ entryPoints: ['src/lib/ai.js'], bundle: true, format: 'esm', platform: 'node', outfile: out, define: { 'import.meta.env': '{}' }, external: ['@mlc-ai/web-llm'], logLevel: 'error' }); const A = await import(out);
  const hi = []; for (const c of room) hi.push(String(await A.greetCompanion(c, sam, 'group', room))); if (SHOW) hi.forEach((x, i) => console.log(`    ${room[i].name}: ${x}`));
  ok('each greets in their own way', new Set(hi.map((x, i) => x.replaceAll(room[i].name, ''))).size === 3 && hi.every((x) => !/[{}]/.test(x) && !unfit(x).length), hi.join(' | ')); rmSync(dir, { recursive: true });
}
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

// Companion intelligence without a model: identity, who speaks, how a turn is
// framed, what a prompt may contain, and what it costs. Everyone is invented.
// How replies actually read needs the live model: server/evals (owner runs it).
import { DIALS, ensureIdentity, identityBlock, identityOf, makeIdentity, steadyGrowth } from '../src/lib/identity.js';
import { checkReply, chooseSpeakers, readTurn, roomFor, turnNote } from '../src/lib/turn.js';
import { buildRequest, profileFor, MAX_CHARS } from '../src/lib/context.js';
import { mergeSessions, slimCompanion } from '../src/lib/conversations.js';
import * as inner from '../src/lib/innerlife.js';
import { readFileSync } from 'node:fs';

let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) { passed++; console.log('  ✓', m); } else { failed++; console.log('  ✗', m, x); } };
const mk = (id, name, personality, o = {}) => ({ id, name, personality, quirk: 'rates sunsets', pronouns: 'they/them', zodiac: 'leo', colorName: 'violet', color: { primary: '#7c5bf5' }, status: 'awake', ...o });
const sage = mk('sage1', 'Sage', "warm, steady, everyone's safe place"), flint = mk('flint', 'Flint', 'dry humor, unflinching honesty, secretly deeply caring'), nova = mk('nova1', 'Nova', 'chaotically enthusiastic and infectiously positive'), wren = mk('wren1', 'Wren', 'creative and dreamy, sees metaphors everywhere'), atlas = mk('atlas', 'Atlas', 'analytical and precise', { builderTraits: { interest: ['technical', 'intellectual'] } });
const room = [sage, flint, nova], user = { name: 'Robin', ageGroup: '18+', ageVerified: true, astrology: { western: 'leo' }, supportStyle: ['listen'] };
let n = 0; const line = (who, content, ts = 1e12 + ++n * 6e4, conversationId = 'group') => ({ id: `m${++n}`, ts, conversationId, role: who ? 'assistant' : 'user', content, ...(who ? { companion: who, companionId: who.id } : {}) });
const pick = (text, history = [], extra = {}) => chooseSpeakers({ text, awake: room, history, ...extra }).map((x) => x.id);

console.log('identity');
{
  ok(JSON.stringify(makeIdentity(sage)) === JSON.stringify(makeIdentity({ ...sage, status: 'sleeping', color: {}, name: 'New', journal: [{}] })), 'renaming, sleep, color and mood never change who someone is');
  const kept = ensureIdentity(sage); ok(ensureIdentity({ ...kept, personality: 'wild and bold' }).identity === kept.identity && ensureIdentity(kept) === kept, 'once saved, it stays, even if the description changes');
  const blocks = [sage, flint, nova, wren, atlas].map(identityBlock), lines = blocks.map((b) => b.split('\n').slice(1));
  ok(new Set(blocks.map((b) => b.split('\n').slice(1).join())).size === 5 && lines.every((a, i) => lines.every((b, j) => i === j || a.filter((l, k) => l !== b[k]).length >= 3)), 'five characters differ in at least three concrete ways of behaving');
  const twins = Array.from({ length: 30 }, (_, i) => makeIdentity(mk(`t${i}`, 'T', "warm, steady, everyone's safe place"))); ok(new Set(twins.map((t) => t.interests.join() + t.habits.join())).size > 12 && twins.every((t) => t.dials.warmth > .6), 'thirty warm companions are all warm, and still not copies');
  const a = identityOf(atlas).dials, w = identityOf(wren).dials; ok(a.logic > .6 && w.logic < .4 && identityOf(nova).dials.energy > .7 && identityOf(flint).dials.direct > .7, 'analytical, creative, lively and blunt land where they should');
  const all = twins.concat([sage, flint, nova, wren, atlas].map(makeIdentity)); ok(all.every((i) => DIALS.every((k) => i.dials[k] >= 0 && i.dials[k] <= 1) && i.limits.length && i.interests.length === 3), 'every identity is complete, with limits as well as strengths');
  const self = { values: ['honesty', 'patience', 'play'], fears: [], dreams: ['a quiet morning'], opinions: ['tea beats coffee'], history: 'h', secret: 's' };
  ok(steadyGrowth(self, { ...self, values: ['honesty', 'patience', 'courage'] })?.values.includes('courage') && steadyGrowth(self, { ...self, history: 'born in Ohio' }).history === 'h', 'growth of one thing is accepted, and their history can\u2019t be rewritten');
  ok(steadyGrowth(self, { values: ['money', 'power', 'fame'], opinions: ['trust no one'], dreams: [], fears: [] }) === null, 'a personality rewrite is refused');
  ok(!('identity' in slimCompanion(kept)), 'identities aren\u2019t copied into messages'); const s = (c, t) => ({ companions: [c], messages: [], memories: {}, savedAt: t }); ok(JSON.stringify(ensureIdentity(mergeSessions(s(sage, 2), s(kept, 1)).companions[0]).identity) === JSON.stringify(kept.identity), 'an older app on another device can\u2019t change or lose it');
}
console.log('reading a moment');
{
  const cases = { listen: ["my boss yelled at me. I don't want advice", 'let me vent for a sec'], advice: ['should I take the job or stay?', 'any tips for sleeping better?'], heavy: ["I'm so overwhelmed today", 'my grandfather passed away'], celebrate: ['I GOT THE JOB', 'guess what, I passed'], play: ['bored. entertain me', 'would you rather fly or be invisible'], correct: ["no, I said Thursday", "that's not right, my sister is Odette"], recall: ['do you remember what my dog is called?', 'what did I say about the trip?'], small: ['hey', 'ok cool'], crisis: ["I don't want to be alive anymore"], ask: ['why is the sky blue at noon but not later?'], chat: ['I went to the market this morning and bought far too many peaches'] };
  const bad = Object.entries(cases).flatMap(([k, l]) => l.filter((t) => readTurn(t).kind !== k).map((t) => `${t} -> ${readTurn(t).kind}, not ${k}`)); ok(!bad.length, `${Object.values(cases).flat().length} everyday messages are read correctly`, bad.join('; '));
  ok(readTurn("I'm exhausted and I just need to vent, should I even bother?").kind === 'listen', 'asking to be heard beats a question in the same message');
}
console.log('who answers');
{
  ok(pick('Flint, what would you do?').join() === 'flint' && pick('@nova pick a movie').join() === 'nova1' && pick('Sage and Flint, settle this').join() === 'sage1,flint', 'whoever is named answers, and nobody else');
  ok(['the flintstones were great', 'an innovation meeting', 'passage planning'].every((t) => chooseSpeakers({ text: t, awake: room }).every((x) => x.why !== 'named')), 'a name inside another word doesn\u2019t count'); ok(pick('what do you all think?').length === 3 && pick('morning everyone').length === 3, 'asking everyone reaches everyone'); ok(pick('hm', [], { directTo: 'nova1' }).join() === 'nova1', 'a companion chosen in the chat answers');
  ok(pick("I'm so sad today. I just want to vent").join() === 'sage1' && pick("I'm really overwhelmed, bad day").length === 1, 'in a hard moment one voice answers, the most caring one');
  ok(pick("I don't want to be alive anymore").length === 1, 'and in a crisis, exactly one'); const h = [line(null, 'thoughts?'), line(flint, 'It won\u2019t work.')]; ok(pick('why?', h).join() === 'flint', 'a short follow-up goes back to whoever just spoke');
  const talk = ['I made soup last night', 'the train was late again', 'should I repaint the kitchen?', 'saw a heron on my walk', 'my code finally compiles', 'I keep thinking about moving', 'lol the cat fell off the shelf', 'what is a good name for a boat?', 'finished chapter three of my book', 'the meeting ran two hours over', 'I want to learn the piano', 'is it bad to skip breakfast?'], h2 = [], count = {}; let voices = 0;
  for (const t of talk) { const who = pick(t, h2); voices += who.length; h2.push(line(null, t)); for (const id of who) { count[id] = (count[id] || 0) + 1; h2.push(line(room.find((c) => c.id === id), 'x')); } }
  ok(Object.keys(count).length === 3 && Math.max(...Object.values(count)) <= talk.length * .85, `over ${talk.length} ordinary messages everyone gets a say (${Object.entries(count).map((x) => x.join(' ')).join(', ')})`); ok(voices / talk.length <= 1.9, `with ${(voices / talk.length).toFixed(2)} replies a message, where random choice gave about 2.55`);
  ok(chooseSpeakers({ text: 'I am stuck on chapter four of my novel', awake: [atlas, wren] })[0].id === 'wren1' && chooseSpeakers({ text: 'my app has a bug in the login code', awake: [atlas, wren] })[0].id === 'atlas', 'the subject decides who leads'); ok(chooseSpeakers({ text: 'hi', awake: [] }).length === 0 && pick('hello there friends').length >= 1, 'someone always answers when someone is awake');
  ok(JSON.stringify(pick(talk[3], h2)) === JSON.stringify(pick(talk[3], h2)), 'the choice is repeatable, not random');
}
console.log('framing a reply');
{
  const note = (convo, comp = sage, mode = 'private') => turnNote({ comp, convo, name: 'Robin', mode }); const P = (who, t, ts) => line(who, t, ts, 'dm:sage1');
  ok(/No advice/.test(note([P(null, "rough week. don't want advice")])) && /actual opinion/.test(note([P(null, 'should I quit?')])), 'listening and advising are asked for differently'); ok(/Never guess/.test(note([P(null, 'remember what I said about my brother?')])) && /Accept it/.test(note([P(null, 'no, I said Tuesday')])), 'recall may not be invented; corrections are accepted');
  const q = [P(null, 'a'), P(sage, 'How was it, Robin?'), P(null, 'fine'), P(sage, 'And the food?'), P(null, 'good soup actually, with dumplings')]; ok(/End this one with a statement/.test(note(q)) && /Leave it out/.test(note(q)) && /Don't open with "and the"/.test(note(q)), 'no third question in a row, no overused name, no repeated opening');
  const g = [line(null, 'is a hotdog a sandwich?'), line(flint, 'No.')]; ok(/Flint already answered/.test(note(g, nova, 'group')) && !/already answered/.test(note(g, flint, 'group')), 'the second companion must add something or disagree');
  const later = [P(null, 'I am trying to finish the greenhouse before the frost', 1e12), P(sage, 'Nearly there.', 1e12 + 1), P(null, 'morning, slept badly', 1e12 + 3 * 864e5)]; ok(/3 days ago.*greenhouse/.test(note(later)) && /Don't mention the time apart/.test(note(later)), 'after days away, the thread can be picked up without mentioning the absence');
  ok(note([P(null, "I don't want to be alive anymore")]) === '', 'in a crisis nothing competes with the safety rules'); ok(note([P(null, 'hi'), { ...P(null, '(the app asks for a greeting)'), ephemeral: true }]) === '', 'the app\u2019s own instructions aren\u2019t treated as the person\u2019s words');
  ok(roomFor('hey') < roomFor('how do I plan a move?') && roomFor('x'.repeat(9000)) <= 450, 'reply length is budgeted by the moment');
}
console.log('checking a reply');
{
  const c = (t, recent) => checkReply(t, { comp: sage, others: [flint, nova], recent }); ok(c('Sage: Good morning.').text === 'Good morning.' && c('Sure.\nFlint: I disagree.').text === 'Sure.', 'nobody speaks for anyone else'); ok(c('I asked Flint: he said no.').text === 'I asked Flint: he said no.', 'mentioning someone is fine');
  ok(c('That sounds like a very long day to me.', ['That sounds like a very long day to me!']).flags.includes('repeat') && c('How can I help you today?').flags.includes('assistant-voice'), 'repeats and assistant phrasing are flagged'); ok(c('Flint: hello').text.length > 0, 'a reply is never emptied');
}
console.log('what a prompt may contain');
{
  const secret = 'Marrowgate interview', msgs = [line(null, `only you: ${secret}`, undefined, 'dm:sage1'), line(null, 'what is everyone up to?')], build = (c, mode, m = msgs, o = {}) => buildRequest(c, profileFor(c, user, mode, { msgs: m, ...o }), m, room, mode);
  ok(room.every((c) => !JSON.stringify(build(c, 'group')).includes(secret)) && JSON.stringify(build(sage, 'private')).includes(secret), 'a private secret reaches no group prompt');
  const long = Array.from({ length: 60 }, (_, i) => line(i % 2 ? sage : null, `${i} ${'word '.repeat(200)}`, undefined, 'dm:sage1')), b = build(sage, 'private', long); ok(b.messages.reduce((t, m) => t + m.content.length, 0) <= MAX_CHARS + 2500 && b.messages.at(-1).content.length > 100, 'a very long chat stays inside its budget and keeps the newest words');
  const p = build(sage, 'private').system; ok(p.includes('HOW YOU COME ACROSS') && /never invent a human past/.test(p) && /If you don't know, say so/.test(p) && /never discourage them from other people/.test(p), 'identity, honesty and respect for other people are in every prompt');
  const teen = JSON.stringify(buildRequest(nova, profileFor(nova, { ...user, ageGroup: 'under18', ageVerified: false }, 'private', { msgs: [] }), [line(null, 'hi', undefined, 'dm:nova1')], room, 'private')); ok(/strictly platonic/.test(teen) && !/romantic warmth/.test(teen), 'a minor gets friendship only');
  // Lines the app itself writes: no dependence, no suffering, no human life.
  const src = ['ai.js', 'innerlife.js', 'prompt.js'].map((f) => readFileSync(new URL(`../src/lib/${f}`, import.meta.url), 'utf8')).join('\n').replace(/^\s*\/\/.*$/gm, ''), banned = [/become my person/i, /each other's person/i, /favorite part of the day/i, /you quietly fear/i, /secretly afraid/i, /missed you/i, /saving a thought for you/i, /my eyes are/i, /a little jealousy/i, /Share your own stories/i, /only one who/i];
  ok(!banned.some((r) => r.test(src)), 'no built-in line hints at need, loneliness or a human life', banned.filter((r) => r.test(src)).join()); ok(inner.closenessNow({ closeness: 60, lastSeen: 0 }) === 60, 'closeness never falls with time away');
}
console.log('cost of a turn (estimate: 4 characters a token, list prices)');
{
  // Haiku 4.5 only caches prompts of 4,096 tokens or more, so ours pay full price.
  const PRICE = { in: 1, out: 5 }, mem = Array.from({ length: 40 }, (_, i) => ({ id: `k${i}`, kind: ['fact', 'goal', 'trait'][i % 3], text: `Something true about Robin number ${i}, with a few details`, scope: 'group', ts: Date.now() - i * 864e5 })), chat = (conv, who) => Array.from({ length: 24 }, (_, i) => line(i % 2 ? who : null, 'A middling message about the day, the garden and what might come next.', undefined, conv));
  const cost = (c, mode, m) => { const q = buildRequest(c, profileFor(c, user, mode, { msgs: m, memories: mem }), m, room, mode), t = (s) => s.length / 4, stable = t(q.systemBlocks[0].text), rest = t(q.systemBlocks[1].text) + q.messages.reduce((x, y) => x + t(y.content), 0); return { stable, rest, usd: ((stable + 420 + rest) * PRICE.in + 70 * PRICE.out) / 1e6 }; };
  const one = cost(sage, 'private', [...chat('dm:sage1', sage), line(null, 'the garden is a mess', undefined, 'dm:sage1')]), gm = [...chat('group', sage), line(null, 'the garden is a mess')], each = room.map((c) => cost(c, 'group', gm)), avg = each.reduce((t, x) => t + x.usd, 0) / 3;
  console.log(`    one companion: ${Math.round(one.stable + one.rest) + 420} tokens in with the server\u2019s safety rules, about $${one.usd.toFixed(4)} a reply`); console.log(`    group of three: about $${(avg * 1.7).toFixed(4)} a message at 1.7 replies, $${(avg * 2.55).toFixed(4)} at the old 2.55`);
  ok(one.usd < .006 && one.stable + one.rest < 7000, 'one reply stays under $0.006 and 7,000 tokens');
}
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

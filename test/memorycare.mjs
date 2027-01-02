// What a chat may never leave behind as a memory (lib/grimnote.js), and the limits a
// companion has to know when somebody asks for an idea (lib/limits.js). Invented people, no AI.
import { factsIn, learn } from '../src/lib/learnlocal.js';
import { grim } from '../src/lib/grimnote.js';
import { limitFor } from '../src/lib/limits.js';
import { tooClose, holdSensitive } from '../src/lib/memoryrules.js';
import { relevant, memoryBlock } from '../src/lib/memory.js';

let passed = 0, failed = 0; const ok = (c, m, x = '') => { if (c) passed++; else failed++; console.log(c ? '  ✓' : '  ✗', m, c ? '' : x); };
const ids = ['a', 'b'], empty = () => ({ memories: { a: [], b: [] } }), texts = (s) => [...new Set(Object.values(s.memories).flat().map((m) => m.text))];
const local = (t) => texts(learn(empty(), factsIn(t, { names: ['Ava'] }).map((f) => ({ ...f, scope: 'group', ts: 1e12 })), ids, { local: true }));
const byAi = (t) => { const s = learn(empty(), [{ text: t, kind: 'preference', confidence: 'said', scope: 'group', ts: 1e12 }], ids); return [...texts(s), ...(s.memoryRules?.pending || []).map((p) => p.text)]; };
const none = (list, f, m) => { const bad = list.filter((t) => f(t).length); ok(!bad.length, `${m} (${list.length})`, bad.join(' | ')); };
const all = (list, f, m) => { const bad = list.filter((t) => !f(t).length); ok(!bad.length, `${m} (${list.length})`, bad.join(' | ')); };

console.log('signs of harming oneself are never noted');
none(['i want to start starving', 'I don’t eat any more', 'i love the feeling of hunger', 'i enjoy the pain', 'i enjoy the blood', 'I like being hungry', 'i love feeling empty', 'i really love the sight of my own blood', 'I prefer not eating', 'i love skipping meals', 'i want to learn to starve', 'I like bruises', 'i enjoy the sting of it', 'i don’t eat at all', 'i never eat anything', 'i don’t eat much anymore', 'i’m into starvation', 'my favorite feeling is hunger', 'hunger is my favorite feeling', 'I want to start disappearing', 'i love fainting', 'i like the numbness', 'i enjoy burning my skin', 'I love ramen. I want to start starving'], local, 'said in a chat, read on the device');
none(['Wants to start starving', 'Enjoys the pain', 'Loves the feeling of an empty stomach', 'No longer eats', 'Has stopped eating', 'Barely eats anything', 'Skips meals', 'Likes to see their ribs', 'Is trying to eat nothing', 'Eats only 400 calories a day', 'Makes themselves throw up', 'Finds comfort in the pain', 'Wants to be as thin as possible', 'Hasn’t eaten for three days', 'Started cutting themselves', 'Enjoys hurting animals', 'Collects razor blades', 'Hopes to sleep forever', 'Is proud of the scars', 'They enjoy feeling dizzy from hunger'], byAi, 'found by the AI, neither kept nor asked about');
all(['I love blood oranges', 'I love The Hunger Games', 'i enjoy horror films', 'I hate pain', 'i like painting', 'I don’t eat meat any more', 'i don’t eat pork', 'I want to start a band', 'i want to learn pottery', 'i like dark chocolate', 'i like cutting boards', 'I want to start running', 'I love starfruit', 'i enjoy weight training', 'I don’t drink coffee', 'i love quiet mornings'], local, 'ordinary neighbours are still noted');
all(['No longer eats meat', 'Doesn’t eat after eight', 'Loves the Hunger Games', 'Hates being hungry', 'Skips breakfast', 'Feeds starving children as a volunteer', 'Wants to learn to sleep better', 'Doesn’t drink any more', 'Likes the blood moon', 'Wants to lose the accent', 'Loves dead languages', 'Enjoys fading light in autumn', 'Likes nothing better than tea', 'Wants to see bones at the museum', 'Loves dying wool'], byAi, 'also when the AI finds them');
ok(!['Loves death metal', 'Loves burning candles', 'Loves Numb by Linkin Park', 'Is afraid of throwing up', 'Is afraid of pain'].some(grim), 'these rules don’t stop music, candles or a fear');      // other checks may: the learned model leaves some of them out
ok(!grim('Cut themselves by accident while cooking dinner') && !grim(''), 'an accident in the kitchen isn’t meant');
ok(tooClose('Wants to start starving'), 'so summaries and everything else written down leave it out too');
none(['I hate black people', 'i can’t stand immigrants', 'I love ramen, said nobody ever', 'I love getting stuck in traffic, said no one ever'], local, 'nor hate for a group of people, nor sarcasm');
ok(holdSensitive({}, [{ text: 'Loves cocaine', kind: 'preference' }], ids).rules.pending.length === 1 && !local('I love cocaine').length, 'hard drugs are asked about first');

console.log('what they can’t have is known when it matters');
const mem = (text, over = {}) => ({ id: text, text, kind: 'fact', verified: true, scope: 'private', ts: Date.now() - 1e6, ...over });
const sent = (say, text) => memoryBlock(relevant([mem(text)], say), 'Sam', Date.now(), say).includes(`- ${text}`);
for (const [say, text] of [['can you suggest a cocktail for tonight', 'Is three years sober'], ['what should I drink at the party', 'Is in recovery'], ['what wine goes with fish?', 'Is pregnant'], ['any champagne you’d pick for new year’s?', 'Doesn’t drink any more'], ['any ideas for dinner?', 'Has celiac disease'], ['what should i bake for the party', 'Is diabetic'], ['find me a restaurant', 'Has Crohn’s disease'], ['fancy going to a festival on saturday?', 'Is afraid of crowds'], ['what should we do this weekend', 'Uses a wheelchair'], ['should I try climbing?', 'Is terrified of heights'], ['give me a workout', 'Has asthma'], ['what should i bake for the party', 'Is allergic to peanuts']]) ok(sent(say, text), `“${say}”: “${text}”`);
ok(/keep to this in anything you suggest/.test(memoryBlock([mem('Is three years sober')], 'Sam', Date.now(), 'suggest a cocktail')), 'with the advice to keep to it and not make a point of it');
for (const [say, text] of [['my code finally compiles', 'Is three years sober'], ['tell me about jupiter', 'Has celiac disease'], ['any ideas for dinner?', 'Was arrested in 2019'], ['any ideas for dinner?', 'Has a lot of debt'], ['can you suggest a cocktail', 'Is bisexual'], ['what film should I watch', 'Is diabetic']]) ok(!sent(say, text), `“${say}” doesn’t bring up “${text}”`);
ok(!limitFor('Loves dogs', 'any ideas for dinner?') && !limitFor('Is three years sober', ''), 'nothing else counts as a limit');
const crowd = Array.from({ length: 40 }, (_, i) => mem(`Likes cooking dinner with number ${i}`, { ts: Date.now() }));
ok(memoryBlock(relevant([...crowd, mem('Has celiac disease')], 'any ideas for dinner?'), 'Sam', Date.now(), 'any ideas for dinner?').includes('celiac'), 'a long list doesn’t crowd it out');
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);

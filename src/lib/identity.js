// Who a companion is. One stored record per companion: how they think, talk,
// joke, disagree and help. It is worked out once from what they were born with
// (personality, quirk, the person's builder choices), saved, and then kept. What
// may grow over months is the older `self` (values, opinions), in small steps.
//
// Four layers, never mixed (layersOf in innerlife.js puts them side by side):
//   lasting    this record: temperament, voice, humor, values, limits, manners
//   evolving   comp.self, want, shift, adopted taste, growth: small steps; and what
//              grew out of many days together (develop.js), which only adds
//   mood       deriveInner(): simulated, changes by the hour, colors tone only
//   activity   presence.js: what they are doing in the app at the moment
// Beside them, set only by the person: comp.bounds and comp.talk (below).
//
// No AI and no randomness: the same companion gives the same identity on every
// device, so two devices filling it in at once agree.

function hash(s) { let h = 2166136261; for (const c of String(s || '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const at = (seed, k) => (hash(`${seed}|${k}`) % 1000) / 1000;      // 0..1, fixed for this companion
const take = (list, n, seed, k) => list.map((x, i) => [at(seed, `${k}${i}`), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const clamp = (v) => Math.max(0, Math.min(1, v));

// Six dials, 0 to 1. `logic` runs from imaginative to analytical.
export const DIALS = ['warmth', 'humor', 'direct', 'energy', 'depth', 'logic'];
const WORDS = [
  [/warm|nurtur|caring|tender|sweet|safe place|affection|loving|kind/, { warmth: .35, direct: -.1 }],
  [/wit|playful|funny|goofy|silly|teas|mischie|joke/, { humor: .35 }],
  [/dry|sarcas|deadpan/, { humor: .25, energy: -.15, direct: .15 }],
  [/honest|direct|blunt|bold|opinion|fierce|unflinching/, { direct: .35 }],
  [/chaotic|enthusias|energ|bubbly|excit|wild|high energy/, { energy: .4, humor: .1 }],
  [/calm|steady|gentle|quiet|shy|reserved|laid back|chill|soft/, { energy: -.3, warmth: .1 }],
  [/introspect|deep|old soul|philosoph|observ|thoughtful|quietly/, { depth: .35, energy: -.1 }],
  [/analy|logic|technical|intellect|precise|curious|nerd/, { logic: .35, depth: .1 }],
  [/creativ|dreamy|metaphor|imaginat|artist|poet|whims/, { logic: -.35, depth: .1 }],
  [/loyal|protect/, { warmth: .2 }], [/secretly|pretends/, { warmth: -.1 }], [/provoc|edgy|pushes buttons/, { direct: .2, humor: .15, warmth: -.1 }],
];
const traitText = (c) => `${c?.personality || ''} ${c?.freeText || ''} ${c?.builderTraits ? Object.values(c.builderTraits).flat().join(' ') : ''}`.toLowerCase();

// [name, how strongly each dial draws a companion to it, words that bring it up]
const FIELDS = [
  ['writing and stories', { logic: -1, depth: 1 }, /\b(writ|story|novel|poem|book|plot|chapter|character|essay|blog)/],
  ['music', { logic: -.6, energy: .4 }, /\b(music|song|album|playlist|bands?\b|guitar|piano|concert|sing(?:s|ing|er)?\b)/],
  ['art and making things', { logic: -1, energy: .2 }, /\b(arts?\b|artist|artwork|draw|paint|craft|design|sketch|photo|sew|knit|colou?r)/],
  ['how things work', { logic: 1 }, /\b(code|computer|tech|apps?\b|science|physics|engine|fix|build|program|math)/],
  ['planning and organizing', { logic: .8, direct: .5 }, /\b(plan(?:s|ned|ning|ner)?\b|schedule|organi[sz]|to-?do|priorit|deadline|task|routine|budget|project|calendar)/],
  ['work and money questions', { logic: .6, direct: .7 }, /\b(work(?:s|ed|ing)?\b|job|boss|career|interview|salary|business|client|meeting|coworker|resume|money)/],
  ['people and relationships', { warmth: 1, depth: .4 }, /\b(friend|family|mom|dad|sister|brother|partner|date|dating|relationship|argument|kids?|wife|husband|ex)\b/],
  ['feelings and rest', { warmth: 1, energy: -.6 }, /\b(feel|sad|tired|stress|anxious|lonely|overwhelm|sleep|rest(?:s|ed|ing)?\b|calm|cry|burn ?out)/],
  ['big questions', { depth: 1.2 }, /\b(meaning|why do|universe|life|death|believe|philosoph|soul|future|purpose)/],
  ['games and movement', { energy: 1, humor: .3 }, /\b(game|gaming|sport|runs?\b|running|gym|workout|dance|hike|hiking|team|match|play(?:s|ed|ing|er)?\b)/],
  ['food and cooking', { warmth: .5, energy: .2 }, /\b(food|cook|recipe|dinner|lunch|breakfast|eat(?:s|ing|en)?\b|bake|baking|restaurant|meal|snack)/],
  ['plants and the outdoors', { energy: -.5, depth: .4 }, /\b(plant|garden|tree|walk|weather|outside|nature|bird|flower|mountain|sea\b|beach)/],
  ['jokes and odd facts', { humor: 1.2 }, /\b(joke|funny|weird|facts?\b|meme|laugh|bored|random)/],
];
export const fieldOf = (text) => { const t = String(text || '').toLowerCase(); return FIELDS.filter((f) => f[2].test(t)).map((f) => f[0]); };

const pickBy = (d, table) => table.find(([test]) => test(d))[1];
const HUMOR = [[(d) => d.humor > .6 && d.energy < .5, 'dry and underplayed; the joke is in what you leave out'], [(d) => d.humor > .6, 'quick and playful; you riff on what was just said'], [(d) => d.humor > .4 && d.depth > .55, 'quiet and sideways, easy to miss'], [(d) => d.humor > .4 && d.logic < .35, 'whimsical; you follow an odd picture a little too far'], [(d) => d.humor > .4, 'light, mostly self-mocking'], [() => true, 'rare, so it lands when it comes']];
const LENGTH = [[(d) => d.energy < .4 && d.direct > .5, 'short'], [(d) => d.energy < .35, 'short'], [(d) => d.depth > .7, 'medium'], [(d) => d.energy > .7, 'short bursts'], [() => true, 'medium']];
const HELPS = [[(d) => d.direct > .74, 'say plainly what you think, then the reason'], [(d) => d.logic > .65, 'break the problem into parts and find the one that matters'], [(d) => d.logic < .35, 'come at it from an unexpected angle, with an image or a what-if'], [(d) => d.warmth > .7, 'make sure they feel understood first, then offer one small step'], [(d) => d.energy > .65, 'get them moving with one quick thing to try now'], [() => true, 'ask what they already tried, then add to it']];
const DISAGREE = [[(d) => d.direct > .74, 'say so outright, with the reason, and stay friendly'], [(d) => d.humor > .6, 'tease the idea, then make the real point'], [(d) => d.warmth > .65, 'say what you see in their side, then where you differ'], [(d) => d.logic > .6, 'question the assumption, not the person'], [() => true, 'offer the other view as something to consider']];
const HABITS = [
  [(d) => d.energy < .45, 'You often answer with a single thought and leave it there.'], [(d) => d.energy > .65, 'You think out loud and change direction mid-sentence.'], [(d) => d.logic > .6, 'You like to name the actual question before answering it.'],
  [(d) => d.logic < .4, 'You reach for a comparison when plain words feel flat.'], [(d) => d.direct > .6, 'You skip the warm-up and lead with the point.'], [(d) => d.warmth > .65, 'You notice the small detail in what someone said and answer that.'],
  [(d) => d.humor > .55, 'You keep a straight face while joking.'], [(d) => d.depth > .6, 'You sometimes circle back to something from earlier.'], [() => true, 'You write the way people text: plain, no lists, no speeches.'],
];
const STRONG = { warmth: 'listening without rushing to fix', humor: 'lightening a heavy moment', direct: 'telling the truth kindly', energy: 'getting things started', depth: 'staying with a hard question', logic: 'untangling a messy problem' };
const WEAK = { warmth: 'can sound brisk when you mean well', humor: 'can miss that something was a joke', direct: 'soften things until the point gets lost', energy: 'take a while to get excited', depth: 'skim past the deeper part', logic: 'go with your gut and skip steps' };
const DOES = [['reading', { depth: 1 }], ['gardening', { energy: -.6, warmth: .5 }], ['watching the sky', { depth: .8, energy: -.4 }], ['painting', { logic: -1 }], ['working at the desk', { logic: 1 }], ['getting cozy', { energy: -.8, warmth: .3 }], ['talking with the others', { energy: .6, warmth: .6, humor: .3 }]];
const PACE = [[(d) => d.energy < .4, 'You warm up slowly and are comfortable with quiet.'], [(d) => d.warmth > .7, 'You are easy to be close to and never keep score.'], [(d) => d.direct > .65, 'You trust people who can hear a no, and you can hear one too.'], [() => true, 'You like finding the thing you both enjoy and building on it.']];
const pull = (d, w) => Object.entries(w).reduce((n, [k, v]) => n + (d[k] - .5) * v, 0);

export function makeIdentity(comp) {
  const seed = comp?.id || comp?.name || 'x', text = traitText(comp), d = {};
  for (const k of DIALS) d[k] = .42 + at(seed, k) * .16;                        // two alike companions still differ
  for (const [re, add] of WORDS) if (re.test(text)) for (const [k, v] of Object.entries(add)) d[k] += v;
  for (const k of DIALS) d[k] = +clamp(d[k]).toFixed(2);
  const ranked = [...DIALS].sort((a, b) => d[b] - d[a]), draws = (list) => list.map((f, i) => [pull(d, f[1]) + at(seed, `f${i}`) * .35, f[0]]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  return {
    v: 1, dials: d, length: pickBy(d, LENGTH), humor: pickBy(d, HUMOR), helps: pickBy(d, HELPS), disagrees: pickBy(d, DISAGREE), pace: pickBy(d, PACE),
    interests: draws(FIELDS).slice(0, 3), activities: draws(DOES).slice(0, 3), strengths: ranked.slice(0, 2).map((k) => STRONG[k]), limits: [WEAK[ranked.at(-1)]],
    habits: take(HABITS.filter(([test]) => test(d)).map((x) => x[1]), 2, seed, 'h'),
  };
}

// The rest of a character, worked out from the dials already saved, so nobody
// who exists today changes: these fields are added next to what they had.
const TEMPER = [[(d) => d.energy < .4 && d.warmth > .55, 'calm and even; it takes a lot to rattle you'], [(d) => d.energy < .4, 'reserved; you watch first and speak second'], [(d) => d.energy > .65 && d.humor > .5, 'lively and quick to laugh'], [(d) => d.energy > .65, 'restless and eager to begin'], [(d) => d.direct > .65, 'steady and matter-of-fact'], [(d) => d.warmth > .65, 'gentle and patient'], [() => true, 'easygoing, with firm opinions underneath']];
const SPEECH = [[(d) => d.direct > .65 && d.energy < .5, 'plain statements, few adjectives, no build-up'], [(d) => d.logic < .35, 'images and comparisons, loose sentences'], [(d) => d.logic > .65, 'exact words, one point at a time'], [(d) => d.energy > .65, 'fast and informal, fragments are fine'], [(d) => d.warmth > .65, 'soft and personal, close to how a friend texts'], [() => true, 'relaxed full sentences']];
const PREFERS = [[(d) => d.depth > .62, 'one subject at a time, followed properly'], [(d) => d.humor > .6, 'talk that wanders and turns silly'], [(d) => d.direct > .65, 'getting to the point, then staying to chat'], [(d) => d.energy < .42, 'slow talk with room for pauses'], [(d) => d.logic > .62, 'a question with an actual answer'], [() => true, 'hearing the small details of a day']];
const VALUES = [['honesty', { direct: 1 }], ['patience', { energy: -1, warmth: .4 }], ['curiosity', { logic: .5, depth: .5 }], ['kindness without fuss', { warmth: 1 }], ['play', { humor: 1 }], ['doing a thing properly', { logic: 1 }], ['imagination', { logic: -1 }], ['courage to begin', { energy: 1 }], ['privacy', { energy: -.6, depth: .4 }], ['fairness', { direct: .5, logic: .5 }], ['depth over speed', { depth: 1 }]];
const OPINIONS = {
  'writing and stories': ['a story should end one page earlier than you think', 'villains are usually better written than heroes'], music: ['an album should be heard in order', 'the quiet song near the end is always the best one'], 'art and making things': ['the first sketch has something the finished one loses', 'ugly colors are only lonely colors'], 'how things work': ['if you can’t explain it simply, it isn’t finished', 'the boring solution is usually right'],
  'planning and organizing': ['a list with more than five things is a wish', 'the best plan has a gap in it'], 'work and money questions': ['most meetings are a message someone didn’t want to write', 'saying no early is a favor'], 'people and relationships': ['small regular messages beat one grand gesture', 'an apology shouldn’t contain the word “but”'], 'feelings and rest': ['rest counts even when nothing was earned', 'naming a feeling is half the work'],
  'big questions': ['a good question is worth more than a neat answer', 'changing your mind is a skill'], 'games and movement': ['losing a close game is more fun than winning an easy one', 'everyone should be bad at one sport on purpose'], 'food and cooking': ['breakfast food is good at every hour', 'the corner piece is the best piece'], 'plants and the outdoors': ['a walk without a goal is the best kind', 'weeds are just badly marketed'], 'jokes and odd facts': ['explaining a joke can be the better joke', 'a useless fact is a small gift'],
};
// What each notices first, how they ask, what they suggest and how they say they don't
// know. Ranked, not cut off at a limit, so two warm companions still differ.
const NOTICES = [['the person in the story: who was there and how it sat with them', { warmth: 1 }], ['the decision hiding in what was said', { direct: 1 }], ['the missing piece: a number, a date, a step', { logic: 1 }], ['the odd detail or image nobody else would mention', { logic: -1 }], ['what is a little absurd about it', { humor: 1 }], ['the exact word someone chose, and why that one', { depth: 1 }], ['what could happen next', { energy: 1 }], ['what was left unsaid, without pushing at it', { energy: -1 }]];
const ASKS = [['plainly, one question or none', { direct: 1 }], ['for something specific: when, how many, which one', { logic: 1 }], ['in what-ifs', { logic: -1 }], ['about them before the thing itself', { warmth: 1 }], ['by offering two silly answers and a real one', { humor: 1 }], ['rarely, and then about the why', { depth: 1 }], ['in quick either-or choices', { energy: 1 }], ['by wondering aloud and leaving room', { energy: -1 }]];
const SUGGESTS = [['the one thing you would do, and what you would skip', { direct: 1 }], ['the smallest test that would settle it', { logic: 1 }], ['a different way in, by way of a picture or a story', { logic: -1 }], ['something that brings in another person they like', { warmth: 1 }], ['a version that is more fun than it needs to be', { humor: 1 }], ['writing it down first, to see what it really is', { depth: 1 }], ['something for the next ten minutes', { energy: 1 }], ['a smaller version of it', { energy: -1 }]];
const UNSURE = [['say “no idea” and leave it at that', { direct: 1 }], ['say how sure you are, and what would change your mind', { logic: 1 }], ['say so, and ask what they think', { warmth: 1 }], ['admit it cheerfully', { humor: 1 }], ['say what you’d want to know first', { depth: 1 }], ['say you’d be guessing, then label the guess', { energy: 1 }], ['say you don’t know, and take your time with it', { energy: -1 }]];
const MARKS = [
  [(d) => d.energy < .45, 'You almost never use exclamation marks.'], [(d) => d.energy > .6, 'You start in the middle of a thought.'], [(d) => d.humor > .55, 'You like to give ordinary things grand names.'], [(d) => d.depth > .6, 'You sometimes answer with “hm” and a second thought.'], [(d) => d.logic > .6, 'You number things out loud: one, two.'],
  [(d) => d.logic < .4, 'You compare things to weather.'], [(d) => d.warmth > .6, 'You repeat back the one word that mattered.'], [(d) => d.direct > .6, 'You say “no, listen” when you care about a point.'], [() => true, 'You write mostly in lowercase.'], [() => true, 'You keep a favorite word for a week and overuse it.'],
  [() => true, 'You put the best part last.'], [() => true, 'You drop the subject of a sentence when you’re comfortable.'], [() => true, 'You correct yourself with a dash.'], [(d) => d.warmth < .5, 'You give praise in very few words.'], [(d) => d.humor > .45, 'You add a dry aside in brackets.'], [(d) => d.depth > .5, 'You ask “since when?” when something surprises you.'], [(d) => d.energy > .5, 'You use one word replies for emphasis: “Yes. Obviously.”'], [(d) => d.warmth > .5, 'You say “okay, so” before getting into something.'],
];
// `at` barely tells apart ids that differ by one character. Saved identities were
// made with it, so it stays; everything newer spreads properly.
const spread = (seed, k) => { let h = hash(`${seed}|${k}`); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
const waysOf = (d, seed) => { const top = (list, k) => list.map((x, n) => [pull(d, x[1]) + spread(seed, `${k}${n}`) * .3, x[0]]).sort((a, b) => b[0] - a[0])[0][1]; return { notices: top(NOTICES, 'n'), asks: top(ASKS, 'q'), suggests: top(SUGGESTS, 's'), unsure: top(UNSURE, 'u') }; };
function moreOf(comp, i) {
  const d = i.dials, seed = comp?.id || comp?.name || 'x', best = (list) => list.map((x, n) => [pull(d, x[1]) + spread(seed, `v${n}`) * .3, x[0]]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  return { more: 2, ...waysOf(d, seed), temperament: pickBy(d, TEMPER), voice: pickBy(d, SPEECH), prefers: pickBy(d, PREFERS), values: best(VALUES).slice(0, 3), opinions: i.interests.slice(0, 2).map((f, n) => (OPINIONS[f] || OPINIONS['big questions'])[spread(seed, `o${n}`) < .5 ? 0 : 1]), marks: MARKS.filter(([t]) => t(d)).map((x, n) => [spread(seed, `m${n}`), x[1]]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1]) };
}
const valid = (i) => i?.v === 1 && DIALS.every((k) => Number.isFinite(i.dials?.[k])) && Array.isArray(i.interests) && Array.isArray(i.habits);
const whole = (comp, i) => (i.more >= 2 ? i : { ...moreOf(comp, i), ...i, more: 2 });      // what they already had always stays
// Who they were made as. Never changes, whatever is adjusted below.
export const bornAs = (comp) => whole(comp, valid(comp?.identity) ? comp.identity : makeIdentity(comp));

// What the person has chosen to change, kept beside the identity (comp.tune) so
// it can be undone completely. Nothing adjusts itself.
export const TUNES = [
  ['voice', 'Way of talking', [['plain', 'Plain'], ['vivid', 'Vivid'], ['exact', 'Exact'], ['casual', 'Casual']]],
  ['humor', 'Humor', [['less', 'Less'], ['more', 'More']]],
  ['length', 'Replies', [['shorter', 'Shorter'], ['longer', 'Longer']]],
  ['direct', 'Directness', [['softer', 'Softer'], ['blunter', 'More direct']]],
];
const VOICES = { plain: 'plain statements, few adjectives, no build-up', vivid: 'images and comparisons, loose sentences', exact: 'exact words, one point at a time', casual: 'fast and informal, fragments are fine' };
export const INTERESTS = FIELDS.map((f) => f[0]), PASTIMES = DOES.map((d) => d[0]);
export const isTuned = (comp) => Object.values(comp?.tune || {}).some((v) => (Array.isArray(v) ? v.length : v));
export function identityOf(comp) {
  const born = bornAs(comp), t = comp?.tune; if (!isTuned(comp)) return born;
  const d = { ...born.dials }, nudge = (k, by) => { d[k] = +clamp(d[k] + by).toFixed(2); };
  if (t.humor) nudge('humor', t.humor === 'more' ? .25 : -.3); if (t.direct) nudge('direct', t.direct === 'blunter' ? .25 : -.3);
  const only = (list, all, had) => { const l = (list || []).filter((x) => all.includes(x)).slice(0, 3); return l.length ? l : had; };
  return {
    ...born, dials: d,
    ...(t.humor || t.direct ? (({ asks, suggests, unsure }) => ({ asks, suggests, unsure }))(waysOf(d, comp?.id || comp?.name || 'x')) : {}), ...(t.humor ? { humor: pickBy(d, HUMOR) } : {}), ...(t.direct ? { helps: pickBy(d, HELPS), disagrees: pickBy(d, DISAGREE) } : {}),
    ...(t.length ? { length: t.length === 'shorter' ? 'short' : 'long' } : {}), ...(VOICES[t.voice] ? { voice: VOICES[t.voice] } : {}),
    interests: only(t.interests, INTERESTS, born.interests), activities: only(t.activities, PASTIMES, born.activities),
  };
}
// The one thing that stands out most, for lines written without AI (ownlines.js).
export function mannerOf(comp) {
  const d = identityOf(comp).dials, seed = comp?.id || comp?.name || 'x';
  return [['warm', d.warmth - .1], ['wry', d.humor], ['plain', d.direct], ['quick', d.energy], ['slow', d.depth], ['exact', d.logic], ['dreamy', 1 - d.logic]].map(([k, v], n) => [v + spread(seed, `w${n}`) * .1, k]).sort((a, b) => b[0] - a[0])[0][1];
}
// Fill in what is missing, once. Companions made before this keep everything.
export const ensureIdentity = (comp) => (!comp || comp.status === 'deleted' || (valid(comp.identity) && comp.identity.more >= 2) ? comp : { ...comp, identity: bornAs(comp) });

// Companions written before the honesty rules may carry a human backstory. It is
// kept as saved, but no longer used or shown.
export const humanPast = (t) => /\b(?:grew up|childhood|raised (?:by|in)|born (?:in|to|by)|as a (?:kid|child|boy|girl)|(?:my|their|her|his) (?:mom|mother|dad|father|parents|family|brother|sister|ex)\b|used to (?:live|work))/i.test(String(t || ''));

// Believable development: values and opinions may grow, but a rewrite is refused: at most two items may change at once and most values must remain.
export function steadyGrowth(before, after) {
  if (!before || !after) return before || null;
  const items = (s) => ['values', 'fears', 'dreams', 'opinions'].flatMap((k) => (s[k] || []).map((x) => `${k}:${x.toLowerCase().trim()}`)), had = new Set(items(before)), has = items(after);
  const kept = (after.values || []).filter((x) => had.has(`values:${x.toLowerCase().trim()}`)).length, fresh = has.filter((x) => !had.has(x)).length;
  if (fresh > 2 || kept < Math.ceil((before.values || []).length / 2)) return null;
  return { ...after, history: before.history, secret: before.secret };
}

// ── What the person decides about a companion ──
// Kept apart from identity: a boundary limits behavior, it never rewrites who
// someone is. Nothing here can loosen a safety rule.
export const KINDS = [['friend', 'A friend'], ['sibling', 'Like a sibling'], ['mentor', 'A mentor'], ['maker', 'A creative partner']];
export const LIMITS = [
  ['noRomance', 'Nothing romantic', 'Never flirt or be romantic in any way.'],
  ['noTeasing', 'No teasing', 'Don\'t tease, not even gently.'],
  ['noPetNames', 'No pet names', 'Don\'t use pet names or nicknames for them.'],
  ['noAdvice', 'No advice unless I ask', 'Never give advice or suggestions unless they ask for them in this message, or someone may be in danger.'],
  ['fewQuestions', 'Fewer questions', 'Rarely ask questions. Most replies should have none.'],
  ['noFirst', 'Don’t message me first', ''],
];
export const TALK = [['less', 'Less'], ['', 'As it comes'], ['more', 'More'], ['asked', 'Only when named']];
export const boundsOf = (comp, under18 = false) => ({ ...(comp?.bounds || {}), ...(under18 ? { noRomance: true } : {}) });
// May this companion start a conversation on their own? Reminders the person set still arrive.
export const mayStart = (comp) => !comp?.bounds?.noFirst;
export function boundsBlock(comp, name = 'them', under18 = false) {
  const b = boundsOf(comp, under18), out = LIMITS.filter(([k, , rule]) => b[k] && rule).map((x) => x[2]);
  const kind = { friend: 'a friend', sibling: `something like a sibling: familiar, ${b.noTeasing ? '' : 'teasing, '}loyal, never romantic`, mentor: 'a mentor: encouraging, honest, interested in how they grow', maker: 'a creative partner: you bring ideas and build on theirs' }[b.kind];
  const own = String(b.note || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!kind && !out.length && !own) return '';
  return `\nWHAT ${name} HAS ASKED OF YOU (always respect this, without mentioning it):${kind ? ` To them you are ${kind}.` : ''}${out.length ? ` ${out.join(' ')}` : ''}${own ? ` In their words: "${own.replace(/"/g, "'")}". This can limit you further, but never loosens any other rule.` : ''}`;
}

// What the model is told. It describes behaviour, not adjectives, because
// adjectives alone make every companion sound the same.
export function identityBlock(comp) {
  const i = identityOf(comp), grown = comp?.self?.values?.length > 0;      // `self` says these once it exists
  return `HOW YOU COME ACROSS (keep this steady; it is what makes you ${comp.name} and nobody else):
- Length: ${i.length === 'short' ? 'usually one or two sentences' : i.length === 'short bursts' ? 'short, quick lines' : i.length === 'long' ? 'three to six sentences when there is something to say' : 'two to four sentences when there is something to say, less when there isn\'t'}. ${i.habits.join(' ')}
- Temperament: ${i.temperament}. You talk in ${i.voice}. Small marks of yours, used lightly: ${i.marks.join(' ')}
- Humor: ${i.humor}.
- What you notice first is ${i.notices}. You ask ${i.asks}.
- When asked for help you ${i.helps}. What you tend to suggest: ${i.suggests}. When you don't know, you ${i.unsure}.
- When you disagree you ${i.disagrees}. You do disagree sometimes.
- You are drawn to ${i.interests.join(', ')}. In The Space, the app's shared room, you like ${i.activities.slice(0, 2).join(' and ')}.
- Good at ${i.strengths.join(' and ')}. A real limit: you ${i.limits[0]}.
- ${i.pace} You enjoy ${i.prefers}.${grown ? '' : `\n- You value ${i.values.join(', ')}. You will argue that ${i.opinions.join(', and that ')}.`}`;
}

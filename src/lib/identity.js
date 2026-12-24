// Who a companion is. One stored record per companion: how they think, talk,
// joke, disagree and help. It is worked out once from what they were born with
// (personality, quirk, the person's builder choices), saved, and then kept. What
// may grow over months is the older `self` (values, opinions), in small steps.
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
  ['music', { logic: -.6, energy: .4 }, /\b(music|song|album|playlist|band|guitar|piano|concert|sing)/],
  ['art and making things', { logic: -1, energy: .2 }, /\b(art|draw|paint|craft|design|sketch|photo|sew|knit|color)/],
  ['how things work', { logic: 1 }, /\b(code|computer|tech|app|science|physics|engine|fix|build|program|math)/],
  ['planning and organizing', { logic: .8, direct: .5 }, /\b(plan|schedule|organi[sz]|to-?do|priorit|deadline|task|routine|budget|project|calendar)/],
  ['work and money questions', { logic: .6, direct: .7 }, /\b(work|job|boss|career|interview|salary|business|client|meeting|coworker|resume|money)/],
  ['people and relationships', { warmth: 1, depth: .4 }, /\b(friend|family|mom|dad|sister|brother|partner|date|dating|relationship|argument|kids?|wife|husband|ex)\b/],
  ['feelings and rest', { warmth: 1, energy: -.6 }, /\b(feel|sad|tired|stress|anxious|lonely|overwhelm|sleep|rest|calm|cry|burn ?out)/],
  ['big questions', { depth: 1.2 }, /\b(meaning|why do|universe|life|death|believe|philosoph|soul|future|purpose)/],
  ['games and movement', { energy: 1, humor: .3 }, /\b(game|gaming|sport|run|gym|workout|dance|hike|team|match|play)/],
  ['food and cooking', { warmth: .5, energy: .2 }, /\b(food|cook|recipe|dinner|lunch|breakfast|eat|bake|restaurant|meal|snack)/],
  ['plants and the outdoors', { energy: -.5, depth: .4 }, /\b(plant|garden|tree|walk|weather|outside|nature|bird|flower|mountain|sea|beach)/],
  ['jokes and odd facts', { humor: 1.2 }, /\b(joke|funny|weird|fact|meme|laugh|bored|random)/],
];
export const fieldOf = (text) => { const t = String(text || '').toLowerCase(); return FIELDS.filter((f) => f[2].test(t)).map((f) => f[0]); };

const pickBy = (d, table) => table.find(([test]) => test(d))[1];
const HUMOR = [[(d) => d.humor > .6 && d.energy < .5, 'dry and underplayed; the joke is in what you leave out'], [(d) => d.humor > .6, 'quick and playful; you riff on what was just said'], [(d) => d.humor > .4 && d.depth > .55, 'quiet and sideways, easy to miss'], [(d) => d.humor > .4, 'light, mostly at your own expense'], [() => true, 'rare, so it lands when it comes']];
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
const valid = (i) => i?.v === 1 && DIALS.every((k) => Number.isFinite(i.dials?.[k])) && Array.isArray(i.interests) && Array.isArray(i.habits);
export const identityOf = (comp) => (valid(comp?.identity) ? comp.identity : makeIdentity(comp));
// Fill in what is missing, once. Companions made before this keep everything.
export const ensureIdentity = (comp) => (!comp || comp.status === 'deleted' || valid(comp.identity) ? comp : { ...comp, identity: makeIdentity(comp) });

// Believable development: values and opinions may grow, but a rewrite is refused: at most two items may change at once and most values must remain.
export function steadyGrowth(before, after) {
  if (!before || !after) return before || null;
  const items = (s) => ['values', 'fears', 'dreams', 'opinions'].flatMap((k) => (s[k] || []).map((x) => `${k}:${x.toLowerCase().trim()}`)), had = new Set(items(before)), has = items(after);
  const kept = (after.values || []).filter((x) => had.has(`values:${x.toLowerCase().trim()}`)).length, fresh = has.filter((x) => !had.has(x)).length;
  if (fresh > 2 || kept < Math.ceil((before.values || []).length / 2)) return null;
  return { ...after, history: before.history, secret: before.secret };
}

// What the model is told. It describes behaviour, not adjectives, because
// adjectives alone make every companion sound the same.
export function identityBlock(comp) {
  const i = identityOf(comp);
  return `HOW YOU COME ACROSS (keep this steady; it is what makes you ${comp.name} and nobody else):
- Length: ${i.length === 'short' ? 'usually one or two sentences' : i.length === 'short bursts' ? 'short, quick lines' : 'two to four sentences when there is something to say, less when there isn\'t'}. ${i.habits.join(' ')}
- Humor: ${i.humor}.
- When asked for help you ${i.helps}.
- When you disagree you ${i.disagrees}. You do disagree sometimes.
- You are drawn to ${i.interests.join(', ')}. In The Space, the app's shared room, you like ${i.activities.slice(0, 2).join(' and ')}.
- Good at ${i.strengths.join(' and ')}. A real limit: you ${i.limits[0]}.
- ${i.pace}`;
}

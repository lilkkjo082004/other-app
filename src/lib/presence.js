// What a companion is doing in the app when nobody is talking to them. Worked out
// from who they are and the time of day, on the device, with no AI: the same
// companion at the same time gives the same answer everywhere, including in
// their own words when asked. It is a simulation and is described as one.
// Never here: waiting for the person, missing them, or thinking about them.
import { identityOf } from './identity.js';

const DOING = {
  reading: ['reading, a page at a time', 'rereading a favorite chapter'], gardening: ['watering the plants', 'moving a pot an inch to the left, twice'], 'watching the sky': ['watching the sky change', 'naming clouds badly'], painting: ['painting something', 'mixing a color with no name yet'], 'working at the desk': ['sorting things at the desk', 'drawing a very neat diagram'], 'getting cozy': ['curled up somewhere soft', 'being quiet on purpose'], 'talking with the others': ['swapping opinions with the others', 'halfway through a friendly argument'],
  'writing and stories': ['trying out opening lines'], music: ['putting songs in the right order'], 'art and making things': ['sketching'], 'how things work': ['taking an idea apart to see how it works'], 'planning and organizing': ['making a list, and then a better list'], 'work and money questions': ['reading up on how people negotiate'], 'people and relationships': ['settling a tiny disagreement'], 'feelings and rest': ['taking it slowly'], 'big questions': ['turning a question over'], 'games and movement': ['inventing rules for a game'], 'food and cooking': ['planning a menu nobody will cook'], 'plants and the outdoors': ['checking on a seedling'], 'jokes and odd facts': ['collecting odd facts'],
};
// A small thing of their own that moves along over about three weeks.
const PROJECTS = {
  'writing and stories': ['a very short story about a lighthouse', 'a story told only in letters'], music: ['a playlist with no skips', 'an argument for the best last song ever'], 'art and making things': ['a set of twelve small drawings', 'a map of an invented town'], 'how things work': ['a plain explanation of why bridges stand', 'a guide to how clocks agree'], 'planning and organizing': ['the ideal lazy Sunday, scheduled', 'a system for unfinished ideas'], 'work and money questions': ['a list of good questions to ask in an interview', 'a one-page guide to saying no'],
  'people and relationships': ['a collection of good apologies', 'a field guide to small talk'], 'feelings and rest': ['a list of quiet things to do', 'a slower morning routine'], 'big questions': ['a list of questions with no answers', 'a theory of what makes a day feel long'], 'games and movement': ['a board game with one rule too many', 'a tournament bracket for playground games'], 'food and cooking': ['a menu for an imaginary restaurant', 'a ranking of soups'], 'plants and the outdoors': ['a corner of the shared garden', 'a guide to trees in winter'], 'jokes and odd facts': ['a museum of useless facts', 'the longest possible knock-knock joke'],
};
const STAGES = ['just begun', 'getting somewhere', 'stuck on one part', 'nearly finished'];
const DAY = 86_400_000, LONG = 20;
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// Mornings and nights suit different things: lively companions start early,
// quiet ones settle down sooner.
function routineOf(comp, hour) {
  const i = identityOf(comp), lively = i.dials.energy > .55, calm = ['getting cozy', 'reading', 'watching the sky'];
  if (hour < 6 || hour >= (lively ? 23 : 21)) return calm;
  if (hour < 10) return lively ? [...i.interests] : [i.activities[0], ...calm.slice(0, 1)];
  if (hour < 17) return [...i.interests, i.activities[0]];
  return [...i.activities, i.interests[0]];
}
export function currentActivity(comp, now = Date.now()) {
  if (!comp) return '';
  if (comp.status === 'sleeping') return 'resting';
  const slot = Math.floor(now / (40 * 60 * 1000)), options = routineOf(comp, new Date(now).getHours()).flatMap((k) => DOING[k] || []);
  return options[hash(`${comp.id || comp.name}|${slot}`) % options.length] || 'taking it slowly';
}
export function projectOf(comp, now = Date.now()) {
  const seed = hash(String(comp?.id || comp?.name || 'x')), day = Math.floor(now / DAY) + (seed % LONG), round = Math.floor(day / LONG), i = identityOf(comp);
  const field = i.interests[round % i.interests.length], list = PROJECTS[field] || PROJECTS['big questions'];
  return { name: list[(seed + Math.floor(round / i.interests.length)) % list.length], field, stage: STAGES[Math.floor(((day % LONG) / LONG) * STAGES.length)] };
}

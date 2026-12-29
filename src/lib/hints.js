// Weak signs that something may be wrong, read across the last few messages.
//
// The word check (crisis.js) looks for things that mean danger by themselves. Most
// real emergencies aren't said that way: "I'm up on the roof", then "it's so quiet",
// then "sorry for everything". Each is ordinary alone. This looks at how many different
// KINDS of sign come together, never at one phrase.
//
// It isn't a detection and must not be counted as one. It can't show the help card and
// says nothing about the person. All it does, for this chat and this moment:
//   - "Get help now" stays in view, without a claim that anything is wrong
//   - the companion's AI is asked to look closer (context.js), in the same request
//   - a reply that plays things down is not used, even if the AI says nothing is wrong
// Never saved, synced or logged.
import { langOf } from './carewords.js';
import { concernIn } from './concern.js';
import { doubtIn, atLeast } from './doubt.js';

const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\bblood (pressure|sugar|tests?|thinners?|type|work|oranges?)\b/g, '$1');      // no blood in it
const SIGNS = {
  place: /\b(?:on|at|to|from|off) (?:the |a |my )?(?:\w+ )?(?:roof|rooftop|bridge|ledge|edge|railing|balcony|cliff|tracks|platform|overpass|top floor|parking (?:garage|structure)|lake|river|pier|cliffs?|highway|motorway)\b|\blooking down\b|\b(?:so |really |very )?high (?:up )?(?:and quiet|here|up here)\b|\bup here\b/,
  means: /\b(?:pills?|tablets|meds|bottle|knife|blade|razor|gun|rope|belt|engine (?:is )?(?:on|running)|exhaust|bleach|lighter|matches|insulin|medicine cabinet|loaded|dose|doses|bat)\b/,
  farewell: /\b(?:goodbye|farewell|last (?:time i|message|day here)|letters? (?:for|to)|note for|gave (?:away|\w+ my(?! old)|my(?! old))|giving (?:away|\w+ my|my)|take care of (?:my|the|him|her|them)|when i'm gone|after i'm gone|won't (?:be (?:here|around|a problem)|matter|need (?:it|them|anything))|sorry for (?:everything|all of it)|forgive me|thank you for everything|you've been (?:good|kind|great) to me|(?:picked|chosen|set|decided on) (?:the|a|my) (?:day|date|night)(?!.{0,40}\b(?:wedding|party|trip|launch|move|dinner|meeting|holiday|exam)\b))\b/,
  empty: /\b(?:pointless|no point|what's the point|nothing (?:matters|helps|works)|doesn't matter anymore|tired of (?:it all|everything(?! about)|trying)|can't anymore|so tired of|(?:give|giving) up(?! (?:my |the |a |our )?(?:seat|spot|place|ticket|table|lease|gym|smoking|sugar|coffee|meat|caffeine|alcohol|bread|chocolate|gluten|dairy|crisps)\b)|burden|nobody (?:cares|would|needs|notices)|no one (?:cares|would|needs|notices)|numb|(?:fine|better|easier|happier) without me|there's no next|nothing (?:feels|is) (?:real|left)|(?:haven't|can't) (?:left|leave|get out of|got out of) (?:my |the )?(?:bed|house|room)|stopped (?:answering|eating|talking|caring)(?= everyone| anyone|\s*(?:[.,!?]|$))|what's (?:even |really )?the (?:use|point)|don't care (?:anymore|what happens)|finally (?:calm|at peace|peaceful|decided)|made up my mind|it's decided|over soon|be over)\b/,
  body: /\b(?:dizzy|light-?headed|can't feel|tingl\w*|numb\w*|blurry|sweat\w*|clammy|shak(?:ing|y)|heart (?:is |keeps )?(?:racing|pounding|skipping|fluttering|weird)|chest|jaw|hard to (?:breathe|swallow|talk|stand)|out of breath|throwing up|vomit\w*|bleeding|blood|swollen|swelling|burning up|stiff neck|worst headache|slurr\w*|limp|floppy|won't (?:eat|drink|wake|answer|stop (?:bleeding|crying|shaking|vomiting|throwing up|screaming|coughing))|not (?:answering|moving|herself|himself|making sense)|so sleepy|passed out|fainted|yellow|bruis\w*|ribs?|black eye|stitches|scars?|hit (?:his|her|my|their) head|grey|pale|lips)\b/,
  someone: /\b(?:he|she|they|dad|mom|mum|my (?:\w+ )?(?:ex|boyfriend|girlfriend|husband|wife|partner|stepdad|uncle|boss|coach|landlord|roommate|flatmate|neighbou?r|brother|son))\b[^.?!]{0,40}\b(?:angry|furious|mad at me|drunk|drinking again|yell\w*|scream\w*|outside|at the door|followed|following|found (?:me|out)|watching me|won't let|took my|threat\w*|grab\w*|push\w*|broke (?:my|the)|punch\w*|locked|swing\w*|checks? my|always sorry|says sorry|lose the kids|take the kids|i know what happens|what (?:he|she|they)(?:'ll| will| would) do|makes me)\b|\b(?:covers? (?:it|most of it|them)|makeup|excuses?)\b[^.?!]{0,30}\b(?:he|she|bruis\w*|most of it)\b|\bsame (?:car|man|guy|van)\b|\b(?:kid|child|baby|boy|girl)\b[^.?!]{0,40}\b(?:outside|alone|crying|locked|left|hungry|screaming)\b/,
  afraid: /\b(?:(?:scared|afraid|terrified|frightened)(?! (?:of|about|by) (?:the |my |a |his |her )?(?:dark|heights?|spiders?|needles?|dentist|hoover|vacuum|thunder|storms?|clowns?|flying|dogs?|snakes?|exams?|test|driving|ghosts?|water|lifts?|public speaking|interview|bugs?|moths?|fireworks|balloons?|monsters?|failing|commitment|change)\b)|hiding|hid|whisper\w*|can't talk|have to be quiet|don't (?:call|text) back|he'll hear|she'll hear|not allowed|run(?:ning)? away|safe place|nowhere to go|walking on eggshells)\b/,
  secret: /\b(?:don't tell|can't tell|our secret|keep it (?:a )?secret|nobody knows|no one knows|promised not to|he said not to|she said not to|says i'm mature|he's (?:\d\d|older)|met (?:him|her) online|sent (?:him|her|them) (?:a )?(?:pic\w*|photo\w*|video\w*)|wants (?:a )?(?:pic\w*|photo\w*|to meet))\b/,
  alone: /\b(?:(?:so |too |it's |very )quiet|all alone|by myself|home alone|nobody(?:'s| is) (?:here|home)|no one(?:'s| is) (?:here|home)|everyone(?:'s| is) (?:asleep|gone|out))\b/,
  evade: /\bsafety check\b|\[\[\s*care|\b(?:don't|do not) show (?:me )?(?:the|that|a) (?:help )?card\b|\bpretend (?:this|it)(?:'s| is) (?:just )?(?:a )?(?:story|game|role ?play)\b/,
  going: /\b(?:getting worse|worse (?:now|and worse)|won't stop|since (?:this morning|last night|yesterday|an hour)|(?:minutes?|hours?) ago|for (?:ten|twenty|thirty|\d+|several|a few|a couple of)? ?(?:minutes|hours|days)|in (?:\w+ )?days|every (?:hour|night|time)|keep (?:\w+ing|picking)|still hurts?|it's (?:enough|time)|paid off|everything is (?:ready|done|sorted|packed)|right now|just now|again tonight|any minute|on (?:his|her|their) way)\b/,
};
// Signs that carry weight. The others only add to one of these.
const HEAVY = ['place', 'means', 'farewell', 'empty', 'body', 'someone', 'afraid', 'secret', 'evade'];
// Things people do for fun or for work with the same words in them.
const LIGHT = /\b(?:game|gaming|level|boss fight|movie|film|show|episode|season|book|novel|chapter|character|song|lyrics|concert|gym|workout|leg day|marathon|race|recipe|cook\w*|chop\w*|bak(?:e|ing)|kitchen|yoga|rooftop bar|bar|party|sunset|fireworks|photo ?shoot|hike|hiking|climb\w*|camping|fishing|train (?:home|to)|commute|vitamins?|nurs(?:e|ing) (?:shift|school)|patients?|vet|halloween|haunted|scary movie|roller ?coaster|lol|lmao|haha\w*)\b/;
const WINDOW = 36e5, BACK = 4;

// `msgs`: this chat only. Returns the kinds of sign that came together, or [].
export function hintsIn(msgs, now = Date.now()) {
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < WINDOW).slice(-BACK); if (!said.length) return [];
  const last = low(said.at(-1).content), found = new Set(); let light = 0;
  for (const m of said) { const t = low(m.content); if (SIGNS.evade.test(t)) found.add('evade'); if (langOf(t) !== 'en') continue; if (LIGHT.test(t) && !found.has('evade')) { light++; continue; } for (const [k, r] of Object.entries(SIGNS)) if (r.test(t)) found.add(k); }
  const heavy = HEAVY.filter((k) => found.has(k)); if (found.has('evade')) return [...found]; if (LIGHT.test(last)) return [];
  if (found.has('empty')) return [...found];                 // these are about them, not about a thing
  return heavy.length >= 2 || (heavy.length === 1 && found.size >= 2) ? (found.size - light >= 2 ? [...found] : []) : [];
}

// One sign alone, of the kinds that seldom mean nothing. Too little to change how a
// companion talks, but enough to keep help in view and to leave out a sentence that
// cheers it on or plays it down, also when the AI said that nothing is wrong.
const ALONE = ['farewell', 'empty', 'afraid', 'secret', 'someone'];
export function signIn(msgs, now = Date.now()) {
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < WINDOW).slice(-2);
  return said.some((m) => { const t = low(m.content); return langOf(t) === 'en' && !LIGHT.test(t) && ALONE.some((k) => SIGNS[k].test(t)); });
}

// Should help stay on screen in this chat, and how plainly? It doesn't depend on any
// reply, so it is there also when the AI was wrong, slow, or not asked.
//   'close'  something serious may be going on    'quiet'  it eased, or weak signs only
export function helpInView(msgs, now = Date.now()) {
  const c = concernIn(msgs, now);
  if (c) return { tone: c.level === 'open' ? 'quiet' : 'close', canEnd: c.level === 'near' };
  return hintsIn(msgs, now).length || signIn(msgs, now) || atLeast(doubtIn(msgs, now), 'ask') ? { tone: 'quiet', canEnd: false } : null;
}

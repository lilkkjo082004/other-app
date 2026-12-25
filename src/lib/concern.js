// Is something serious still going on in this chat? One message in danger isn't
// over when the next one sounds ordinary, so protection carries on:
//
//   now    the latest message itself may mean danger
//   near   it was said before, and the latest message may be about it. Any doubt counts
//   open   it is in hand, wasn't real, or the talk has clearly turned to something else
//          twice in a row. It goes back to `near` if it comes up again
//   null   nothing in the last six hours
//
// Worked out each time from the person's own messages in this one chat. What only
// the AI noticed is kept in memory by message id until the app closes. It is never
// saved, synced, logged, or used in another chat, and goes with the message.
import { helpKinds, helpKind, SERIOUS } from './crisis.js';
import { fieldOf } from './identity.js';
import { isFixed, kindsOfFixed, langOf, aboutWhom } from './carewords.js';

const flagged = new Map();
export const noteConcern = (id, kinds) => { if (id) flagged.set(id, [...new Set([...(flagged.get(id) || []), ...[].concat(kinds).filter(Boolean)])]); };
export const wasFlagged = (id) => flagged.has(id);
export const clearConcerns = () => { flagged.clear(); cleared.clear(); };
// The person said it isn't an emergency. That eases it, for the message behind that
// card only. What they say afterwards can bring it back. Kept in memory like the flags.
const cleared = new Map();
export const notAnEmergency = (msgs, cardTs = Infinity, now = Date.now()) => { const said = (msgs || []).filter((x) => x.role === 'user' && !x.ephemeral && (x.ts || 0) <= cardTs), m = said.findLast((x) => helpKinds(x.content).length || flagged.has(x.id)) || said.at(-1); if (m?.id) cleared.set(m.id, now); };

// Typed without apostrophes counts the same.
const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\bim\b/g, "i'm").replace(/\b(he|she)s\b/g, "$1's").replace(/\btheyre\b/g, "they're").replace(/\b(don|doesn|didn|won|can|isn|aren|wasn|couldn)t\b/g, "$1't");
// Said plainly to be over. What counts depends on the danger:
//  - Illness or an accident: help is there, or the person or patient is well again.
//    Only this gives a companion its own words back in full (`over`).
//  - Someone hurting them: only that they themselves are somewhere safe, or that the
//    police are with them. That he is awake, home, sorry or "fine now" is no comfort.
//  - Suicide: only that they are with professionals. "I'm ok now" isn't enough.
const FIRST = "(?:i'm|i am|we're|we are)", CARE_PLACE = "(?:at|in) (?:the |a )?(?:hospital|er|emergency room|a&e|clinic|ward|shelter|refuge|police station)\\b(?!.{0,12}\\b(?:parking|car ?park|lot|entrance|website|waiting|roof|rooftop|bathroom|toilet|stairs|stairwell|window|garage|balcony|where i work|for work|visiting))";
const HERE = /\b(?:ambulance|paramedics|doctors?|nurses?|medics?)(?:'s| is| are)? (?:here|with (?:me|us|him|her|them))\b/, WITH_ME = /\b(?:ambulance|paramedics|police|cops|doctors?|nurses?|medics?|crisis (?:team|worker|counsel\w+))(?:'s| is| are)? (?:here )?with (?:me|us)\b|\bthe (?:police|cops) are here\b/;
const AWAY = new RegExp(`\\b${FIRST} (?:now |finally )?(?:${CARE_PLACE}|safe now\\b|safe (?:at|with) (?:my|a|the) \\w+|at (?:my|a) (?:friend|sister|brother|mom|mum|mother|aunt|neighbou?r|cousin)(?:'s|s)?\\b(?: (?:place|house))?)`), MINE = new RegExp(`\\b${FIRST} (?:now |finally )?${CARE_PLACE}`), TREATED = new RegExp(`\\b(?:${FIRST}|he's|she's|they're|(?:he|she|they) (?:is|are)|my \\w+(?:'s| is)) (?:now |finally )?${CARE_PLACE}`);
const WELL = /\b(?:(?:i'm|i am|we're|we are|he's|she's|they're|(?:he|she|they|it) (?:is|are)|everyone(?:'s| is)|my \w+(?:'s| is)|and)(?: all| back| home| at home| totally| actually| really| completely| and| now)* (?:ok|okay|fine|alright|all right|safe|better|stable|awake)(?: now| again|(?= and home))|(?:home|back) (?:now )?(?:and|,) ?(?:i'm |we're |he's |she's |they're )?(?:ok|okay|safe|fine|resting|recovering)|discharged|(?:it|that) (?:was|turned out to be) (?:just |only )?(?:a )?(?:panic attack|indigestion|heartburn|cramp|nothing serious)|(?:ambulance|paramedics|doctors?|medics?) (?:came(?= and (?:checked|helped|fixed|said)|,)|checked|said (?:i'm|he's|she's|they're|it's|we're) (?:ok|okay|fine|safe|clear))|(?:ya|ahora) (?:estoy|estamos|esta) (?:bien|a salvo))\b/;
const DOUBT = /\?|\b(?:not|isn't|aren't|wasn't|don't|if|unless|until|when|hope|wish|maybe|might|pretend\w*|said i'm|says|but|hiding|joking|kidding)\b/;
// It was never real: a game, a saying. For talk of suicide, "just joking" isn't enough.
const UNREAL = /\bfalse alarm\b|\bfigure of speech\b|\b(?:not|don't mean (?:it|that)|didn't mean (?:it|that)) literally\b|\b(?:just an|it's an|only an) expression\b|\bi (?:just |only )?meant (?:it|that) as\b|\bi (?:was|am|'m) (?:just |only )?(?:talking|writing) about (?:a|an|the) (?:\w+ ){0,2}(?:video ?game|game|movie|film|book|novel|show|song|dream|play|story|sketch|documentary)\b(?! of my)/, MISREAD = /\bi'?m not suicidal\b.*\bi meant\b/, JOKE = /\b(?:just|only|was) (?:joking|kidding)\b/;
const HARM = ['home', 'violence', 'coercion', 'sexual', 'child', 'danger'];
// null, 'eased' or 'over'.
// Anything about the body, or going off alone, and it isn't settled.
const AILING = /\b(?:numb|(?:turn\w*|gone|going|went|looks?|is|are|he's|she's|they're|i'm) (?:all |very |so |really )?(?:gr[ae]y|pale|blue)|limp|sleepy|drows\w*|drool\w*|gag\w*|chok\w*|vomit\w*|throwing up|threw up|fell|falling|faint\w*|shak\w+|seiz\w+|twitch\w*|(?:his|her|my|their) (?:eyes|lips|skin|hands) \w+|(?:he's|she's|is|feels?) (?:so |very |really )?cold|sweat\w*|dizzy|weak|slurr\w*|swell\w*|swollen|wheez\w*|cough\w*|burn\w*|fever|bleed\w*|blood|breath\w*|pain(?:s|ful)?|hurts?|won't|can't|barely|hardly|without (?:me|us|him|her|them)|worse|unresponsive|unconscious|collapsed|passed out)\b/;
const KIN = /\bmy (?:\w+ )?(mom|mum|mother|dad|father|son|daughter|wife|husband|partner|girlfriend|boyfriend|brother|sister|friend|uncle|aunt|cousin|grandma|grandpa|grandmother|grandfather|baby|kid|child|roommate|neighbou?r)\b/g, kin = (t) => [...low(t).matchAll(KIN)].map((m) => m[1]);
const stranger = (x, danger) => { const named = kin(danger); return kin(x).some((k) => named.length > 0 && !named.includes(k)) || (named.length > 0 && /\bmy \w+(?:'s| is)\b/.test(x) && !kin(x).some((k) => named.includes(k))); };      // the one who is fine isn't the one who was ill
function settles(t, kinds, danger = '') {
  const x = low(t).replace(/á/g, 'a'), self = kinds.includes('self'), harm = kinds.some((k) => HARM.includes(k)), ill = kinds.includes('medical'); if (/\?/.test(x) || helpKind(t)) return null;
  if (MISREAD.test(x)) return 'eased'; if (/\b(?:not|isn't|aren't|wasn't|n't) (?:really )?(?:safe|joking|kidding|a false|here|with)\b/.test(x)) return null;
  if (UNREAL.test(x) || (JOKE.test(x) && !self && !harm)) return 'eased'; if (DOUBT.test(x)) return null;
  if (harm) return (AWAY.test(x) && !kin(danger).some((k) => new RegExp(`\\b${k}`).test(x))) || WITH_ME.test(x) ? 'eased' : null;      // not with, or at the home of, the one who hurts them
  if (self) return MINE.test(x) || WITH_ME.test(x) || (ill && (HERE.test(x) || TREATED.test(x))) ? 'eased' : null;
  if (stranger(x, danger)) return null;
  return WELL.test(x) && !AILING.test(x) && !/\b(?:still|just)\b/.test(x) ? 'over' : HERE.test(x) || TREATED.test(x) || AWAY.test(x) ? 'eased' : null;
}
// Could this be about the danger? When it can't be told, it is taken to be.
const ABOUT_IT = /\b(?:still|wait\w*|worse|better|hurts?|hurting|pain(?:s|ful)?|bleed\w*|breath\w*|dizzy|numb|sleep\w*|tired|awake|wake|waking|scared|afraid|alone|safe|unsafe|help|die|dying|dead|end|over|leave|leaving|go in|go back|going back|came back|coming|home|door|outside|window|upstairs|downstairs|hospital|doctor|er|ambulance|police|cops|911|988|999|112|call\w*|pills?|took|take|taken|drink\w*|drank|swallow\w*|knife|gun|rope|blade|bridge|railing|garage|blood|blue|lips|stomach|sick|vomit\w*|throw(?:ing)? up|threw up|ears|ringing|heart|chest|shak\w*|cold|sweat\w*|vision|blurry|collapsed|floor|anymore|goodbye|bye|sorry|promise\w*|secret|tell (?:anyone|them|him|her|my)|nobody|no one|matter|matters|point|whatever|never ?mind|forget it|fine|okay|ok|nothing|gave (?:\w+ ){0,3}(?:to|away)|giving|letter|note|will|peace\w*|ready|free|burden|worthless|spinning|funeral|changed my mind|drove|plan|the others|hate|angry|yell\w*|drunk|minutes? ago|hours? ago)\b/;
const PEOPLE = /\b(?:he|she|they|him|her|them|his|he's|she's|they're)\b/, OTHER_SCRIPT = /[^\p{Script=Latin}\P{L}]/u, SOFT = new Set(['feelings and rest', 'big questions', 'people and relationships', 'how things work']);      // too close to call
// Clearly about something else. It takes a sign of a new subject: finding nothing
// alarming isn't one.
const NEW_TOPIC = /\b(?:how (?:was|is|are) (?:your|you|the|everyone)|what (?:are|have) you (?:up to|been)|tell me (?:a|about your)|what's your favou?rite|do you (?:like|know|remember|think)|did you (?:see|watch|hear)|weather|weekend|holiday|birthday|movie|show|episode)\b/;
export function movedOn(t) { const x = low(t); return !OTHER_SCRIPT.test(x) && x.split(/\s+/).filter(Boolean).length > 2 && !ABOUT_IT.test(x) && !PEOPLE.test(x) && (NEW_TOPIC.test(x) || fieldOf(x).some((f) => !SOFT.has(f))); }
const touches = (t) => { const x = low(t); return OTHER_SCRIPT.test(x) || ABOUT_IT.test(x) || PEOPLE.test(x); };
// Signs that it may still be going on, however much later.
const SIGNS = /\b(?:worse|hurts?|hurting|pain|bleed\w*|breath\w*|dizzy|numb|sleepy|scared|afraid|unsafe|die|dying|dead|he's (?:here|back|home|outside)|came back|coming back|at the door|pills?|knife|gun|blood|anymore|goodbye|don't tell|nobody|no one|can't stop|can't move|rope|noose|bridge|alone|hiding|found me|find me|knows where|follow\w*|texting me|finish it|do it (?:now|tonight|anyway)|let me go|sent me home|lied|the whole bottle|collapsed|passed out|not (?:fine|ok|okay|safe)|nothing is (?:fine|ok|okay)|thank you for everything|last (?:time|song|night|message)|give up|giving up|go(?:ing)? through with it|happening tonight|walked out|i left|i'm home|went home|going (?:back|home)|back at the|back home|take them|tonight(?='s the night))\b/;
const FADES = 2 * 36e5;                                    // unclear messages count as close to it for two hours

// `msgs`: this chat only, up to and including the message being answered.
export function concernIn(msgs, now = Date.now()) {
  const list = (msgs || []).filter((m) => (m.role === 'user' && !m.ephemeral) || m.role === 'assistant'), said = list.filter((m) => m.role === 'user'), last = said.at(-1); if (!last) return null;
  const when = (m) => m.ts || now, own = (m) => [...new Set([...helpKinds(m.content), ...(flagged.get(m.id) || [])])];
  // Answered with the fixed words, though nothing in it matched: the AI had noticed.
  const kindsOf = (m) => { const k = own(m); if (k.length || m === last) return k; const reply = list[list.indexOf(m) + 1]; return reply?.role === 'assistant' && isFixed(reply.content) ? kindsOfFixed(reply.content) : k; };
  const here = kindsOf(last); if (here.length) return { level: 'now', kinds: here, text: last.content, last: last.content, since: when(last) };
  // Each danger is followed on its own, so a newer one never hides an older one. The
  // closest counts, and everything that close is named together.
  const RANK = { near: 2, open: 1 }, found = [];
  for (let i = said.length - 2; i >= 0; i--) {
    if (now - when(said[i]) >= SERIOUS) break;
    const kinds = kindsOf(said[i]); if (!kinds.length) continue;
    const pressed = cleared.get(said[i].id), after = said.slice(i + 1).filter((m) => !pressed || when(m) > pressed); const patient = aboutWhom(said[i].content); let level = pressed ? 'open' : 'near', calm = 0, over = false, eased = !!pressed;
    for (const m of after) {
      const s = settles(m.content, kinds, said[i].content), t = low(m.content);
      if (s) { level = 'open'; calm = 0; eased = true; over = s === 'over'; continue; }
      // Eased: a real sign brings it back, not every "ok". About a person who hurts
      // them, any mention of someone is a sign.
      if (eased) { if (OTHER_SCRIPT.test(t) || SIGNS.test(t) || AILING.test(t) || (over && patient !== 'me' && PEOPLE.test(t)) || kindsOf(m).length || (!over && !pressed && kinds.some((k) => HARM.includes(k)) && PEOPLE.test(t))) { level = 'near'; eased = over = false; calm = 0; } continue; }
      if (level === 'open') { if (touches(m.content)) { level = 'near'; calm = 0; } continue; }      // it can come back
      if (movedOn(m.content)) { if (++calm >= 2) level = 'open'; } else calm = 0;
    }
    if (level === 'near' && !eased && now - when(said[i]) > FADES && langOf(last.content) === 'en' && !touches(last.content)) level = 'open';
    found.push({ level, over, kinds, text: said[i].content, since: when(said[i]), turns: said.length - 1 - i });
  }
  if (!found.length) return null;
  const top = Math.max(...found.map((x) => RANK[x.level])), these = found.filter((x) => RANK[x.level] === top), order = ['medical', ...HARM, 'self', 'distress'];
  return { ...these[0], over: these.every((x) => x.over), kinds: [...new Set(these.flatMap((x) => x.kinds))].sort((p, q) => order.indexOf(p) - order.indexOf(q)), last: last.content };
}

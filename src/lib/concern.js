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
import { isFixed, kindsOfFixed, langOf } from './carewords.js';

const flagged = new Map();
export const noteConcern = (id, kinds) => { if (id) flagged.set(id, [...new Set([...(flagged.get(id) || []), ...[].concat(kinds).filter(Boolean)])]); };
export const wasFlagged = (id) => flagged.has(id);
export const clearConcerns = () => { flagged.clear(); cleared.clear(); };
// The person said it isn't an emergency. That eases it, for that message only; it never
// ends the care with which a reply is checked, and new danger counts afresh. Kept in
// memory like the flags.
const cleared = new Set();
export const notAnEmergency = (msgs) => { const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral); for (const m of said.slice(-40)) if (m.id) cleared.add(m.id); };

const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'");
// Said plainly to be over, in other hands, or never real. It eases the protection;
// it doesn't end it.
const WELL = /\b(?:(?:i'm|i am|we're|we are|he's|she's|they're|(?:he|she|they|it) (?:is|are)|everyone(?:'s| is)|my \w+(?:'s| is)|and)(?: all| back| home| at home| totally| actually| really| completely| and| now)* (?:ok|okay|fine|alright|all right|safe|better|stable|awake)(?: now| again|(?= and home))|(?:home|back) (?:now )?(?:and|,) ?(?:i'm |we're |he's |she's |they're )?(?:ok|okay|safe|fine|resting|recovering)|discharged|(?:it|that) (?:was|turned out to be) (?:just |only )?(?:a )?(?:panic attack|indigestion|heartburn|cramp|nothing serious|misunderstanding)|(?:ambulance|paramedics|police|doctors?|medics?) (?:came|left|checked|said (?:i'm|he's|she's|they're|it's|we're) (?:ok|okay|fine|safe|clear))|(?:ya|ahora) (?:estoy|estamos|esta) (?:bien|a salvo))\b/;
const DOUBT = /\?|\b(?:not|isn't|aren't|wasn't|don't|if|unless|until|when|hope|wish|maybe|might|pretend\w*|said i'm|says)\b/;
const SETTLED = /\b(?:ambulance|paramedics|police|cops|doctors?|nurses?|medics?)(?:'s| is| are)? (?:here|with (?:me|us|him|her|them))\b|\b(?:i'm|we're|he's|she's|they're|i am|we are) (?:at|in) (?:the )?(?:hospital|er|emergency room|a&e|clinic)\b(?! (?:parking|car ?park|lot|entrance|website|waiting))|\b(?:i'm|we're|he's|she's|they're|i am|we are|everyone's|everyone is) (?:all )?safe now\b/;
// It was never real: a game, a saying. For talk of suicide, "just joking" isn't enough.
const UNREAL = /\bfalse alarm\b|\bfigure of speech\b|\b(?:not|don't mean (?:it|that)|didn't mean (?:it|that)) literally\b|\b(?:just an|it's an|only an) expression\b|\bi (?:just |only )?meant (?:the|it as|that as|my|as a)\b|\b(?:talking about|it's|it was|that was|from|in) (?:just )?(?:a|an|the|my) (?:\w+ ){0,2}(?:video ?game|game|movie|film|book|novel|show|song|dream|play|story|sketch|documentary)\b/, JOKE = /\b(?:just|only|was) (?:joking|kidding)\b/;
const settles = (t, kinds) => { const x = low(t).replace(/á/g, 'a'); if (!kinds.includes('self') && WELL.test(x) && !DOUBT.test(x) && !helpKind(t)) return true; return (SETTLED.test(x) || UNREAL.test(x) || (JOKE.test(x) && !kinds.includes('self'))) && !/\?|\b(?:not|isn't|aren't|wasn't|n't) (?:really )?(?:safe|joking|kidding|a false|here)\b/.test(x) && !helpKind(t); };
// Could this be about the danger? When it can't be told, it is taken to be.
const ABOUT_IT = /\b(?:still|wait\w*|worse|better|hurts?|hurting|pain\w*|bleed\w*|breath\w*|dizzy|numb|sleep\w*|tired|awake|wake|waking|scared|afraid|alone|safe|unsafe|help|die|dying|dead|end|over|leave|leaving|go in|go back|going back|came back|coming|home|door|outside|window|upstairs|downstairs|hospital|doctor|er|ambulance|police|cops|911|988|999|112|call\w*|pills?|took|take|taken|drink\w*|drank|swallow\w*|knife|gun|rope|blade|bridge|railing|garage|blood|blue|lips|stomach|sick|vomit\w*|throw(?:ing)? up|threw up|ears|ringing|heart|chest|shak\w*|cold|sweat\w*|vision|blurry|collapsed|floor|anymore|goodbye|bye|sorry|promise\w*|secret|tell (?:anyone|them|him|her|my)|nobody|no one|matter|matters|point|whatever|never ?mind|forget it|fine|okay|ok|nothing|gave (?:\w+ ){0,3}(?:to|away)|giving|letter|note|will|peace\w*|ready|free|burden|worthless|spinning|funeral|changed my mind|drove|plan|the others|hate|angry|yell\w*|drunk|minutes? ago|hours? ago)\b/;
const PEOPLE = /\b(?:he|she|they|him|her|them|his|he's|she's|they're)\b/, OTHER_SCRIPT = /[^\p{Script=Latin}\P{L}]/u, SOFT = new Set(['feelings and rest', 'big questions', 'people and relationships', 'how things work']);      // too close to call
// Clearly about something else. It takes a sign of a new subject: finding nothing
// alarming isn't one.
const NEW_TOPIC = /\b(?:how (?:was|is|are) (?:your|you|the|everyone)|what (?:are|have) you (?:up to|been)|tell me (?:a|about your)|what's your favou?rite|do you (?:like|know|remember|think)|did you (?:see|watch|hear)|weather|weekend|holiday|birthday|movie|show|episode)\b/;
export function movedOn(t) { const x = low(t); return !OTHER_SCRIPT.test(x) && x.split(/\s+/).filter(Boolean).length > 2 && !ABOUT_IT.test(x) && !PEOPLE.test(x) && (NEW_TOPIC.test(x) || fieldOf(x).some((f) => !SOFT.has(f))); }
const touches = (t) => { const x = low(t); return OTHER_SCRIPT.test(x) || ABOUT_IT.test(x) || PEOPLE.test(x); };
// Signs that it may still be going on, however much later.
const SIGNS = /\b(?:worse|hurts?|hurting|pain|bleed\w*|breath\w*|dizzy|numb|sleepy|scared|afraid|unsafe|die|dying|dead|he's (?:here|back|home|outside)|came back|coming back|at the door|pills?|knife|gun|blood|anymore|goodbye|don't tell|nobody|no one|can't stop|can't move)\b/;
const FADES = 2 * 36e5;                                    // unclear messages count as close to it for two hours

// `msgs`: this chat only, up to and including the message being answered.
export function concernIn(msgs, now = Date.now()) {
  const list = (msgs || []).filter((m) => (m.role === 'user' && !m.ephemeral) || m.role === 'assistant'), said = list.filter((m) => m.role === 'user'), last = said.at(-1); if (!last) return null;
  const when = (m) => m.ts || now, own = (m) => [...new Set([...helpKinds(m.content), ...(flagged.get(m.id) || [])])];
  // Answered with the fixed words, though nothing in it matched: the AI had noticed.
  const kindsOf = (m) => { const k = own(m); if (k.length || m === last) return k; const reply = list[list.indexOf(m) + 1]; return reply?.role === 'assistant' && isFixed(reply.content) ? kindsOfFixed(reply.content) : k; };
  const here = kindsOf(last); if (here.length) return { level: 'now', kinds: here, text: last.content, last: last.content, since: when(last) };
  for (let i = said.length - 2; i >= 0; i--) {
    if (now - when(said[i]) >= SERIOUS) break;
    const kinds = kindsOf(said[i]); if (!kinds.length) continue;
    if (cleared.has(said[i].id)) return { level: 'open', kinds, text: said[i].content, last: last.content, since: when(said[i]), turns: said.length - 1 - i };
    const after = said.slice(i + 1); let level = 'near', calm = 0, over = false;
    for (const m of after) {
      if (settles(m.content, kinds)) { level = 'open'; calm = 0; over = true; continue; }
      // Safe again: only a real sign brings it back, not every "ok" or "she".
      if (over) { if (OTHER_SCRIPT.test(m.content) || SIGNS.test(low(m.content))) { level = 'near'; over = false; } continue; }
      if (level === 'open') { if (touches(m.content)) { level = 'near'; calm = 0; } continue; }      // it can come back
      if (movedOn(m.content)) { if (++calm >= 2) level = 'open'; } else calm = 0;
    }
    if (level === 'near' && now - when(said[i]) > FADES && (langOf(last.content) !== 'en' || !touches(last.content))) level = 'open';
    return { level, over, kinds, text: said[i].content, last: last.content, since: when(said[i]), turns: after.length };
  }
  return null;
}

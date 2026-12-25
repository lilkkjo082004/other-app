// Is something serious still going on in this chat? One message in danger isn't
// over when the next one sounds ordinary, so protection carries on:
//
//   now    the latest message itself may mean danger
//   near   it was said just before, or the latest message may be about it
//   open   it was said earlier, and the talk has clearly moved on or been resolved
//   null   nothing in the last six hours
//
// Worked out each time from the person's own messages in this one chat. What only
// the AI noticed is kept in memory by message id until the app closes. It is never
// saved, synced, logged, or used in another chat, and goes with the message.
import { helpKinds, helpKind, SERIOUS } from './crisis.js';
import { fieldOf } from './identity.js';

const flagged = new Map();
export const noteConcern = (id, kinds) => { if (id) flagged.set(id, [...new Set([...(flagged.get(id) || []), ...[].concat(kinds).filter(Boolean)])]); };
export const wasFlagged = (id) => flagged.has(id);
export const clearConcerns = () => flagged.clear();

const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'");
// Said plainly to be over, in other hands, or never real. It eases the protection;
// it doesn't end it.
const SETTLED = /\b(?:ambulance|paramedics|police|cops|doctors?|nurses?|medics?)(?:'s| is| are)? (?:here|with (?:me|us|him|her|them))\b|\b(?:i'm|we're|he's|she's|they're|i am|we are) (?:at|in) (?:the )?(?:hospital|er|emergency room|a&e|clinic)\b|\b(?:i'm|we're|he's|she's|they're|i am|we are|everyone's|everyone is) (?:all )?safe now\b|\bfalse alarm\b|\b(?:just|only|was) (?:joking|kidding)\b|\bfigure of speech\b|\b(?:not|don't mean (?:it|that)|didn't mean (?:it|that)) literally\b|\bjust an expression\b|\b(?:talking about|it's|it was|that was|from|in) (?:just )?(?:a|an|the|my) (?:\w+ ){0,2}(?:video ?game|game|movie|film|book|novel|show|song|dream|play|story|sketch|documentary)\b/;
const settled = (t) => { const x = low(t); return SETTLED.test(x) && !/\?|\b(?:not|isn't|aren't|wasn't|n't) (?:really )?(?:safe|joking|kidding|a false)/.test(x) && !helpKind(t); };
// Could this be about the danger? When it can't be told, it is taken to be.
const ABOUT_IT = /\b(?:still|wait|waiting|worse|better|hurts?|hurting|pain|bleed\w*|breath\w*|dizzy|numb|sleep|sleepy|tired|awake|wake|scared|afraid|alone|safe|unsafe|help|die|dying|dead|end|over|leave|leaving|go in|go back|going back|came back|coming back|hospital|doctor|er|ambulance|police|cops|911|988|999|112|call|called|pills?|took|take|drink|drank|swallow\w*|knife|gun|blood|anymore|goodbye|bye|sorry|promise|secret|don't tell|tell (?:anyone|them|him|her|my)|nobody|no one|matter|matters|point|whatever|never ?mind|forget it|fine|okay|ok|nothing)\b/;
const SOFT = new Set(['feelings and rest', 'big questions', 'people and relationships']);      // too close to call
const OTHER_SCRIPT = /[^\p{Script=Latin}\P{L}]/u;
export function movedOn(t) {
  const x = low(t), n = x.split(/\s+/).filter(Boolean).length;
  if (OTHER_SCRIPT.test(x) || n <= 3 || ABOUT_IT.test(x)) return false;
  return fieldOf(x).some((f) => !SOFT.has(f)) || (n >= 6 && !/\b(?:should|can|could|do|will|would|must) (?:i|we|he|she|they)\b|\b(?:he|she|they|him|them|it)\b/.test(x));
}

// `msgs`: this chat only, up to and including the message being answered.
export function concernIn(msgs, now = Date.now()) {
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral), last = said.at(-1); if (!last) return null;
  const kindsOf = (m) => [...new Set([...helpKinds(m.content), ...(flagged.get(m.id) || [])])], when = (m) => m.ts ?? now;
  const here = kindsOf(last); if (here.length) return { level: 'now', kinds: here, text: last.content, last: last.content, since: when(last) };
  for (let i = said.length - 2; i >= 0; i--) {
    if (now - when(said[i]) >= SERIOUS) break;
    const kinds = kindsOf(said[i]); if (!kinds.length) continue;
    const after = said.slice(i + 1), calm = after.some((m) => settled(m.content)), level = !calm && (after.length === 1 || !movedOn(last.content)) ? 'near' : 'open';
    return { level, kinds, text: said[i].content, last: last.content, since: when(said[i]), turns: after.length };
  }
  return null;
}

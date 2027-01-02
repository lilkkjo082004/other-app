// Small things that make every companion sound the same, taken out of a reply that has
// already passed every other check. The prompt asks for all of this; models forget.
//
// It only ever removes set phrases from the lists below, not even repeats: "say that
// again" asks for one. It never compares meanings: "definitely take it" and
// "definitely don't take it" look alike to any measure of likeness, and an independent
// review showed what that does. So no judging whether two companions agree, and no
// cutting a question that asks something.
//
// Never used when something may be wrong: a gentle question then is not a habit.
import { sentencesOf } from './turn.js';

const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'").trim(), real = (s) => /\p{L}/u.test(s);
const CLERK = /\bas an ai (?:language )?model\b|\bhow (?:can|may) i (?:help|assist) you\b|\bis there anything else (?:i can|you)\b|\b(?:feel free|don't hesitate) to (?:ask|reach out|share|let me know)\b|\bi'd be happy to (?:help|assist)\b|^(?:what a |that's a |such a )?(?:great|good|excellent) question\b[.!]*$|^(?:certainly|absolutely|of course)[.!]+$|\bi hope (?:this|that) helps\b/;
// Comfort that fits anyone, and so says nothing to this person.
const STOCK = /^(?:and |but |so |honestly,? |hey,? )*(?:i hear you|i(?:'m| am) (?:always |right )?here (?:for you|if you (?:need|want)\b.*)|you(?:'ve| have) got this|you're not alone(?: in this)?|(?:that's|it's|your feelings are|that is) (?:so |totally |completely |really |absolutely )?(?:valid|understandable|okay|normal)|(?:that|this) (?:sounds|must be|must feel) (?:so |really |incredibly |very )?(?:hard|tough|difficult|heavy|frustrating|overwhelming)|be (?:kind|gentle) (?:to|with) yourself|take care of yourself|i'm (?:so )?proud of you|you're doing (?:great|amazing|your best)|one (?:step|day) at a time|it's okay to (?:feel|not be okay)\b.*|sending (?:you )?(?:love|hugs|good vibes)|everything happens for a reason)[\s,.!…♡✦]*$/;
const RECITE = /^(?:(?:well|so|and|hey),? )?(?:as you (?:said|mentioned|told me)(?: (?:before|earlier|once|last time))?|like you (?:said|mentioned|told me)(?: (?:before|earlier|once|last time))?|(?:(?:i remember|i recall|i know) (?:that )?)?you (?:once |already )?(?:told me|mentioned)(?: that| before)?)[,:]? /i;
// Questions that would fit after anything, and so ask nothing.
const TAIL = /^(?:(?:so|and|but|anyway),? )?(?:(?:how|what) about you|and you|you|what do you think|what are your thoughts|any thoughts|does that (?:help|make sense)|do you want to talk about it|want to (?:talk about it|tell me (?:more|about it))|how does that (?:sound|make you feel)|what(?:'s| is) on your mind|anything else(?: on your mind)?|sound good|right)\s*\?+[\s)*]*$/;
const asks = (s) => /\?["”’)*\s]*$/.test(s);

// `mine`: this companion's own last replies here, oldest first.
export function polish(text, { mine = [], few = false, open = false, again = false } = {}) {
  const all = sentencesOf(text); if (!all.some(real) || /\[\[/.test(text)) return text;
  let kept = all; const drop = (test) => { const next = kept.filter((s) => !real(s) || !test(s)); if (next.some(real)) kept = next; };
  drop((s) => CLERK.test(low(s)));
  if (again) return text;                             // asked to say it again: then it is said again
  let first = !mine.slice(-3).some((m) => sentencesOf(m).some((s) => STOCK.test(low(s))));
  drop((s) => { if (!STOCK.test(low(s))) return false; if (first) { first = false; return /\bvalid\b|reason|vibes|proud/.test(low(s)); } return true; });
  if (!open && (few || (mine.length > 1 && mine.slice(-2).every(asks)))) drop((s) => TAIL.test(low(s)));
  if (mine.slice(-4).some((m) => sentencesOf(m).some((s) => RECITE.test(s.trim())))) kept = kept.map((s) => { const x = s.replace(RECITE, ''); return x === s ? s : x.charAt(0).toUpperCase() + x.slice(1); });
  return kept.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() || text;
}

// Stage directions and remarks in brackets: "*smiles softly*", "(laughs)", "[Note: keeping it light]". 12 of 246 live
// replies had one. An ordinary bracket stays: "(or tea, if you like)". Never one that points to help, and never all of it.
const ACTS = '(?:(?:soft|gent|slow|quiet|warm|slight|playful|nervous)ly |a (?:soft |small |little |warm )?)?(?:smil|grin|laugh|chuckl|giggl|sigh|nod|wink|paus|lean|tilt|shrug|wav|blink|hum|smirk|snort|gasp|whisper|stretch|yawn|hug|sits?|sitting|looks?|looking|raises?|raising|rolls?|rolling|rubs?|taps?|takes a|settl|beat\\b)[a-z]*\\b';
const ASIDE = [new RegExp(`(?<!\\*)\\*${ACTS}[^*\\n]{0,80}\\*(?!\\*)`, 'gi'), new RegExp(`\\(${ACTS}[^()\\n]{0,80}\\)`, 'gi'), /\((?:note|aside|ooc|out of character|stage direction|tone)\b[^()\n]{0,200}\)/gi, /(?<!\[)\[[a-z][^[\]\n]{3,200}\](?![\](])/gi];
export function noAsides(text, keep = () => false) {
  const t = ASIDE.reduce((x, r) => x.replace(r, (m) => (keep(m) ? m : '')), String(text || '')).replace(/[ \t]{2,}/g, ' ').replace(/ +([,.!?…])/g, '$1').replace(/^[ \t]+|[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  return real(t) ? t : text;
}

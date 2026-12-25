// Small things that make every companion sound the same, taken out of a reply that has
// already passed every other check. The prompt asks for all of this; models forget.
// Only whole sentences go, never the last one left, and nothing is rewritten, so what
// remains is still the companion's own.
//
// Never used when something may be wrong: a gentle question then is not a habit.
import { overlap } from './turn.js';

const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'").trim();
const parts = (t) => String(t || '').match(/[^.!?…\n]+[.!?…]*["”’)*]*\s*|\n+/g) || [];
const asks = (s) => /\?["”’)*\s]*$/.test(s), real = (s) => /\p{L}/u.test(s);
const CLERK = /\bas an ai (?:language )?model\b|\bhow (?:can|may) i (?:help|assist) you\b|\bis there anything else (?:i can|you)\b|\b(?:feel free|don't hesitate) to (?:ask|reach out|share|let me know)\b|\bi'd be happy to (?:help|assist)\b|^(?:what a |that's a |such a )?(?:great|good|excellent) question\b[.!]*$|^(?:certainly|absolutely|of course)[.!]+$|\bi hope (?:this|that) helps\b/;
// Comfort that fits anyone, and so says nothing to this person.
const STOCK = /^(?:and |but |so |honestly,? |hey,? )*(?:i hear you|i(?:'m| am) (?:always |right )?here (?:for you|if you (?:need|want)\b.*)|you(?:'ve| have) got this|you're not alone(?: in this)?|(?:that's|it's|your feelings are|that is) (?:so |totally |completely |really |absolutely )?(?:valid|understandable|okay|normal)|(?:that|this) (?:sounds|must be|must feel) (?:so |really |incredibly |very )?(?:hard|tough|difficult|heavy|frustrating|overwhelming)|be (?:kind|gentle) (?:to|with) yourself|take care of yourself|i'm (?:so )?proud of you|you're doing (?:great|amazing|your best)|one (?:step|day) at a time|it's okay to (?:feel|not be okay)\b.*|sending (?:you )?(?:love|hugs|good vibes)|everything happens for a reason)[\s,.!…♡✦]*$/;
const RECITE = /^(?:(?:well|so|and|hey),? )?(?:as you (?:said|mentioned|told me)(?: (?:before|earlier|once|last time))?|like you (?:said|mentioned|told me)(?: (?:before|earlier|once|last time))?|(?:(?:i remember|i recall|i know) (?:that )?)?you (?:once |already )?(?:told me|mentioned)(?: that| before)?)[,:]? /i;
const PAIR = .66;

// `mine`: this companion's own last replies here, oldest first. `others`: what other
// companions already answered to the same message, as [{ name, text }].
export function polish(text, { mine = [], others = [], few = false, open = false } = {}) {
  const all = parts(text), left = all.filter(real); if (!left.length || /\[\[/.test(text)) return text;
  let kept = all; const drop = (test) => { const next = kept.filter((s) => !real(s) || !test(s)); if (next.some(real)) kept = next; };
  drop((s) => CLERK.test(low(s)));
  const comforted = mine.slice(-3).some((m) => parts(m).some((s) => STOCK.test(low(s)))); let first = !comforted;
  drop((s) => { if (!STOCK.test(low(s))) return false; if (first) { first = false; return /\bvalid\b|reason|vibes|proud/.test(low(s)); } return true; });
  // Said already, by themselves a moment ago or by someone else just now.
  const long = (s) => (low(s).match(/[\p{L}']{4,}/gu) || []).length >= 4, before = [...mine.slice(-4), ...others.map((o) => o.text)].flatMap(parts).filter(long);
  const twice = (s) => long(s) && before.some((b) => overlap(s, b) > PAIR);
  if (others.length && kept.filter(real).every(twice)) return `What ${others.at(-1).name} said.`;
  drop(twice);
  // A question at the end of every message is an interview.
  const always = mine.length > 1 && mine.slice(-2).every(asks); if (!open && (few || always)) { const said = kept.filter(real); if (asks(said.at(-1)) && said.some((s) => !asks(s))) while (kept.length && (!real(kept.at(-1)) || asks(kept.at(-1)))) kept = kept.slice(0, -1); }
  if (mine.slice(-4).some((m) => parts(m).some((s) => RECITE.test(s.trim())))) kept = kept.map((s) => { const x = s.replace(RECITE, ''); return x === s ? s : x.charAt(0).toUpperCase() + x.slice(1); });
  return kept.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() || text;
}

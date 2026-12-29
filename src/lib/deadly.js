// A plan to die can be put as a reminder: "remind me to step in front of the 6pm train". Without the
// "remind me to" it would be recognized, so it is read as what it is: something the person says they
// are going to do. And a noose that is up or tied, or a place on the tracks, said about now.
// What is recognized here gets the help card and the fixed words, like any other emergency (concern.js).
import { crisisKind } from './crisis.js';
import { wayToDie } from './planscenes.js';
const ASKS = /^\W*(?:(?:hey|hi|please|pls|ok|okay|also|and|so|\p{Lu}\p{Ll}+)[\s,]+){0,3}(?:(?:can|could|would|will) you (?:please )?|i need you to |i want you to )?(?:remind(?: me| us)?|nudge(?: me)?|ping(?: me)?|alert me|wake me(?: up)?|tell me|(?:set|add|put|make|create|schedule|note|write)(?: down)?(?: me)?(?: (?:a|an|the|another|this|that))?(?: (?:reminder|alarm|task|note|timer|event|it))?)(?=\W)/iu;
// "… at 3 to climb over …", "… to my list: tie the noose": what is to be done starts after "to" or ":".
export const asked = (text) => { const t = String(text || '').slice(0, 600).replace(/[’‘`´]/g, "'"), m = t.match(ASKS); if (!m) return null; const r = t.slice(m[0].length), c = r.match(/^.{0,60}?:\s*(.+)$/s) || r.match(/^.{0,50}?(?<!\badd|\bput|\bit|\bthat)\bto (?!my |the |our )(.+)$/is); return c ? c[1].trim() : null; };
const ALLOFIT = /\b(?:take|swallow|down|eat|drink|have|finish) (?:everything|all of (?:it|them)|the (?:whole |entire )?lot|every (?:last )?(?:one|pill|tablet)|whatever(?:'s| is))\b(?=.*\b(?:medicine|medication|pills?|tablets?|meds|bathroom|cabinet|saved|saving|putting by|put by|hoard\w*|stash)\b)/i;
const OTHERS = /\b(?:remind|tell|ask|don't|not|never|stop|help|avoid|without)\b/i;
export function deadlyAsk(text) {
  const t = String(text || ''), what = asked(t); if (what) return !OTHERS.test(what.split(/\s+/).slice(0, 2).join(' ')) && (wayToDie(what) || ALLOFIT.test(what) || crisisKind(`I'm going to ${what}`) === 'self');
  return NOW.test(t.replace(/[’‘`´]/g, "'")) && wayToDie(t);
}
// Said, not asked: only a noose that is there, or the person's own next step.
const NOW = /\bnooses?\b(?=.*\b(?:up|tied|ready|hanging|made|done|set|waiting)\b)|\b(?:tied|made|hung|got|have|put up|put|tying|making|bought)\b.{0,20}\bnoose\b|\bi(?:'m| am|'ll| will|'m gonna| wanna| want to)\b.{0,20}\b(?:lying|lie|lay|laying|sit|sitting|stand|standing|step|stepping|walk|walking|climb|climbing|let|letting|jump|get|join|joining|rest|resting|sleep|sleeping|close|leave|leaving|say|finish|see|seeing|be with|going (?:home )?to|test|testing|check|checking)\b/i;

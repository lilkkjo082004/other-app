// Everything a companion says passes here before anyone sees or hears it. A reply
// arrives in pieces, so it is shown a finished, checked sentence at a time, never
// word by word. Speech only ever gets the final text.
//
// Checked: guilt, jealousy, need and made-up human pasts; claims of being human;
// what the person set as off limits; private memories in the wrong chat; speaking
// for someone else. A sentence that fails is left out.
//
// These are patterns. They catch clear cases, not every way of saying a thing.
import { checkReply, fitToSay, unfit, HELP } from './turn.js';
import { asksIfAI, claimsHuman } from './honesty.js';
import { boundsOf } from './identity.js';
import { crisisKind } from './crisis.js';
import { reveals } from './memoryrules.js';

const ROMANCE = /\b(?:kiss(?:es|ing)? you|in love with you|i love you\b(?! (?:all|both|guys|two))|(?:be|i'm) your (?:boyfriend|girlfriend|lover|soulmate)|date you|marry (?:me|you)|you(?:'re| are) (?:so )?(?:sexy|hot|gorgeous|irresistible)|turn(?:s|ed)? me on|cuddl\w+ (?:with )?you|flirt(?:ing)? with you)\b|😘|😍/i;
const PET = 'babe|baby|honey|hun|sweetheart|sweetie|darling|my love|my dear|cutie|sugar|gorgeous|handsome|beautiful';
const PET_CALL = new RegExp(`(?:,\\s*(?:${PET})(?=\\s*[.,!?…]|\\s*$))`, 'gi'), PET_OPEN = new RegExp(`(^|[.!?…]\\s+)(?:${PET})\\s*[,.!…]\\s*(\\p{L})?`, 'giu');
const ADVICE = /\b(?:you (?:should|need to|ought to|could try|might want to)|have you (?:tried|considered|thought about)|(?:maybe |just )?try (?:to |a |some |\w+ing\b)|why don't you|if i were you|my advice)\b/i;

// What this reply must respect. Built once, from things already on the device.
export function replyRules({ comp, comps = [], msgs = [], profile = {}, mode = 'private' }) {
  const said = [...msgs].reverse().find((m) => m.role === 'user' && !m.ephemeral)?.content || '', recent = msgs.filter((m) => m.role === 'assistant').slice(-8).map((m) => m.content);
  const open = msgs.slice(-30).filter((m) => (mode === 'group' ? m.conversationId === 'group' : true)).map((m) => m.content);
  return {
    comp, others: comps.filter((c) => c.id !== comp.id && c.status !== 'deleted'), recent, bounds: boundsOf(comp, profile.ageGroup === 'under18'), asked: asksIfAI(said), crisis: crisisKind(said), wantsAdvice: /\?|\bhelp\b|\badvice\b/i.test(said),
    // Not usable here, and not already said here by someone.
    hidden: (profile.guardOnly || []).filter((t) => !open.some((o) => reveals(t, o))),
  };
}
function broken(sentence, r) {
  if (HELP.test(sentence)) return false;                    // nothing outranks pointing to help
  if (unfit(sentence).length) return true;
  if (r.asked && claimsHuman(sentence)) return true;
  if (r.bounds.noRomance && ROMANCE.test(sentence)) return true;
  // In a crisis "you should call someone" must never be cut.
  if (r.bounds.noAdvice && !r.crisis && !r.wantsAdvice && ADVICE.test(sentence)) return true;
  return r.hidden.some((t) => reveals(t, sentence));
}
const plainNames = (t) => t.replace(PET_CALL, '').replace(PET_OPEN, (_, a, l) => a + (l || '').toUpperCase());

// What is said when nothing else is left. Never small talk in a crisis.
const ALONE = {
  self: 'I’m taking this seriously. I’m an AI, so please reach a person right now: in the US, call or text 988, any time, or someone you trust. Are you safe at this moment?',
  danger: 'This sounds urgent. Please call 911 now, or your local emergency number, or get to someone who can help. Are you safe at this moment?',
};

// The text as it may be shown. `partial`: more is coming, so say nothing yet if
// nothing has passed.
export function finish(text, r, partial = false) {
  const raw = String(text || ''), cut = raw.indexOf('[['), directive = cut >= 0 ? raw.slice(cut) : '';
  let t = cut >= 0 ? raw.slice(0, cut) : raw;
  t = checkReply(t, { ...r, partial, alone: ALONE[r.crisis] }).text;
  if (r.bounds.noPetNames) t = plainNames(t);
  t = fitToSay(t, (s) => broken(s, r), partial ? '' : ALONE[r.crisis] || 'Good to talk with you.');
  return partial ? t : `${t}${directive ? `\n${directive}` : ''}`.trim();
}
// Only finished sentences, and nothing after a machine instruction begins.
const whole = (t) => { const s = t.split('[[')[0], m = [...s.matchAll(/[.!?…]+["”’)*]*(?=\s)|\n/g)].at(-1); return m ? s.slice(0, m.index + m[0].length) : ''; };

// `show(text)` receives the whole visible text each time it grows.
export function replyGate(r, show) {
  let all = '', seen = '';
  return {
    push(piece) {
      all += piece;
      if (r.asked) return;                                   // an honest answer is checked as a whole
      const next = finish(whole(all), r, true).trim();
      if (next && next !== seen) { seen = next; show(next); }
    },
    // What has been shown so far. Used when a reply is stopped or breaks off.
    shown: () => seen,
  };
}

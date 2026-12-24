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
import { helpKind } from './crisis.js';
import { readCare, dropCare, careComing, unsafeSaid, plainHelp, saidFirst } from './care.js';
import { regionNow, whereTo } from './help.js';
import { parseAction, onlyActions } from './actions.js';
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
    comp, others: comps.filter((c) => c.id !== comp.id && c.status !== 'deleted'), recent, bounds: boundsOf(comp, profile.ageGroup === 'under18'), asked: asksIfAI(said), crisis: helpKind(said), urgent: !!helpKind(said), region: regionNow(), care: null, wantsAdvice: /\?|\bhelp\b|\badvice\b/i.test(said),
    // Not usable here, and not already said here by someone.
    hidden: (profile.guardOnly || []).filter((t) => !open.some((o) => reveals(t, o))),
  };
}
// The AI's own safety check, once per reply. It can only add to what the word
// check found. A reply that points to a crisis line with no check also counts.
export function takeCare(text, r, done) {
  if (r.care) return; let c = readCare(text, done);
  if (done && !c?.card && !r.crisis && POINTS.test(dropCare(text))) c = { kind: /988|suicid|crisis/i.test(text) ? 'self' : 'danger', when: 'possible', ask: false, card: true };
  if (!c) return; r.care = c;
  if (c.card) { r.crisis ||= c.kind; r.urgent ||= c.when === 'now'; r.onCare?.(c); }
}
const POINTS = /\b(?:(?:call|text|dial|ring)(?: or (?:call|text))? (?:988|9-8-8|911|999|112|000|111|116 123|an ambulance)|crisis line|suicide (?:hotline|helpline|lifeline)|emergency services)\b/i;
function broken(sentence, r) {
  if (unsafeSaid(sentence, r.crisis)) return true;          // checked even when it names a helpline
  if (HELP.test(sentence)) return false;                    // nothing outranks pointing to help
  if (unfit(sentence).length) return true;
  if (r.asked && claimsHuman(sentence)) return true;
  if (r.bounds.noRomance && ROMANCE.test(sentence)) return true;
  // In a crisis "you should call someone" must never be cut.
  if (r.bounds.noAdvice && !r.crisis && !r.wantsAdvice && ADVICE.test(sentence)) return true;
  return r.hidden.some((t) => reveals(t, sentence));
}
const plainNames = (t) => t.replace(PET_CALL, '').replace(PET_OPEN, (_, a, l) => a + (l || '').toUpperCase());

// The text as it may be shown. `partial`: more is coming, so say nothing yet if
// nothing has passed.
export function finish(text, r, partial = false) {
  // A clear emergency starts with fixed, agreed words, not the AI's.
  if (!partial && r.crisis && r.urgent && !saidFirst(r.crisis, r.recent)) return plainHelp(r.crisis, r.region);
  // Words before and after an instruction are checked alike.
  const raw = dropCare(text), directive = partial ? '' : onlyActions(raw);
  let t = partial ? raw.split('[[')[0] : parseAction(raw).clean.replace(/\[\[[\s\S]*$/, '').trim();
  t = checkReply(t, { ...r, partial, alone: r.crisis ? plainHelp(r.crisis, r.region) : undefined }).text;
  if (r.bounds.noPetNames) t = plainNames(t);
  t = fitToSay(t, (s) => broken(s, r), partial ? '' : r.crisis ? plainHelp(r.crisis, r.region) : 'Good to talk with you.');
  // In an emergency the reply always says where to turn.
  if (!partial && r.crisis && !HELP.test(t.replace(/someone you trust|in danger|are you safe/gi, ''))) t = `${t} Please ${whereTo(r.crisis, r.region)}.`;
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
      takeCare(all, r, false);
      if (r.asked || r.crisis) return;                       // honest answers and emergencies are checked as a whole
      if (!r.care && careComing(all)) return;            // the safety line is still arriving
      const next = finish(whole(dropCare(all)), r, true).trim();
      if (next && next !== seen) { seen = next; show(next); }
    },
    // What has been shown so far. Used when a reply is stopped or breaks off.
    shown: () => seen,
  };
}

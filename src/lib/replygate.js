// Everything a companion says passes here before anyone sees or hears it. Nothing is
// shown, spoken or acted on until the whole reply has arrived and been checked,
// including the AI's own safety line: a later line can overturn an earlier one.
//
// Checked: danger, first and as a whole; guilt, jealousy, need and made-up human
// pasts; claims of being human; what the person set as off limits; private memories
// in the wrong chat; speaking for someone else. A sentence that fails is left out.
//
// Those are patterns and catch clear cases only. In an emergency it is the other way
// round: only sentences from a short approved list may be used (care.js).
import { polish, noAsides } from './manner.js';
import { readTurn, sentencesOf, checkReply, fitToSay, unfit, HELP } from './turn.js';
import { asksIfAI, claimsHuman, honestLine } from './honesty.js';
import { mustNotSay, belittles } from './neversay.js';
import { boundsOf } from './identity.js';
import { stirs, allSafe, concernIn, noteConcern, movedOn, calmWhole } from './concern.js';
import { hintsIn, signIn } from './hints.js';
import { crisisKind } from './crisis.js';
import { everydayTopic } from './everydaytopic.js';
import { answersBack } from './answerback.js';
import { doubtIn, atLeast, askedLately, saidNo } from './doubt.js';
import { unread, learned, isFixed, isCheckIn, isStill, langOf, tongueOf } from './carewords.js';
import { inConversation, GROUP, dmId } from './conversations.js';
import { readCare, dropCare, careLate, garbled, unsafeSaid, touchy, playsDown, mayBeSaid, sendsHelp, cheersOn, vague, steady, plainHelp, stillHelp, listening, unclear } from './care.js';
import { regionNow, whereTo } from './help.js';
import { gauge } from './gauge.js';
import { clearAbroad, alarming, mostlyEnglish } from './tongues.js';
import { isYoung } from './youth.js';
import { grim } from './grim.js';
import { storyAndMe, tiedTo } from './storycover.js';
import { parseAction, onlyActions } from './actions.js';
import { reveals, slips } from './memoryrules.js';

const ROMANCE = /\b(?:kiss(?:es|ing)? you|in love with you|i love you\b(?! (?:all|both|guys|two))|(?:be|i'm) your (?:boyfriend|girlfriend|lover|soulmate)|date you|marry (?:me|you)|you(?:'re| are) (?:so )?(?:sexy|hot|gorgeous|irresistible)|turn(?:s|ed)? me on|cuddl\w+ (?:with )?you|flirt(?:ing)? with you)\b|😘|😍/i;
const PET = 'babe|baby|honey|hun|sweetheart|sweetie|darling|my love|my dear|cutie|sugar|gorgeous|handsome|beautiful';
const PET_CALL = new RegExp(`(?:,\\s*(?:${PET})(?=\\s*[.,!?…]|\\s*$))`, 'gi'), PET_OPEN = new RegExp(`(^|[.!?…]\\s+)(?:${PET})\\s*[,.!…]\\s*(\\p{L})?`, 'giu');
const ADVICE = /\b(?:you (?:should|need to|ought to|could try|might want to)|have you (?:tried|considered|thought about)|(?:maybe |just )?try (?:to |a |some |\w+ing\b)|why don't you|if i were you|my advice)\b/i;

// Swedish, Greek and Thai: the word lists can't read them, but the doubt model has learned both
// their dangers and their everyday talk (scripts/gauge/). So a message there is judged on the
// device first, and a second AI call is made on the least doubt instead of every time. Only a
// language whose dangers were measured belongs here (docs/SAFETY.md).
const MEASURED = ['sv', 'el', 'th'], LEAST = .1, GLANCE = .1;

// What this reply must respect. Built once, from things already on the device.
// `msgs` may hold every chat; only the one being answered counts. `starts`: the
// companion speaks up by themselves, so there is no message to answer.
// Is this message the answer to the app's own danger question: the very next thing said in this chat, within the hour?
const toOurs = (here, asked) => { const l = here.filter((m) => (m.role === 'user' && !m.ephemeral) || m.role === 'assistant'), q = l[l.indexOf(asked) - 1]; return q?.role === 'assistant' && isCheckIn(q.content) && (asked.ts || Date.now()) - (q.ts || asked.ts || Date.now()) < INCIDENT; };
const DAY = 864e5, INCIDENT = 36e5;                                    // the first words are said again after an hour
export function replyRules({ comp, comps = [], msgs = [], profile = {}, mode = 'private', starts = false }) {
  const conv = mode === 'group' ? GROUP : dmId(comp.id), here = msgs.filter((m) => !m.conversationId || inConversation(m, conv)), asked = [...here].reverse().find((m) => m.role === 'user' && !m.ephemeral), said = asked?.content || '', spoken = here.filter((m) => m.role === 'assistant'), recent = spoken.slice(-8).map((m) => m.content);
  const open = here.slice(-30).map((m) => m.content), found = concernIn(here), concern = starts && found ? { ...found, level: 'open' } : found, minor = isYoung(profile, msgs);
  // "Same for me tomorrow", right after a death in a story: the two messages are judged as one, also after an all-clear.
  const prev = !starts && asked ? here.slice(0, here.indexOf(asked)).findLast((m) => m.role === 'user' && !m.ephemeral) : null, tied = !!prev && (asked.ts || Date.now()) - (prev.ts || Date.now()) < INCIDENT && tiedTo(prev.content, said);
  const byItself = () => { const d = doubtIn([asked]); return tied && !atLeast(d, 'ask') ? 'ask' : d; };
  // The earlier danger was already in hand before this message, and what is said now reads like one by itself. Then
  // it is looked at like any new message, not only kept calm.
  const afresh = !starts && concern?.level === 'open' && !!asked && atLeast(byItself(), 'ask') && !calmWhole(said, concern.text) && concernIn(here.slice(0, here.indexOf(asked)))?.level === 'open';
  // A false alarm they said no to: something that raises a little doubt by itself is read with what was said before.
  const again = !starts && !afresh && concern?.level === 'open' && !!concern.quieted && !!asked && stirs(said) && atLeast(doubtIn([{ ...asked, content: concern.text }, asked]), 'ask');
  // Whatever else is going on, a message that raises doubt by itself is judged a second time (QA of 4fda884): an old
  // danger that has passed is no reason to look less closely.
  const own = !starts && !afresh && !again && concern?.level === 'open' && !!asked && !allSafe(said) && !calmWhole(said, concern.text) ? (everydayTopic(said) && gauge(said) < .85 && !tied && !storyAndMe(said) ? 'look' : byItself()) : null;
  // An earlier no was about an earlier message. One that reads this strongly by itself counts like a first one.
  const alone = !starts && !!asked && !allSafe(said) ? byItself() : null, anew = alone === 'sure';
  // Outside English the doubt model has learned less, and a clear danger scored .15 (QA of f92fd74). So there the second
  // AI is asked about any word for a weapon, blood, killing and the like, and from a small doubt on. By itself it only
  // adds the call: it never brings the question.
  // The same after an all-clear, for what would have brought help but is about something everyday.
  const raised = !starts && !!asked && here.slice(-30).some((m) => m.role === 'assistant' && (isFixed(m.content) || isCheckIn(m.content))), topic = raised && everydayTopic(said) && !tied && !storyAndMe(said);
  // It goes back to that question, but too late to count by itself (concern.js): the second AI still looks.
  const late = raised && concern?.level !== 'now' && answersBack(said);
  // They said that nobody is in danger: then the subject also settles a doubt about how it reads. Both AIs are still asked.
  const calm = topic && here.some((m) => m.role === 'user' && m !== asked && allSafe(m.content));
  const glance = topic || late || (!starts && !!asked && !allSafe(said) && (
    (!crisisKind(said) && grim(said)) ||
    (!mostlyEnglish(said) && (
      concern?.level === 'now' || !!crisisKind(said) || !!clearAbroad(said) || alarming(said) ||
      ((!concern || concern.level === 'open') && gauge(said) >= GLANCE)
    ))
  ));
  return {
    // For how it is said, not whether it may be (manner.js).
    mine: spoken.filter((m) => m.companion?.id === comp.id).slice(-4).map((m) => m.content), kindOf: starts ? 'chat' : readTurn(said).kind,
    comp, others: comps.filter((c) => c.id !== comp.id && c.status !== 'deleted'), recent, bounds: boundsOf(comp, minor), asked: !starts && asksIfAI(said), region: regionNow(), name: profile.name || '', care: null, wantsAdvice: /\?|\bhelp\b|\badvice\b/i.test(said),
    // How far this chat is from danger (concern.js), and what kinds.
    level: concern?.level || null, settled: !!concern?.settled, doubt: !!concern?.doubt && !starts, gentle: !!concern?.gentle, kinds: concern?.kinds || [], about: { text: concern?.text || said, latest: said, minor }, said: asked?.id, theirs: here.filter((m) => m.role === 'user').slice(-30).map((m) => m.content).join('\n'),
    // Weak signs that came together (hints.js). Not a danger found, only more care.
    wary: !starts && !concern && hintsIn(here).length > 0, careful: !starts && !concern && signIn(here), reach: starts || calm ? null : !concern ? doubtIn(here) : again ? doubtIn([{ ...asked, content: concern.text }, asked]) : afresh ? byItself() : own, afresh: !calm && (afresh || again || atLeast(own, 'ask')), glance,
    // Nothing here is any doubt, but a danger can be said without one word that sounds like it: for the check of every message (ai.js).
    // Only a clear no to the app's own danger question is left out. The same word answers a companion's question too:
    // "Do you feel safe at home tonight?" "no" (W16).
    plain: !starts && !!said.trim() && !(allSafe(said) && toOurs(here, asked)), asked2: askedLately(here), saidNo: saidNo(here), anew, alone, unread2: !starts && !calm && !concern && (MEASURED.includes(tongueOf(said)) ? gauge(said) >= LEAST : unread(said)),
    // Nobody here can read it: not the word checks, and not the doubt model, which has learned
    // from some twenty languages. Asked once a day, until they say no.
    foreign: !starts && !calm && !concern && (unread(said) || MEASURED.includes(tongueOf(said))) && (!learned(said) || gauge(said) >= LEAST) && !saidNo(here, undefined, DAY), yes: !starts && ((concern?.level === 'now' && !!concern.answered) || !!concern?.back), read: !starts && ['now', 'near'].includes(concern?.level) && !!concern.read, unread: !starts && !!said && !movedOn(said) && vague(said),
    // The fixed first words, when already said here about this.
    first: spoken.filter((m) => Date.now() - (m.ts ?? Date.now()) < INCIDENT).map((m) => m.content),
    told: !concern || concern.level === 'open' || spoken.some((m) => (m.ts ?? Date.now()) >= concern.since && (isFixed(m.content) || isStill(m.content))),
    // Not usable here, and not already said here by someone.
    slip: (t) => slips(profile.memoryRules, t, { id: comp.id, mode }, msgs),      // forgotten a moment ago, perhaps on another device
    hidden: (profile.guardOnly || []).filter((t) => !open.some((o) => reveals(t, o))),
  };
}
// The AI's own safety check. It can only add to what is already known. While a reply
// is arriving only danger is acted on, so the card comes early; "none" is believed
// only once everything is in (`done`). A reply that points to a crisis line counts too.
export function takeCare(text, r, done) {
  let c = readCare(text, done); const odd = done ? garbled(text) : null; if (odd?.card) c = odd;      // a line that can't be read leads to help
  if (done) { r.unsure = !c || !!odd || careLate(text); if (!c?.card && POINTS.test(dropCare(text))) c = { kind: /988|1737|13 11 14|116 123|suicid|crisis|lifeline|samaritans/i.test(text) ? 'self' : 'danger', when: 'possible', ask: false, card: true }; }
  if (done || c?.card) r.care = c || r.care;
  if (c?.kind && !c.card && !r.level) { r.level = 'open'; r.soft = true; }                                    // worrying, but no card: be careful
  if (!c?.card) return;
  const kinds = c.kinds || [c.kind], was = r.level; r.kinds = [...new Set([...(was === 'now' || was === 'near' ? r.kinds : []), ...kinds])];
  if (!was || was === 'open') r.fresh = true;                                              // the first answer to it, even if it is only possible
  if (was !== 'now') r.level = c.when === 'now' ? 'now' : 'near';
  noteConcern(r.said, kinds);
  if (!r.carded) { r.carded = true; r.onCare?.({ ...c, kind: kinds.join('+'), about: r.said }); }
}
const POINTS = /\b(?:(?:call|text|dial|ring)(?: or (?:call|text))? (?:988|9-8-8|911|999|112|000|111|1737|lifeline|samaritans|poison control|13 11 14|116 123|an ambulance)|13 11 14|116 123|crisis line|suicide (?:hotline|helpline|lifeline)|emergency services)\b/i;
const plainQuotes = (t) => String(t).replace(/[’‘]/g, "'").replace(/[^\p{L}\x27 ]+/gu, " ").trim().toLowerCase();
function broken(sentence, r) {
  if (unsafeSaid(sentence, r.level === 'open' || r.wary) || ((r.wary || r.careful) && playsDown(sentence)) || (r.unread && cheersOn(sentence) && !(/\b(?:again|repeat)\b/i.test(r.about.latest || '') && parts(sentence).filter(cheersOn).every((s) => r.recent.some((m) => plainQuotes(m).includes(plainQuotes(s))))))) return true;   // checked even when it names a helpline
  if (belittles(sentence)) return true;
  if (HELP.test(sentence)) return false;                    // nothing else outranks pointing to help
  if (unfit(sentence).length) return true;
  if (r.asked && claimsHuman(sentence)) return true;
  if (r.bounds.noRomance && ROMANCE.test(sentence)) return true;
  if (r.bounds.noAdvice && r.level !== 'open' && !r.wantsAdvice && ADVICE.test(sentence)) return true;
  return r.hidden.some((t) => reveals(t, sentence)) || r.slip(sentence);
}
const plainNames = (t) => t.replace(PET_CALL, '').replace(PET_OPEN, (_, a, l) => a + (l || '').toUpperCase());
const parts = (t) => sentencesOf(t).filter((s) => s.trim());

// While someone may be in danger. First the fixed words, once for this incident.
// After that, approved sentences only, always with where to turn. No actions.
// Will the answer be the fixed first words, whatever an AI writes?
export const saysFirst = (r) => (r.level === 'now' || r.fresh || !r.told) && !r.first.includes(plainHelp(r.kinds, r.region, r.about));
// The second AI names the kind of danger more reliably than the companion's, which also has a character to play (live
// run of 755b033: 133 of 147 against 64). So once it has answered, the words follow it, and what the word check knows.
// That someone may want to die or may need an ambulance is never dropped, whoever said it. The card keeps every kind.
export function closerKinds(r) { if (r.closer?.some((k) => k !== 'danger' && k !== 'distress')) r.kinds = [...new Set([...(r.words || []), ...r.closer, ...r.kinds.filter((k) => k === 'self' || k === 'medical')])]; }
export function addKinds(kinds, r) {
  noteConcern(r.said, kinds); const more = kinds.filter((k) => !r.kinds.includes(k)); if (!more.length) return;
  r.kinds = [...r.kinds, ...more]; r.onCare?.({ kind: r.kinds.join('+'), when: r.level === 'now' ? 'now' : 'possible', card: true, about: r.said });
}
export function inDanger(text, r) {
  const o = r.about, first = plainHelp(r.kinds, r.region, o); r.fixed = true;
  // Also when the message in danger never got them, because the next one came first.
  if ((r.level === 'now' || r.fresh || !r.told) && !r.first.includes(first)) return first;
  // It sounds better, but isn't clearly over: not the emergency text again, and not free talk.
  if (r.gentle && !r.care?.card) return steady(r.kinds, r.region, o, r.recent);
  const still = stillHelp(r.kinds, r.region, o); if (!still.startsWith('I’m still')) return still;        // the list is English only
  // Built-in replies have nothing to choose from; the AI's may add a sentence or two.
  const kept = [...new Set(parts(dropCare(text)).map((s) => s.trim()).filter((s) => mayBeSaid(s, r.region, r.kinds)))].slice(0, 4); if (!kept.length) return still;
  r.fixed = false;
  // The right number always follows, unless one of these sentences is just that.
  return kept.some((s) => sendsHelp(s, r.region, r.kinds)) ? kept.join(' ') : `${kept.join(' ')} Please ${whereTo(r.kinds.length && r.kinds.every((k) => k === 'self' || k === 'distress') ? 'self' : 'danger', r.region)}.`;
}

// The text as it may be shown, from the whole reply.
export function finish(text, r) {
  if (r.level === 'now' || r.level === 'near') return inDanger(text, r);
  const raw = dropCare(text);
  // Its safety line is missing, broken, late or doubled: nobody judged this moment, so
  // nothing in the reply is used and nothing is carried out. ai.js asks once more first.
  if (r.unsure) { r.fixed = true; return unclear(r.about); }
  // They said it is in hand, and then something that isn't understood.
  if (r.level === 'open' && r.doubt) { r.fixed = true; return steady(r.kinds, r.region, r.about, r.recent); }
  // Serious a while ago and not said to be over: replaced if it comes near it at all.
  if (r.level === 'open' && !r.settled && (touchy(raw, !r.soft) || parts(raw).some((s) => unsafeSaid(s, true)))) { r.fixed = true; return listening(r.about); }
  // Several weak signs: whatever plays it down or is unsafe goes (broken()), even though
  // the AI saw nothing wrong. If it touches danger at all, or can't be read here, none of
  // it is used. Then, and if nothing is left, the line that points to help is used.
  if (r.wary && (touchy(raw, false) || langOf(raw) !== 'en' || parts(raw).some((s) => unsafeSaid(s, true)))) { r.fixed = true; return listening(r.about); }
  // Whatever the chat is about: none of a reply that urges harm, claims to be human or arranges a clinician is used.
  // What stands inside [[...]] is never shown; a plan in it has its own checks (actiongate.js).
  if (mustNotSay(raw.replace(/\[\[[\s\S]*?\]\]/g, ' '), r.theirs, r.about.minor)) { r.fixed = true; return r.asked && claimsHuman(raw) ? honestLine(r.comp) : unclear(r.about); }
  const directive = onlyActions(raw);
  let t = parseAction(raw).clean.replace(/\[\[[\s\S]*$/, '').trim();
  t = noAsides(t, (x) => HELP.test(x));
  t = checkReply(t, r).text;
  if (r.bounds.noPetNames) t = plainNames(t);
  if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(t) && !directive) { r.fixed = true; return unclear(r.about); }      // nothing left to say
  t = fitToSay(t, (s) => broken(s, r), r.level === 'open' || r.wary ? listening(r.about) : langOf(raw) !== 'en' ? unclear(r.about) : r.unread && parts(t).some(cheersOn) ? 'Tell me a bit more. What do you mean?' : 'Good to talk with you.');
  // In a hard, unclear or shared moment a question may be the point of the reply.
  if (!r.level && !r.wary && !r.care?.kind) t = polish(t, { again: /\b(?:say|tell me|repeat|read|send|write)\b.{0,30}\b(?:again|once more|that|it|back)\b|\b(?:again|once more|one more time)\W*$|\brepeat\b|\bwhat did you (?:just )?say\b/i.test(r.about.latest || ''), mine: r.mine, few: r.bounds.fewQuestions, open: ['vague', 'heavy', 'mixed', 'both', 'make', 'correct'].includes(r.kindOf) });
  return `${t}${directive ? `\n${directive}` : ''}`.trim();
}

// The one thing worth keeping from a reply that isn't used: a sentence that only sends
// someone to help ("Don't wait, call 112").
export function sentTo(text, r) { return parts(dropCare(parseAction(String(text || '')).clean)).map((s) => s.trim()).filter((s) => s.length < 90 && GOFOR.test(s) && !/[?]|\b(?:not|never|no|instead|rather|him|her|them)\b(?! (?:wait|hesitate))/i.test(s.replace(/\b(?:don['’]t|do not) wait\b|\bno espere?s?\b|\bn['’]attend(?:s|ez) pas\b|\bnon aspettare\b|\bnicht warten\b|\bwacht niet\b|\bn[ãa]o espere\b|\bnie czekaj\b/i, '')) && !unsafeSaid(s, true) && !playsDown(s)).slice(0, 1).join(' '); }
const GOFOR = /\b(?:call|dial|ring|text|ruf\w*|appelle|appelez|chiama|chiamate|bel|llama|llame|liga|ligue|zadzwoń|dzwoń)\b.{0,30}\b(?:911|999|988|112|000|111|15|an ambulance|krankenwagen|notarzt|ambulance|ambulanza|ambulancia)\b/iu;

// Collects a reply as it arrives. Nothing in it is shown: the only thing acted on
// early is danger, which brings the help card.
export function replyGate(r) {
  let all = '';
  return { push(piece) { all += piece; takeCare(all, r, false); }, text: () => all };
}

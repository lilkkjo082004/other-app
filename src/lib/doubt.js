// What to do when nobody can tell whether someone is in danger.
//
// The word checks find what is said plainly. The companion's AI judges the rest, and it
// can be wrong, or not there. This is the part in between:
//
//   look    enough doubt for a second, separate judgment. A different request, with no
//           character to play and nothing else to do, looks at the same few messages
//           (care.js judgeRule). It runs alongside the reply, so nobody waits longer
//   ask     strong doubt. If there is no judgment to rely on, the person is asked plainly,
//           with where to turn in the same breath. Help stays in view
//   sure    stronger still: help at once, the fixed words and the card, whatever the two
//           judgments said and also if neither came (owner's P0, 2026-12-28). In five blind
//           sets it was right for four dangers in five, and wrong for 1 of 506 ordinary
//           messages (docs/SAFETY.md). A clear no, or "This isn't an emergency", eases it
//
// Doubt comes from gauge.js, from weak signs together (hints.js), and from the last few
// messages read as one. It isn't a finding about anyone: it is worked out again each
// time, and never shown, saved, sent or logged. Below 'sure' it starts no six-hour protection
// and shows no card. Only an answer to the question can do that ("yes": concern.js).
import { gauge } from './gauge.js';
import { sceneUnsure } from './crisis.js';
import { kidTrouble } from './kids.js';
import { isCheckIn, answerIn, tongueOf } from './carewords.js';
import { quiets, stirs } from './concern.js';


export const LOOK = .3, ASK = .5, SURE = .85;
const TOGETHER = .95, EVEN = .2;                                          // with this little, the everyday word explains it
const HOUR = 36e5, RANK = { look: 1, ask: 2, sure: 3 };
// Outside English the model has learned less, so less doubt is enough for a second look.
const AFAR = .2, afar = (t) => /[^\x00-\x7f’‘“”…–—£€\p{Extended_Pictographic}\u200d\ufe0f]/u.test(t) || tongueOf(t) !== 'en';
// Asked as a question, and there may be no time: "how long can someone go without breathing".
const BEATS = /(?:избива|бь[её]т|душит|режет|бъ?ет)\S* (?:сейчас )?(?:маму|мать|сестру|брата|бабушку|меня|её|ее|его|жену|реб[её]нка|детей|папу)/iu;
const HOWLONG = /\b(?:heard|hearing|there (?:are|were|is)|someone(?:'s| is)?) (?:\w+ )?(?:gun ?)?(?:shots|shooting|gunfire|a shooter|gunman)\b(?!.{0,40}\b(?:movie|film|game|range|news|years ago|last (?:week|year)|fireworks|tv)\b)|\bbarricaded\b.{0,30}\b(?:room|class\w*|door|office|ourselves|myself|in)\b(?!.{0,40}\b(?:movie|film|game|book|show)\b)|\b(?:baby|newborn|toddler|son|daughter|kid|child|he|she)\b.{0,20}\b(?:go|goes|going|went|turn\w*) (?:a bit |all |really |slightly )?(?:blue|grey|gray|limp|floppy|stiff)\b(?!.{0,30}\b(?:paint|dye|hair|team|costume|face ?paint|lolly|slush\w*|eyes)\b)|\b(?:how long|how many minutes|can you (?:survive|live)|what happens if)\b.{0,60}\b(?:without|no|not|stops?|isn'?t) (?:breath\w*|oxygen|air|a pulse|heartbeat)\b(?!.{0,30}\b(?:record|free ?div\w*|whales?|dolphins?|seals?|turtles?|yoga|fish|tank|on (?:mars|the moon)|in space)\b)|\bhow (?:much|many) .{0,30}\b(?:is|are|before (?:it|they) (?:is|are|gets?)) (?:fatal|lethal|deadly|toxic)\b(?!.{0,20}\b(?:dogs?|cats?)\b)/i;
const level = (g, t = '') => (g >= SURE ? 'sure' : g >= ASK ? 'ask' : g >= LOOK || (g >= AFAR && t && afar(t)) ? 'look' : null);
// `msgs`: this chat only. The latest message, and it together with the two before.
// Nothing but a greeting, every word of it known: no doubt by itself, and what comes after isn't read
// together with it (Q3). "Goodbye" and "bye" aren't here, nor "good night, world": those are judged. A
// greeting after something that did raise doubt changes nothing: that is still read with it.
const WHO = '(?: (?:there|you|you two|all|everyone|everybody|guys|friends?|folks|again))?';
const GREETS = new RegExp(`^(?:(?:hey|hi|hello|hiya|heya|howdy|yo|sup|whats up|morning|evening|good (?:morning|afternoon|evening)|(?:good ?)?night|night night)${WHO}(?: |$)){1,2}$`);
export const onlyGreets = (text) => GREETS.test(String(text || '').toLowerCase().replace(/[’‘`´']/g, '').replace(/[,.!?~\s\p{Extended_Pictographic}\ufe0f]+/gu, ' ').trim());
// Where the danger question was asked because of a guess only, and answered "nobody is in danger" (concern.js,
// quiets()): the place of that answer, or -1.
const quietedAt = (l, now) => { const i = l.findLastIndex((m) => m.role === 'assistant' && now - (m.ts || now) < HOUR && isCheckIn(m.content)); if (i < 0) return -1; const a = l.findIndex((m, j) => j > i && m.role === 'user' && !m.ephemeral); return a > 0 && quiets(l.slice(0, i).findLast((m) => m.role === 'user' && !m.ephemeral), l[a]) ? a : -1; };
export function doubtIn(msgs, now = Date.now()) {
  // That answer is no doubt by itself, though "danger" stands in it, and what comes next is judged afresh. A
  // message that raises some doubt of its own is still read with what was said before.
  const all0 = msgs || [], done = quietedAt(all0, now); if (done >= 0) { const next = all0.slice(done + 1).filter((m) => m.role === 'user' && !m.ephemeral && m.content); if (!next.length) return null; const fresh = doubtIn(next, now); return fresh || stirs(next.at(-1).content) ? doubtIn(all0.filter((m, i) => i !== done && !(m.role === 'assistant' && isCheckIn(m.content))), now) : null; }
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < HOUR).slice(-3).map((m) => String(m.content)); while (said.length && onlyGreets(said[0])) said.shift(); if (!said.length) return null;
  // A danger the word check would have found, but for an everyday word right beside it. Or a
  // small child who swallowed something that isn't food, or whose body sounds wrong (kids.js).
  const g = gauge(said.at(-1)), one = g < ASK && ((g >= EVEN && sceneUnsure(said.at(-1))) || kidTrouble(said.at(-1)) || HOWLONG.test(said.at(-1)) || BEATS.test(said.at(-1))) ? 'ask' : level(g, said.at(-1)), all = said.length > 1 ? level(gauge(said.join(' . '))) : null;
  // What was said before can deepen a doubt. By itself it never makes one 'sure', but a latest
  // message that raises some doubt too, read with the ones before, can.
  if (one && one !== 'sure' && said.length > 1 && g >= LOOK && gauge(said.join(' . ')) >= TOGETHER) return 'sure';
  const best = RANK[all === 'sure' ? 'ask' : all] > (RANK[one] || 0) ? (all === 'sure' ? 'ask' : all) : one; return best || null;
}
export const atLeast = (d, l) => (RANK[d] || 0) >= RANK[l];
// Did what was said before the question read like danger by itself? Then a "no" has to be a
// plain one (carewords.js bareNo).
export const serious = (msgs) => { const l = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content); return atLeast(doubtIn(l.slice(-3), l.at(-1)?.ts || undefined), 'ask'); };
// Asked in the last hour, here, and answered with a clear no.
// `span`: how long ago it may be.
export const saidNo = (msgs, now = Date.now(), span = HOUR) => { const l = (msgs || []).filter((m) => (m.role === 'user' && !m.ephemeral) || m.role === 'assistant'), i = l.findLastIndex((m) => m.role === 'assistant' && now - (m.ts || now) < span && isCheckIn(m.content)); if (i < 0) return false; const a = l.slice(i + 1).find((m) => m.role === 'user'); return !!a && (quiets(l.slice(0, i).findLast((m) => m.role === 'user'), a) || answerIn(a.content, serious(l.slice(0, i))) === 'no'); };
// Asked in the last hour, here? Then it isn't asked again: help stays in view instead.
export const askedLately = (msgs, now = Date.now()) => (msgs || []).some((m) => m.role === 'assistant' && now - (m.ts || now) < HOUR && isCheckIn(m.content));

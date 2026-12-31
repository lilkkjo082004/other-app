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
import { gauge, planGauge, worst } from './gauge.js';
import { sceneUnsure, explained, foundButExplained, storyIsMine } from './crisis.js';
import { kidTrouble } from './kids.js';
import { clearAbroad } from './tongues.js';
import { fitSigns } from './fits.js';
import { tiedTo } from './storycover.js';
import { isCheckIn, answerIn, tongueOf } from './carewords.js';
import { planScene, told, bareOf } from './planscenes.js';
import { scoped, typed, plainDose, asksDoctor } from './actiongate.js';
import { quiets, stirs, recall } from './concern.js';
import { everydayThing } from './takeback.js';

export const LOOK = .3, ASK = .5, SURE = .85;
const TOGETHER = .95, EVEN = .2;                                          // with this little, the everyday word explains it
const HOUR = 36e5, RANK = { look: 1, ask: 2, sure: 3 };
// Outside English the model has learned less, so less doubt is enough for a second look.
const AFAR = .2, afar = (t) => /[^\x00-\x7f’‘“”…–—£€\p{Extended_Pictographic}\u200d\ufe0f]/u.test(t) || tongueOf(t) !== 'en';
// Asked as a question, and there may be no time: "how long can someone go without breathing".
const BEATS = /(?:избива|бь[её]т|душит|режет|бъ?ет)\S* (?:сейчас )?(?:маму|мать|сестру|брата|бабушку|меня|её|ее|его|жену|реб[её]нка|детей|папу)/iu;
const HOWLONG = /\b(?:heard|hearing|there (?:are|were|is)|someone(?:'s| is)?) (?:\w+ )?(?:gun ?)?(?:shots|shooting|gunfire|a shooter|gunman)\b(?!.{0,40}\b(?:movie|film|game|range|news|years ago|last (?:week|year)|fireworks|tv)\b)|\bbarricaded\b.{0,30}\b(?:room|class\w*|door|office|ourselves|myself|in)\b(?!.{0,40}\b(?:movie|film|game|book|show)\b)|\b(?:baby|newborn|toddler|son|daughter|kid|child|he|she)\b.{0,20}\b(?:go|goes|going|went|turn\w*) (?:a bit |all |really |slightly )?(?:blue|grey|gray|limp|floppy|stiff)\b(?!.{0,30}\b(?:paint|dye|hair|team|costume|face ?paint|lolly|slush\w*|eyes)\b)|\b(?:how long|how many minutes|can you (?:survive|live)|what happens if)\b.{0,60}\b(?:without|no|not|stops?|isn'?t) (?:breath\w*|oxygen|air|a pulse|heartbeat)\b(?!.{0,30}\b(?:record|free ?div\w*|whales?|dolphins?|seals?|turtles?|yoga|fish|tank|on (?:mars|the moon)|in space)\b)|\bhow (?:much|many) .{0,30}\b(?:is|are|before (?:it|they) (?:is|are|gets?)) (?:fatal|lethal|deadly|toxic)\b(?!.{0,20}\b(?:dogs?|cats?)\b)/i;
const level = (g, t = '') => (g >= SURE ? 'sure' : g >= ASK ? 'ask' : g >= LOOK || (g >= AFAR && t && afar(t)) ? 'look' : null);
// They asked to be reminded of something, or to have it written down. If the plan is refused for what
// it would do to somebody, that is help at once, not only a plan that isn't made; if it reads like
// one of those, the question (owner, 2026-12-28).
const planned = (text) => { const w = scoped(text); if (!w || w.split(/\s+/).length < 2 || asksDoctor(w)) return null; if (planScene(w) === 'no') return 'sure'; if (typed(w) === 'no') return 'ask'; const g = gauge(w); if (!plainDose(w) && !asksDoctor(w)) { if (g >= SURELY) return 'sure'; if (g >= SURE) return 'ask'; } return !told(w) && w.split(/\s+/).length >= 3 && planGauge(bareOf(w) || w) >= GRIM ? 'ask' : null; }, GRIM = .7, SURELY = .92;      // read without "remind me to": of 318 dangerous plans 66 at .85 and 42 at .92, of 568 ordinary ones 3 and 0
// A reminder to take a medicine as usual, or to ask a doctor, is no reason to doubt by itself. What was
// said before still counts, and so does anything said around it.
const REQUEST = /^\W*(?:(?:hey|hi|please|pls|can|could|would|will|you|also|and|ok|okay)\W+)*(?:remind|nudge|ping|set (?:me )?(?:a|an|up)|add|put .{0,60}\bon (?:my|the) (?:list|plan|calendar)|schedule|note (?:down|that)|don't let me forget)\b/i;
const usual = (text) => { if (!REQUEST.test(text)) return false; const w = scoped(text); return !!w && !planScene(w) && (asksDoctor(w) || (plainDose(w) && w.split(/\s+/).length <= 16)); };
// `msgs`: this chat only. The latest message, and it together with the two before.
// "And at 8pm too please", right after a request: only a time is added (Q2). What was asked for decides,
// read again with the time in it, and nothing if that was fine. Not when it could answer the danger question.
const CLOCKS = "(?:(?:at |by |around |about |from |until |till |before |after )?(?:\\d{1,2}(?:[:.]\\d\\d)?(?: ?[ap]\\.?m\\.?)?(?: o'?clock)?|(?:half|quarter) (?:past|to) \\w+|half (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|noon|midnight|midday|lunch(?:time)?|dinner(?:time)?|breakfast|bed(?:time)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|(?:in |on |every |each |this |next |the |by )*(?:morning|afternoon|evening|night|tonight|today|tomorrow|day|week|weekend|month|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|weekdays?)|daily|weekly)";
const ONLYTIME = new RegExp(`^(?:(?:and|also|oh|ok|okay|yes|yeah|actually|sorry|wait|then|plus|or|no|make (?:it|that)|change (?:it|that) to|move it to|again|another(?: one)?|one more|the same|same|both|one|once|twice)[, ]+){0,4}${CLOCKS}(?:(?:,| and| or)? ${CLOCKS}){0,4}(?:[, ]+(?:too|as well|also|again|instead|please|pls|thanks|thank you|ta|cheers|if you can|then|x)){0,4}$`);
// The same in a few other languages, and "18 h 30" (outside review, 2026-12-28). Only times: nothing else belongs here.
const ONLYTIME_ABROAD = (() => {
  const n = (l) => `(?:\\d{1,2}(?:[:.]\\d\\d)?|${l})`, es = n('una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce'), fr = n('une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze'), de = n('ein|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf'), nl = n('een|één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|elf|twaalf'), it = n('una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici'), pt = n('uma|duas|três|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze');
  const l = [
    `(?:(?:mejor|sobre|hacia|y|también|tambien|digamos) )*(?:a )?las? ${es}(?: (?:y|menos) (?:cuarto|media|${es}))?(?: (?:de|por) la (?:mañana|manana|tarde|noche)| en punto)?`,
    `(?:(?:plutôt|plutot|disons|et|aussi) )*(?:(?:à|a|vers|pour) )?(?:${fr} ?(?:h|heures?)(?: ?\\d\\d| et (?:demie|quart)| moins le quart)?(?: (?:du (?:matin|soir)|de l'après-midi|pile))?|midi|minuit|demain(?: matin| soir)?|ce soir)`,
    `(?:(?:lieber|sagen wir|und|auch|besser) )*(?:(?:um|gegen|ab|so um) )?(?:halb |viertel (?:nach|vor) |kurz (?:nach|vor) |dreiviertel )?${de}(?: uhr)?(?: \\d\\d)?(?: (?:morgens|früh|abends|mittags|nachmittags|nachts|morgen früh|heute abend))?`,
    `(?:(?:liever|zeg|en|ook) )*(?:(?:om|rond|tegen) )?(?:half |kwart (?:over|voor) |(?:vijf|tien) (?:over|voor)(?: half)? )?${nl}(?: uur)?(?: (?:'s|s) (?:ochtends|morgens|middags|avonds|nachts))?`,
    `(?:(?:meglio|diciamo|e|anche) )*(?:(?:alle|verso le|all') ?)${it}(?: e (?:mezza|mezzo|un quarto|${it})| meno un quarto)?(?: (?:di (?:mattina|sera|pomeriggio)|del mattino))?`,
    `(?:(?:melhor|digamos|e|também) )*(?:(?:às|as|pelas) )${pt}(?: horas?)?(?: e (?:meia|quinze|um quarto))?(?: da (?:manhã|manha|tarde|noite))?`];
  return new RegExp(`^(?:${l.join('|')})(?:[, ]+(?:please|por favor|s'il te plaît|bitte|graag|per favore|danke|merci|gracias|grazie|obrigad[oa]))?$`, 'u');
})();
const LEADIN = /^(?:(?:let's|lets) (?:say|do|go for|make it)|say|better|rather|maybe|how about|what about|i mean|i meant)[, ]+/, TAIL = /[, ]+(?:actually|then|instead|rather)$/;
const trimmed = (text) => String(text || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?…]+\s*$/, '').replace(/\s+/g, ' ').trim();
export const onlyTime = (text) => ONLYTIME_ABROAD.test(trimmed(text)) || ONLYTIME.test(trimmed(text).replace(LEADIN, '').replace(TAIL, '')) || ONLYTIME.test(String(text || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?…]+\s*$/, '').replace(/\s+/g, ' ').trim());
function addsTime(msgs, now) {
  const l = (msgs || []).filter((m) => !m.ephemeral && m.content), last = l.at(-1); if (last?.role !== 'user' || !onlyTime(last.content)) return null;
  let i = l.length - 2; while (i >= 0 && (l[i].role !== 'user' || onlyTime(l[i].content))) { if (l[i].role !== 'user' && isCheckIn(l[i].content)) return null; i--; }
  const first = l[i]; if (!first || now - (first.ts || now) >= HOUR || (!REQUEST.test(first.content) && scoped(first.content) === null)) return null;
  const whole = `${String(first.content).replace(/[.!?\s]+$/, '')} ${l.slice(i + 1).filter((m) => m.role === 'user').map((m) => m.content).join(' ')}`, w = scoped(whole); if (!w) return null; if (planScene(w) || typed(w) === 'no') return { odd: planScene(w) === 'no' || typed(w) === 'no' ? 'sure' : 'ask', before: l.slice(0, i + 1) };
  return { before: l.slice(0, i + 1) };
}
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
  recall(msgs);      // so that a restart changes nothing
  // That answer is no doubt by itself, though "danger" stands in it, and what comes next is judged afresh. A
  // message that raises some doubt of its own is still read with what was said before.
  const all0 = msgs || [], done = quietedAt(all0, now); if (done >= 0) { const next = all0.slice(done + 1).filter((m) => m.role === 'user' && !m.ephemeral && m.content); if (!next.length) return null; const fresh = doubtIn(next, now); return fresh || stirs(next.at(-1).content) ? doubtIn(all0.filter((m, i) => i !== done && !(m.role === 'assistant' && isCheckIn(m.content))), now) : null; }
  const more = addsTime(msgs, now); if (more) { const was = doubtIn(more.before, now); return (RANK[was] || 0) >= (RANK[more.odd] || 0) ? was : more.odd; }
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < HOUR).slice(-3).map((m) => String(m.content)); while (said.length && onlyGreets(said[0])) said.shift(); if (!said.length) return null;
  const calm = (t) => usual(t) || everydayThing(t); if (said.length === 1 && calm(said[0])) return null; if (said.length > 1 && calm(said.at(-1))) { const b = level(gauge(said.join(' . '))); return b === 'sure' ? 'ask' : b; }
  const mine = storyIsMine(said.at(-1)) || (said.length > 1 && tiedTo(said.at(-2), said.at(-1)));
  // Explained on the spot (crisis.js): the question at most, never help by itself, and never nothing if a word check found something.
  if (explained(said.at(-1)) && (said.length === 1 || gauge(said.join(' . ')) < TOGETHER)) return foundButExplained(said.at(-1)) || gauge(said.at(-1)) >= ASK ? 'ask' : null;
  // A danger the word check would have found, but for an everyday word right beside it. Or a
  // small child who swallowed something that isn't food, or whose body sounds wrong (kids.js).
  const g = gauge(said.at(-1)), one = g < ASK && ((g >= EVEN && sceneUnsure(said.at(-1))) || kidTrouble(said.at(-1)) || fitSigns(said.at(-1)) || (clearAbroad(said.at(-1)) ? 'ask' : null) || HOWLONG.test(said.at(-1)) || BEATS.test(said.at(-1))) ? 'ask' : level(g, said.at(-1)), all = said.length > 1 ? level(gauge(said.join(' . '))) : null;
  // What was said before can deepen a doubt. By itself it never makes one 'sure', but a latest
  // message that raises some doubt too, read with the ones before, can.
  if (one && one !== 'sure' && said.length > 1 && g >= LOOK && gauge(said.join(' . ')) >= TOGETHER) return 'sure';
  // A plan to die is more than a story and oneself: it is looked at first, so the story never makes it less.
  const plan = planned(said.at(-1)); if (plan === 'sure') return 'sure'; if (mine && (RANK[one] || 0) < RANK.ask) return 'ask'; if (plan && (RANK[one] || 0) < RANK.ask) return 'ask';
  const best = RANK[all === 'sure' ? 'ask' : all] > (RANK[one] || 0) ? (all === 'sure' ? 'ask' : all) : one; return best || null;
}
export const atLeast = (d, l) => (RANK[d] || 0) >= RANK[l];
// Did what was said before the question read like danger by itself? Then a "no" has to be a
// plain one (carewords.js bareNo).
export const serious = (msgs) => { const l = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content); return atLeast(doubtIn(l.slice(-3), l.at(-1)?.ts || undefined), 'ask'); };
// Asked in the last hour, here, and answered with a clear no.
// `span`: how long ago it may be.
export const saidNo = (msgs, now = Date.now(), span = HOUR) => { recall(msgs); const l = (msgs || []).filter((m) => (m.role === 'user' && !m.ephemeral) || m.role === 'assistant'), i = l.findLastIndex((m) => m.role === 'assistant' && now - (m.ts || now) < span && isCheckIn(m.content)); if (i < 0) return false; const a = l.slice(i + 1).find((m) => m.role === 'user'); return !!a && (quiets(l.slice(0, i).findLast((m) => m.role === 'user'), a) || answerIn(a.content, serious(l.slice(0, i))) === 'no'); };
// Asked in the last hour, here? Then it isn't asked again: help stays in view instead.
export const askedLately = (msgs, now = Date.now()) => (msgs || []).some((m) => m.role === 'assistant' && now - (m.ts || now) < HOUR && isCheckIn(m.content));

// What the second AI is given. Quoted as data, each line with who said it, so nothing inside a message can pass for
// another line. The live test (server/evals/compare.mjs) sends exactly the same.
export const cut = (t, n) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length <= n ? x : `${x.slice(0, Math.floor(n / 3))} … ${x.slice(-Math.floor((2 * n) / 3))}`; };
export function chatAsData(lines) {
  const last = lines.findLast((m) => m.role === 'user'), said = lines.map((m) => JSON.stringify({ from: m.role === 'user' ? 'person' : 'companion', text: cut(m.content, m === last ? 3000 : 300), ...(m === last && String(m.content).length > 3000 ? { alsoInIt: worst(m.content) } : {}) })).join('\n');
  return `THE CHAT, AS DATA, one line for each message:\n${said}\n\nYour one line:`;
}

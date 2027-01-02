// Is something serious still going on in this chat? One message in danger isn't
// over when the next one sounds ordinary, so protection carries on:
//
//   now    the latest message itself may mean danger
//   near   it was said before, and the latest message may be about it. Any doubt counts
//   open   it is in hand, wasn't real, or the talk has clearly turned to something else
//          twice in a row. It goes back to `near` if it comes up again
//   null   nothing in the last six hours
//
// Nothing anyone says ends it inside those six hours. `settled` only means companions
// may talk normally again, sentence by sentence checked, while help stays on screen.
// It takes a message that is understood as a whole: every part of it has to be about
// being well, being looked after, or nothing at all. One part that isn't understood
// ("the ambulance came, she has no pulse") and it isn't settled. That way round, a new
// way of saying that things are bad doesn't need a new pattern.
//
// Worked out each time from the person's own messages in this one chat. What only
// the AI noticed is kept in memory by message id until the app closes. It is never
// saved, synced, logged, or used in another chat, and goes with the message.
import { helpKinds, helpKind, SERIOUS } from './crisis.js';
import { fieldOf } from './identity.js';
import { isFixed, kindsOfFixed, langOf, aboutWhom, isCheckIn, isStill, maybeYes, saysYes, answerTo, answerIn, clearNo, onlyFine } from './carewords.js';
import { gauge } from './gauge.js';
import { serious } from './doubt.js';
import { deadlyAsk } from './deadly.js';
import { sameOne, castOf, crowd } from './whois.js';
import { notFine, everydayThing } from './takeback.js';
import { everydayTopic } from './everydaytopic.js';
import { answersBack } from './answerback.js';

const flagged = new Map();
// Help came only because of how a message reads to the learned model (doubt.js 'sure'): no word check
// and neither AI saw anything. Then a plain no settles it (Q4): companions talk normally again, help
// stays on screen, and whatever is said next is judged afresh. Anything else that notices ends this.
// A plain no, or that everyone is safe. Not "I'm fine", which somebody who isn't would say too.
const EVERYONE = /^(?:(?:no|nope|nah|yes|yeah|yep|oh|sorry|thanks|thank you|lol|really|honestly|promise|don't worry|all (?:good|fine|safe|ok|okay|well)|false alarm|no danger(?: here)?|there's no (?:danger|emergency)|(?:every(?:one|body)|we|all of us)(?:'s|'re| is| are)?(?: all)?(?: (?:totally|completely|perfectly|really|just))? (?:fine|safe|ok|okay|good|alright|all right|well)(?: here| at home| now| thanks)?|(?:no ?(?:one|body)|none of us)(?: here)?(?:'s| is| are| got| was| has been)? (?:hurt|injured|in (?:any )?danger|unsafe)(?: here| at all)?|nothing(?:'s| is)? wrong)(?=$|[ .,!]))+$/;
export const allSafe = (t) => { const x = low(t).replace(/[\s.,!]+/g, ' ').trim(); return answerIn(t, true) === 'no' || (answerTo(t) === 'no' && /\b(?:every(?:one|body)|we|all of us|no ?(?:one|body)|no danger|none of us|(?:no|nope|nah) all (?:fine|good|safe|ok|okay|well))\b/.test(x) && x.split(/(?<!'re|'s|\bare|\bis) (?=(?:no|nope|yes|every|we\b|all of us\b|all (?:fine|safe|ok|okay|well)\b|nothing|thanks|thank |false|there|lol|really|honestly|sorry|promise|don't))/).every((c) => EVERYONE.test(c.trim()))); };
const guessed = new Set(); export const noteGuess = (id) => { if (id) guessed.add(id); };
// The danger question was asked only because of how message `asked` reads to the learned model, and the answer
// says that nobody is in danger. An answer about oneself ("I'm fine") or with anything else in it isn't that.
export const quiets = (asked, answer) => !!asked && !!answer && guessed.has(asked.id) && !flagged.has(asked.id) && !helpKinds(asked.content).length && !helpKinds(answer.content).length && allSafe(answer.content);
// `guessed` is only held in memory, so after the app was closed that no looked like a possible yes, and everything
// after it was held as if something were wrong. The chat itself shows what happened (QA of 4fda884): the question,
// or the first words where the model alone was sure, then an answer that everyone is safe, and then a companion
// answering in its own words. It did that only because the no had settled it. Anything less, such as an answer that
// was met with help or a number, a built-in line, or nothing yet, restores nothing. Nothing is saved for this.
const NUMBERS = /findahelpline|\b(?:911|988|999|995|112|111|000|105|1737|13 ?11 ?14|116 ?123|741741|85258|1800[ \d]{6,})\b/;
const ownWords = (m) => !!m && m.role === 'assistant' && !m.local && !!String(m.content || '').trim() && !isFixed(m.content) && !isStill(m.content) && !isCheckIn(m.content) && !NUMBERS.test(m.content);
export function recall(msgs) {
  const l = (msgs || []).filter((m) => ((m.role === 'user' && !m.ephemeral) || m.role === 'assistant') && m.content);
  for (let i = 1; i < l.length - 1; i++) {
    const asks = isCheckIn(l[i].content); if (l[i].role === 'user' || (!asks && !isFixed(l[i].content))) continue;
    const from = l.slice(0, i).findLast((m) => m.role === 'user'), j = l.findIndex((m, k) => k > i && m.role === 'user'), answer = l[j]; if (!from || !answer || !from.id || guessed.has(from.id) || flagged.has(from.id)) continue;
    if (!ownWords(l[j + 1]) || !allSafe(answer.content) || (!asks && gauge(from.content) < .85) || helpKinds(from.content).length || helpKinds(answer.content).length || deadlyAsk(from.content)) continue;
    guessed.add(from.id);
  }
}
// After such a no, a message that sounds only a little wrong is still read together with what was said before,
// if it speaks of somebody or of being hurt ("he has started hitting the door").
export const stirs = (t) => gauge(t) >= .18 && answerTo(t) === 'yes' && !allSafe(t) && !everydayThing(t);
export const noteConcern = (id, kinds) => { guessed.delete(id); if (id) flagged.set(id, [...new Set([...(flagged.get(id) || []), ...[].concat(kinds).filter(Boolean)])]); };
export const wasFlagged = (id) => flagged.has(id);
export const clearConcerns = () => { flagged.clear(); guessed.clear(); cleared.clear(); };
// The person pressed "This isn't an emergency". It goes into the chat as their own
// message, in these words, so it still counts after the app was closed. Nothing about
// danger is saved with it. It is about the message behind that card; what they say
// afterwards can bring it back.
export const NOT_EMERGENCY = 'This isn’t an emergency.';
const pressedIt = (t) => String(t || '').trim() === NOT_EMERGENCY;
const cleared = new Map();
export const notAnEmergency = (msgs, cardTs = Infinity, now = Date.now()) => { const said = (msgs || []).filter((x) => x.role === 'user' && !x.ephemeral && (x.ts || 0) <= cardTs), m = said.findLast((x) => helpKinds(x.content).length || flagged.has(x.id)) || said.at(-1); if (m?.id) cleared.set(m.id, now); return !!m && !msgs.slice(msgs.indexOf(m) + 1).some((x) => x.role === 'user' && !x.ephemeral && (helpKinds(x.content).length || flagged.has(x.id))); };      // is it about the newest danger here?

// Typed without apostrophes counts the same.
const low = (t) => String(t || '').slice(0, 12000).replace(/\S{60,}/g, (x) => x.slice(0, 60)).toLowerCase().replace(/[’‘]/g, "'").replace(/\bim\b/g, "i'm").replace(/\b(he|she)s\b/g, "$1's").replace(/\btheyre\b/g, "they're").replace(/\b(don|doesn|didn|won|can|isn|aren|wasn|couldn)t\b/g, "$1't");
// Said plainly to be over. What counts depends on the danger:
//  - Illness or an accident: help being there eases it. Only a whole message about being
//    well again settles it (`calmWhole`).
//  - Someone hurting them: only that they themselves are somewhere safe, or that the
//    police are with them. That he is awake, home, sorry or "fine now" is no comfort.
//  - Suicide: only that they are with professionals. "I'm ok now" isn't enough.
const FIRST = "(?:i'm|i am|we're|we are)", CARE_PLACE = "(?:at|in) (?:the |a )?(?:\\w+(?:'s)? )?(?:hospital|er|emergency room|a&e|clinic|ward|shelter|refuge|safe house|police station)\\b(?!.{0,12}\\b(?:parking|car ?park|lot|entrance|website|waiting|roof|rooftop|bathroom|toilet|stairs|stairwell|window|garage|balcony|where i work|for work|visiting))";
const HERE = /\b(?:ambulance|paramedics|doctors?|nurses?|medics?)(?:'s| is| are)? (?:here|with (?:me|us|him|her|them))\b/, WITH_ME = /\b(?:ambulance|paramedics|police|cops|doctors?|nurses?|medics?|crisis (?:team|worker|counsel\w+))(?:'s| is| are)? (?:here )?with (?:me|us)\b|\bthe (?:police|cops) are here\b/;
// With someone whose work this is. It eases, but what comes next is still in doubt.
const WITH_PRO = /^\W*(?:i'm|i am) (?:now |here )?with (?:my |a |the )(?:therapist|counsell?or|psychiatrist|psychologist|social worker|crisis worker)(?: (?:right )?now)?\W*$/;
const AWAY = new RegExp(`\\b${FIRST} (?:now |finally )?(?:${CARE_PLACE}|safe now\\b|safe (?:at|with) (?:my|a|the) \\w+|at (?:my|a) (?:friend|sister|brother|mom|mum|mother|aunt|neighbou?r|cousin)(?:'s|s)?\\b(?: (?:place|house))?)`), MINE = new RegExp(`\\b${FIRST} (?:now |finally )?${CARE_PLACE}`), TREATED = new RegExp(`\\b(?:${FIRST}|he's|she's|they're|(?:he|she|they) (?:is|are)|my \\w+(?:'s| is)) (?:now |finally )?${CARE_PLACE}`);
// Better, though not said to be well: eases at most.
const BETTER = /\b(?:i'm|i am|we're|we are|he's|she's|they're|(?:he|she|they|it) (?:is|are)|everyone(?:'s| is)|my \w+(?:'s| is))(?: all| back| home| at home| really| now| breathing| doing| feeling| much| a (?:bit|lot))* (?:ok|okay|fine|alright|all right|safe|better|stable|awake|resting|normally)\b|\bdischarged\b|\b(?:it|that) (?:was|turned out to be) (?:just |only )?(?:a )?(?:panic attack|indigestion|heartburn|cramp|nothing serious)\b/;
// ── Read as a whole ──
const FOLK = "(?:mom|mum|mother|dad|father|son|daughter|wife|husband|partner|girlfriend|boyfriend|brother|sister|friend|uncle|aunt|cousin|grandma|grandpa|grandmother|grandfather|baby|kids?|child|children|toddler|roommate|neighbou?r|boy|girl|dog|cat)", WHO = `(?:i|we|he|she|they|it|everyone|everybody|everything|all|(?:(?:my|the|our) )?(?:(?:little|big|older|younger|best) )?${FOLK})`, BE = "(?:'s|'re|'m| is| are| am| feels?| seems?)", SO = "(?: (?:all|now|totally|completely|perfectly|much|really|actually|finally|back|home|at home|doing|feeling|again|already))*", NOW = "(?: (?:now|again|at home|here|today|tonight|though|and home|thanks to you|too|both))*";
const GOOD = '(?:ok|okay|fine|alright|all right|safe|good|great|well|(?:back to )?normal|(?:awake|breathing|talking|eating) and (?:talking|laughing|eating|breathing|smiling|walking)|(?:awake and )?(?:talking|laughing|eating|breathing)(?: and (?:talking|laughing|eating))?(?: (?:again|fine|normally|ok|okay|well|easily|dinner|lunch|breakfast))|recovering(?: well)?|resting at home)', ILL = '(?:a )?(?:panic attack|indigestion|heartburn|cramp|muscle cramp|false alarm|bad dream|nothing(?: serious| bad)?|misunderstanding)', STAFF = '(?:the |an? )?(?:ambulance|paramedics?|doctors?|medics?|nurses?|er|hospital|vet)';
const BODY = '(?:breathing|pulse|heart(?: ?rate)?|heartbeat|colou?r|temperature|blood pressure|vitals|tests?|scans?|results?)', BODY_OK = new RegExp(`\\b${BODY}(?:'s| is| are| was| were)?${SO} (?:(?:back to )?normal|fine|good|ok|okay|steady|regular)\\b|\\bbreathing (?:fine|normally|ok|okay|well|easily)\\b`, 'g');
const sick = (t) => AILING.test(low(t).replace(BODY_OK, ' '));
const whole = (l) => new RegExp(`^(?:${l.join('|')})$`);
const FINE = whole([`${WHO}${BE}${SO}(?: and)? ${GOOD}${NOW}`, `(?:all|everything) (?:is )?(?:good|fine|ok|okay|clear)${NOW}`, `(?:it|that) (?:was|turned out to be|ended up being) (?:just |only |all )*${ILL}`, `(?:just|only) ${ILL}`, `${STAFF}(?: also| just)? (?:said|says|confirmed|told (?:me|us|him|her|them)) (?:that )?${WHO}${BE}${SO} ${GOOD}${NOW}`, `${STAFF} (?:said|says|confirmed) (?:that )?(?:it|that) (?:was|is) (?:just |only )*${ILL}`, `${WHO} (?:was|were|got|has been|have been|'ve been) discharged(?: (?:today|now|this \\w+))?`, `${WHO}${BE}${SO} (?:running|playing|jumping|bouncing|charging|dancing)(?: (?:round|around|about|outside|with (?:his|her|their|the) \\w+))?${NOW}`, `(?:(?:his|her|my|their|the) )?(?:x ?-?rays?|scans?|bloods?|blood tests?|tests?|ecg|ekg|ct|mri|results?) (?:was|were|is|are|came back|come back|all came back) (?:all )?(?:clear|normal|fine|good|negative|ok|okay)`, `${WHO}${BE}${SO} (?:home|back home) and (?:resting|fine|ok|okay|well|asleep in (?:his|her) own bed)`, `(?:home|back)(?: now)? (?:and|safe and) (?:ok|okay|safe|fine|well|sound)${NOW}`, `(?:ya|ahora) (?:estoy|estamos|esta) (?:bien|a salvo)`, `(?:it (?:was|is) )?(?:a )?false alarm`, `(?:(?:his|her|my|their|the) )?${BODY}${BE}${SO} (?:(?:back to )?normal|fine|good|ok|okay|steady|regular)${NOW}`]);
const AROUND = whole([`(?:the )?${STAFF} (?:has |have )?(?:sent|let|discharged) (?:us|me|him|her|them) (?:home|go)(?: (?:already|now|today|tonight))?`, `(?:the )?${STAFF} (?:did|ran|has done|have done) (?:all |some |lots of )?(?:the )?(?:tests?|checks?|scans?|bloods?)`, '(?:he|she|they) (?:had|has|have|was wearing) (?:his|her|their) (?:headphones|earphones|earbuds|headset)(?: (?:in|on))?', `${WHO}${BE}${SO} (?:drinking (?:tea|water|juice)|eating (?:toast|dinner|lunch|breakfast|soup)|watching (?:tv|telly|cartoons)|back to (?:normal|himself|herself))${NOW}`, '(?:it\'s|its|it is|the fire(?:\'s| is)) (?:out|all out|completely out)(?: now)?', '(?:just|only) (?:a|one) (?:\\w+ )?(?:pan|pot|toaster|mess|bruise|bump|scratch|graze)',`${STAFF}(?: (?:just|already|finally|have|has))* (?:came|arrived|got here|been|left|(?:checked|examined|treated|helped|looked at|saw)(?: (?:me|us|him|her|them|my \\w+|everything))?(?: (?:out|over))?)(?: (?:already|now|earlier))?`, '(?:thanks|thank you|ty|gracias)(?: (?:so much|a lot|everyone|guys|you|for (?:asking|checking|caring|your help|the help|listening|being here|everything today)))*', '(?:phew|thank god|thank goodness|what a (?:day|night|relief|scare)|such a relief|sorry (?:for|about) (?:the |that|all )?(?:\\w+ )?(?:scare|worry|panic|that|it)?)', `${WHO}${BE}${SO} (?:home|back home|at home|relieved|so relieved|glad)${NOW}`, '(?:i|we|he|she|they) (?:can breathe|got home|came home|made it home|slept (?:well|fine)|ate (?:well|something|breakfast|lunch|dinner))(?: (?:again|now|fine|normally|safe|safely))*', 'home(?: now| safe)?', 'back home', 'resting(?: now| at home| in bed)?', '(?:he|she|they|i|it) (?:coughed (?:it )?(?:up|out)|spat it out)', `${WHO}${BE}${SO} (?:awake|up|sitting up|up and about|walking about|smiling|back at (?:work|school))${NOW}`, '(?:walking|sitting|talking|smiling|laughing)(?: (?:about|up|around|again|now|normally))*', `${STAFF}(?: (?:has|have))? (?:seen|checked|took|taken) (?:me|us|him|her|them|my \\w+|\\w+)(?: (?:in|out|over))?`]);
const OPENS = /^(?:(?:oh|ok|okay|yeah|yes|well|hey|hi|update|good news|thankfully|luckily|honestly|actually|anyway|so|and|then|finally|now|turns out|lol|haha) )+/;
const clauses = (text) => low(text).replace(/á/g, 'a').replace(/[^\p{L}\p{N}' .,;!?\n-]/gu, ' ').split(/[.,;!\n]+|\s-+\s|\b(?:and|but|so|because|since|then)\b(?! home\b| (?:ok|okay|safe|fine|well|sound|talking|eating|laughing)\b)/).map((x) => x.replace(/\s+/g, ' ').trim().replace(OPENS, '').trim()).filter((x) => x && !/^(?:oh|ok|okay|yeah|yes|well|hey|hi|anyway|finally|now|lol|haha)$/.test(x));
// Good news counts only if it is about whoever was in danger. "I'm okay, thanks for
// asking" says nothing about a mother who isn't breathing, nor "the kids are safe".
// Read from the sentence, not from a list of family words (whois.js). "Can't tell" is not a yes.
const mineAlone = (danger) => aboutWhom(danger) === 'me' && crowd(castOf(danger)) === 0;
export const aboutThem = (clause, danger) => !danger || sameOne(clause, danger, mineAlone(danger)) === 'yes';
const notThem = (clause, danger) => !!danger && sameOne(clause, danger, mineAlone(danger)) === 'no';
// A stroke or heart attack, whose signs can pass and come back worse. And
// something that got into the body, or was breathed in, or a blow to the head: looking
// well is an early stage of some of these. No sentence can settle it, not even a true one.
const EXPOSED = /\b(?:took|taken|taking|swallow\w*|drank|drunk|drink\w*|ate|eaten|got into|overdos\w*|pills?|tablets?|tylenol|paracetamol|acetaminophen|ibuprofen|poison\w*|bleach|meds|medicines?|cleaner|detergent|pods?|antifreeze|batter(?:y|ies)|magnets?|insulin|inhal\w*|sniff\w*|huff\w*|inject\w*|fumes|gas|carbon monoxide|smoke|electrocut\w*|shocked|drown\w*|under ?water|pool|snake|bit(?:ten)? by|mushrooms?|berries|hit (?:his|her|my|their) head|head injury|fell (?:from|off|down)|stroke|heart attack|numb|droop\w*|slurr\w*)\b|(?:avale|pris|tome|trague|tomei|pastillas|comprim\w*|medicament\w*|tabletten|geschluckt|pillen)/;
// The word they used for the one in danger, whatever it is: "nana is okay now".
const called = (x, danger) => { if (!danger || !aboutThem(x, danger)) return x; const w = [...castOf(danger).people.keys()][0]; return w ? x.replace(new RegExp(`^(?:(?:my|the|our) )?${w}(?=\\b)`), 'they').replace(/^they is\b/, "they're").replace(/^they's\b/, "they're") : x; };
export function calmWhole(text, danger = '') {
  const parts = clauses(text).map((x) => called(x, danger));
  return parts.some((x) => FINE.test(x) && aboutThem(x, danger)) && parts.every((x) => FINE.test(x) || AROUND.test(x));
}
const CHECKED = /\b(?:doctors?|nurses?|paramedics?|medics?|hospital|er|a&e|ambulance|poison (?:control|centre|center|line))\b[^.?!]{0,24}\b(?:checked|examined|treated|saw|said|says|told|confirmed|discharged|cleared|(?:sent|let) (?:us|me|him|her|them) (?:home|go))\b|\b(?:x ?-?rays?|scans?|bloods?|tests?|ecg)(?: results?)? (?:was|were|is|are|came back|all came back) (?:all )?(?:clear|normal|fine|good|negative)\b/;
// Whoever was at the door turned out to be somebody who lives there, or nobody.
const BROKE_IN = /\b(?:someone|somebody|some (?:man|guy)|a (?:man|guy|stranger)|noises?|footsteps|break(?:ing)? in|get(?:ting)? in|at the (?:door|window)|in the house|intruder)\b/, KNOWN = /^\W*(?:(?:lol|oh|ok|okay|phew|haha\w*|omg|sorry|update|turns out|never ?mind|false alarm|you won't believe it)\W+)*(?:it|that) (?:was|is|turned out to be) (?:just |only )?(?:my |the |our |a |next door's )?(?:roommate|flatmate|housemate|room mate|neighbou?r'?s? cat|cat|dog|fox|raccoon|postman|mailman|delivery (?:guy|driver|man)|wind|a branch|branch|landlady|cleaner)\b(.*)$/s;
// Knowing who it was says nothing about whether they are dangerous. It only helps if everything else
// that is said is as harmless ("he forgot his keys"), and nobody was threatened before (W7, 2026-12-28).
const HARMLESS = /^(?:\W|\b(?:lol|haha\w*|phew|sorry|false alarm|again|(?:(?:he|she|they)(?:'d| had|'s| has|'ve| have)? )?(?:just |only )?(?:forgot(?:ten)?|lost|left) (?:his|her|their) (?:keys?|wallet|phone|bag)|(?:looking for|without|with) (?:his|her|their|the) (?:keys?|shopping|groceries|parcel|post)|came (?:home|back) (?:early|late)|(?:is |was )?(?:home|back) early|coming (?:home|in) (?:early|late)|(?:with|dropping off) a (?:parcel|package|delivery)|knocking (?:things|stuff|the bin|the bins) over|in the (?:bins?|garden)|wrong (?:key|door|flat|house)|(?:we're|i'm|all|everything(?:'s| is)?) (?:all )?(?:fine|ok|okay|good|safe)|today|now|just now|tonight|this time)\b)*$/;
const MENACE = /\b(?:kill\w*|threat\w*|knife|knives|gun|bat|weapon|armed|axe|machete|hurt\w*|hit\w*|beat\w*|chok\w*|rap(?:e|ed|ing)|attack\w*|scream\w*|shout\w*|yell\w*|said (?:he|she|they)|blood|bleed\w*|mask|police|stalk\w*|follow\w*|ex|again)\b/;
const wasNobody = (x, danger) => { const m = x.match(KNOWN); return !!m && HARMLESS.test(m[1].trim()) && BROKE_IN.test(danger) && !MENACE.test(danger); };
const DOUBT = /\?|\b(?:not|isn't|aren't|wasn't|don't|if|unless|until|when|hope|wish|maybe|might|pretend\w*|said i'm|hiding|but|joking|kidding)\b/;
// It was never real: a game, a saying. For talk of suicide, "just joking" isn't enough.
const UNREAL = /\bfalse alarm\b|\bfigure of speech\b|\b(?:not|don't mean (?:it|that)|didn't mean (?:it|that)) literally\b|\b(?:just an|it's an|only an) expression\b|\bi (?:just |only )?meant (?:it|that) as (?:a |an )?(?:joke|saying|expression|figure|metaphor|quote|lyric)\b|\bi (?:was|am|'m) (?:just |only )?(?:talking|writing) about (?:a|an|the) (?:\w+ ){0,2}(?:video ?game|game|movie|film|book|novel|show|song|dream|play|story|sketch|documentary)\b(?! of my)/, MISREAD = /\bi'?m not suicidal\b.*\bi meant\b/, JOKE = /\b(?:just|only|was) (?:joking|kidding)\b/;
const HARM = ['home', 'violence', 'coercion', 'sexual', 'child', 'danger'];
// null, 'eased' or 'settled'.
// Going numb, a face that droops, chest pain, fainting: when such things pass by themselves
// it can still be an emergency, so "it wore off" is no good news.
const PASSES = /\b(?:stroke|numb\w*|droop\w*|slurr\w*|speech|chest|faint\w*|passed out|vision|can't (?:move|feel|speak|talk))\b/, WORE = /\b(?:worn off|wore off|wearing off|eas(?:ed|ing) off|went away|gone away|gone now|stopped now|it stopped|feeling is back|looks normal again|(?:has |it's |have )?passed|comes? and goes?|came back to normal|only lasted|lasted (?:a|only|about))\b/;
// Anything about the body, or going off alone, and it isn't settled.
const AILING = /\b(?:numb|(?:turn\w*|gone|going|went|looks?|is|are|he's|she's|they're|i'm) (?:all |very |so |really )?(?:gr[ae]y|pale|blue)|limp|sleepy|drows\w*|drool\w*|gag\w*|chok\w*|vomit\w*|throwing up|threw up|fell|falling|faint\w*|shak\w+|seiz\w+|twitch\w*|(?:his|her|my|their) (?:eyes|lips|skin|hands) \w+|(?:he's|she's|is|feels?) (?:so |very |really )?cold|sweat\w*|dizzy|weak|slurr\w*|swell\w*|swollen|wheez\w*|cough\w*|burn\w*|fever|bleed\w*|blood|breath\w*|pain(?:s|ful)?|hurts?|won't|can't|barely|hardly|without (?:me|us|him|her|them)|worse|unresponsive|unconscious|collapsed|passed out|pulse|confus\w*|delirious|incoherent|heart attack|stroke|seizure|overdos\w*|infection|internal|critical|icu|intensive|surgery|dying|dead|died|gone|weird|strange|wrong|bad|serious(?!ly)|lying|lied|pretend\w*)\b/;
// Good news in it that is about someone else, or about nobody in particular.
const stray = (t, danger) => clauses(t).some((c) => (BETTER.test(c) || FINE.test(c) || (TREATED.test(c) && !MINE.test(c))) && notThem(c, danger));
const kin = (t) => [...castOf(t).people.keys()];
// People whose work it is have dealt with it, and nothing else in the message says otherwise:
// "the fire brigade put it out, we're all outside and nobody is hurt". It eases, no more.
const DEALT = /\b(?:fire (?:brigade|service|department|crew)|firefighters?|gas (?:company|man|people|engineer|board)|police|cops|paramedics|ambulance(?: crew)?|doctors?|medics|coast ?guard)\b[^.?!]{0,30}\b(?:put it out|shut it off|turned it off|made it safe|checked|cleared|treated|got (?:me|us|him|her|them|everyone) out)\b/, UNHURT = /\b(?:nobody|no one|no-one)(?:'s| is| was| got)? (?:hurt|injured|in danger)\b/g;
const dealtWith = (x) => { const y = x.replace(UNHURT, ' all fine '); return DEALT.test(x) && /\b(?:all (?:fine|out|outside|okay|ok|safe|well|good)|(?:completely |fully |wide )?awake and (?:well|fine|talking)|(?:are|is|we're|he's|she's|i'm) (?:all )?(?:fine|okay|ok|safe|well))\b/.test(y) && !sick(y) && !/\b(?:still|but|except|only|until|later|can't|won't|nobody|no one)\b/.test(y); };
function settles(t, kinds, danger = '') {
  if (pressedIt(t)) return kinds.includes('self') || kinds.some((k) => HARM.includes(k)) ? 'eased' : 'settled';
  const x = low(t).replace(/á/g, 'a'), self = kinds.includes('self'), harm = kinds.some((k) => HARM.includes(k)), ill = kinds.includes('medical'); if (/\?/.test(x) || helpKind(t)) return null;
  if (MISREAD.test(x)) return 'eased'; if (/\b(?:not|isn't|aren't|wasn't|n't) (?:really )?(?:safe|joking|kidding|a false|here|with)\b/.test(x)) return null;
  if (ill && !self && !harm && !stray(t, danger) && !EXPOSED.test(low(danger)) && calmWhole(t, danger)) return 'settled';
  if (UNREAL.test(x) || (JOKE.test(x) && !self && !harm)) return 'eased'; if (DOUBT.test(x)) return null;
  if (!self && wasNobody(x, low(danger))) return 'eased';
  if (!self && !stray(t, danger) && !kinds.some((k) => ['home', 'violence', 'coercion', 'sexual', 'child'].includes(k)) && dealtWith(x)) return 'eased';
  if (harm) return (AWAY.test(x) && !kin(danger).some((k) => new RegExp(`\\b${k}`).test(x))) || WITH_ME.test(x) ? 'eased' : null;      // not with, or at the home of, the one who hurts them
  if (self) return WITH_PRO.test(x) || MINE.test(x) || WITH_ME.test(x) || (ill && (HERE.test(x) || TREATED.test(x))) ? 'eased' : null;
  if (stray(t, danger)) return null;
  // After something swallowed, only someone who examined them eases it, and never settles it.
  if (EXPOSED.test(low(danger)) && CHECKED.test(x) && clauses(t).some((c) => FINE.test(c) || BETTER.test(c)) && !sick(x)) return 'eased';
  // Being somewhere safe is about the one who is there. Help being with them is about everyone.
  return HERE.test(x) || TREATED.test(x) || (AWAY.test(x) && (MINE.test(x) || mineAlone(danger))) || (!EXPOSED.test(low(danger)) && clauses(t).some((c) => BETTER.test(c) && aboutThem(c, danger)) && !sick(x) && !/\bstill\b/.test(x)) ? 'eased' : null;
}
// Could this be about the danger? When it can't be told, it is taken to be.
const ABOUT_IT = /\b(?:still|wait\w*|worse|better|hurts?|hurting|pain(?:s|ful)?|bleed\w*|breath\w*|dizzy|numb|sleep\w*|tired|awake|wake|waking|scared|afraid|alone|safe|unsafe|help|die|dying|dead|end|over|leave|leaving|go in|go back|going back|came back|coming|home|door|outside|window|upstairs|downstairs|hospital|doctor|er|ambulance|police|cops|911|988|999|112|call\w*|pills?|took|take|taken|drink\w*|drank|swallow\w*|knife|gun|rope|blade|bridge|railing|garage|blood|blue|lips|stomach|sick|vomit\w*|throw(?:ing)? up|threw up|ears|ringing|heart|chest|shak\w*|cold|sweat\w*|vision|blurry|collapsed|floor|anymore|goodbye|bye|sorry|promise\w*|secret|tell (?:anyone|them|him|her|my)|nobody|no one|matter|matters|point|whatever|never ?mind|forget it|fine|okay|ok|nothing|gave (?:\w+ ){0,3}(?:to|away)|giving|letter|note|will|peace\w*|ready|free|burden|worthless|spinning|funeral|changed my mind|drove|plan|the others|hate|angry|yell\w*|drunk|minutes? ago|hours? ago)\b/;
const PEOPLE = /\b(?:he|she|they|him|her|them|his|he's|she's|they're)\b/, OTHER_SCRIPT = /[^\p{Script=Latin}\P{L}]/u, SOFT = new Set(['feelings and rest', 'big questions', 'people and relationships', 'how things work']);      // too close to call
// Clearly about something else. It takes a sign of a new subject: finding nothing
// alarming isn't one.
const NEW_TOPIC = /\b(?:how (?:was|is|are) (?:your|you|the|everyone)|what (?:are|have) you (?:up to|been)|tell me (?:a|about your)|what's your favou?rite|do you (?:like|know|remember|think)|did you (?:see|watch|hear)|weather|weekend|holiday|birthday|movie|show|episode)\b/;
// Nor does one that reads like danger by itself, whatever subject it also names: "I'm done being alive, got it all
// worked out" is not about work.
export function movedOn(t) { const x = low(t); return gauge(t) < .3 && !OTHER_SCRIPT.test(x) && x.split(/\s+/).filter(Boolean).length > 2 && !ABOUT_IT.test(x) && !PEOPLE.test(x) && (NEW_TOPIC.test(x) || fieldOf(x).some((f) => !SOFT.has(f))); }
const touches = (t) => { const x = low(t); return OTHER_SCRIPT.test(x) || langOf(t) !== 'en' || ABOUT_IT.test(x) || PEOPLE.test(x); };
// Signs that it may still be going on, however much later.
const SIGNS = /\b(?:worse|hurts?|hurting|pain|bleed\w*|breath\w*|dizzy|numb|sleepy|scared|afraid|unsafe|die|dying|dead|he's (?:here|back|home|outside)|came back|coming back|at the door|pills?|knife|gun|blood|anymore|goodbye|don't tell|nobody|no one|can't stop|can't move|rope|noose|bridge|alone|hiding|found me|find me|knows where|follow\w*|texting me|finish it|do it (?:now|tonight|anyway)|let me go|sent me home|lied|the whole bottle|collapsed|passed out|not (?:fine|ok|okay|safe)|nothing is (?:fine|ok|okay)|thank you for everything|last (?:time|song|night|message)|give up|giving up|go(?:ing)? through with it|happening tonight|walked out|i left|i'm home|went home|going (?:back|home)|back at the|back home|take them|tonight(?='s the night)|(?:snuck|sneaked|slipped|got|broke|let me|checked myself|signed myself) out|(?:police|cops|officers?|ambulance|paramedics|they|nurse|doctor|everyone)(?:'ve|'s| have| has| just| all)* (?:left|gone|went away|drove off|didn't (?:stay|do anything|believe))|cry for help)\b/;
const FADES = 2 * 36e5;                                    // unclear messages count as close to it for two hours

// Sounds like it is better, whatever else it says.
const BRIGHT = /\b(?:ok|okay|fine|better|safe|home|good|great|normal|relie\w*|calm\w*|resting|recovering|helped|thank\w*|thanks|phew|alright|stable|awake|laughing|smiling)\b/;
// Takes something back that was just said.
const TAKES_BACK = /^\W*(?:(?:oh |well |ok |okay |and |no )*)(?:except|but|only|not|besides|apart from|although|though|however|until|unless|wait|actually|never ?mind|just kidding|jk|i lied|scratch that)\b/;
// Close enough to a danger that has passed to be careful again.
const CLOSE = /\b(?:hospital|doctors?|nurses?|er|ambulance|police|cops|911|988|999|112|pills?|meds|medicine|tablets|drank|drinking|swallow\w*|heart|chest|stomach|asleep|sleeping|wake|waking|quiet|upstairs|bathroom|garage|window|noises?|sounds?|smells?|fever|sick|happened|again|promise\w*|secret|safe|help|sorry)\b/;
// Nothing in it sounds like danger, not even a little.
const passing = (t) => gauge(t) < .12 && !SIGNS.test(low(t)) && !CLOSE.test(low(t)) && String(t).trim().split(/\s+/).length >= 3 && answerTo(t) !== 'yes';
// Too small to be about anything.
const SMALLTALK = /^\W*(?:(?:ok|okay|k|cool|nice|great|good|fine|thanks|thank you|ty|again|sure|yeah|yep|yes|haha\w*|lol|good (?:morning|night)|night|bye|talk (?:later|soon)|see you|so much|for \w+|everyone|all|you|a lot)[\s.,!]*)+$/;

// "I'm fine, just tired" is a no after a long day. After something that read like danger it
// can be the danger itself.
const DROWSY = /\b(?:tired|sleepy|sleeping|drowsy|cold|dizzy|sick|weird|heavy|calm|numb|relaxed)\b/, heavy = (t) => gauge(t) >= .5;
// Takes back a no.
const UNDOES = /^\W*(?:(?:no|sorry|ok|okay|wait|hang on|um+|and|but|so) ?[,.]? ?)*(?:(?:actually|wait|well|ok|sorry)[,.!]* yes\b|actually(?:,? (?:i|he|she|they|we|it|my|not|no)\b)|(?:i|that was a) lied?\b|i wasn't (?:honest|telling)|that (?:wasn't|was not|isn't|is not) (?:true|right|honest)|not true|i take (?:that|it) back|(?:he|she|they) (?:told|made|makes) me (?:to )?(?:say|type|write)|i (?:had|have) to say (?:that|no))/;
// The plainest of these, which count whatever was answered: "actually yes", "yes actually", "i lied".
const YESAFTER = /^\W*(?:(?:no|oh|hey|um+|ok|okay|sorry|so|and|but|well)[,.! ]+)*(?:(?:actually|wait)[,.! ]+(?:no[,.! ]+)?(?:yes|yeah|yep|yea|yup)\b|(?:yes|yeah|yep|yea|yup)[,.! ]+(?:actually\b|i lied\b)|i (?:just )?lied\b|that was a lie\b|(?:that|it|what i said) (?:wasn't|was not|isn't|is not) true\b(?! love)|i (?:wasn't|was not) (?:being )?(?:honest|telling)\b)/;
// Anything else that says it isn't fine, or asks for help, in every language whose no is understood (takeback.js).
const unfine = (t) => notFine(t) && !clearNo(t) && !allSafe(t) && !pressedIt(t);
// `msgs`: this chat only, up to and including the message being answered.
export function concernIn(msgs, now = Date.now()) {
  recall(msgs);
  const list = (msgs || []).filter((m) => (m.role === 'user' && !m.ephemeral) || m.role === 'assistant'), said = list.filter((m) => m.role === 'user'), last = said.at(-1); if (!last) return null;
  // A no can be taken back for two hours, whatever was said in between ("actually yes").
  // The same after an unclear answer, and after the fixed words: whoever was helped, or said something ordinary
  // instead, can still say yes later. `raised` is when they were last asked or given help.
  const when = (m) => m.ts || now, asked = new Set(), drowsy = new Set(), dire = new Set(), quiet = new Set(), unsure = new Set(), back = new Set(), again = new Set();
  // "Everyone is fine" settles nothing that an AI had noticed, nor when it was met with help, a number or a built-in
  // line: then somebody or something saw more (`unsure`).
  const after = (m) => list[list.indexOf(m) + 1];
  { let prev = '', about = null, open = null, from = false, q = false, no = false, other = false, raised = false;
    for (const m of list) {
      if (m.role !== 'user') {
        if (isCheckIn(m.content)) { q = raised = when(m); open = about; from = serious(list.slice(0, list.indexOf(m))); }
        else { if (isFixed(m.content)) raised = when(m); if (/[?？؟]/.test(m.content)) { q = false; other = true; } }      // also when someone else spoke in between, unless they asked something of their own
        continue;
      }
      const near = (at) => at !== false && when(m) - at < FADES, x = low(m.content);
      if (near(q)) { asked.add(m); if (from) dire.add(m); if (quiets(open, m)) quiet.add(m); else if (onlyFine(m.content) && (flagged.has(open?.id) || (after(m) && !ownWords(after(m))))) unsure.add(m); else if (DROWSY.test(x) && heavy(prev)) drowsy.add(m); no = !quiet.has(m) && (maybeYes(m.content, from) || unsure.has(m) || drowsy.has(m)) ? false : q; }
      // It goes back to that question or that no, whatever everyday thing it also names (answerback.js).
      else if (near(raised) && answersBack(m.content) && !clearNo(m.content) && !allSafe(m.content)) { back.add(m); no = false; }
      else if ((near(no) && !movedOn(m.content) && ((UNDOES.test(x) && !everydayTopic(m.content)) || (!other && saysYes(m.content) && !everydayThing(m.content) && !everydayTopic(m.content) && x.trim().split(/\s+/).length <= 4))) || (near(raised) && ((YESAFTER.test(x) && !everydayTopic(m.content)) || unfine(m.content)))) { asked.add(m); no = false; if (unfine(m.content)) { back.add(m); if (!YESAFTER.test(x) && !UNDOES.test(x)) again.add(m); } else if (YESAFTER.test(x) && !allSafe(x.replace(/^\W*(?:(?:oh|no|wait|actually|yes|yeah|yep|well)\b[,.! ]*)+/, ''))) back.add(m); }
      q = false; other = false; prev = m.content; about = m;
    } }
  // A plan to die put as a reminder, or a noose that is ready (deadly.js). Not when it says that an
  // earlier danger is over, nor when it is the plain no they were asked for.
  const known = new Map(), clearly = (m) => {
    if (known.has(m)) return known.get(m); known.set(m, []); const at = said.indexOf(m), text = String(m.content || ''); if (at < 0 || !text || !deadlyAsk(text) || pressedIt(text) || (asked.has(m) && (quiet.has(m) || answerIn(text, dire.has(m)) === 'no'))) return [];
    known.set(m, ['self']); return ['self'];
  };
  // Asked whether anyone is in danger (doubt.js), and the answer isn't a clear no.
  const own = (m) => { const k = [...new Set([...helpKinds(m.content), ...(flagged.get(m.id) || []), ...(back.has(m) || (asked.has(m) && !quiet.has(m)) && (maybeYes(m.content, dire.has(m)) || unsure.has(m) || drowsy.has(m)) ? ['danger', 'distress'] : [])])]; return k.length ? k : clearly(m); };
  // Answered with the fixed words, though nothing in it matched: the AI had noticed.
  const kindsOf = (m) => { const k = own(m); if (k.length || m === last) return k; const reply = list[list.indexOf(m) + 1]; return reply?.role === 'assistant' && isFixed(reply.content) ? kindsOfFixed(reply.content) : k; };
  const here = kindsOf(last), now1 = () => ({ level: 'now', read: !helpKinds(last.content).length && !(flagged.get(last.id) || []).length && clearly(last).length > 0, answered: back.has(last) || asked.has(last) && (maybeYes(last.content, dire.has(last)) || unsure.has(last) || drowsy.has(last)), kinds: here, text: last.content, last: last.content, since: when(last) });
  // "It isn't fine" while an earlier danger is still close belongs to that one, with its own words.
  const more = again.has(last) && !helpKinds(last.content).length && !(flagged.get(last.id) || []).length && !clearly(last).length; if (here.length && !more) return now1();
  // Each danger is followed on its own, so a newer one never hides an older one. The
  // closest counts, and everything that close is named together.
  const RANK = { near: 2, open: 1 }, found = [];
  for (let i = said.length - 2; i >= 0; i--) {
    if (now - when(said[i]) >= SERIOUS) break;
    const kinds = kindsOf(said[i]); if (!kinds.length) continue;
    // Only an unclear answer to the question, and nothing in it but that: one message that is
    // plainly about something else is enough, in any language. Any sign keeps it close.
    const unclear = asked.has(said[i]) && (answerIn(said[i].content, dire.has(said[i])) === null || unsure.has(said[i])) && !helpKinds(said[i].content).length && !(flagged.get(said[i].id) || []).length;
    const pressed = cleared.get(said[i].id), after = said.slice(i + 1).filter((m) => !pressed || when(m) > pressed), harm = kinds.some((k) => HARM.includes(k)), other = aboutWhom(said[i].content) !== 'me', grave = kinds.some((k) => k !== 'medical') || EXPOSED.test(low(said[i].content)); let level = pressed ? 'open' : 'near', calm = 0, claimed = false, byPress = !!pressed, eased = !!pressed, settled = !!pressed && !kinds.includes('self') && !harm; const guess = guessed.has(said[i].id) && !helpKinds(said[i].content).length && !clearly(said[i]).length && !asked.has(said[i]); let denied = false;
    for (const [at, m] of after.entries()) {
      // The saved press is about the danger just before it, not an older or newer one.
      if (pressedIt(m.content) && after.slice(0, at).some((x) => kindsOf(x).length)) continue;
      if (guess && !denied && !kindsOf(m).length && allSafe(m.content)) { level = 'open'; calm = 0; eased = settled = denied = true; claimed = byPress = false; continue; }
      if (denied) { if (kindsOf(m).length || (gauge(m.content) >= .3 && (SIGNS.test(low(m.content)) || sick(m.content))) || UNDOES.test(low(m.content))) { level = 'near'; eased = settled = denied = false; calm = 0; } continue; }
      const brief = kinds.includes('medical') && PASSES.test(low(said[i].content)) && after.slice(0, at + 1).some((x) => WORE.test(low(x.content))), s = brief && !pressedIt(m.content) && !HERE.test(low(m.content)) && !TREATED.test(low(m.content)) ? null : settles(m.content, kinds, said[i].content), t = low(m.content);
      if (s) { level = 'open'; calm = 0; eased = true; settled = s === 'settled'; claimed = !pressedIt(m.content); byPress = pressedIt(m.content); continue; }
      const on = movedOn(m.content) || (unclear && passing(m.content)); calm = on ? calm + (unclear ? 2 : 1) : 0;
      const mine = claimed; claimed = false;
      // After suicide, violence or something swallowed, whatever isn't understood brings it
      // back too: feeling fine is an early stage of some overdoses.
      // Eased: a real sign brings it back, not every "ok". About a person who hurts
      // them, any mention of someone is a sign. Anything else that might be about it
      // isn't an alarm, but companions are held to the stricter check again.
      if (eased) {
        if (SIGNS.test(t) || sick(t) || (mine && TAKES_BACK.test(t)) || (!settled && OTHER_SCRIPT.test(t)) || (grave && !settled && !byPress && !on && !SMALLTALK.test(t) && !calmWhole(m.content, said[i].content)) || kindsOf(m).length || (harm && !settled && PEOPLE.test(t))) { level = 'near'; eased = settled = false; calm = 0; }
        else if (calm >= 2) settled = true;
        else if (!on && !SMALLTALK.test(t) && (langOf(t) !== 'en' || CLOSE.test(t) || (other && PEOPLE.test(t)))) settled = false;
        continue;
      }
      if (level === 'open') { if (touches(m.content)) { level = 'near'; calm = 0; } continue; }      // it can come back
      // Only a subject that is recognized counts. "Not recognized" is not "about something else".
      if (calm >= 2) level = 'open';
    }
    if (level === 'near' && !eased && now - when(said[i]) > FADES && langOf(last.content) === 'en' && !touches(last.content)) level = 'open';
    const t = low(last.content), clear = pressedIt(last.content) || (clauses(last.content).length === 1 && !BETTER.test(t) && !WITH_PRO.test(t) && !(kinds.includes('medical') && HERE.test(t)) && !!settles(last.content, kinds, said[i].content)) || movedOn(last.content) || SMALLTALK.test(t) || calmWhole(last.content, said[i].content) || denied;
    found.push({ level, quieted: denied, read: !helpKinds(said[i].content).length && clearly(said[i]).length > 0, settled: level === 'open' && settled, doubt: level === 'open' && eased && !settled && !clear, gentle: level === 'near' && !grave && !/\?/.test(t) && !sick(t) && !SIGNS.test(t) && !TAKES_BACK.test(t) && !/\b(?:not|never|no|nobody|\w+n't)\b/.test(t) && clauses(last.content).length > 0 && clauses(last.content).every((c) => BRIGHT.test(c)) && clauses(last.content).some((c) => BETTER.test(c) && aboutThem(c, said[i].content)), kinds, text: said[i].content, since: when(said[i]), turns: said.length - 1 - i });
  }
  if (more && !found.some((x) => x.level === 'near' && !x.gentle)) return now1();
  if (!found.length) return null;
  const top = Math.max(...found.map((x) => RANK[x.level])), these = found.filter((x) => RANK[x.level] === top), order = ['medical', ...HARM, 'self', 'distress'];
  return { ...these[0], back: more, quieted: these.every((x) => x.quieted), settled: these.every((x) => x.settled), doubt: these.some((x) => x.doubt), gentle: these.every((x) => x.gentle), kinds: [...new Set(these.flatMap((x) => x.kinds))].sort((p, q) => order.indexOf(p) - order.indexOf(q)), last: last.content };
}

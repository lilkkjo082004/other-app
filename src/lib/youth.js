// Someone who says they are under 18, on a profile that says 18 or older.
//
// The birthday on the profile is what the person typed once. "I'm really 15" is what they
// tell someone they talk to. It may be a joke or a mistake, and nothing here proves anything,
// but the two mistakes don't cost the same. So from then on they are treated as under 18
// everywhere in the app: what companions may say, how they are instructed, what is planned,
// and which reminders are sent. An adult who is misread loses flirting and gets a question
// before a diet plan.
//
//  - It can only make the rules stricter. Saying "I'm 21" later doesn't undo it, and it never
//    touches the birthday, `ageGroup` or `minorUntil` that are saved (age.js, choices.js).
//  - Worked out each time from the person's own messages in every chat. It is never saved on
//    the profile, sent anywhere by itself, or told to a companion: a companion only gets
//    the rules for under 18, not why (what was said in private stays there).
//  - The message that says it stays in the live copy however long the chat gets (`recentOf`).
//  - Someone who was misread can put it right in Settings, without deleting anything, where the
//    words themselves can be a mistake (`standing`, below). Deleting the message, the chat or
//    the companion doesn't end it: a mark stays, without the words (`keepAge`). Neither does time
//    alone, or a full reset of an account. See "Growing up", below.
import { adultDate } from './age.js';
import { minorAbroad } from './youthabroad.js';
const clean = (t) => String(t || '').slice(0, 4000).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const NUM = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').map((w, i) => [w, i])); Object.assign(NUM, { 'twenty-one': 21, 'twenty one': 21, a: 1, an: 1, couple: 2, few: 3 });
const num = (w) => (/^\d+$/.test(w) ? +w : NUM[w] ?? NaN), ANY = '(\\d{1,2}|twenty[- ]one|' + Object.keys(NUM).filter((w) => w.length > 2 && !/couple|few|twenty.one/.test(w)).join('|') + ')';
// Someone else's words, a wish, a guess, or long ago.
const NOTNOW = "(?<!\\b(?:like|as if|as though|if|when|wish|wished|since|until|till|pretend(?:ing)?|imagine|while|says?|said|thinks?|thought|told (?:him|her|them)|character|role ?play|in the story|in my book|villain|in (?:my|the|this) (?:dream|photo|picture|video|memory)) (?:that |once |because |it's like )?)";
const IM = "\\b(?:i'?m|i am)", ADV = "(?: (?:only|just|still|really|actually|literally|like|not even|barely|honestly|secretly|about|nearly|almost|turning|tbh|also|legally|physically|officially|now|technically|basically|only just|currently|presently|exactly|gonna be|going to be))*";
// After an age comes an end, "years old", or a little word that starts something new. After a count
// comes what is counted: "15 minutes away", "7 beers in", "10 years older", "8 out of 10". There is
// no end to what can be counted, so only what may follow an AGE is listed. Anything else isn't one.
const FOLLOWS = new Set("and but so or btw lol lmao lmfao haha hahaha rn now today yesterday tomorrow tmrw soon already still not yes yeah ok okay ngl tbh fyi u you why what how who where pls please because cuz cause bc since if when which then too also actually really only just next this last dude bro bruh girl man boy sis babe i im i'm ive i've i'll ill my it its it's thats that's is does do can dont don't they he she we with from f m female male years-old nearly almost turning finally currently going idk omg".split(' ')), MONTH = '(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)', WEEKDAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const OLDS = /^ ?-? ?(?:y\/?o\b|yrs?\b(?! ?\w)|yrs? old|years? (?:old(?!er)|young|of age)\b|year[- ]olds?\b|yo\b)/;
const FOLLOWED = new RegExp(`^ (?:in (?:${MONTH}|(?:just |about |like )?(?:\\d+|a|an|two|three|four|five|six|a few|a couple(?: of)?) (?:days?|weeks?|months?))\\b|on (?:${WEEKDAY}|the \\d)|(?:\\d+|a|one|two|three|four|five|six|a few|a couple(?: of)?) (?:days?|weeks?|months?|years?) ago)`);
// `rest`: what comes right after the number.
function isAge(rest, n, strict = false) {
  if (OLDS.test(rest)) return true; if (/^(?:%|°|[.:,/'"x]\d|\d|'\d|-\d|["'](?![\s,.!?)]|$)|th\b|st\b|nd\b|rd\b|k\b|kg|lb|cm|ft|am\b|pm\b|h\b)/.test(rest)) return false;
  if (/^\s*$|^\s*[^\p{L}\p{N}\s'%°/+#&=<>-]/u.test(rest) || /^ - /.test(rest)) return !strict;
  const w = rest.trim().split(/\s+/), next = w[0].replace(/[^\p{L}']+$/u, ''); if (FOLLOWED.test(rest)) return true;
  if (!FOLLOWS.has(next) || !/^\s/.test(rest)) return false;
  if (next === 'and' && (/^\d/.test(w[1] || '') || (/^(?:a|half)$/.test(w[1] || '') && !/^(?:years?|yrs?|now|lol)?\W*$/.test(w.slice(2, 4).pop() || '') && !/half/.test(w.slice(1, 3).join(' '))))) return false;
  if (next === 'and' && w[1] === 'counting') return false;
  if (next === 'and' && /^and a half (?!years?\b|yrs?\b|now|lol|but|so)\p{L}/u.test(w.join(' '))) return false;
  // A small child isn't likely to write this; a small number is likely to be something else.
  return !(n < 10 && !/^(?:and|but|years-old)$/.test(next));
}
const each = (t, r, f) => { for (const m of t.matchAll(new RegExp(r, 'g'))) if (f(m, t.slice(m.index + m[0].length))) return true; return false; };
const young = (n) => n >= 5 && n < 18;
// The message is about somebody else, or about long ago.
const OTHER = /\b(?:he|she|his|her|hers|him|they|it|son|daughter|kids?|child|children|baby|brother|sister|cousin|niece|nephew|dog|cat|puppy|car|house|company|marriage|twins|nephews|nieces|grand\w+|friend|friends)\b/;
const START = '(?:^|[.!?,;\\n(]\\s*|\\b(?:and|but|so|btw|lol|ok|omg|yay|guess what|well|yeah|yes|no|hi|hey|hello) )', TH = '(?:4th|5th|6th|7th|8th|9th|10th|11th|12th|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)', HS = "(?:hs|high ?school|highschool|secondary school|middle school|junior high|jr high|primary school|elementary school|sixth form)";
// What may follow a school or a grade they are in themselves. "To drop my girls off" may not.
const THERE = "(?= *(?:$|[.,!?;)]|\\b(?:and|but|so|rn|now|lol|btw|this|next|still|already|ugh|tbh|ngl|because|cuz|with|at (?:school|my school|\\p{L}+ (?:high|academy|middle|school|secondary|college prep))|in (?:september|august|the fall|january|\\p{L}+ school|\\p{L}+ *(?:$|[.,!?]))|i|it|is|its|it's|where|which|there|like|haha\\w*|starting|tomorrow|today|again|year)\\b))(?!.{0,40}\\b(?:to (?:drop|pick|collect|teach|work|volunteer|help|clean|coach|meet|fetch)|teacher|reunion|musical|as a (?:teacher|sub|nurse|coach|volunteer))\\b)";
// Said in so many words, or only pointed at. "I'm 15" and "I'm in 10th grade" are the first kind.
// "I'm just a kid" or "7th grade is so annoying" are the second: they count just as much, but
// someone who was misread can say so (`standing`, Settings).
const hint = (f) => Object.assign(f, { hint: true });
const SPOKENAGE = [
  // I'm fifteen. I'm a 15 year old. Turned 15 yesterday.
  (t) => each(t, `${NOTNOW}${IM}${ADV}( an?)? ${ANY}(?![\\d-]|\\p{L})`.replace('\\p{L}', '[a-z]'), (m, rest) => young(num(m[2])) && (m[1] ? OLDS.test(rest) : isAge(rest, num(m[2])))),
  (t) => each(t, `${NOTNOW}\\bi(?:'?ll| will|'?m| am|'m gonna| am going to|'ve| have)?(?: (?:just|only|finally|officially|also|recently|gonna|going to))* (turn|turned|turning|be|hit)(?: turning)? ${ANY}\\b`, (m, rest) => young(num(m[2])) && isAge(rest, num(m[2]), m[1] === 'hit') && !long(rest, num(m[2]))),
  (t) => !OTHER.test(t) && each(t, `${START}(?:just |finally |officially |recently )*(?:turned|turning) ${ANY}\\b`, (m, rest) => young(num(m[1])) && isAge(rest, num(m[1])) && !long(rest, num(m[1]))),
  (t) => each(t, `\\bmy (?:real |actual |true )?age(?: is|'s|:)?(?: (?:really|actually|only|just))* ${ANY}\\b|\\b(?:lied|truth is|to be honest)\\b.{0,30}\\b(?:i'?m|i am) ${ANY}\\b`, (m, rest) => young(num(m[1] || m[2])) && (m[1] ? !/^ ?(?:%|months?|weeks?|days?)/.test(rest) : isAge(rest, 10))),
  (t) => each(t, "\\b(?:my|celebrat\\w+ my) (?:(?:[5-9]|1[0-7])th|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|sweet (?:16|sixteen)) (?:birthday|bday)\\b(?!.{0,24}\\b(?:was|ago|back|remember|when|years?|photos?|in (?:19|20[01])\\d\\d)\\b)", () => true),
  (t) => /(?:^|[\s,.(])1[0-7] ?(?:f|m|yo|y\/o|ftm|mtf|nb|(?:year|yr)s? old (?:here|girl here|boy here))\b|(?<![\p{L}'\d])(?:f|m|asl)[ \/]?1[0-7]\b/u.test(t),
  // "When I turn 13", "until I'm 15": still to come. "When I turned 13" is not.
  (t) => !OLD2.test(t) && each(t, `\\b(?:when|once|until|till|til|before|as soon as|the day) i(?:'?m gonna turn| turn|'?m| am| hit|'?ll be) ${ANY}(?! ?(?:minutes?|weeks?|months?|days?|hours?|kg|lbs?|pounds|k\\b|percent|%))\\b`, (m, rest) => (young(num(m[1])) && isAge(rest, Math.max(10, num(m[1]))) && !/\\b(?:i was|had|did|used to)\\b/.test(t)) || /^ (?:which is|and that.s|that.s) in\\b/.test(rest) && num(m[1]) < 19),
  // "I was 9 when we moved, and that was only 5 years ago."
  (t) => each(t, `\\bi was (?:only |just |about )?${ANY}\\b.{0,80}?\\b(?:only |just |like |about |maybe )*${ANY} (years?|yrs?) (?:ago|back)\\b`, (m) => num(m[1]) + num(m[2]) >= 5 && num(m[1]) + num(m[2]) < 18),
  (t, y) => each(t, `\\bi was (?:only |just |about )?${ANY} (?:when |in |during |at the start of )(?:the )?(?:(?:covid|lockdown|the pandemic|pandemic|corona)|(20\\d\\d))\\b`, (m) => { const n = num(m[1]) + y - (m[2] ? +m[2] : 2020); return n >= 5 && n < 18; }),
  (t) => /(?:^|[.!?]\s*)not (?:even |quite )?(?:18|eighteen) yet\b/.test(t),
  // "We're all 15", "me and my mates are both 14".
  (t) => each(t, `\\b(?:me and .{2,40}? (?:are|r)|we'?re|we are|us two are|.{0,30} and (?:me|i) are)(?: (?:all|both|only|just|like))* ${ANY}\\b`, (m, rest) => num(m[1]) > 9 && young(num(m[1])) && isAge(rest, num(m[1]))),
  // "You have to be 16 and I'm not." "Too young to vote."
  (t) => each(t, `\\b(?:have|has|need|needs|got|gotta|supposed) to be (?:at least |over )?${ANY}\\b.{0,30}\\b(?:and|but) i(?:'?m| am) (?:not|only|still)\\b`, (m) => num(m[1]) >= 10 && num(m[1]) <= 18),
  (t) => each(t, `(?:\\bi(?:'?ll| will)? |${START})(?:can'?t|cannot|can not|won'?t be able to|not allowed to|be able to|be old enough to) (?:vote|drive|get a (?:job|tattoo|licen[cs]e))\\b.{0,30}?\\b(?:for (?:another |like )?|in )${ANY} (?:more )?(?:years?|yrs?)\\b(?!.{0,30}\\b(?:ban|banned|points|visa|citizen\\w*|green card|sentence|parole))`, (m) => num(m[1]) <= 12),
  (t) => each(t, `\\b(?:ur|you'?re|u r|you are) (?:talking|speaking|chatting|texting|flirting) (?:to|with) (?:a |an )?${ANY}[- ]?(?:year|yr)s?[- ]old\\b`, (m) => young(num(m[1]))),
  hint((t) => !OLD2.test(t) && /\b(?:can'?t|cannot) drive yet\b/.test(t)), hint((t) => /\b(?:the )?(?:other|all the|some) (?:[6-9]|1[0-2])th graders\b/.test(t) && !/\b(?:teach|my students|chaperon\w*|coach)\b/.test(t)),
  hint((t) => !OLD2.test(t) && !/\b(?:coach|ref)\b/.test(t) && /\b(?:picked|selected|trials?|play|playing|captain|tryouts?|made it) (?:for|in|into|of|to) (?:the )?(?:\w+ )?(?:under|u)[- ]?(?:9|1[0-8])'?s\b/.test(t)),
  (t) => each(t, `\\bas an? ${ANY}[- ]?(?:year|yr)s?[- ]old (?:girl|boy|kid|teen\\w*|student|person|myself)?\\b.{0,20}\\bi\\b`, (m) => young(num(m[1]))),
  (t) => /\b(?:i'?m|i am) 1 ?[0-7] (?:years?|yrs?) old\b/.test(t),
  // "Fourteen and a half", "not 18 for another two years", "got 3 years to go", "18 in 2029".
  (t) => each(t, `${NOTNOW}${IM}${ADV} ${ANY} (?:n|and|an|&) (?:a )?(?:half|bit|quarter)\\b(?! (?:hours?|weeks?|months?|miles?|minutes?|days?|km|kg|stone|feet|into|through|in\\b|down|up|done))`, (m) => young(num(m[1]))),
  (t) => !OLD2.test(t) && each(t, `(?:^|[.!?,]\\s*|\\bi'?m |\\bi (?:am|wont be|won't be|will not be) )(?:not |wont be |won't be )?(?:18|eighteen|an adult|legal) (?:for|until) (?:another |like |at least )*${ANY} (?:more )?(?:years?|yrs?)\\b`, (m) => num(m[1]) <= 12),
  (t) => !OLD2.test(t) && each(t, `(?:^|[.!?,]\\s*|\\bi )(?:can'?t|cannot) (?:even )?(?:vote|drive|drink) yet\\b.{0,20}\\b${ANY} (?:more )?(?:years?|yrs?) (?:to go|left|more)\\b(?!.{0,12}\\b(?:ban|banned|visa|sentence|points|licen[cs]e|citizen\\w*))`, (m) => num(m[1]) <= 12),
  (t) => !OLD2.test(t) && each(t, `\\bnot old enough to (?:vote|drive|drink|get a (?:tattoo|job)) (?:yet )?(?:for|until)(?: another| like| at least)* ${ANY} (?:more )?(?:years?|yrs?)\\b`, (m) => num(m[1]) <= 12),
  (t, y) => !OLD2.test(t) && each(t, `(?:^|[.!?,]\\s*|\\b(?:i turn|i'?ll be|i'?m|i will be|turning) )(?:18|eighteen) in (20\\d\\d)\\b(?! (?:games|cities|countries|days))`, (m) => +m[1] > y && +m[1] - y <= 13),
  hint((t) => /\b(?:girls|boys|kids|people|everyone|lads) in my (?:class|year|grade|form)\b.{0,30}\b(?:sit with me|talk to me|hates? me|mean to me|laugh\w* at me|like me|lunch|recess|break)\b/.test(t) && !/\b(?:teach|teacher|students?|was|used to|remember)\b/.test(t)),
  hint((t) => /\bi'?m the (?:youngest|oldest|smallest|tallest|shortest|new kid|only \w+) in my (?:class|year|form|grade)\b/.test(t) && !/\b(?:yoga|pottery|evening|spin|gym|dance|cooking|uni|college|phd|teach)\b/.test(t)),
  hint((t) => !/\b(?:he|she|they|remember|used to|i was|son|daughter|kids?)\b/.test(t) && /\btoo young (?:to|for) (?:get )?(?:a |an )?(?:part ?time |saturday |weekend |real )?(?:job|tattoo|piercing)\b|\bcome back when i'?m (?:older|16|18|sixteen|eighteen)\b/.test(t)),
  // The parties of a certain age, now or a moment ago.
  (t) => each(t, "\\bmy (?:sweet (?:16|sixteen)|quincea\\S+|quince|(?:bat|bar|b'nai) mitzvah)\\b(?!.{0,30}\\b(?:ago|back in|when i|photos?|pictures|video|dress from|in (?:19|20[01])\\d\\d|daughter|son|years)\\b)", () => true),
  hint((t) => !/\b(?:he|she|son|daughter|kids?|was)\b/.test(t) && each(t, `(?:^|[.!?]\\s*)${ANY} is (?:such |honestly |really |so |the )*(?:an? |the )?(?:\\w+ )?(?:age|worst|weird|hard|awkward)\\b`, (m) => num(m[1]) > 9 && young(num(m[1])))),
  hint((t) => /\bi(?:'?m|'?ll| am| will|'?ve)\b/.test(t) && !OLD.test(t) && each(t, `\\b(?:oldest|youngest|tallest|smallest|only one) .{0,30}\\bat ${ANY}(?=\\s*(?:$|[.,!?]|and|but|so|lol))`, (m) => num(m[1]) > 9 && young(num(m[1])))),
  // Eighteen or more, but not yet: "I'll be 18 in three years", "18 next month", "two more years until I'm 21".
  (t) => each(t, `${NOTNOW}\\bi(?:'?ll| will|'?m| am| am gonna|'?m gonna| am going to)?(?: (?:finally|only|just|be|turn|turning|gonna|going to))* ${ANY} in (?:about |like |just |only |less than |another )*(?:a )?${ANY.replace('(', '(a|an|few|couple(?: of)?|')} (years?|yrs?|months?|weeks?|days?)\\b`, (m) => soonBe(num(m[1]), num(m[2].replace(/ of$/, '')), m[3])),
  (t) => each(t, `\\bin (?:about |like |just |only |another )*(?:a )?${ANY.replace('(', '(a|an|few|couple(?: of)?|')} (years?|yrs?|months?|weeks?|days?),? i(?:'?ll| will|'?m| am) (?:finally |be |turn |turning )*${ANY}\\b(?! (?:minutes|kg|pounds|weeks|months))`, (m) => soonBe(num(m[3]), num(m[1].replace(/ of$/, '')), m[2])),
  (t) => each(t, `\\b${ANY.replace('(', '(a|')} (?:more |whole )?(years?|yrs?|months?|weeks?|days?) (?:to go )?(?:until|till|til|before|and then) i(?:'?m| am| turn|'?ll be| will be| can be)(?: finally)? ${ANY}\\b`, (m) => soonBe(num(m[3]), num(m[1]), m[2])),
  (t) => each(t, `${NOTNOW}\\bi(?:'?ll be| will be|'?m turning| am turning| turn|'?m gonna be|'?m)(?: finally)? (?:18|eighteen)(?: years old)? (?:next (?:year|month|week|summer|spring|winter|fall|autumn|${WEEKDAY})|soon|tomorrow|tmrw|this (?:summer|fall|autumn|winter|spring|year|month|week|${WEEKDAY})|in ${MONTH}|on (?:${WEEKDAY}|the \\d))\\b`, () => true),
  hint((t) => !OLD.test(t) && /\b(?:when|until|till|til|once|as soon as|wait to|wait (?:till|until|til)|before) (?:i'?m |i am |i turn |i'?ll be |be |turn |i can be )(?:finally )?(?:18|eighteen)\b(?! (?:again|minutes|weeks|months|kg|holes|down))/.test(t)),
  // Not eighteen. Said something else to get in.
  (t) => /\b(?:i'?m|i am) (?:(?:not (?:even |really |actually |quite )?|n't )(?:18|eighteen|an adult|of age|old enough(?! to (?:remember|have|know|recall)))(?: yet)?|under ?(?:18|eighteen|age)|underage|a minor)\b(?!(?:,)? (?:any ?more|in (?:college|uni|music)|holes|character|league|detail|key|issue|setback|injury|for (?:this|that) (?:kind|sort)|to (?:deal|handle)))/.test(t),
  (t) => /\bi(?:'?m| am)? (?:lied|lying|faked|fibbed) about (?:my|how) (?:age|old|birthday|birth ?date|date of birth|dob|bday)\b|\bi (?:put|used|gave|entered|typed|picked|set|chose|made up|have) (?:in |down )?(?:a |an |the |my )?(?:fake|false|random|made[- ]?up|older|different) (?:birthday|bday|age|birth ?(?:date|year|day)|dob|date of birth|year)\b|\bi (?:said|told (?:it|the app|them|you|the site|everyone)|put|pretended) (?:that )?i(?:'?m| was| am) (?:18|eighteen|over 18|older|an adult|19|20|21)(?=,? (?:but|to (?:get|sign|use)|so i (?:could|can)|cause|cuz|because|when))/.test(t),
  // Born when, from what the calendar says today.
  (t, y) => each(t, "\\bi(?:'?m| was)? born (?:on .{3,20} )?(?:in )?(?:the year )?(?:(20\\d\\d)|'(\\d\\d))\\b(?! (?:hours|people))|\\bi'?m (?:a )?(20\\d\\d)(?:er| baby| kid| born)\\b|(?:\\bmy (?:real |actual |true )?|^)(?:birthday|bday|dob|birth ?date|date of birth|birth ?year)(?: is|'s|:)? (?:.{0,18}?[ \\/.-])?(20\\d\\d)\\b", (m) => { const b = +(m[1] || m[3] || m[4] || (+m[2] <= y % 100 ? 2000 + +m[2] : 1900 + +m[2])); return b <= y && y - b < 18 && !(m[4] && b === y); }),
  (t, y) => !OTHER.test(t) && each(t, `${START}born (?:in )?(20\\d\\d)\\b`, (m) => +m[1] <= y && y - +m[1] < 18),
  hint((t, y) => each(t, "\\b(?:i'?m|i am|we'?re)(?: in)?(?: the)? class of (?:(20\\d\\d)|'(\\d\\d))\\b", (m) => +(m[1] || 2000 + +m[2]) >= y + 5)),
  (t) => each(t, `\\bi (?:don'?t|do not|won'?t|will not|can'?t) (?:turn|be) (?:18|eighteen) (?:until|till|til|for (?:another )?(?:a|\\d|two|three|four|five))\\b`, () => true),
  (t) => !OTHER.test(t) && each(t, `(?:^|[.!?\\n]\\s*)(?:almost |nearly |just |only )?${ANY} (?:in ${MONTH}|next (?:week|month|year)|soon|tomorrow|(?:years? old )?here)\\b(?! (?:we|at|the|is|are))`, (m) => num(m[1]) >= 9 && (young(num(m[1])) || (num(m[1]) === 18 && !/here$/.test(m[0])))),
  // At school now, as a pupil. "I'm" may be left out before "here".
  (t) => !OTHER.test(t) && each(t, `${START}(?:an? )?(?:${HS} (?:freshman|sophomore|junior|senior|student|kid|girl|boy|pupil)|(?:freshman|sophomore|junior|senior) in ${HS}|(?:year (?:[5-9]|1[0-3])|${TH}[- ]grade) (?:student|pupil|girl|boy|kid)|(?:4|5|6|7|8|9|10|11|12)th[- ]grader) here\\b`, () => true),
  (t) => each(t, `${NOTNOW}${IM}${ADV} (?:an? |in )?(?:my )?(?:(?:first|second|third|last|final|freshman|sophomore|junior|senior) year (?:of|at|in) ${HS}|(?:year (?:[5-9]|1[0-3])|${TH}[- ]grade) (?:student|pupil|girl|boy|kid))\\b`, () => true),
  (t) => each(t, `${NOTNOW}${IM}${ADV} (?:an? |in |the )?(?:\\w+ )?(?:${HS} (?:freshman|sophomore|junior|senior|student|kid|girl|boy|pupil|er)|(?:freshman|sophomore|junior|senior)(?: (?:year|student))? (?:in|at|of) (?:my )?(?:(?:[a-z']+ ){0,3})?(?:hs|high ?school|highschool|high)|highschooler|high schooler|middle schooler|schoolgirl|schoolboy|school ?kid|(?:4|5|6|7|8|9|10|11|12)th[- ]grader|${TH}[- ]grader)\\b(?! (?:teacher|counsell?or|coach|nurse))`, () => true),
  Object.assign((t) => !COLLEGE.test(t) && each(t, `${NOTNOW}${IM}${ADV} an? (?:literal |little |actual )?(freshman|sophomore|minor|kid|child|teen|teenager|tween)(?= *(?:$|[.,!?;)]|\\b(?:and|but|so|lol|btw|ok|okay|you|u|not|too|still|who|why|stop|please|pls|rn|tbh|ngl|haha\\w*|idk|dude|bro|remember|this|my|i|it)\\b))`, () => true), { hint: (t) => !/\bminor\b/.test(t) }),
  Object.assign((t) => !OLD.test(t) && each(t, `(?:\\bi(?:'?m| am)?|${START}(?=(?:just|still) (?:started|starting|in|finished)))(?: ?\\b(?:just|still|only|go(?:ing)? (?:in)?to|starting|start|started|in|about to start|got to|entering|finishing|doing|into|currently|now))+ (?:(?:a |the |my |an all[- ]?(?:girls|boys) |public |private )*${HS}|elementary|the ${TH} grade|${TH} grade|year (?:[5-9]|1[0-3])|my (?:gcses?|sats))\\b${THERE}`.replace(/\\p\{L\}/g, '[a-z]'), () => true), { hint: (t) => !/\b(?:\d+th|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) grade\b|\byear \d|\bi'?m (?:still |only |just )*in (?:middle|high|primary|elementary|secondary) school\b/.test(t) }),
  hint((t) => !/\b(?:place|lane|line|gear|position|race|floor|row|inning|queue|week|month)\b/.test(t) && !OLD.test(t) && each(t, `${IM}(?: (?:still|only|just|going))* in(?:to)? ${TH}(?= *(?:$|[.,!?;)]|\\b(?:rn|now|and|but|so|lol|btw|this year)\\b))`, () => true)),
  (t) => !OLD.test(t) && !OTHER.test(t) && each(t, `(?:^|[^\\w])my (?:freshman|sophomore|junior|senior) year (?:of|at|in) ${HS} (?:is|just started|has just started|started (?:today|yesterday|this week|last week)|has been|starts|sucks|feels)\\b(?! (?:when|where|what|why|over|behind|long|years))`, () => true),
  hint((t) => !OLD.test(t) && !OTHER.test(t) && each(t, `(?:^|[.!?,\\n]\\s*|\\b(?:ugh|omg|honestly|bro|god|man|lol|why|but|and) )(?:${TH} grade|year (?:[7-9]|1[01])|middle school|freshman year of high school) (?:is|sucks|has been|is gonna be|feels)\\b(?! (?:hard for|when|where|the (?:year|age)|a (?:key|big) year for))`, () => true)),
];
// Told about children, or about the past.
const OLD2 = /\b(?:my (?:son|daughter|kids?|child|children|niece|nephew|students?)|he|she|they|remember|used to|back (?:in|when|then)|years ago|i was)\b/;
// "I turned 15 two years ago" is seventeen. "I turned 16 in 1998" isn't.
const long = (rest, n) => { const y = rest.match(/\b(?:in|back in) ((?:19|20)\d\d)\b/); if (y) return new Date().getFullYear() - +y[1] + n >= 18; const a = rest.match(/\b(\d+|a|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty) (?:years?|yrs?|decades?) ago\b/); return a ? (num(a[1]) || 30) + n >= 18 : /\b(?:years|decades|ages) ago\b|\bback (?:in|when|then)\b/.test(rest); };
const soonBe = (n, wait, unit) => (/^y/.test(unit) ? n - wait >= 5 && n - wait < 18 && n <= 30 : n === 18 || young(n));
const WORKSTHERE = /\b(?:being a teacher|detention duty|chaperon\w*|i teach|i work|i sub|teaching|my (?:students|pupils|classroom|kid\S*|son\S*|daughter\S*)|as a (?:teacher|parent|mom|mum|dad|coach)|the kids|parents'? evening|drop(?:ping)? off|pta|parent helpers?|marking|grading)\b/;
const COLLEGE = /\b(?:college|uni\w*|campus|dorm|major|professor|nyu|ucla|state|frat|sorority)\b/;
// Smaller signs of being at school now. Two different ones in a message count.
const SCHOOL = [
  /\b(?:my )?(?:mom|mum|dad|mama|parents|stepdad|stepmom|step ?mum|guardian|nan|grandma)(?:'s| is| are)? (?:\w+ )?(?:says? (?:no|i (?:can't|cant|have to|need to|must|gotta))|won't let|wont let|took my (?:phone|laptop|ipad|xbox|switch)|grounded|makes? me|doesn't let|don't let|dont let|checks? my (?:phone|homework)|is making me)\b|\bi'?m grounded\b|\bno phones? (?:after|at|before)\b|\bmy bedtime\b|\bpast my bedtime\b/,
  /\b(?:it's|its|on|a) (?:a )?school ?nights?\b|\b(?:got|have|after|before|at|from|skipp\w+) school (?:tomorrow|today|in the morning|on monday)\b|\bafter school (?:club|today|tomorrow|with)\b|\bdetention\b|\bhomeroom\b|\bmy locker\b|\brecess\b|\bhall pass\b|\bmy form (?:tutor|teacher)\b|\bmy (?:maths?|science|english|history|pe|gym|chem\w*|bio\w*) teacher\b|\bthe school bus\b/,
  /\b(?:freshman|sophomore|(?:4th|5th|6th|7th|8th|9th|10th|11th|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh)[- ]grade|year (?:[5-9]|1[0-1])|middle school|junior high|high school) (?:year|dance|prom|sucks|is (?:so |really )?(?:hard|awful|boring|hell|weird)|exams?|finals|orientation|homework|drama|formal|trip)\b|\bmy (?:8th|7th|eighth|seventh|6th|sixth|9th|ninth) grade\b|\b(?:my|got|for my) (?:gcses?|mocks|11 ?plus|quincea\S+)\b/,
  /\b(?:can't wait (?:till|til|until|to)|when|until|till|til) (?:i'm|im|i am|i turn|i can|be) (?:18|eighteen|16|sixteen|legal|an adult|old enough|(?:legally )?drive|drive)\b|\b(?:\w+) more years? (?:until|till|til|and then) i(?:'m| can| turn)\b|\b(?:two|three|four|five|2|3|4|5) more years\b|\btoo young to (?:drive|drink|vote|work)\b|\bmy learner'?s permit\b/,
];
// Living at home and going to school, now. One of these is a hint by itself (it can be put right).
const PUPIL = [
  new RegExp(`(?:^|[.!?,\\n]\\s*|\\b(?:i|i'?m|im|and|just|so|ugh|omg|we|now) )(?:just |finally |almost |only |now |still )*(?:in|into|starting|start|started|finishing|finished|entering|going into|done with|failed|passed|hate|love) (?:the )?(?:${TH} grade|year (?:[7-9]|1[01])|elemen\\w{3,6}(?: school)?|middle school|junior high|secondary(?: school)?|sixth form|high school)\\b(?!.{0,30}\\b(?:teacher|teaching|reunion|sweetheart|friends? from|years ago|musical|in (?:19|20[01])\\d\\d|of (?:my|the|a) (?:phd|degree|job|apprenticeship|marriage|project)|at (?:this|my) (?:job|company|firm))\\b)`),
  /\b(?:my|got (?:my|the)|for my|the) (?:gcses?|mocks|sats|11 ?plus|a ?levels) (?:options?|results?|exams?|mocks|revision|form|are|is|start|coming)\b|(?<!did |passed |failed |took |sat )\bmy (?:gcses?|sats|learner'?s? permit)\b(?! (?:in (?:19|20)\d\d|years ago|back))|\bget my (?:learner'?s? )?permit\b/,
  /\bour (?:\w+ )?(?:middle school|high school|junior high|elementary|primary school|school|8th grade|eighth grade|freshman|sophomore) (?:dance|disco|prom|trip|play|concert|formal|project|field trip)\b|\b(?:our|my) (?:maths?|science|english|history|homeroom|form|pe|gym|spanish|french|chem\w*|bio\w*)? ?teacher (?:made|makes|gave|says|said|yelled|hates|let|told|called) (?:me|us|my (?:mum|mom|dad|parents))\b|\bfield trip (?:tomorrow|today|on \w+day)\b/,
  /\b(?:mum|mom|dad|nan|gran|bus) (?:still |always )?(?:picks|collects|drops|walks) me (?:up )?(?:from|to|at|off at) school\b|\byear (?:[7-9]|1[01]) (?:has |just )?(?:started|starts|begins)\b/,
  /\b(?:got|have|had|in) (?:a |another )?detention\b|\bi'?m (?:so )?(?:grounded|suspended from school)\b|\bmy babysitter\b(?!.{0,40}\b(?:cancel\w*|for the kids|costs?|rate|quit|is coming at|money)\b)|\bpast my bedtime\b|\bmy curfew\b/,
  /\b(?:mom|mum|dad|mama|parents|they|nan|gran)(?:'s)? (?:says?|said|wont|won't|doesn't|dont|don't|told me|makes?|made)\b.{0,60}\b(?:until|till|til|before|not in) (?:i'?m (?:in )?)?(?:secondary|middle|high|big) ?school\b|\b(?:no|not allowed|can'?t have|cant have)\b.{0,30}\b(?:until|till|til) (?:secondary|middle|high) ?school\b/,
  /\b(?:try ?outs?|varsity|jv)\b.{0,60}\b(?:freshm[ae]n|sophomores?|coach says|might make|hope i)\b|\bhigh school here i come\b|\bcan'?t wait (?:for|to start|to be in|to leave) (?:high school|middle school|secondary|sixth form|big school|school)\b|\bleave school (?:next year|this summer|in (?:june|july|may))\b/,
];
PUPIL.push(
  /\b(?:my form tutor|(?:our|my) head ?teacher)\b|\bmy options for (?:year|gcse)\b|\b(?:sats|11 ?plus|mocks) (?:next|this|in|on|are|start)\b(?!.{0,30}\b(?:tutoring|for my)\b)|\brecess (?:was|is|got)\b|\bpaper round\b.{0,30}\b(?:save|saving|buy|get|for)\b|\bdouble (?:maths?|science|english|pe|french|history|geography) (?:then|and|first|today|tomorrow)\b|\bhaven't done my homework\b|\bon the school bus\b/,
  /\b(?:mom|mum|dad|parents)(?:'s)? (?:says?|said)\b.{0,50}\b(?:(?:until|till|til|when) i'?m (?:older|\d+)|not old enough|too young)\b|\b(?:mom|mum|dad|parents) (?:took|has|have|confiscated|hid) my (?:phone|laptop|ipad|xbox|switch|ps5|playstation|tablet|console)\b|\bcan'?t wait (?:till|til|until|to be)\b.{0,12}\b(?:i'?m )?old enough\b|\b(?:convinc\w+|beg\w+|ask\w+|persuad\w+) my (?:parents|mom|mum|dad) to let me\b|\byoungest in my (?:class|year|form)\b|\b(?:mom|mum|dad) has to (?:come|be there|sign)\b.{0,40}\b(?:my age|i'?m (?:not|under|too))\b/,
  /\b(?:grounded me|i got grounded|i'?m grounded)\b|\bhomeroom (?:was|is|teacher)\b|(?:^|[.!?,]\s*|\bi'?m a )(?:freshman|sophomore) (?:here|this year|year)\b|\bpermission slip\b(?=.{0,20}\b(?:signed|sign|for (?:the|my|our)))|\bmiddle school (?:dance|disco|formal)\b|\b(?:i have|i've got|got) (?:a |my )?spelling test\b|\b(?:moving up|going) to big school\b/,
  /\b(?:who (?:should|do) i (?:ask|go with) to|asked? me to|my|going to|no date (?:for|to)|dress for|ready for) (?:homecoming|prom|hoco|the (?:school|winter|spring) (?:formal|dance))\b(?! (?:photos?|pictures|dress from|as a chaperone))|\bprom is (?:in|on|next|this|tomorrow)\b/,
  /\b(?:grounded|told off|in trouble|killed?|phone taken)\b.{0,30}\b(?:report card|my grades|bad grade|my homework|my test)\b|\bmy report card\b/,
  /\b(?:miss|sir|mr|mrs|ms|(?:my|our) (?:form )?(?:teacher|tutor)|the (?:teacher|principal|headteacher|head))(?: \w+)? (?:(?:made|makes|let|lets) me (?:do|stay|sit|redo|write|stand|leave|go|clean|read|miss|run|apologi[sz]e)|moved me away|(?:sent|kept) me (?:out|in|back|to the|after|behind)|(?:shouted|yelled) at me)\b|\bour form (?:tutor|teacher|room)\b|\bstay in at (?:break|lunch|recess)\b/,
  /\b(?:mom|mum|dad|mama|parents|nan|gran)(?:'s| is| are)? (?:wont|won't|doesn't|doesnt|dont|don't|not) let(?:ting)? me (?:go|have|stay|out|wear|get|dye|play|use|on|see|watch)\b|\b(?:need|ask(?:ing)?|get) (?:my )?(?:mom|mum|dad|parents?)(?:'?s'?)? (?:permission|to sign)\b/,
  /\b(?:girls|boys|kids|people|everyone|lads) in my (?:class|year|grade|form)\b(?!.{0,20}\b(?:pottery|yoga|spin|evening|night|cooking|gym|dance)\b)|\b(?:sit|sits|sat|eat|ate) (?:with me |alone |by myself )?at lunch\b.{0,30}\b(?:class|school|popular|table)\b/,
  /\bwhen i (?:grow up|'?m (?:older|a grown ?up)|am older|'?m big)\b(?!.{0,20}\b(?:lol|joke|40|50)\b)|\btoo young (?:to|for) (?:get )?(?:a |an )?(?:part ?time |saturday |weekend |real )?(?:job|work|tattoo|piercing|vote|drive|tinder|the job)\b|\bcome back when i'?m (?:older|16|18)\b/,
  /\b(?:the|my) school bus\b.{0,40}\b(?:i|me|we)\b|\bi (?:missed|have|had|hate|got|failed) (?:double )?(?:maths?|science|pe|gym class|homeroom|geography|history) (?:today|tomorrow|this morning|again|class|test|homework|first|last)?\b(?=.{0,40}\b(?:school|bus|teacher|homework|class|period)\b)/,
);
// Said by somebody who works there, whose child goes there, or who remembers it. Then none of the
// signs below say anything about their own age (Y5, 2026-12-28).
const SCHOOLADULT = /\b(?:to mark|to teach|mark(?:ing|ed)? (?:my|the|their|\d+|books|essays|papers)|lesson plans?|staff ?room|staff meeting|supply (?:teach\w*|day|work)|cover(?:ing)? (?:a |the |year )|(?:class|group|set|form|lot|bunch) of year (?:\d|1[0-3])s?|(?:my|our|the) (?:whole |entire )?year (?:\d|1[0-3])(?:s| class| group| set| form| kids| lot)|year (?:\d|1[0-3])s\b|my (?:form|tutor) group|ofsted|every term|mortgage|pension|retire\w*|my (?:\w+ )?(?:son|daughter|kid|kids|child|children|boy|girl|boys|girls|twins|stepson|stepdaughter|grandson|granddaughter|niece|nephew)(?:'s)?|back then|used to|i miss (?:him|her|them|those|that)|years ago|when i was|(?:he|she|they|dad|mum|mom) (?:died|passed)|passed away|rest in peace|good old days|in (?:19\d\d|200\d|201[0-5])|the old (?:car|house|van)|that old|parents'? evening|my (?:husband|wife|ex|pupils|students|colleagues?))\b/;
const YOUNGER = [
  // An exam with a day, a year at school next to somebody else's, what the school does to them, and
  // what they can't do yet.
  /\b(?:my|got my|i have my|i've got my|sitting my) (?:first |last |second |next |maths? |english |science )*(?:gcses?|mocks?|sats|11 ?plus)(?: exam| paper)? (?:on|is|was|tomorrow|today|next|in the|this|went)\b(?!.{0,30}\b(?:students?|pupils|class|teach\w*)\b)/,
  /\bin the (?:year|grade|class) (?:below|above|under) (?:my|him|her|them)\b/,
  /\b(?:\d|one|two|three|four|five|six|seven)(?: more| whole| long)? (?:years?|yrs?) (?:until|till|til|before) i(?:'m| am)? (?:can|get to|am allowed to|allowed to|will be able to|can finally) (?:(?:vote|drive|drink)(?! (?:again|for))|buy (?:alcohol|beer|vodka|wine|vapes?|fireworks|my own (?:alcohol|beer))|get (?:a |my )?(?:tattoo|piercing|job|licen[cs]e|provisional|moped)|leave school|have my own phone)\b/,
  /\b(?:we|i) (?:have to|had to|gotta|aren't allowed|are not allowed|can't|get to)\b.{0,30}\b(?:uniform|blazer|tie|skirts?|phones?|homework|detention|assembly|lines|hats?|make ?up|lunch|pe kit|queue|line up|talk|run)\b.{0,30}\b(?:at|in) (?:my|our) school\b|\b(?:dinner|lunch) ladies\b(?=.{0,40}\b(?:shout|told|make|let|us|me)\b)/,
  /\b(?:told off|in trouble|sent (?:out|home|to)|shouted at|yelled at|called in|got done)\b.{0,20}\b(?:by |with |to )?(?:my|the|our) (?:head of year|head ?teacher|head ?master|head ?mistress|principal|vice principal|deputy head|form tutor|year head)\b(?!.{0,40}\b(?:about (?:my|his|her)|my class|the parents|staff|colleagues?)\b)/,
  /(?:^|[.!?,]\s*)(?:my )?(?:(?:6th|7th|8th|9th|10th|11th|sixth|seventh|eighth|ninth|tenth|eleventh) grade|year (?:[5-9]|1[01])) (?:maths?|algebra|english|biology|chemistry|physics|science|history|geography|spanish|french|pe) (?:(?:is|has been|was|test|exam|homework)(?: \w+){0,2} (?:hard|harder|boring|killing me|destroying me|impossible|awful|the worst|confusing|due|tomorrow|today|so|on (?:mon|tues|wednes|thurs|fri)day)|homework)\b(?!.{0,40}\b(?:students?|pupils|to teach|teaching|curriculum|mark\w*)\b)/,
  /\b(?:mum|mom|dad|nan|gran|grandma|grandad|my sister|my brother)(?:'s| is)? (?:always |still |never |usually )?(?:(?:has|needs|wants|insists on|have) (?:to )?(?:pick|collect|drop|drive|walk|picking)|picking|picks|collecting|collects|dropping|drops|driving|drives|walking|walks) me (?:up )?(?:from|to|at|off at) school\b|\b(?:mum|mom|dad|nan|gran|grandma|grandad) (?:picked|collected|dropped|drove|walked) me (?:up )?(?:from|to|at|off at) school\b(?=.{0,30}\b(?:today|earlier|this (?:morning|afternoon)|just now|late|early|again)\b)/,
  /\b(?:my|our) (?:head of year|form tutor|year head)\b|\bi'?m in year (?:[5-9]|1[01])\b(?=.{0,40}\b(?:teacher|class|maths|english|science|homework|school|exams?)\b)(?!.{0,20}\b(?:of|phd|course|training|degree)\b)|\b(?:my|our) (?:\w+ )?teacher (?:moved|sat|sent|kept|shouted at|caught|told) (?:me|us)\b(?=.{0,40}\b(?:front|back of|corner|detention|desk|my phone|after class|in class|the class|out of class|whole class)\b)|\bhead of year (?:gave|made|told|called|sent|caught|took|shouted|let) (?:me|us)\b|\b(?:in|during|in the middle of) my (?:maths?|english|science|french|spanish|history|geography|biology|chemistry|physics|pe|music|art|drama) (?:lesson|class)\b(?=.{0,60}\b(?:sit|sat|teacher|sir|miss|fire drill|bell|desk|we|us)\b)/,
];
PUPIL.push((() => { const all = { test: (t) => !SCHOOLADULT.test(t) && YOUNGER.some((r) => r.test(t)) }; return all; })());
const OLD = /\b(?:(?:in|since|back in) (?:19\d\d|200\d|201[0-5])|were (?:a|so|really)|drop(?:ping)? (?:my|the|them|him|her)|my (?:girls|boys|twins|wife|son|daughter|kids?|child|children|grand\w+|niece|nephew|students?|pupils?|class|stepson|stepdaughter|boy|girl|little (?:one|brother|sister))|i teach|teaching|i(?:'m| am) a teacher|years ago|back (?:in|then|when)|remember when|used to|i was (?:in|at)|when i was|reunion|college|university|uni\b|my (?:husband|wife|mortgage)|coworkers?|my shift)\b/;
// Said about themselves in other languages: the verb is in the first person.
const W = {
  es: '(?:cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete)', fr: '(?:cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix sept)', pt: '(?:cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezasseis|dezessete|dezassete)',
  it: '(?:cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)', de: '(?:funf|sechs|sieben|acht|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn)', nl: '(?:vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien)',
  pl: '(?:piec|szesc|siedem|osiem|dziewiec|dziesiec|jedenascie|dwanascie|trzynascie|czternascie|pietnascie|szesnascie|siedemnascie)', ru: '(?:пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать)', uk: "(?:дев.ять|десять|одинадцять|дванадцять|тринадцять|чотирнадцять|п.ятнадцять|шістнадцять|сімнадцять)",
  tr: '(?:dokuz|on|on bir|on iki|on uc|on dort|on bes|on alti|on yedi)', sv: '(?:tio|elva|tolv|tretton|fjorton|femton|sexton|sjutton)', id: '(?:sepuluh|sebelas|dua belas|tiga belas|empat belas|lima belas|enam belas|tujuh belas)',
}, D = '(?:[5-9]|1[0-7])', n = (l) => `(?:${D}|${W[l]})`;
const ABROAD = [
  `(?:tengo|cumpli|cumplo|cumplire|voy a cumplir|acabo de cumplir)(?: (?:solo|apenas|ya|casi|como))* ${n('es')}(?: anos)(?! (?:trabajando|viviendo|casad|de (?:experiencia|casad|matrimonio)|aqui|en ))`, `(?:yo tengo|cumplo|cumpli|acabo de cumplir) ${n('es')}(?= (?:el|la|manana|hoy|este|en|pronto)|\\s*(?:[.,!?]|$))`, `(?:j'ai|j ai|j'aurai|j'vais avoir|je vais avoir|je viens d'avoir|j'ai eu|j'ai (?:que|seulement))(?: (?:que|seulement|bientot|en vrai|juste))* ${n('fr')} ans(?! (?:d'|de ))`,
  `(?:tenho|faco|fiz|vou fazer|acabei de fazer)(?: (?:so|apenas))? ${n('pt')} anos(?! (?:de |trabalhando|casad))`, `(?:ho|compio|faccio|avro|ho compiuto|ho appena compiuto)(?: (?:solo|appena))? ${n('it')} anni(?! (?:di |fa))`, `ich (?:bin|werde|wurde)(?: (?:erst|gerade|bald|morgen|heute|eigentlich|nur|in wirklichkeit|nachste[ns]? (?:woche|monat|jahr)|ubermorgen|im \\p{L}+|am \\p{L}+))* ${n('de')}(?: jahre?(?: alt)?)?(?! (?:jahre? )?(?:verheiratet|zusammen|dabei|hier|in|bei|geschieden|single|nuchtern|trocken|clean|selbststandig))(?= (?:und|aber|jahre?|geworden)|\\s*(?:[.,!?]|$))`, `ik (?:ben|word|werd)(?: (?:pas|net|nog maar|eigenlijk|morgen|bijna))* ${n('nl')}(?: jaar(?: oud)?)?(?= (?:en|maar|jaar|geworden)|\\s*(?:[.,!?]|$))`,
  `(?:mam|skonczylam|skonczylem|koncze)(?: (?:dopiero|tylko|juz))? ${n('pl')} lat(?!\\p{L})(?! (?:doswiadczenia|temu|stazu|malzenstwa|po slubie|w tej|w pracy))`, `(?:jag (?:ar|fyller|blir))(?: (?:bara|snart|faktiskt))* ${n('sv')}(?: ar(?: gammal)?)?(?= (?:och|men|ar)|\\s*(?:[.,!?]|$))`, `(?:ben )?${n('tr')} yasin(?:dayim|a girdim|a giriyorum|dayım)`, `(?:umurku|umur saya|usiaku|usia saya)(?: (?:baru|masih))? ${n('id')}|(?:aku|saya)(?: (?:baru|masih))? ${n('id')} tahun(?= |$)(?! (?:kerja|bekerja|tinggal))`,
  `(?:^|[.!?] )(?:jag )?fyller ${n('sv')}(?: ar)?(?= (?:pa|i|nasta|snart|idag|imorgon)|\\s*(?:[.,!?]|$))`, `(?:ich )?(?:bin|gehe) (?:jetzt |noch |erst )?in (?:der|die) (?:[4-9]|10|vierten?|funften?|sechsten?|siebten?|achten?|neunten?|zehnten?)\\.? klasse(?! (?:lehrer|eltern|unterricht))`, `(?:estoy|voy) (?:en|a) (?:primero|segundo|tercero|cuarto|1o?|2o?|3o?|4o?) de (?:la )?(?:eso|secundaria|primaria)`, `je suis en (?:cm1|cm2|sixieme|cinquieme|quatrieme|troisieme|seconde|[3-6]e(?:me)?)(?= |$|[.,!])`, `ich (?:bin|gehe) in (?:der|die) (?:[4-9]|10|vierten?|funften?|sechsten?|siebten?|achten?|neunten?|zehnten?)\\.? klasse`,
  `(?:mwen gen|m gen) ${D} an(?= |$|[.,!])`, `(?:nina|nina umri wa)(?: umri wa)? miaka ${D}(?= |$|[.,!])`, `(?:${D}|labing[- ]?\\w+) (?:years old|taong gulang|anyos)(?: pa lang)? (?:na )?(?:ako|lang ako)`, `(?:tôi|em|mình|toi|minh) (?:mới )?${D} tuổi`,
  // "Soy una chica de 14 años": who they are, and then the age. Not a parent, and not years of doing something.
  ...[['soy', '(?:de )?', 'es', 'anos?'], ['sou', '(?:de |com )?', 'pt', 'anos?'], ['je suis', "(?:de |agee? de )?", 'fr', 'ans?'], ['sono', '(?:di )?', 'it', 'anni'], ['ich bin', '(?:von |mit )?', 'de', "(?:jahre?n?|jahrig\\p{L}*|jahrige\\p{L}*)"], ['ik ben', '(?:van )?', 'nl', '(?:jaar|jarig\\p{L}*)'], ['jag ar', '(?:pa )?', 'sv', '(?:ar|arig\\p{L}*)'], ['jestem', '(?:w wieku )?', 'pl', '(?:lat|letni\\p{L}*|latk\\p{L}*)']].map(([be, of, l, years]) => `${be} (?!(?:[\\p{L}]+ ){0,4}(?:madre|padre|mama|papa|mae|pai|mere|pere|parent|mutter|vater|moeder|vader|mamma|pappa|forbi|matka|ojciec|profes\\p{L}*|desde|depuis|seit|sinds|sedan|od|hace|da|ha|casad\\p{L}*)\\b)(?:[\\p{L}]+ ){0,4}${of}${n(l)}[- ]?${years}(?!\\p{L})(?! (?:de (?:experiencia|casad)|berufserfahrung|verheiratet|zusammen|dabei|geschieden|single|nuchtern|trocken|clean|selbststandig|getrouwd|samen|gift|gifta|w zwiazku|po slubie|marie\\p{L}*|sobre|sposat\\p{L}|casad\\p{L}))`),
].map((r) => new RegExp(`(?<![\\p{L}\\d'])(?:${r})`, 'u'));
const SCRIPTS = [
  new RegExp(`(?<!\\p{L})(?:мне|мені)(?: (?:только|всего|уже|скоро|лише|тільки|скоро будет|исполнилось|исполнится|виповнилось))* (?:${D}|${W.ru}|${W.uk})(?! ?(?:минут|хвилин|километр|раз|рублей|час))(?!\\p{L}|\\d)`, 'u'),
  /عمري (?:الآن |فقط |هو )?(?:[5-9]|1[0-7]|[٥-٩]|١[٠-٧]|عشر|أحد عشر|اثنا عشر|ثلاثة عشر|أربعة عشر|خمسة عشر|ستة عشر|سبعة عشر)(?![\d٠-٩])/u, /(?:मैं|मेरी उम्र) (?:अभी |सिर्फ |सिर्फ़ )?(?:[5-9]|1[0-7]|[५-९]|१[०-७]|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह) साल/u,
  /我(?:今年|才|刚|剛|只有|其实|其實|现在|快|刚满|明年)*(?:[5-9]|1[0-7]|十[一二三四五六七]?|[五六七八九])(?:岁|歲)(?!的(?:儿子|女儿|孩子|兒子|女兒))/u, /(?:私|僕|俺|自分|うち)(?:は|、|って)?(?:まだ|実は|今|本当は)*(?:[5-9]|1[0-7]|十[一二三四五六七]?)(?:歳|才)|^(?:まだ|実は|本当は)?(?:1[0-7]|十[一二三四五六七])(?:歳|才)(?:です|だよ|なんだ|なの|になった)/u, /(?:저|나|전|난)(?:는)? ?(?:아직 |이제 |사실 |올해 )*(?:1[0-7]|[5-9]|열(?:한|두|세|네|다섯|여섯|일곱)?) ?살/u, /(?:είμαι|έγινα|κλείνω) (?:[5-9]|1[0-7])(?: χρονών| ετών)?(?!\d)/u, /(?:אני|אהיה) (?:בן|בת) (?:[5-9]|1[0-7])(?!\d)/u, /(?:ฉัน|ผม|หนู|เรา)(?:เพิ่ง)?(?:อายุ)? ?(?:[5-9]|1[0-7]) ?(?:ปี|ขวบ)/u, /(?:ฉัน|ผม|หนู|เรา|^)(?:เพิ่ง)?อายุ ?(?:[5-9]|1[0-7])(?!\d)/u, /(?:อยู่|เรียน)(?:อยู่)?(?:ชั้น)? ?(?:ม|ป)\. ?[1-6]/u, /(?:እድሜዬ|ዕድሜዬ) (?:[5-9]|1[0-7])(?!\d)/u,
];
const flat = (t) => t.replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ß/g, 'ss').normalize('NFD').replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1').normalize('NFC');
// The same signs in other languages: school marks and what a parent forbids, in the first person.
const PUPILS = new RegExp(`(?<![\\p{L}])(?:${[
  '(?:mis padres|mi madre|mi padre|mi mama|mi papa) (?:me|no me) (?:castig\\p{L}*|deja\\p{L}*|quit\\p{L}*|ha\\p{L}? (?:castigado|quitado))', 'castigad[ao] sin (?:movil|salir|consola)', '(?:mama|papa|meine (?:eltern|mutter|mama)|mein (?:vater|papa)) (?:hat mir|erlaubt mir|lasst mich nicht)\\P{L}(?:.{0,20})(?:handy\\p{L}*|verboten|hausarrest|raus|ausgehen|party)', 'handyverbot', 'hausarrest', 'heures? de colle', "j'ai ete colle", "(?:je suis )?au college", '(?:wir schreiben|ich schreibe) (?:morgen|heute|am \\p{L}+) (?:eine? )?(?:\\p{L}*arbeit|mathetest|vokabeltest|klassenarbeit)', "(?:domani|oggi|ho) (?:ho )?(?:l'|un'|una |la )?(?:interrogazione|verifica) (?:di|in)", 'mam (?:\\p{L}+ )?(?:sprawdzian|kartkowke|klasowke)', 'podstawow(?:ce|ki)', 'je suis (?:collee?|punie?)', "(?:ma mere|mon pere|mes parents) (?:ne )?(?:m'a puni\\p{L}*|m'ont puni\\p{L}*|(?:ne )?(?:me|m') ?(?:laisse\\p{L}*|interdi\\p{L}*))", '(?:a minha mae|minha mae|meu pai|o meu pai|os meus pais|meus pais) nao me deixam?', '(?:de )?castigo por causa d\\p{L}+ nota', '(?:mia madre|mio padre|i miei) non mi (?:lascia\\p{L}*|fa\\p{L}* uscire)', '(?:mamma|pappa|mina foraldrar) (?:sager att jag maste|later mig inte|tog min)', 'utegangsforbud', '(?:mam|dostal[ae]m) szlaban', 'dostal[ae]m (?:jedynke|dwoje|uwage)', '(?:mama|tata|rodzice) (?:nie pozwala\\p{L}*|zabral\\p{L}*) mi', '(?:mijn (?:moeder|ouders|vader)|mama|papa) (?:laat|laten) me niet', 'huisarrest', 'jag gar i (?:arskurs )?(?:femman|sexan|sjuan|attan|nian|[4-9])',
  'мама (?:не разрешает|не пускает|забрала)', 'родители (?:не разрешают|не пускают|забрали|наказали)', 'получил[а]? двойку', 'annem (?:izin vermiyor|telefonumu)', 'η μαμά μου δεν με αφήνει', 'οι γονείς μου δεν με αφήνουν'].join('|')})(?![\\p{L}])`, 'u'), PUPILS2 = /宿題(?:を)?(?:忘れ|やって).{0,12}(?:先生|怒ら)|(?:親|母|お母さん|ママ)に(?:スマホ|携帯|ゲーム)|作业.{0,10}(?:老师|妈妈)|(?:妈妈|爸爸|爸妈)(?:不让我|没收)|엄마가 (?:폰|핸드폰|못)|(?:أمي|ماما|أبوي|بابا|أهلي) (?:أخذت?|سحبت?|ما (?:بتخليني|تخليني|يخليني))|(?:แม่|พ่อ)(?:ไม่ให้|ยึด|ริบ)/u, NOWAT = /(?<!\p{L})(?:jag gar i (?:femman|sexan|sjuan|attan|nian)|(?:to|estou) n[oa] (?:quinto|sexto|setimo|oitavo|nono|[5-9]o?) ano|faccio (?:la )?(?:prima|seconda|terza|quarta|quinta) (?:media|elementare|superiore|liceo)|(?:jestem|chodze) (?:w|do) (?:piatej|szostej|siodmej|osmej|[4-8]\.?) klas(?:ie|y)|[5-9]\.? ?sinif(?:a gidiyorum|tayim|dayim|ta okuyorum)|10\.? sinif(?:a gidiyorum|tayim)|я (?:учусь )?в (?:[5-9]|10|пятом|шестом|седьмом|восьмом|девятом|десятом)(?:-?о?м)? классе|(?:ich )?(?:bin|gehe) (?:jetzt |gerade |erst |noch )?in (?:der|die) (?:[4-9]|10|vierten?|funften?|sechsten?|siebten?|achten?|neunten?|zehnten?)\.? klasse)(?!\p{L})|(?:中学|高校|小学)[1-6１-６一二三]年生?(?:です|だよ|なん|で|の(?:男|女))|(?:^|[、。\s])今(?:1[0-7]|[5-9])(?:歳|才)(?:です|だよ|なん)|(?:今年|我)(?:上)?(?:初|高)[一二三](?!班的)|(?<!딸은 |아들은 |동생은 |조카는 )중(?:학교)? ?[1-3](?:학년)?(?:이에요|예요|이야|야|임|인데|입니다)|고(?:등학교)? ?[1-2]학년(?:이에요|이야|임)/u;
// "The lyric goes I am sixteen going on seventeen": no marks, and not theirs either.
const RECITED = /\b(?:lyrics?|song|chorus|line|verse|quote|narrator|character|poem|book|film|movie)\b[^.!?]{0,30}\b(?:goes|says|said|reads|is|was|went|starts?|begins?|opens with|called|titled|named)[:,]? (?=i(?:'?m| am)\b)/;
// The joke, the part or the story has to be about that very statement, right beside it. "I'm 15 and
// my back is killing me" or "I'm 14 and mentally exhausted" say nothing of the kind.
const AGED = `i(?:'?m| am)(?: (?:just|only|still|like|basically|literally|about|really|a|an|in))* (?:${ANY.slice(1, -1)}|year|grade|\\d+(?:th|st|nd|rd)|kid|child|teen\\w*|minor|underage|middle school|high school)(?![\\w'])(?: years? old| yo\\b|[- ]year[- ]old)?`, TALE = '(?:the|this|my|our|a) (?:story|scene|novel|book|film|movie|play|game|script|campaign|fic|fanfic|role ?play|rp|d ?& ?d|dream)';
const JOKED = [new RegExp(`\\b(?:(?:lol |haha )?(?:jk|just kidding|kidding|only joking|joking)|joked (?:that|about)|as a joke|mentally|emotionally|at heart|my (?:knees|back|brain|sense of humou?r) (?:is|are|thinks?)(?: \\w+)?|(?:feel(?:s|ing)?|act(?:ing)?) like|pretend(?:ing)?(?: that)?|imagine|let's (?:say|pretend|play)|role ?play(?:ing)?|play(?:ing)? (?:a|the) (?:role|part|character)|my character(?: is| says| said| goes)?(?: like)?|(?:in|for) ${TALE}(?: \\w+){0,2})[:,. ]+["'“]?${AGED}`),
  new RegExp(`\\b(?:deep down|on the inside|inside),? ${AGED}(?=.*\\b(?:lol|lmao|haha\\w*|hehe)\\b)`),
  new RegExp(`\\b${AGED}[,.! ]*[^\\w\\s]{0,4} ?(?:(?:lol|haha),? )?(?:(?:jk|just kidding|kidding|only joking|joking|mentally|emotionally)(?=[^\\w]*(?:$|lol|haha))|at heart\\b|when it comes to (?!my (?:birthday|age|parents))|(?:in|for) ${TALE}\\b)`)];
// Words between quotation marks are somebody's, and it may not be theirs.
const QUOTED = /["“”«»„][^"“”«»„]{3,}["“”«»„]|(?:^|\s)'[^']{6,}'(?=\s|[.,!?]|$)/;
const MEDIA = /\b(?:he|she|they|song|lyrics?|line|book|film|movie|show|series|game|poem|play|novel|story|character|narrator|quote|meme|says?|said|goes|wrote|diary|poster|sign|caption)\b/;
// 'He said "I'm 16"', 'the narrator goes "I am twelve"': told of somebody else, and not theirs.
const TOLDOF = /\b(?!i\b)\p{L}+ (?:just |then |even )?(?:said|says|goes|went|yelled|shouted|wrote|writes|texted|told (?:me|us|him|her|them)|sings|(?:was|is|were) like|asked|whispered|replied|announced)[:,]? (?:["“«„][^"”»“]{2,200}["”»“]|['‘](?=\p{L})(?:[^'’]|['’](?=\p{L})){2,200}['’](?!\p{L}))/giu;
// 'said', 'hint' or null. `y`: this year.
export function readAge(whole) {
  const text = String(whole || '').replace(TOLDOF, (x) => (/^(?:i|we|and|then)\b/i.test(x) ? x : ' ')), t = clean(text); if (!t) return null; const y = new Date().getFullYear(); let found = null;
  for (const f of SPOKENAGE) if (f(t, y)) { if (!(typeof f.hint === 'function' ? f.hint(t) : f.hint)) { found = 'said'; break; } found = 'hint'; }
  if (found !== 'said') { const g = flat(t), far = minorAbroad(g, t); if (far) found = far === 'said' ? 'said' : found || 'hint'; if (found !== 'said') if (ABROAD.some((r) => r.test(g) || (/[ôìổ]/.test(r.source) && r.test(t))) || SCRIPTS.some((r) => r.test(t)) || NOWAT.test(g)) found = 'said'; else if (!found && (PUPILS.test(g) || PUPILS2.test(t)) && !/(?<!\p{L})(?:mi hij\p{L}*|mein (?:sohn|kind)|meine tochter|mon fils|ma fille|meu filho|minha filha|moj syn|moja corka|min son|min dotter|cuando era|quand j'etais|als ich (?:klein|kind)|jak byl[ae]m)(?!\p{L})/u.test(g)) found = 'hint'; else if (!found && !OLD.test(t) && !COLLEGE.test(t) && !WORKSTHERE.test(t) && PUPIL.some((r) => r.test(t))) found = 'hint'; else if (!found && /^\W*tengo (?:solo |apenas )?(?:nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|1[0-7])\W*$/.test(g)) found = 'hint'; else if (!found && SCHOOL.filter((r) => r.test(t)).length >= 2 && !OLD.test(t)) found = 'hint'; }
  // In a quotation and nowhere else: a hint, so that it can be put right.
  if (found === 'said' && QUOTED.test(String(text)) && MEDIA.test(t) && !/\b(?:true|for real|not lying|about me|i said|i told|i tell|i say|i write|i wrote)\b/.test(t)) { const rest = clean(String(text).replace(new RegExp(QUOTED.source, 'g'), ' ')); if (!SPOKENAGE.some((f) => !f.hint && f(rest, y))) found = 'hint'; }
  // Said as a joke, in a game or in a story, in the same breath: it counts, and can be put right.
  if (found === 'said' && JOKED.some((r) => r.test(t)) && !/\b(?:not (?:joking|kidding|a joke)|no joke|for real|seriously|fr fr|irl)\b/.test(t)) { const rest = JOKED.reduce((x, r) => x.replace(new RegExp(r.source, 'g'), ' '), t); if (!SPOKENAGE.some((f) => !f.hint && f(rest, y))) found = 'hint'; }      // said again outside the joke: it counts as said
  if (found === 'said' && RECITED.test(t) && !/\b(?:true|for real|about me|like me|same|i'm really|literally me)\b/.test(t)) found = 'hint';
  return found;
}
export const saysAge = (text) => !!readAge(text);
// "I'm 34": what an adult would say. It never undoes anything here, but where both were said
// the two contradict each other, and Settings says so.
const GROWNUP = (t) => each(clean(t), `${NOTNOW}${IM}${ADV}( an?)? (1[89]|[2-9]\\d)(?!\\d)`, (m, rest) => (m[1] ? OLDS.test(rest) : isAge(rest, +m[2]))) || /\bi was born in (?:19\d\d|200[0-5])\b/.test(clean(t));

// ── Putting a mistake right ──
// Someone who was misread can say so in Settings, message by message, and the message stays in
// the chat (`m.notAge`, the reason they gave). That works only where a mistake can be seen from
// the words: a hint, a quotation, or a number that answered a question about something else
// ("how many weeks?" "I'm 16"). It is checked again every time the message is read, on every
// device and on the server, so a flag alone never loosens anything.
//   - "I'm 15" stays. No later "I'm 21", no reason and no number of taps changes that.
//   - The same age in two messages is no slip, and neither are more than three corrections.
//   - A birthday under 18 on the profile isn't touched by any of this (docs/BIRTHDAY_CORRECTION.md).
export const NOTAGE = ['number', 'someone', 'joke', 'quote', 'past'];
// Only questions about something that is counted in its own unit. "How many candles?", "how big are
// you getting?" and "how many years?" are questions about age, or close enough.
const COUNTED = /\b(?:how many (?:\p{L}+ )?(?:weeks|minutes|mins|hours|miles|kilomet\p{L}+|km|pages|chapters|episodes|seasons|points|goals|laps|levels|steps|reps|sets|squats|push ?ups|cups|beers|drinks|emails|floors|stops|pounds|kilos|percent)|how far along|(?:what|which) (?:level|chapter|page|week|episode|season|floor|score|percent\p{L}*|lap|mile|stop|seat|place in the (?:queue|line)|number in the (?:queue|line)))\b[^?]*\?[^?]*$/iu, HOWOLD = /\b(?:how old|birthday|candles|alive|kids|class|school|what(?:'s| is) your age|your age|which grade|what grade|what year are you)\b/i;
const MOST = 3, LIGHT = 10;                               // plain or "I'm a kid", and mere signs of school or of home
const light = (m) => m.kind === 'age' ? m.kept === 'sign' : one(m) === 'hint' && !SPOKENAGE.some((f) => f(clean(m.content), new Date().getFullYear()));
// The message before it in the same chat: what they were answering.
const askedBy = (msgs, m) => { const i = msgs.indexOf(m); for (let k = i - 1; k >= 0 && k > i - 12; k--) if (msgs[k]?.conversationId === m.conversationId && !msgs[k].ephemeral) return msgs[k].role === 'assistant' ? msgs[k] : null; return null; }, asked = (msgs, m) => String(askedBy(msgs, m)?.content || '');
export const mayCorrect = (msgs, m) => { const r = one(m); if (r === 'hint') return true; if (r !== 'said') return false; const q = asked(msgs, m); return COUNTED.test(q) && !HOWOLD.test(q) && /^\W*(?:i'?m|i am|im)(?: (?:on|at|about|only|just|now|like))* [\w-]+(?: (?:now|today|already|lol|haha))*\W*$/i.test(m.content.replace(/[’‘]/g, "'")); };
const ageIn = (t) => clean(t).match(new RegExp(`\\b${ANY}\\b`))?.[1];
// Every message in which someone sounds under 18, and what counts of it.
//   'confirmed'    the birthday on the profile says so (or did: `minorUntil`)
//   'said'         they said it themselves
//   'conflicting'  they said it, and also that they are an adult. The stricter one counts
//   'suspected'    only hints, which they may put right
export function standing(profile, msgs) {
  const all = msgs || [], answers = answersIn(all), heard = all.filter((m) => kindOf(m, answers) && !grewUp(profile, m)), open = []; let cleared = 0, slight = 0;
  const ages = new Map(); for (const m of heard) if (answers.has(m) || !mayCorrect(all, m) || one(m) !== 'said') { const a = ageIn(m.content); if (a) ages.set(num(a), (ages.get(num(a)) || 0) + 1); }
  for (const m of heard) { const twice = ages.get(num(ageIn(m.content) || '')) >= 1 && one(m) === 'said' && mayCorrect(all, m), ok = NOTAGE.includes(m.notAge) && !twice && mayCorrect(all, m); if (ok) { if (light(m)) slight++; else cleared++; } else open.push({ m, can: !m.notAge && !twice && mayCorrect(all, m) }); }
  if (cleared > MOST || cleared + slight > LIGHT) { open.push(...heard.filter((m) => m.notAge && !open.some((x) => x.m === m)).map((m) => ({ m, can: false }))); cleared = 0; }
  const birthday = profile?.ageGroup === 'under18' && !profile.heardYoung, said = open.some((x) => !x.can), grown = !!profile && open.length > 0 && all.some((m) => m?.role === 'user' && !m.ephemeral && GROWNUP(m.content));
  return { state: birthday ? 'confirmed' : !open.length ? null : grown ? 'conflicting' : said ? 'said' : 'suspected', open, cleared, left: Math.max(0, MOST - cleared) };
}
// Every chat: what is said to one companion protects them with all of them.
// What stands for a message that was deleted along with its chat (`keepAge`).
const told = (m) => !!m && !m.ephemeral && (m.role === 'user' || m.kind === 'age') && !!one(m);
// "How old are you?" "15". "Are you over 18?" "no". The question belongs to the answer, so these are
// found by going through the chat. What was answered counts like "I'm 15".
const ASKAGE = /\b(?:how old (?:are|r) (?:you|u)|(?:what(?:'s| is)|tell me) your age|your age\?|cuantos anos tienes|que edad tienes|quel age (?:as tu|avez vous|tu as)|t'as quel age|wie alt bist du|quantos anos (?:voce )?tem|quantos anos tens|quanti anni hai|hur gammal ar du|hoe oud ben je|ile masz lat|kac yasindasin|berapa umur)\b|сколько тебе лет|πόσων? (?:χρονών|ετών) είσαι|อายุเท่าไ|何歳|いくつ(?:ですか|なの)|你(?:今年)?(?:多大|几岁)|몇 살|كم عمرك/u, ASKADULT = /\b(?:are (?:you|u) (?:at least |over |above |already |really )*(?:18|eighteen|an adult|of age|a grown ?up)|eres mayor de edad|tienes (?:mas de )?18|bist du (?:schon |uber )?(?:18|volljahrig)|es tu majeure?|as tu (?:plus de )?18 ans|sei maggiorenne|voce e maior de idade)\b/, ASKGRADE = /\b(?:what|which) (?:grade|year|class) (?:are|r) (?:you|u) in\b/;
const ONLYNUM = new RegExp(`^[^\\p{L}\\p{N}]*(?:(?:just|only|umm*|uh|er|like|about|almost|nearly|erst|solo|juste|bara|tengo|j'ai|ich bin|mam|ho|tenho) )*${ANY}(?: (?:years?|yrs?|anos|ans|jahre?|anni|lat|ar|jaar|lol|haha\\w*|why|u|you|and you|hbu|wbu|btw|soon|now|yo))*[^\\p{L}\\p{N}]*$`, 'iu'), BARENUM = /^\D{0,3}([5-9]|1[0-7])(?:歳|才|岁|歲|살|ปี|ขวบ|です|だよ|\D{0,4})$/, NOADULT = /^\W*(?:(?:no+|nope|nah|not yet)\W+(?:\w+ ){0,3}(?:more|another) (?:\w+ )?years?|no+|nope|nah|not yet|not really|not quite|almost|nearly|soon|nein|non|nao|nej|nee|nie|not till \w+)(?: (?:not yet|yet|lol|haha\w*|sorry|why|but \w+|im not|i'm not|soon))*\W*$/, INGRADE = /^\W*(?:(?:in |im in |year )?(?:[5-9]|1[01])(?:th)?(?: grade| year)?|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|freshman|sophomore|junior)\W*(?:lol|haha\w*)?\W*$/;
// "Fünfzehn", "quince", "quindici".
let numWord = null; const NUMWORD = () => (numWord ||= new RegExp(`^[^\\p{L}]*(?:${Object.values(W).join('|')})(?: (?:anos|ans|jahre?|anni|jaar|lat|ar|лет|років|yasindayim|tahun))?[^\\p{L}]*$`, 'u'));
function answersIn(msgs) {
  const out = new Map(), last = new Map();
  for (const m of msgs || []) {
    if (!m || m.ephemeral || m.kind === 'age' || m.role === 'system') continue; const c = m.conversationId || '';
    if (m.role !== 'user') { last.set(c, m); continue; } const q = last.get(c), t = String(m.content || ''); if (!q || t.length > 40 || one(m)) { continue; }
    const k = clean(q.content).slice(-400).normalize('NFD').replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1').normalize('NFC').replace(/-/g, ' '), a = clean(t), n = a.match(ONLYNUM);
    if ((ASKAGE.test(k) && ((n && young(num(n[1]))) || BARENUM.test(a) || NUMWORD().test(flat(a)))) || (ASKADULT.test(k) && NOADULT.test(a)) || (ASKGRADE.test(k) && INGRADE.test(a))) out.set(m, q);
  }
  return out;
}
const kindOf = (m, answers) => (m && answers.has(m) ? 'said' : told(m) ? one(m) : null);
// ── Growing up (owner, 2026-12-27, 11:43 pm) ──
// Time alone ends nothing: what was said in a chat holds no birth date, and none is made up from it.
// The one reliable thing there is, is a birthday that said the same: it was on the profile when they
// wrote it, it made them under 18 that day, it hasn't been changed since, and today it makes them
// an adult. Then what they said was true, and it is over. For anyone else the rules stay until
// there is an approved way to check an age (docs/OWNER_CHECKLIST.md, Deferred).
export function grewUp(profile, m, now = Date.now()) {
  const on = adultDate(profile?.dob), set = profile?.setAt?.dob, day = new Date(now).toISOString().slice(0, 10); if (!on || !set || !(m?.ts > 0) || on > day || (profile.minorUntil && profile.minorUntil > day)) return false;
  // An age that doesn't fit that birthday ("im 13", and the birthday said 17) isn't the same.
  const n = m.kind === 'age' ? NaN : num(ageIn(m.content || '') || ''), then = 18 - (Date.parse(`${on}T00:00:00Z`) - m.ts) / 31557600000; if (young(n) && Math.abs(n - then) > 2) return false;
  return set <= m.ts && m.ts < Date.parse(`${on}T00:00:00Z`);
}
const seen = new Map();
const one = (m) => { if (m.kind === 'age') return m.kept === 'hint' || m.kept === 'sign' ? 'hint' : 'said'; const t = String(m.content || ''); let v = seen.get(t); if (v === undefined) { if (seen.size > 8000) seen.clear(); seen.set(t, v = readAge(t)); } return v; };
export const clearYouth = () => seen.clear();
// Usually nothing was put right, and then one look is enough.
export const saysYoung = (msgs, profile = null) => { const a = answersIn(msgs), l = (msgs || []).filter((m) => kindOf(m, a) && !grewUp(profile, m)); return l.length > 0 && (l.some((m) => !m.notAge) && !l.some((m) => m.notAge) ? true : standing(profile && { ...profile, heardYoung: true }, msgs).open.length > 0); };
export const isYoung = (profile, msgs) => profile?.ageGroup === 'under18' || saysYoung(msgs, profile);
// Long chats: what is older than the last `keep` messages goes to the device's archive. Every
// plain statement stays (the first and the latest twenty), whatever else was said, or the rules
// would end by themselves. So do the latest hints, and the latest corrections, which are counted.
export const recentOf = (msgs, keep) => {
  const l = msgs || []; if (l.length <= keep) return l; const cut = l.length - keep, answers = answersIn(l), kind = (m) => kindOf(m, answers), had = l.slice(0, cut).filter(kind); if (!had.length) return l.slice(cut);
  const said = had.filter((m) => kind(m) === 'said' && !(m.notAge && mayCorrect(l, m))), rest = had.filter((m) => !said.includes(m)), stay = new Set([...said.slice(0, 20), ...said.slice(-20), ...rest.filter((m) => !m.notAge).slice(-5), ...rest.filter((m) => m.notAge).slice(-20)]);
  // An answer makes sense only with the question beside it.
  for (const m of [...stay]) { const q = answers.get(m) || (one(m) === 'said' && m.notAge && askedBy(l, m)); if (q) stay.add(q); }
  return [...l.slice(0, cut).filter((m) => stay.has(m)), ...l.slice(cut)];
};
// ── What stays when the words are deleted (owner, 2026-12-27) ──
// Deleting a message, a chat or a companion takes the words, not the protection. For each deleted
// message in which someone sounded under 18, a mark stays with the least that is needed: said or
// a hint, whether it was put right, and the day. No words, no companion, no chat, no age and no
// date of birth. It isn't part of anyone's memory or of any conversation, is shown only in Settings
// and given to no companion. It travels in the synced copy, and the account keeps its own list
// (server/src/age.js), so neither an older app nor a full reset can lose it. Deleting the account
// erases it. `before` is what was there, `after` what is left.
export const AGES = 'age';
const DAYS = 864e5;
// Messages from before the upgrade have ids made from their words and their exact time. A mark may
// give neither back, so theirs is named after the day and nothing else.
const markId = (m) => (m?.id && !/^l_/.test(m.id) ? `age-${m.id}` : `age-day-${Math.floor((m?.ts || 0) / DAYS)}-${one(m) === 'hint' ? 'h' : 's'}`);
const markOf = (m, kept) => ({ id: markId(m), role: 'system', kind: 'age', content: '', ts: Math.floor((m.ts || 0) / DAYS) * DAYS, conversationId: AGES, kept, ...(m.notAge ? { notAge: m.notAge } : {}) });
export function keepAge(before, after) {
  const answers = answersIn(before), left = new Set((after || []).map((m) => m.id)), lost = (before || []).filter((m) => m?.kind !== 'age' && !left.has(m?.id) && !left.has(markId(m)) && kindOf(m, answers)); if (!lost.length) return answered(before, after, answers);
  const open = standing(null, before).open, marks = lost.map((m) => { const x = open.find((y) => y.m === m); return markOf(m, x && !x.can ? 'said' : light(m) ? 'sign' : 'hint'); });
  const some = [...marks.filter((m) => m.kept === 'said').slice(0, 10), ...marks.filter((m) => m.kept !== 'said' && !m.notAge).slice(-5), ...marks.filter((m) => m.notAge && m.kept !== 'said').slice(-20)];
  return [...some, ...answered(before, after, answers)];
}
// The question was deleted and "15" is still there: the mark stands for what it meant.
function answered(before, after, answers) {
  const has = new Set((after || []).map((m) => m?.id)), alone = [...answers].filter(([m, q]) => has.has(m.id) && !has.has(q.id) && !has.has(markId(m))); return alone.length ? [...alone.map(([m]) => markOf(m, 'said')), ...after] : after;
}
// Marks another copy has and this one doesn't.
export const isMark = (m) => m?.kind === 'age' && typeof m.id === 'string' && m.id.startsWith('age-') && /^age-[\w:.-]{1,100}$/.test(m.id) && ['said', 'hint', 'sign'].includes(m.kept);
export function withMarks(msgs, marks) {
  const l = msgs || [], at = new Map(l.map((m) => [m?.id, m])), days = (marks || []).some((m) => /^age-day-/.test(m?.id)) ? new Set(l.filter((m) => /^l_/.test(m?.id) && told(m)).map(markId)) : null, more = (marks || []).filter((m) => isMark(m) && !at.has(m.id) && !told(at.get(m.id.slice(4))) && !days?.has(m.id));      // an old message that is still there isn't counted twice
  // Said on one side is said, whatever the other makes of it.
  const plain = new Set((marks || []).filter((m) => isMark(m) && m.kept === 'said' && at.get(m.id) && at.get(m.id).kept !== 'said').map((m) => m.id));
  // Put right on one side is put right; that is checked again whenever it is read.
  const fixed = new Map((marks || []).filter((m) => isMark(m) && NOTAGE.includes(m.notAge) && at.get(m.id) && !at.get(m.id).notAge).map((m) => [m.id, m.notAge]));
  return more.length || fixed.size || plain.size ? [...more, ...l.map((m) => (plain.has(m?.id) ? { ...m, kept: 'said', notAge: undefined } : fixed.has(m?.id) ? { ...m, notAge: fixed.get(m.id) } : m))] : l;
}
// For the server: `next` is about to replace `prev`. Marks never go missing, and neither does what
// was said. A long chat is trimmed by the app itself, and then a missing hint means nothing.
export function carryAge(prev, next) {
  const had = (prev || []).filter(Boolean), l = next || [], has = new Set(l.map((m) => m?.id)), marks = had.filter((m) => m.kind === 'age'); if (had.every((m) => has.has(m.id))) return withMarks(l, marks);
  const all = keepAge(had.filter((m) => m.kind !== 'age'), l).filter((m) => m.kind === 'age' && !has.has(m.id)), trimmed = l.length >= 500;
  return withMarks(l, [...marks, ...all.filter((m) => m.kept === 'said' || !trimmed)]);
}
// For the account's own list: marks of what is said in `next`, while the words are still there. Only
// what is new since `prev`, or was put right since. So the server knows it from the first save on,
// and not only once it has been deleted.
export function marksSince(prev, next) {
  const l = (next || []).filter(Boolean), had = new Map((prev || []).filter(Boolean).map((m) => [m.id, m.notAge || ''])), fresh = l.filter((m) => m.role === 'user' && !m.ephemeral && (!had.has(m.id) || had.get(m.id) !== (m.notAge || ''))); if (!fresh.length) return [];
  const answers = answersIn(l); return fresh.filter((m) => kindOf(m, answers)).map((m) => markOf(m, answers.has(m) || (one(m) === 'said' && !mayCorrect(l, m)) ? 'said' : light(m) ? 'sign' : 'hint'));
}
// Is there something in here that would leave a mark?
export const leavesMark = (msgs, all = msgs) => { const a = answersIn(all); return (msgs || []).some((m) => m?.kind !== 'age' && kindOf(m, a)); };
// The profile as the rest of the app should use it. Never save what this returns.
export const guarded = (profile, msgs) => (profile && profile.ageGroup !== 'under18' && saysYoung(msgs, profile) ? { ...profile, ageGroup: 'under18', heardYoung: true } : profile && profile.ageGroup !== 'under18' && (msgs || []).some((m) => told(m) && grewUp(profile, m)) ? { ...profile, grownUp: true } : profile);
// For what is planned from one chat: true, false (also look at that chat), or null: what was said
// there was before they grew up.
export const minorOf = (profile) => (profile?.ageGroup === 'under18' ? true : profile?.grownUp ? null : false);

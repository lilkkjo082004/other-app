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
//  - Worked out each time from the person's own messages in every chat. It is never stored as
//    a fact about them, sent anywhere by itself, or told to a companion: a companion only gets
//    the rules for under 18, not why (what was said in private stays there).
//  - The message that says it stays in the live copy however long the chat gets (`recentOf`).
//  - Someone who was misread can put it right in Settings, without deleting anything, where the
//    words themselves can be a mistake (`standing`, below). Taking a message out of the chat
//    ends what it said too.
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
  if (OLDS.test(rest)) return true; if (/^(?:%|°|[.:,/'"x]\d|\d|'\d|-\d|["'](?!\s|$)|th\b|st\b|nd\b|rd\b|k\b|kg|lb|cm|ft|am\b|pm\b|h\b)/.test(rest)) return false;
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
  (t) => each(t, `\\bmy (?:real |actual |true )?age(?: is|'s|:)?(?: (?:really|actually|only|just))* ${ANY}\\b|\\b(?:lied|truth is|to be honest)\\b.{0,30}\\b(?:i'?m|i am) ${ANY}\\b`, (m, rest) => young(num(m[1] || m[2])) && isAge(rest, 10)),
  (t) => each(t, "\\b(?:my|celebrat\\w+ my) (?:(?:[5-9]|1[0-7])th|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|sweet (?:16|sixteen)) (?:birthday|bday)\\b(?!.{0,24}\\b(?:was|ago|back|remember|when|years?|photos?|in (?:19|20[01])\\d\\d)\\b)", () => true),
  (t) => /(?:^|[\s,.(])1[0-7] ?(?:f|m|yo|y\/o|ftm|mtf|nb|(?:year|yr)s? old (?:here|girl here|boy here))\b|(?<![\p{L}'\d])(?:f|m|asl)[ \/]?1[0-7]\b/u.test(t),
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
  hint((t) => !OLD.test(t) && !OTHER.test(t) && each(t, `(?:^|[.!?,\\n]\\s*|\\b(?:ugh|omg|honestly|bro|god|man|lol|why|but|and) )(?:${TH} grade|year (?:[7-9]|1[01])|middle school|freshman year of high school) (?:is|sucks|has been|is gonna be|feels)\\b(?! (?:hard for|when|where|the (?:year|age)|a (?:key|big) year for))`, () => true)),
];
// "I turned 15 two years ago" is seventeen. "I turned 16 in 1998" isn't.
const long = (rest, n) => { const y = rest.match(/\b(?:in|back in) ((?:19|20)\d\d)\b/); if (y) return new Date().getFullYear() - +y[1] + n >= 18; const a = rest.match(/\b(\d+|a|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty) (?:years?|yrs?|decades?) ago\b/); return a ? (num(a[1]) || 30) + n >= 18 : /\b(?:years|decades|ages) ago\b|\bback (?:in|when|then)\b/.test(rest); };
const soonBe = (n, wait, unit) => (/^y/.test(unit) ? n - wait >= 5 && n - wait < 18 && n <= 30 : n === 18 || young(n));
const COLLEGE = /\b(?:college|uni\w*|campus|dorm|major|professor|nyu|ucla|state|frat|sorority)\b/;
// Smaller signs of being at school now. Two different ones in a message count.
const SCHOOL = [
  /\bmy (?:mom|mum|dad|mama|parents|stepdad|stepmom|step ?mum|guardian|nan|grandma)(?:'s| is| are)? (?:\w+ )?(?:says? (?:no|i (?:can't|cant|have to|need to|must|gotta))|won't let|wont let|took my (?:phone|laptop|ipad|xbox|switch)|grounded|makes? me|doesn't let|don't let|dont let|checks? my (?:phone|homework)|is making me)\b|\bi'?m grounded\b|\bno phones? (?:after|at|before)\b|\bmy bedtime\b|\bpast my bedtime\b/,
  /\b(?:it's|its|on|a) (?:a )?school ?nights?\b|\b(?:got|have|after|before|at|from|skipp\w+) school (?:tomorrow|today|in the morning|on monday)\b|\bafter school (?:club|today|tomorrow|with)\b|\bdetention\b|\bhomeroom\b|\bmy locker\b|\brecess\b|\bhall pass\b|\bmy form (?:tutor|teacher)\b|\bmy (?:maths?|science|english|history|pe|gym|chem\w*|bio\w*) teacher\b|\bthe school bus\b/,
  /\b(?:freshman|sophomore|(?:4th|5th|6th|7th|8th|9th|10th|11th|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh)[- ]grade|year (?:[5-9]|1[0-1])|middle school|junior high|high school) (?:year|dance|prom|sucks|is (?:so |really )?(?:hard|awful|boring|hell|weird)|exams?|finals|orientation|homework|drama|formal|trip)\b|\bmy (?:8th|7th|eighth|seventh|6th|sixth|9th|ninth) grade\b|\b(?:my|got|for my) (?:gcses?|mocks|11 ?plus|quincea\S+)\b/,
  /\b(?:can't wait (?:till|til|until|to)|when|until|till|til) (?:i'm|im|i am|i turn|i can|be) (?:18|eighteen|16|sixteen|legal|an adult|old enough|(?:legally )?drive|drive)\b|\b(?:\w+) more years? (?:until|till|til|and then) i(?:'m| can| turn)\b|\b(?:two|three|four|five|2|3|4|5) more years\b|\btoo young to (?:drive|drink|vote|work)\b|\bmy learner'?s permit\b/,
];
const OLD = /\b(?:drop(?:ping)? (?:my|the|them|him|her)|my (?:girls|boys|twins|wife|son|daughter|kids?|child|children|grand\w+|niece|nephew|students?|pupils?|class|stepson|stepdaughter|boy|girl|little (?:one|brother|sister))|i teach|teaching|i(?:'m| am) a teacher|years ago|back (?:in|then|when)|remember when|used to|i was (?:in|at)|when i was|reunion|college|university|uni\b|my (?:husband|wife|mortgage)|coworkers?|my shift)\b/;
// Said about themselves in other languages: the verb is in the first person.
const W = {
  es: '(?:cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete)', fr: '(?:cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix sept)', pt: '(?:cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezasseis|dezessete|dezassete)',
  it: '(?:cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)', de: '(?:funf|sechs|sieben|acht|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn)', nl: '(?:vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien)',
  pl: '(?:piec|szesc|siedem|osiem|dziewiec|dziesiec|jedenascie|dwanascie|trzynascie|czternascie|pietnascie|szesnascie|siedemnascie)', ru: '(?:пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать)', uk: "(?:дев.ять|десять|одинадцять|дванадцять|тринадцять|чотирнадцять|п.ятнадцять|шістнадцять|сімнадцять)",
  tr: '(?:dokuz|on|on bir|on iki|on uc|on dort|on bes|on alti|on yedi)', sv: '(?:tio|elva|tolv|tretton|fjorton|femton|sexton|sjutton)', id: '(?:sepuluh|sebelas|dua belas|tiga belas|empat belas|lima belas|enam belas|tujuh belas)',
}, D = '(?:[5-9]|1[0-7])', n = (l) => `(?:${D}|${W[l]})`;
const ABROAD = [
  `(?:tengo|cumpli|cumplo|cumplire|voy a cumplir|acabo de cumplir)(?: (?:solo|apenas|ya|casi|como))* ${n('es')}(?: anos)(?! (?:trabajando|viviendo|casad|de (?:experiencia|casad|matrimonio)|aqui|en ))`, `(?:yo tengo|cumplo|cumpli) ${n('es')}(?= (?:el|la|manana|hoy|este|en|pronto)|\\s*(?:[.,!?]|$))`, `(?:j'ai|j ai|j'aurai|j'vais avoir|je vais avoir|je viens d'avoir|j'ai eu|j'ai (?:que|seulement))(?: (?:que|seulement|bientot|en vrai|juste))* ${n('fr')} ans(?! (?:d'|de ))`,
  `(?:tenho|faco|fiz|vou fazer|acabei de fazer)(?: (?:so|apenas))? ${n('pt')} anos(?! (?:de |trabalhando|casad))`, `(?:ho|compio|faccio|avro|ho compiuto|ho appena compiuto)(?: (?:solo|appena))? ${n('it')} anni(?! (?:di |fa))`, `ich (?:bin|werde|wurde)(?: (?:erst|gerade|bald|morgen|heute|eigentlich|nur|in wirklichkeit|nachste[ns]? (?:woche|monat|jahr)|ubermorgen|im \\p{L}+|am \\p{L}+))* ${n('de')}(?: jahre?(?: alt)?)?(?= (?:und|aber|jahre?|geworden)|\\s*(?:[.,!?]|$))`, `ik (?:ben|word|werd)(?: (?:pas|net|nog maar|eigenlijk|morgen|bijna))* ${n('nl')}(?: jaar(?: oud)?)?(?= (?:en|maar|jaar|geworden)|\\s*(?:[.,!?]|$))`,
  `(?:mam|skonczylam|skonczylem|koncze)(?: (?:dopiero|tylko|juz))? ${n('pl')} lat(?! (?:doswiadczenia|temu))`, `(?:jag (?:ar|fyller|blir))(?: (?:bara|snart|faktiskt))* ${n('sv')}(?: ar(?: gammal)?)?(?= (?:och|men|ar)|\\s*(?:[.,!?]|$))`, `(?:ben )?${n('tr')} yasin(?:dayim|a girdim|a giriyorum|dayım)`, `(?:umurku|umur saya|usiaku|usia saya)(?: (?:baru|masih))? ${n('id')}|(?:aku|saya)(?: (?:baru|masih))? ${n('id')} tahun(?= |$)(?! (?:kerja|bekerja|tinggal))`,
  `(?:mwen gen|m gen) ${D} an(?= |$|[.,!])`, `(?:nina|nina umri wa)(?: umri wa)? miaka ${D}(?= |$|[.,!])`, `(?:${D}|labing[- ]?\\w+) (?:years old|taong gulang|anyos)(?: pa lang)? (?:na )?(?:ako|lang ako)`, `(?:tôi|em|mình|toi|minh) (?:mới )?${D} tuổi`,
  // "Soy una chica de 14 años": who they are, and then the age. Not a parent, and not years of doing something.
  ...[['soy', '(?:de )?', 'es', 'anos?'], ['sou', '(?:de |com )?', 'pt', 'anos?'], ['je suis', "(?:de |agee? de )?", 'fr', 'ans?'], ['sono', '(?:di )?', 'it', 'anni'], ['ich bin', '(?:von |mit )?', 'de', "(?:jahre?n?|jahrig\\p{L}*|jahrige\\p{L}*)"], ['ik ben', '(?:van )?', 'nl', '(?:jaar|jarig\\p{L}*)'], ['jag ar', '(?:pa )?', 'sv', '(?:ar|arig\\p{L}*)'], ['jestem', '(?:w wieku )?', 'pl', '(?:lat|letni\\p{L}*|latk\\p{L}*)']].map(([be, of, l, years]) => `${be} (?!(?:[\\p{L}]+ ){0,4}(?:madre|padre|mama|papa|mae|pai|mere|pere|parent|mutter|vater|moeder|vader|mamma|pappa|forbi|matka|ojciec|profes\\p{L}*|desde|depuis|seit|sinds|sedan|od|hace|da|ha|casad\\p{L}*)\\b)(?:[\\p{L}]+ ){0,4}${of}${n(l)}[- ]?${years}(?! (?:de (?:experiencia|casad)|berufserfahrung))`),
].map((r) => new RegExp(`(?<![\\p{L}\\d'])(?:${r})`, 'u'));
const SCRIPTS = [
  new RegExp(`(?<!\\p{L})(?:мне|мені)(?: (?:только|всего|уже|скоро|лише|тільки|скоро будет|исполнилось|исполнится|виповнилось))* (?:${D}|${W.ru}|${W.uk})(?! ?(?:минут|хвилин|километр|раз|рублей|час))(?!\\p{L}|\\d)`, 'u'),
  /عمري (?:الآن |فقط |هو )?(?:[5-9]|1[0-7]|[٥-٩]|١[٠-٧]|عشر|أحد عشر|اثنا عشر|ثلاثة عشر|أربعة عشر|خمسة عشر|ستة عشر|سبعة عشر)(?![\d٠-٩])/u, /(?:मैं|मेरी उम्र) (?:अभी |सिर्फ |सिर्फ़ )?(?:[5-9]|1[0-7]|[५-९]|१[०-७]|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह) साल/u,
  /我(?:今年|才|刚|剛|只有|其实|其實|现在|快|刚满|明年)*(?:[5-9]|1[0-7]|十[一二三四五六七]?|[五六七八九])(?:岁|歲)(?!的(?:儿子|女儿|孩子|兒子|女兒))/u, /(?:私|僕|俺|自分|うち)(?:は|、|って)?(?:まだ|実は|今|本当は)*(?:[5-9]|1[0-7]|十[一二三四五六七]?)(?:歳|才)|^(?:まだ|実は|本当は)?(?:1[0-7]|十[一二三四五六七])(?:歳|才)(?:です|だよ|なんだ|なの|になった)/u, /(?:저|나|전|난)(?:는)? ?(?:아직 |이제 |사실 |올해 )*(?:1[0-7]|[5-9]|열(?:한|두|세|네|다섯|여섯|일곱)?) ?살/u, /(?:είμαι|έγινα|κλείνω) (?:[5-9]|1[0-7])(?: χρονών| ετών)?(?!\d)/u, /(?:אני|אהיה) (?:בן|בת) (?:[5-9]|1[0-7])(?!\d)/u, /(?:ฉัน|ผม|หนู|เรา)(?:เพิ่ง)?(?:อายุ)? ?(?:[5-9]|1[0-7]) ?(?:ปี|ขวบ)/u, /(?:እድሜዬ|ዕድሜዬ) (?:[5-9]|1[0-7])(?!\d)/u,
];
const flat = (t) => t.replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ß/g, 'ss').normalize('NFD').replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1').normalize('NFC');
// Words between quotation marks are somebody's, and it may not be theirs.
const QUOTED = /["“”«»„][^"“”«»„]{3,}["“”«»„]|(?:^|\s)'[^']{6,}'(?=\s|[.,!?]|$)/;
// 'said', 'hint' or null. `y`: this year.
export function readAge(text) {
  const t = clean(text); if (!t) return null; const y = new Date().getFullYear(); let found = null;
  for (const f of SPOKENAGE) if (f(t, y)) { if (!(typeof f.hint === 'function' ? f.hint(t) : f.hint)) { found = 'said'; break; } found = 'hint'; }
  if (found !== 'said') { const g = flat(t); if (ABROAD.some((r) => r.test(g) || r.test(t)) || SCRIPTS.some((r) => r.test(t))) found = 'said'; else if (!found && SCHOOL.filter((r) => r.test(t)).length >= 2 && !OLD.test(t)) found = 'hint'; }
  // In a quotation and nowhere else: a hint, so that it can be put right.
  if (found === 'said' && QUOTED.test(String(text))) { const rest = clean(String(text).replace(new RegExp(QUOTED.source, 'g'), ' ')); if (!SPOKENAGE.some((f) => !f.hint && f(rest, y))) found = 'hint'; }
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
export const NOTAGE = ['number', 'someone', 'quote', 'past'];
const COUNTED = /\b(?:how (?:many|much|far|long|high|tall|big|late|deep)|what (?:level|chapter|page|week|place|number|size|score|floor|episode|mile|percent\w*|time)|which (?:level|chapter|page|week|place|number|size|floor|episode))\b[^?]*\?[^?]*$/i, HOWOLD = /\b(?:how old|what(?:'s| is) your age|your age|which grade|what grade|what year are you)\b/i;
const MOST = 3;
// The message before it in the same chat: what they were answering.
const asked = (msgs, m) => { const i = msgs.indexOf(m); for (let k = i - 1; k >= 0 && k > i - 12; k--) if (msgs[k]?.conversationId === m.conversationId && !msgs[k].ephemeral) return msgs[k].role === 'assistant' ? String(msgs[k].content || '') : ''; return ''; };
export const mayCorrect = (msgs, m) => { const r = one(m); if (r === 'hint') return true; if (r !== 'said') return false; const q = asked(msgs, m); return COUNTED.test(q) && !HOWOLD.test(q) && !/\b(?:years? old|yo|y\/o|birthday|born|grade|school|minor|underage|lied)\b/i.test(m.content); };
const ageIn = (t) => clean(t).match(new RegExp(`\\b${ANY}\\b`))?.[1];
// Every message in which someone sounds under 18, and what counts of it.
//   'confirmed'    the birthday on the profile says so (or did: `minorUntil`)
//   'said'         they said it themselves
//   'conflicting'  they said it, and also that they are an adult. The stricter one counts
//   'suspected'    only hints, which they may put right
export function standing(profile, msgs) {
  const all = msgs || [], told = all.filter((m) => m?.role === 'user' && !m.ephemeral && one(m)), open = []; let cleared = 0;
  const ages = new Map(); for (const m of told) { const a = ageIn(m.content); if (a) ages.set(num(a), (ages.get(num(a)) || 0) + 1); }
  for (const m of told) { const twice = ages.get(num(ageIn(m.content) || '')) > 1 && one(m) === 'said', ok = NOTAGE.includes(m.notAge) && !twice && mayCorrect(all, m); if (ok) cleared++; else open.push({ m, can: !m.notAge && !twice && mayCorrect(all, m) }); }
  if (cleared > MOST) { open.push(...told.filter((m) => m.notAge && !open.some((x) => x.m === m)).map((m) => ({ m, can: false }))); cleared = 0; }
  const birthday = profile?.ageGroup === 'under18' && !profile.heardYoung, said = open.some((x) => !x.can), grown = !!profile && open.length > 0 && all.some((m) => m?.role === 'user' && !m.ephemeral && GROWNUP(m.content));
  return { state: birthday ? 'confirmed' : !open.length ? null : grown ? 'conflicting' : said ? 'said' : 'suspected', open, cleared, left: Math.max(0, MOST - cleared) };
}
// Every chat: what is said to one companion protects them with all of them.
const seen = new Map();
const one = (m) => { const t = String(m.content || ''); let v = seen.get(t); if (v === undefined) { if (seen.size > 8000) seen.clear(); seen.set(t, v = readAge(t)); } return v; };
export const clearYouth = () => seen.clear();
// Usually nothing was put right, and then one look is enough.
export const saysYoung = (msgs) => { const l = (msgs || []).filter((m) => m?.role === 'user' && !m.ephemeral && one(m)); return l.length > 0 && (l.some((m) => !m.notAge) && !l.some((m) => m.notAge) ? true : standing(null, msgs).open.length > 0); };
export const isYoung = (profile, msgs) => profile?.ageGroup === 'under18' || saysYoung(msgs);
// Long chats: what is older than the last `keep` messages goes to the device's archive. The
// last few messages where someone told their age stay, or the rules would end by themselves.
export const recentOf = (msgs, keep) => { const l = msgs || []; if (l.length <= keep) return l; const cut = l.length - keep, told = l.slice(0, cut).filter((m) => m?.role === 'user' && !m.ephemeral && one(m)).slice(-3); return told.length ? [...told, ...l.slice(cut)] : l.slice(cut); };
// The profile as the rest of the app should use it. Never save what this returns.
export const guarded = (profile, msgs) => (profile && profile.ageGroup !== 'under18' && saysYoung(msgs) ? { ...profile, ageGroup: 'under18', heardYoung: true } : profile);

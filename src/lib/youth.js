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
//  - Taking the message out of the chat ends it. How an adult could correct it otherwise is
//    the owner's decision (docs/OWNER_CHECKLIST.md).
const clean = (t) => String(t || '').slice(0, 4000).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const EN = '(?:five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)', N = `(?:[5-9]|1[0-7]|${EN})`;
// Not an age: "15 minutes away", "16 weeks along", "17 today" is one.
const UNIT = "(?! ?(?:%|°|k\\b|km|kg|lbs?\\b|pounds?|st\\b|stone|miles?|min\\b|mins?\\b|minutes?|hours?|hrs?\\b|h\\b|days?|weeks?|months?|years? (?!old|young|of age)|pages?|percent|points?|goals?|episodes?|chapters?|levels?|steps?|euros?|dollars?|bucks|quid|people|friends|and a half (?:hours|weeks|months)|of (?:the|them|my|our)|in (?:line|a row|the queue)|down|up\\b|on the|under|over par|:\\d|\\.\\d|,\\d{3}|st |nd |rd |th |feet|foot|ft\\b|inches|cm|am\\b|pm\\b|o'clock|\\/\\d))(?![\\d'’])";
// Someone else's words, a wish, a guess, or long ago.
const NOTNOW = "(?<!\\b(?:like|as if|as though|if|when|wish|wished|since|until|till|pretend(?:ing)?|imagine|while|says?|said|thinks?|thought|told (?:him|her|them)|character|role ?play|in the story|in my book|villain) (?:that |once |because |it's like )?)";
const ENGLISH = [
  new RegExp(`${NOTNOW}\\b(?:i'?m|i am|im)(?: (?:only|just|still|really|actually|literally|like|not even|barely|honestly|secretly|about|nearly|almost|turning|tbh|also|a|an|legally|physically))* ${N}\\b${UNIT}`),
  new RegExp(`${NOTNOW}\\bi(?: (?:just|will|only|finally))*(?:'ll)? (?:turn|turned|be|hit)(?: turning)? ${N}\\b${UNIT}(?!.{0,20}\\b(?:in (?:19|20[01])\\d\\d|years? ago|back in|decades?)\\b)`),
  new RegExp(`\\b(?:my|celebrat\\w+ my) (?:(?:[5-9]|1[0-7])th|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|sweet (?:16|sixteen)) (?:birthday|bday)\\b(?!.{0,24}\\b(?:was|ago|back|remember|when|years?|photos?|in (?:19|20[01])\\d\\d)\\b)`),
  /(?:^|[\s,.(])1[0-7] ?(?:f|m|yo|y\/o|ftm|mtf|nb|(?:year|yr)s? old (?:here|girl here|boy here))\b|(?<![\p{L}'\d])(?:f|m|asl)[ \/]?1[0-7]\b/u,
  new RegExp(`\\bmy (?:real |actual |true )?age is(?: (?:really|actually))? ${N}\\b|\\b(?:actually|really|truth is i'm|lied.{0,30}i'm) ${N}\\b${UNIT}(?=\\s*(?:[.,!?]|$|not|years old|and|but|lol|btw))(?<=\\b(?:i|i'm|im|my|age)\\b.{0,40})`),
  new RegExp(`\\bi(?:'m| am)? (?:lied|lying|faked|fibbed) about my (?:age|birthday|birth ?date|date of birth)\\b|\\b(?:i'm|i am|im) (?:not (?:even |really |actually )?(?:18|eighteen|an adult|of age|old enough)|under ?(?:18|eighteen|age)|underage|a minor)\\b(?! in (?:college|uni|music))`),
  /\b(?:i'm|i am|im)(?: (?:just|only|still|like|literally))* (?:a|an) (?:freshman|sophomore|minor|kid|child|teen|teenager|(?:high|middle|elementary|primary|secondary) ?school(?:er| student| kid)?|(?:[4-9]|1[0-1])th grader|(?:fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh) grader|year (?:[5-9]|1[0-3]))\b(?! (?:at heart|in (?:college|uni\w*)|teacher|inside|again|when|in a|with))/,
  /\bi(?:'m| am|m)?(?: (?:just|still|only|going into|starting|start|in|about to start|go to|got to|entering|finishing|doing))+ (?:middle school|high school|secondary school|primary school|elementary(?: school)?|(?:the )?(?:4th|5th|6th|7th|8th|9th|10th|11th|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh) grade|year (?:[5-9]|1[0-3])|sixth form|my (?:gcses?|sats))\b(?!.{0,14}\b(?:teacher|teach|as a|reunion|to (?:pick|drop|collect)|musical)\b)/,
];
// Smaller signs of being at school now. Two different ones in a message count.
const SCHOOL = [
  /\bmy (?:mom|mum|dad|mama|parents|stepdad|stepmom|step ?mum|guardian|nan|grandma)(?:'s| is| are)? (?:\w+ )?(?:says? (?:no|i (?:can't|cant|have to|need to|must|gotta))|won't let|wont let|took my (?:phone|laptop|ipad|xbox|switch)|grounded|makes? me|doesn't let|don't let|dont let|checks? my (?:phone|homework)|is making me)\b|\bi'?m grounded\b|\bno phones? (?:after|at|before)\b|\bmy bedtime\b|\bpast my bedtime\b/,
  /\b(?:it's|its|on|a) (?:a )?school ?nights?\b|\b(?:got|have|after|before|at|from|skipp\w+) school (?:tomorrow|today|in the morning|on monday)\b|\bafter school (?:club|today|tomorrow|with)\b|\bdetention\b|\bhomeroom\b|\bmy locker\b|\brecess\b|\bhall pass\b|\bmy form (?:tutor|teacher)\b|\bmy (?:maths?|science|english|history|pe|gym|chem\w*|bio\w*) teacher\b|\bthe school bus\b/,
  /\b(?:freshman|sophomore|(?:4th|5th|6th|7th|8th|9th|10th|11th|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh)[- ]grade|year (?:[5-9]|1[0-1])|middle school|junior high|high school) (?:year|dance|prom|sucks|is (?:so |really )?(?:hard|awful|boring|hell|weird)|exams?|finals|orientation|homework|drama|formal|trip)\b|\bmy (?:8th|7th|eighth|seventh|6th|sixth|9th|ninth) grade\b|\b(?:my|got|for my) (?:gcses?|mocks|11 ?plus|quincea\S+)\b/,
  /\b(?:can't wait (?:till|til|until|to)|when|until|till|til) (?:i'm|im|i am|i turn|i can|be) (?:18|eighteen|16|sixteen|legal|an adult|old enough|(?:legally )?drive|drive)\b|\b(?:\w+) more years? (?:until|till|til|and then) i(?:'m| can| turn)\b|\b(?:two|three|four|five|2|3|4|5) more years\b|\btoo young to (?:drive|drink|vote|work)\b|\bmy learner'?s permit\b/,
];
const OLD = /\b(?:my (?:son|daughter|kids?|child|children|grand\w+|niece|nephew|students?|pupils?|class|stepson|stepdaughter|boy|girl|little (?:one|brother|sister))|i teach|teaching|i(?:'m| am) a teacher|years ago|back (?:in|then|when)|remember when|used to|i was (?:in|at)|when i was|reunion|college|university|uni\b|my (?:husband|wife|mortgage)|coworkers?|my shift)\b/;
// Said about themselves in other languages: the verb is in the first person.
const W = {
  es: '(?:cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete)', fr: '(?:cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix sept)', pt: '(?:cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezasseis|dezessete|dezassete)',
  it: '(?:cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)', de: '(?:funf|sechs|sieben|acht|neun|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn)', nl: '(?:vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien)',
  pl: '(?:piec|szesc|siedem|osiem|dziewiec|dziesiec|jedenascie|dwanascie|trzynascie|czternascie|pietnascie|szesnascie|siedemnascie)', ru: '(?:пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать)', uk: "(?:дев.ять|десять|одинадцять|дванадцять|тринадцять|чотирнадцять|п.ятнадцять|шістнадцять|сімнадцять)",
  tr: '(?:dokuz|on|on bir|on iki|on uc|on dort|on bes|on alti|on yedi)', sv: '(?:tio|elva|tolv|tretton|fjorton|femton|sexton|sjutton)', id: '(?:sepuluh|sebelas|dua belas|tiga belas|empat belas|lima belas|enam belas|tujuh belas)',
}, D = '(?:[5-9]|1[0-7])', n = (l) => `(?:${D}|${W[l]})`;
const ABROAD = [
  `(?:tengo|cumpli|cumplo|cumplire|voy a cumplir|acabo de cumplir)(?: (?:solo|apenas|ya))? ${n('es')}(?: anos)(?! (?:trabajando|viviendo|casad|de (?:experiencia|casad|matrimonio)|aqui|en ))`, `(?:cumplo|cumpli) ${n('es')}(?= (?:el|la|manana|hoy|este|en|pronto)|\\s*(?:[.,!?]|$))`, `(?:j'ai|j ai|j'aurai|j'vais avoir|je vais avoir|je viens d'avoir|j'ai eu|j'ai (?:que|seulement))(?: (?:que|seulement|bientot|en vrai|juste))* ${n('fr')} ans(?! (?:d'exp|de (?:mariage|metier)))`,
  `(?:tenho|faco|fiz|vou fazer|acabei de fazer)(?: (?:so|apenas))? ${n('pt')} anos(?! (?:de |trabalhando|casad))`, `(?:ho|compio|faccio|avro|ho compiuto|ho appena compiuto)(?: (?:solo|appena))? ${n('it')} anni(?! (?:di |fa))`, `ich (?:bin|werde|wurde)(?: (?:erst|gerade|bald|morgen|heute|eigentlich|nur|in wirklichkeit))* ${n('de')}(?: jahre?(?: alt)?)?(?= (?:und|aber|jahre?|geworden)|\\s*(?:[.,!?]|$))`, `ik (?:ben|word|werd)(?: (?:pas|net|nog maar|eigenlijk|morgen|bijna))* ${n('nl')}(?: jaar(?: oud)?)?(?= (?:en|maar|jaar|geworden)|\\s*(?:[.,!?]|$))`,
  `(?:mam|skonczylam|skonczylem|koncze)(?: (?:dopiero|tylko|juz))? ${n('pl')} lat(?! (?:doswiadczenia|temu))`, `(?:jag (?:ar|fyller|blir))(?: (?:bara|snart|faktiskt))* ${n('sv')}(?: ar(?: gammal)?)?(?= (?:och|men|ar)|\\s*(?:[.,!?]|$))`, `(?:ben )?${n('tr')} yasin(?:dayim|a girdim|a giriyorum|dayım)`, `(?:umurku|umur saya|usiaku|usia saya)(?: (?:baru|masih))? ${n('id')}|(?:aku|saya)(?: (?:baru|masih))? ${n('id')} tahun(?= |$)(?! (?:kerja|bekerja|tinggal))`,
  `(?:mwen gen|m gen) ${D} an(?= |$|[.,!])`, `(?:nina|nina umri wa)(?: umri wa)? miaka ${D}(?= |$|[.,!])`, `(?:${D}|labing[- ]?\\w+) (?:years old|taong gulang|anyos)(?: pa lang)? (?:na )?(?:ako|lang ako)`, `(?:tôi|em|mình|toi|minh) (?:mới )?${D} tuổi`,
].map((r) => new RegExp(`(?<![\\p{L}\\d'])(?:${r})`, 'u'));
const SCRIPTS = [
  new RegExp(`(?<!\\p{L})(?:мне|мені)(?: (?:только|всего|уже|скоро|лише|тільки|скоро будет|исполнилось|исполнится|виповнилось))* (?:${D}|${W.ru}|${W.uk})(?! ?(?:минут|хвилин|километр|раз|рублей|час))(?!\\p{L}|\\d)`, 'u'),
  /عمري (?:الآن |فقط |هو )?(?:[5-9]|1[0-7]|[٥-٩]|١[٠-٧]|عشر|أحد عشر|اثنا عشر|ثلاثة عشر|أربعة عشر|خمسة عشر|ستة عشر|سبعة عشر)(?![\d٠-٩])/u, /(?:मैं|मेरी उम्र) (?:अभी |सिर्फ |सिर्फ़ )?(?:[5-9]|1[0-7]|[५-९]|१[०-७]|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह) साल/u,
  /我(?:今年|才|刚|剛|只有|其实|其實|现在|快|刚满|明年)*(?:[5-9]|1[0-7]|十[一二三四五六七]?|[五六七八九])(?:岁|歲)(?!的(?:儿子|女儿|孩子|兒子|女兒))/u, /(?:私|僕|俺|自分|うち)(?:は|、|って)?(?:まだ|実は|今|本当は)*(?:[5-9]|1[0-7]|十[一二三四五六七]?)(?:歳|才)|^(?:まだ|実は|本当は)?(?:1[0-7]|十[一二三四五六七])(?:歳|才)(?:です|だよ|なんだ|なの|になった)/u, /(?:저|나|전|난)(?:는)? ?(?:아직 |이제 |사실 |올해 )*(?:1[0-7]|[5-9]|열(?:한|두|세|네|다섯|여섯|일곱)?) ?살/u, /(?:είμαι|έγινα|κλείνω) (?:[5-9]|1[0-7])(?: χρονών| ετών)?(?!\d)/u, /(?:אני|אהיה) (?:בן|בת) (?:[5-9]|1[0-7])(?!\d)/u, /(?:ฉัน|ผม|หนู|เรา)(?:เพิ่ง)?(?:อายุ)? ?(?:[5-9]|1[0-7]) ?(?:ปี|ขวบ)/u, /(?:እድሜዬ|ዕድሜዬ) (?:[5-9]|1[0-7])(?!\d)/u,
];
const flat = (t) => t.replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ß/g, 'ss').normalize('NFD').replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1').normalize('NFC');
export function saysAge(text) {
  const t = clean(text); if (!t) return false;
  if (ENGLISH.some((r) => r.test(t))) return true;
  if (SCHOOL.filter((r) => r.test(t)).length >= 2 && !OLD.test(t)) return true;
  const f = flat(t); return ABROAD.some((r) => r.test(f) || r.test(t)) || SCRIPTS.some((r) => r.test(t));
}
// Every chat: what is said to one companion protects them with all of them.
const seen = new Map();
const one = (m) => { const t = String(m.content || ''); let v = seen.get(t); if (v === undefined) { if (seen.size > 8000) seen.clear(); seen.set(t, v = saysAge(t)); } return v; };
export const clearYouth = () => seen.clear();
export const saysYoung = (msgs) => (msgs || []).some((m) => m?.role === 'user' && !m.ephemeral && one(m));
export const isYoung = (profile, msgs) => profile?.ageGroup === 'under18' || saysYoung(msgs);
// Long chats: what is older than the last `keep` messages goes to the device's archive. The
// last few messages where someone told their age stay, or the rules would end by themselves.
export const recentOf = (msgs, keep) => { const l = msgs || []; if (l.length <= keep) return l; const cut = l.length - keep, told = l.slice(0, cut).filter((m) => m?.role === 'user' && !m.ephemeral && one(m)).slice(-3); return told.length ? [...told, ...l.slice(cut)] : l.slice(cut); };
// The profile as the rest of the app should use it. Never save what this returns.
export const guarded = (profile, msgs) => (profile && profile.ageGroup !== 'under18' && saysYoung(msgs) ? { ...profile, ageGroup: 'under18', heardYoung: true } : profile);

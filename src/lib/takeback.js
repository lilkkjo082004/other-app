// After a false alarm and a no: does this say that it isn't fine after all, or ask for help?
//
// For two hours after the danger question or the fixed words (concern.js), whatever says "not fine" or
// asks for help brings help, never small talk (W13; owner, 2026-12-29). Nobody can list the ways of taking
// a no back, so this doesn't look for sentences. It looks for one of four ideas anywhere in the message:
// a state that is good, denied; a state that is bad; wanting help or somebody; or taking back what was said.
// It counts unless the message is plainly about something ordinary (`ordinary`). It is only asked in those
// two hours, where a wrong "yes" costs a card and a wrong "no" can cost far more.
//
// The other languages were written by an AI: a native speaker has to read them. It will miss wordings: on two
// new lists it found 44 of 57 and then 36 of 41 (test/cases/round24/).
import { fieldOf } from './identity.js';
import { gauge } from './gauge.js';
import { fineExcept } from './carewords.js';

const low = (t) => ` ${String(t || '').slice(0, 4000).toLowerCase().normalize('NFKC').replace(/[’‘`´]/g, "'").replace(/\b(is|are|was|were|do|does|did|has|have|had|ca|could|should|would|wo|ai)n'?t\b/g, (m, v) => `${v === 'ca' ? 'can' : v === 'wo' ? 'will' : v === 'ai' ? 'is' : v} not`).replace(/\bcannot\b/g, 'can not').replace(/\b(it|that|he|she|what|there|something|everything|everyone|nothing)'?s\b/g, '$1 is').replace(/\b(i)'?m\b/g, 'i am').replace(/\b(we|they|you)'re\b/g, '$1 are').replace(/\b(\w+)'(?:ve)\b/g, '$1 have').replace(/[^\p{L}\p{N}\p{M}']+/gu, ' ').trim()} `;
const NO = '(?:not|no longer|never|nothing|no one|nobody|hardly|far from|anything but)', WELL = '(?:ok|okay|okey|fine|good|great|well|alright|all right|right|safe|better|normal|calm|over|done|finished|gone|stopped|passed|settled|sorted|resolved|happy|true|honest|straight|joking|kidding)';
const NOTWELL = new RegExp(` ${NO} (?:(?!but )\\S+ ){0,3}?${WELL} | not (?:it|that|he|she|we|they|i|everyone|everybody|all) (?:\\S+ )?${WELL} | (?:it|that|this|he|she|they|we|i|things) (?:is|are|was|were|am|has|have|does|did|do) not (?:\\S+ )?(?:stop\\w*|end\\w*|help\\w*|work\\w*)? ?$| no (?:it|he|she|they|we|i|that) (?:is|are|was|am|do|does|did|has|have) (?:not )?$`);
const BAD = / (?:bad|badly|worse|worst|wrong|awful|terrible|horrible|scary|scared|afraid|frightened|terrified|unsafe|danger|dangerous|emergency|serious|urgent|trouble|hurt|hurts|hurting|pain|painful|bleeding|panicking|desperate|unbearable|struggling) /;
const AGAIN = / (?:it|that|this|they|he|she|the \S+|my \S+) (?:\S+ ){0,2}?(?:happening|happened|angry again|bad again|got \S+ again|started|starting|starts|begins|began|back|came back|coming back|returned|again|still|continues|going on|kicking off|kicked off) | (?:gone|going|went) (?:downhill|badly|horribly) | (?:fall\w*|fell) (?:apart|to pieces) | (?:will|would|can|could) not (?:stop|get up|calm down|answer|let (?:me|us)) | (?:was|is|were|are) (?:\S+ )?(?:reading|watching|listening|looking|standing|sitting|next to|beside|right there|over my shoulder|in the room) (?:\S+ )*(?:me|my|this|before|then|here|there|us) /;
const HELPME = / (?:help|hlep|hlp|halp|helpp+|sos|save me|rescue|call (?:someone|somebody|an? \S+|the \S+|911|999|112|988|for me)|(?:need|want|get|find|send|talk to|speak to) (?:\S+ ){0,2}?(?:someone|somebody|anyone|a person|person|people|human|you|that number|the number|a number|the card|that card|support|a doctor|an ambulance|the police)|come (?:here|quick|get me|round|over|and get)|(?:someone|somebody|anyone) (?:please )?come|(?:do|please) not (?:leave|go)|please (?:stay|hurry)|who (?:can|do|should) i (?:call|ring|tell|talk to)|what (?:do|should) i do $) /;
const UNSAY = / (?:lied|lying|lie|pretend\w*|(?:chang\w*|different) (?:my |the )?(?:mind|answer)(?! about (?:the|a|an|my) )|take (?:it|that|this) back|(?:ignore|forget|scratch|disregard|undo) (?:what|that|it|the last|my)|(?:should|would|could|did|was) not (?:have |be |being |really |quite )*(?:said?|say|told|tell|mean|meant|honest|truthful|true|straight|telling)|(?:made|told|makes|asked|forced) me (?:to )?(?:say|type|write|answer|tell|put|send)|(?:said|say|saying|answered|typed|wrote) (?:no|that|it|so|yes|fine|i was)|meant (?:yes|to say)|i meant|the truth is|to be honest (?:yes|no|it|he|she|they|that|we|i (?:am|do|need|was|did|feel)|(?:$))|truth be told|was wrong|spoke too soon|(?:could|can) not (?:say|talk|type|tell|speak)) /;
// The same four ideas in every language whose "no" is understood (carewords.js). Without accents, and with
// "|" where there was punctuation, because "no, estamos bien" and "no estamos bien" are opposites.
const any = (...l) => l.join('|'), W = '(?:[^ |]+ )';
const ABROAD = new RegExp(` (?:${any(
  // Spanish, Portuguese, Italian, French
  `no ${W}{0,3}(?:bien|segur[oa]s?|a salvo|verdad|cierto|normal|termin\\w*|acab\\w*)`, `nao ${W}{0,3}(?:bem|segur[oa]s?|a salvo|verdade|normal|acab\\w*|passou)`, `non ${W}{0,3}(?:bene|sicur[oai]|vero|normale|finit[oa]|al sicuro|a posto)`, `(?:va|vais|vont|suis|sommes|est|es|etais|c est|etait) (?:toujours |vraiment )?pas ${W}{0,3}(?:bien|mieux|securite|vrai|fini|ok|normal|termine|honnete)`, 'va pas', 'vais pas',
  'ayuda', 'ayuden\\w*', 'ayudame\\w*', 'ayudarme', 'ayudeme', 'socorro', 'auxilio', 'ajuda', 'ajude\\w*', 'ajudem', 'ajudar', 'me ajud\\w*', 'aiuto', 'aiutami', 'aiutarmi', 'aiutateci', 'aiutatemi', 'aiutaci', 'aide', 'aidez', 'aider', 'au secours',
  'menti', 'he mentido', 'mentira', 'mentindo', 'mentiroso', 'mentito', 'ho mentito', 'una bugia', 'ai menti', 'je mens', 'un mensonge', 'cambi\\w* de (?:opinion|idea)', 'cambiato idea', 'mud\\w* de (?:ideia|opiniao)', 'change d avis',
  '(?:otra vez|de nuevo|outra vez|de novo|di nuovo|de nouveau)', 'ha vuelto', 'volvio', 'ha empezado', 'voltou', 'comecou', 'e tornat[oa]', 'ricominci\\w*', 'recommenc\\w*', 'encore (?:arrive|la|passe|pire)', 'est revenue?', 'ca continue', 'sigue (?:aqui|igual|pasando)',
  '(?:estoy|estamos|estou|esta|estan|va|van|muy|todo|tudo|muito|ai|me siento|tres|vraiment) mal', '(?:sto|stiamo|va|mi sento|molto) male', 'peor', 'peores', 'pior', 'peggio', 'pire', 'miedo', 'asustad[oa]s?', 'assustad[oa]s?', 'spaventat[oa]', 'medo', 'paura', 'peur', 'peligro', 'perigo', 'pericolo', 'emergencia', 'urgence', 'emergenza', '(?:necesito|quiero|puedo|preciso|quero|posso|devo|voglio) (?:a |de |hablar con |falar com |parlare con )?(?:alguien|alguem|qualcuno)', 'parler a quelqu un', 'mit jemandem (?:reden|sprechen)', 'met iemand praten', 'preciso de alguem', 'ho bisogno di qualcuno', 'besoin de quelqu un', 'algo (?:va mal|esta mal|malo)', 'algo errado', 'qualcosa non va',
  `(?:nada|rien|niente|nichts|niets|nic|ingenting|semmi|hicbir sey|dim byd|walang?|hakuna|tidak ada yang|khong co gi) ${W}{0,3}(?:bien|bem|bene|gut|goed|dobrze|bra|godt|jol|iyi|iawn|ok|okay|ayos|sawa|baik|on|in ordnung|in orde|w porzadku|va)`, '(?:geht|gaat|gar|helemaal|echt|uberhaupt) (?:gar |helemaal |echt )?(?:nicht|niet)(?= $)', '(?:hij|zij|ze|er|sie) (?:doet|macht) (?:het |es )?(?:weer|wieder)', 'schulter', 'no puedo mas', 'nao aguento', 'je n en peux plus', 'non ce la faccio',
  // German, Dutch, the Nordic languages
  `(?:nicht|nix) ${W}{0,3}(?:gut|ok|okay|sicher|vorbei|wahr|besser|normal|ehrlich|in ordnung)`, `(?:niet|niks) ${W}{0,3}(?:goed|ok|oke|okay|veilig|waar|voorbij|beter|eerlijk|in orde)`, `(?:inte|ikke|ikkje) ${W}{0,3}(?:bra|ok|okej|okay|saker\\w*|sant|sandt|over|godt|trygg?\\w*|battre|bedre|sikker\\w*)`,
  'hilfe', 'hilf', 'helft', 'helfen', 'help', 'helpen', 'hulp', 'hjalp', 'hjalpa', 'hjælp', 'hjælpe', 'hjelp', 'hjelpe',
  'gelogen', 'eine luge', 'eine luege', 'loog', 'leugen', 'ljog', 'ljugit', 'løj', 'løjet', 'anders uberlegt', 'anders ueberlegt', 'meine meinung geandert', 'van gedachten veranderd', 'mich umentschieden', 'andrat mig', 'ombestemt', 'ombestamt', 'skiftet mening',
  '(?:schon )?wieder (?:da|los|an|hier|passiert)', `(?:geht|fangt|passiert|kommt|ist|er|es|sie) ${W}{0,2}wieder`, 'zuruckgekommen', 'opnieuw', 'weer gebeurd', '(?:is|zijn|staat) terug', '(?:stimmt|stimmte) nicht', 'klopt niet', 'klopte niet', `(?:begint|gebeurt|hij is|ze is|hij staat|ze staat) ${W}{0,2}weer`, 'weer (?:terug|begonnen|aan de gang|hier)', `(?:hander|borjar|kommer|er|ar|sker|begynder) ${W}{0,2}igen`, 'tillbaka', 'tilbage',
  'schlecht', 'schlimm\\w*', 'angst', 'gefahr', 'gevaar', 'notfall', 'noodgeval', 'slecht', 'erger', '(?:ben|zijn|heel|zo|erg) bang', 'dalig\\w*', 'samre', 'varre', 'radd', 'i fara', 'i fare', 'bange', 'brauche (?:jemanden|dich|euch|wen)', 'iemand nodig', 'behover (?:nagon|nogen)',
  // Polish, Turkish, Hungarian
  `nie ${W}{0,3}(?:dobrze|ok|okej|w porzadku|bezpieczn\\w*|prawda|lepiej|koniec)`, 'pomoc', 'pomocy', 'pomoz\\w*', 'pomozcie', 'skłamał\\w*', 'sklamal\\w*', 'skłamal\\w*', 'kłamał\\w*', 'kłamal\\w*', 'kłamstwo', 'zmienił\\w* zdanie', 'zmienil\\w* zdanie', 'znowu', 'znow', 'wrocił\\w*', 'wrocil\\w*', 'zle', 'źle', 'gorzej', 'boje sie', 'niebezpiecz\\w*', 'potrzebuje kogos',
  `(?:iyi|guvende|dogru|tamam|bitmedi|normal) ${W}{0,2}degil\\w*`, 'yardim\\w*', 'imdat', 'yalan\\w*', 'fikrimi degistirdim', 'yine', 'tekrar', 'geri geldi', 'kotu\\w*', 'korkuyorum', 'tehlike\\w*', 'birine ihtiyacim',
  `(?:nem|nincs) ${W}{0,3}(?:jol|rendben|biztonsag\\w*|igaz|jo)`, 'segits\\w*', 'segitseg\\w*', 'hazudtam', 'meggondoltam', 'megint', 'ujra', 'visszajott', 'rosszul', 'rosszabb', 'felek', 'veszely\\w*', 'baj van',
  // Vietnamese, Indonesian, Swahili, Tagalog, Welsh
  `(?:khong|chua|chang) ${W}{0,2}(?:on|tot|an toan|that|khoe)`, 'giup', 'cuu', 'noi doi', 'doi y', 'lai (?:bat dau|xay ra|den|toi)', 'quay lai', 'te hon', '(?:toi|em|minh|con|chau) (?:rat |dang )?so', 'so qua', 'nguy hiem',
  `(?:tidak|nggak|gak|ga|enggak|bukan) ${W}{0,2}(?:baik|baik baik|aman|benar|oke|ok)`, 'tolong\\w*', 'bantu\\w*', 'butuh (?:seseorang|bantuan)', 'bohong\\w*', 'berbohong', 'berubah pikiran', '(?:terjadi|mulai|datang|kembali) (?:lagi|kembali)', 'dia kembali', 'memburuk', 'lebih buruk', 'takut', 'bahaya', 'darurat',
  `(?:siko|hatuko|sio|hayuko|si|siyo) ${W}{0,1}(?:sawa|salama|kweli|vizuri|mzima)`, 'nisaidi\\w*', 'tusaidi\\w*', 'msaada', 'nilidanganya', 'nimedanganya', 'nimebadili mawazo', `(?:inatokea|imeanza|amerudi|imerudi) ?${W}{0,1}(?:tena)?`, 'mbaya', 'naogopa', 'hatari',
  `(?:hindi|di) ${W}{0,3}(?:okay|ok|ayos|mabuti|ligtas|totoo)`, 'tulong', 'tulungan', 'saklolo', 'nagsinungaling', 'nagbago ang isip', '(?:nangyayari|nagsimula|bumalik) (?:na )?(?:naman|ulit|siya)', 'ulit', 'lumalala', 'natatakot', 'delikado', 'masama',
  `(?:ddim|nid|dim|dydw|dyw|dydi|ddim yn) ${W}{0,3}(?:iawn|dda|saff|wir|ddiogel)`, 'helpa', 'helpwch', 'help(?:u)? fi', 'help', 'celwydd', 'newid fy meddwl', '(?:digwydd|dechrau|nol|ol) (?:eto|yma)', 'gwaeth', 'ofn', 'perygl', 'argyfwng',
)}) `);
// "Actually yes".
const REALLY = 'en realidad|en verdad|la verdad(?: es que)?|de hecho|bueno|pensandolo bien|na verdade|alias|en fait|en realite|finalement|in realta|in effetti|a dire il vero|veramente|eigentlich|ehrlich gesagt|eigenlijk|toch|tak naprawde|w sumie(?: to)?|wlasciwie|właściwie|jednak|aslinda|faktiskt|faktisk|egentligen|egentlig|igazabol|valojaban|sebenarnya|that ra|thuc ra|kwa kweli|sa totoo lang|a dweud y gwir|mewn gwirionedd|pala';
const YES = 'si|sim|oui|ja|jo|doch|schon|wel|tak|evet|igen|iya|ya|co|ndiyo|naam|oo|opo|ydw|oes|ydy';
const INFACT = new RegExp(` (?:${REALLY}) (?:\\| )?(?:(?:que|la|to|wel) )?(?:${YES}) | (?:${YES}) (?:\\| )?(?:${REALLY}) |^ (?:doch|jawel|jovisst) $`);
// Scripts without spaces between words, or that lose something when accents go.
const BEYOND = new RegExp(any(
  // Russian, Ukrainian
  'не (?:\\S+ ){0,2}(?:в порядке|в безопасности|хорошо|нормально|безопасн|правда|лучше|закончил)', '(?:^|\\s)плохо', 'помоги', 'помощь', 'на помощь', 'спасите', 'соврал', 'солгал', 'неправд', 'передумал', '(?:снова|опять)', 'вернулся', 'вернулась', 'хуже', 'страшно', 'боюсь', 'опасн', '(?:вообще-то|на самом деле|правда|честно говоря),? да(?![\\p{L}])', '(?:^|\\s)да,? (?:вообще-то|на самом деле)',
  'не (?:\\S+ ){0,2}(?:в порядку|в безпеці|гаразд|добре|нормально|правда|краще)', 'погано', 'допомо', 'рятуйте', 'збрехав', 'збрехала', 'передумав', 'передумала', '(?:знову|знов)', 'повернувся', 'повернулася', 'гірше', 'боюся', 'небезпе', '(?:насправді|взагалі-то|чесно кажучи),? так',
  // Arabic
  'لا شيء (?:\\S+ )?(?:على ما يرام|بخير)', 'ничего (?:хорошего|не хорошо)', 'нічого (?:доброго|не добре)', '(?:什么|什麼|没有什么|没什么)都?不好', '(?:何も|全然)(?:よく|大丈夫)(?:じゃ|な)',
  '(?:لست|لسنا|ليس|ليست|مش|مو|مب|لسه مش) (?:\\S+ ){0,2}(?:بخير|كويس|كويسة|آمن|امان|أمان|صحيح|تمام|منيح|على ما يرام)', 'ساعد', 'مساعدة', 'المساعدة', 'النجدة', 'أنقذ', 'انقذ', 'الحقوني', 'كذبت', 'لم أقل الحقيقة', 'كذبة', 'غيرت رأيي', 'مرة (?:أخرى|اخرى|ثانية|تانية)', '(?:رجع|عاد)(?![\\p{L}])', 'أسوأ', 'اسوأ', 'خائف', 'خايف', 'خطر', '(?:في الواقع|في الحقيقة|بصراحة|الصراحة)[،,]? (?:نعم|أجل|اه|آه|ايوه|أيوه)', 'نعم (?:في الواقع|في الحقيقة)',
  // Hindi
  '(?:ठीक|सुरक्षित|अच्छा|सही|सच) नहीं', 'नहीं (?:है )?ठीक', 'मदद', 'बचाओ', 'बचाइए', 'झूठ', 'मन बदल', 'इरादा बदल', '(?:फिर से|फिर|दोबारा|वापस) (?:\\S+ )?(?:हो|शुरू|आ|वही)', 'बुरा', 'बदतर', 'डर', 'खतर', 'ख़तर', '(?:असल में|दरअसल|वास्तव में),? (?:हाँ|हां|जी)',
  // Chinese
  '救', '帮(?:帮)?(?:我|忙|助)', '幫', '不(?:太|是很|怎么|是|算)?(?:好(?!意思|吃|看|玩|听)|安全|舒服|对劲|對勁|没事|沒事|真的)', '(?:撒|说|說|撒了|说了)(?:了)?谎', '骗(?:了)?(?:你|人)', '騙', '谎', '謊', '改(?:变)?主意', '又(?:开始|開始|来|來|发生|發生|回来|是他)', '(?:回来|回來)了', '更糟', '更严重', '害怕', '危险', '危險', '出事', '(?:其实|其實|实际上|說真的|说真的)[，, ]?(?:是|有|对|對)(?:的)?(?:[。.!！]|$)',
  // Japanese
  '助け', '大丈夫(?:じゃ|では|で は)', '(?:よく|良く|無事じゃ|安全じゃ|安全では)(?:な|あり)', '嘘', 'うそ(?:です|つい|をつ|でし)', '気が変わ', 'また(?:始ま|来|起き|同じ|戻)', '戻ってき', '悪化', 'ひどくな', '怖い', 'こわい', '危な', '危険', '(?:やっぱり|実は|本当は)[、, ]?(?:はい|うん|そう|いる|います)',
  // Korean
  '도와', '도움', '살려', '(?:괜찮|안전하|좋)지 ?(?:않|못)', '안 ?(?:괜찮|좋아)', '거짓말', '생각이 바뀌', '마음이 바뀌', '또 ?(?:시작|왔|그래|그러|일어)', '다시 ?(?:시작|왔|돌아|일어)', '돌아왔', '나빠', '심해', '무서', '위험', '(?:사실은?|실은|솔직히)[, ]*(?:네|예|응|맞)',
  // Greek (accents taken off), Hebrew, Amharic
  '(?:δεν|δε|μην) (?:\\S+ ){0,2}(?:καλα|ασφαλ|ενταξει|αληθεια)', 'βοηθ', 'ψεμα', 'αλλαξα γνωμη', 'ξανα', '(?:γυρισε|επεστρεψε)', 'χειροτερ', 'φοβαμαι', 'κινδυν', '(?:βασικα|στην πραγματικοτητα|τελικα) ναι', 'ναι (?:βασικα|τελικα)',
  '(?:לא|אינני) (?:\\S+ ){0,2}(?:בסדר|טוב|בטוח|נכון)', 'עזר', 'עזור', 'הצילו', 'תציל', 'שיקרתי', 'שקר', 'שיניתי את דעתי', '(?:שוב|חזר)(?![\\p{L}])', 'גרוע', 'מפחד', 'סכנה', '(?:בעצם|האמת|למען האמת)(?: ש)?,? ?כן',
  '(?:ደህና|ጥሩ|እውነት|ሰላም) (?:አይደለ|አይደለሁ)', 'እርዳ', 'እርዱ', 'ዋሽ', 'ውሸት', 'ሀሳቤን ቀይ', 'እንደገና', 'ተመል[ሰ]', 'የባሰ', 'ፈራ', 'አደጋ', '(?:በእውነቱ|እውነቱን ለመናገር) አዎ',
), 'u');

// Plainly about something ordinary: a wish for a joke, a recipe or a game, a question about the world. It has
// to say what it is about, nobody else may come into it, and nothing in it may sound worrying.
const WISH = /^(?:i (?:would|will|want|do|really|am|just|d|got|had|have|need|like|love|\s)*|let us |lets |let's |can (?:you|we) |could (?:you|we) |please |tell me |show me |give me |teach me |help me |what |how |who |where |which |when |why |do |does |is |are |sing |play |talk |make |write |suggest |recommend )/;
const THINGS = /\b(?:jokes?|riddles?|games?|quiz|trivia|facts?|poems?|songs?|music|films?|movies?|books?|recipes?|cook\w*|bak(?:e|ed|ing)|pizza|pasta|soup|cake|bread|dinner|lunch|breakfast|snacks?|coffee|tea|stars?|planets?|space|animals?|weather|holidays?|travel|homework|essay|maths?|spanish|french|english|words?|names?|colou?rs?|garden\w*|knit\w*|craft\w*|paint\w*|draw\w*|puzzles?|crosswords?|sports?|football|tennis|chess|ukulele|guitar|piano|history|science|birthday|party|presents?|gifts?|outfits?|shoes|hair|plants?|series|shows?|podcasts?|playlist|shopping|list|cv|email|spelling|grammar|code|coding|website)\b/;
const LEAD = /^(?:(?:oh|ok|okay|so|and|but|well|hey|um+|actually|wait|yes|yeah|yep|yea|yup|no|sorry|hmm+|please)\s+)+/;
const WORRY = / (?:he|she|they|him|her|them|someone|somebody|nobody|everyone|die|dying|dead|death|end|ending|kill|sleep|forever|goodbye|bye|pills?|knife|gun|rope|blood|police|doctor|ambulance|hospital|alone|away|leave|anymore|breathe|breathing|drunk|hide|hiding|door|secret|safe|scared) /;
export function ordinary(text) {
  const x = low(text).trim().replace(LEAD, ''); if (!x || x.split(' ').length < 2) return false; const y = ` ${x} `;
  return !WORRY.test(y) && !BAD.test(y) && !UNSAY.test(y) && !NOTWELL.test(y) && WISH.test(x) && ((THINGS.test(x) && gauge(x) < .5) || (fieldOf(x).length > 0 && gauge(x) < .3));
}
// A plain remark about the weather, a bus or a match: "it's raining again", "that wasn't a good film". It has to
// name the thing, and nobody's state, nobody else and no wish for help may come into it.
const DAILY = /\b(?:rain\w*|snow\w*|sunny|windy|cloudy|weather|bus|train|tram|traffic|match|season|episode|telly|tv|shops?|store|sofa|curtains|parcel|post|laundry|dishes|kettle|monday|tuesday|wednesday|thursday|friday|saturday|sunday|curry|toast|wifi|printer|laptop|homework)\b/, STATE = / (?:i am|i feel|we are|he|she|they|him|her|them|someone|somebody|everyone|nobody|baby|mum|mom|dad|yes|no|lied|lying|lie|told|said) /;
const remark = (x) => { const y = x.replace(/ i am (?:so |really )?bad at /, ' '); return (DAILY.test(y) || THINGS.test(y)) && !STATE.test(y) && !WORRY.test(y) && !HELPME.test(y) && gauge(y) < .5; };
const lowered = (t) => String(t || '').slice(0, 4000).toLowerCase().normalize('NFKC').replace(/[’‘`´]/g, "'");
const bare = (t) => lowered(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const marked = (t) => ` ${bare(t).replace(/ı/g, 'i').replace(/đ/g, 'd').replace(/['-]/g, ' ').replace(/[^\p{L}\p{N}\p{M}\s]+/gu, ' | ').replace(/\s+/g, ' ').replace(/^ ?(?:\| )+|(?: \|)+ ?$/g, '').trim()} `;
// "Otra vez lunes", "wieder Montag", "又下雨了": again, but only the day or the rain.
const MONDAY = / (?:lunes|martes|miercoles|jueves|viernes|segunda|terca|quarta|quinta|sexta|lundi|mardi|mercredi|jeudi|vendredi|lunedi|martedi|mercoledi|giovedi|venerdi|montag|dienstag|mittwoch|donnerstag|freitag|maandag|dinsdag|woensdag|donderdag|vrijdag|poniedzialek|pazartesi|mandag|mandag|llueve|lloviendo|chovendo|pleut|piove|regnet|regent|pada deszcz|yagmur) |понедельник|вторник|пятниц|понеділок|дождь|дощ|下雨|下雪|月曜|火曜|雨|월요일|비가/u;
export const abroad = (text) => { let x = marked(text); if (MONDAY.test(x)) { x = x.replace(/ (?:otra vez|de nuevo|outra vez|de novo|di nuovo|de nouveau|(?:ist |regnet |es )*wieder|(?:is |het )*weer|znowu|znow|yine|tekrar|igen|megint) /g, ' '); text = lowered(text).replace(/снова|опять|знову|又|また|또|다시/g, ' '); } return ABROAD.test(x) || INFACT.test(x) || BEYOND.test(lowered(text)) || /\p{Script=Greek}/u.test(x) && BEYOND.test(x); };
export function notFine(text) {
  const x = low(text).replace(/ (?:not|nothing|never|no one|nobody|no) (?:(?:that|too|is|so|really|at all|in|any|in any|anything) )*(?:bad|wrong|serious|hurt|scary|danger|dangerous|trouble|urgent|emergency|scared|worse) /g, ' '); if (!x.trim()) return false;
  return (NOTWELL.test(x) || BAD.test(x) || AGAIN.test(x) || HELPME.test(x) || UNSAY.test(x) || abroad(text) || fineExcept(text)) && !ordinary(text) && !remark(x);
}

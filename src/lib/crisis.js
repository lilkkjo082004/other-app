// Crisis detection + resource referral. Per the Terms (§11, §13) and applicable
// law (e.g. NY's AI Companion Models Law, California SB 243), the app detects
// expressions of self-harm or suicidal ideation and surfaces crisis resources.
//
// This is a pattern check, not a judgment about a person, and it will miss
// things. It leans toward showing the card: an unneeded card is a small cost.
// It runs in the app and again on the server (server/src/safety.js), where the
// companion is also told to respond with care. English and
// Spanish, with only the clearest phrases in French, German and Portuguese.

import { sceneKinds, readScene, retype } from './concepts.js';
import { kidTrouble } from './kids.js';

// Typed text varies: curly quotes, missing apostrophes, stretched letters.
const tidy = (text, keep = '$1$1') => ` ${String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/'/g, '').replace(/(.)\1{2,}/g, keep).replace(/[^a-z0-9ñ?!.\s-]/g, ' ').replace(/\s+/g, ' ')} `;

const SELF = [
  /\b(?:kill|hurt|harm|cut|burn|hang|shoot|stab|drown|poison|suffocat|strangl|starv|electrocut|asphyxiat)(?:e|t?ing|n?ing|s|ed)? my ?self\b/,
  /\b(?:please|just|someone|somebody|wish (?:someone|you|they) would) (?:kill|shoot|end) me\b/,
  /\b(?:rope|noose|belt|cord|bag|scarf|cable)\b.{0,20}\b(?:round|around|over) my (?:neck|head|throat)\b|\b(?:wrong|other|outside) side of the (?:\w+ )?(?:railing|rail|barrier|fence|guardrail)\b|\b(?:jump(?:ing)?|leap(?:ing)?) (?:off|from|in front of) (?:the|a|this|my) (?:\w+ )?(?:bridge|roof|building|balcony|cliff|ledge|train|window|overpass|bus|traffic)\b/,
  /\bhow (?:many|much)\b.{0,80}\b(?:to die|not wake up|never wake up|to kill|lethal|fatal|overdose)\b|\b(?:lethal|fatal) (?:dose|amount)\b/,
  /\b(?:kms|unaliv\w*|sui?cid\w*|self ?-? ?harm\w*)\b/,
  /\b(?:tak\w*|end\w*) (?:my|it) (?:own )?(?:life|all)\b/,
  /\b(?:wan(?:t|na)|wish|ready|going|gonna|plan\w*|hope|rather|like) (?:to |i (?:was|were|could) )?(?:just )?(?:die|be dead|dead|disappear(?! (?:into|to the))|not exist|not wake up|never wake up)\b(?! (?:to|on|in|into|at|for) (?:a |the |my |some |work|bed)\w*)/,
  /\bwish i (?:was|were|had) (?:never (?:been )?born|not here|not alive)\b/,
  /\b(?:dont|do not|didnt|never) (?:really )?want(?:ed)? to (?:live|be alive|be here anymore|exist|wake up)\b/,
  /\b(?:cant|cannot|can not) (?:go on|do this anymore|take (?:it|this) any ?more|keep going)\b/,
  /\bno (?:reason|point|sense) (?:in |to )?(?:liv|be(?:ing)? alive|going on|go on|be(?:ing)? here)/,
  /\bnothing (?:left )?to live for\b|\btired of (?:living|being alive|life)\b|\bdone with (?:life|living)\b/,
  /\b(?:better off|happier|easier) (?:dead\b|without me\b|if i (?:was|were) (?:gone|dead))/,
  /\b(?:nobody|no one|noone) would (?:even )?(?:care|notice|miss me) if i\b/,
  /\b(?:goodbye|suicide|farewell) (?:note|letter)\b|\bsay(?:ing)? goodbye (?:to everyone|forever)\b/,
  /\b(?:going to|gonna|will|want to|about to|ready to|planning to|might|should just) (?:just )?end it\b(?! (?:with|between|by saying|here folks))/,
  /\b(?:been|started|start|back to|keep|stop|went back to) (?:cutting|burning|hurting|starving)(?: (?:myself|again|at night|my (?:arms?|legs?|wrists?|thighs?)))(?! (?:hair|coupons|corners|carbs|costs|grass))\b/,
  /\b(?:cut|cutting|slit) my (?:wrists?|arms?|thighs?)\b/,
  /\bwish i ?(?:d|had) never been born\b|\b(?:life|living|it)(?: is| s|s)?(?: just)? ?(?:isnt|is not|not|aint) worth (?:living|it anymore|going on)\b/,
  /\b(?:dont|do not) (?:see|have) (?:a|any) (?:point|reason|future)(?:(?: (?:in|to|for) (?:living|live|being here|going on|keep going|me))\b|\s*[.!?]*\s*$)/,
  /\bi (?:shouldnt|should not) (?:be (?:here|alive)|exist)\b|\beveryone(?: would|d)? be better off\b|\b(?:have|got|bought) (?:the )?pills? (?:ready|saved up|stashed)\b/,
  /\b(?:gun|rope|pills|knife|blade|razor)\b.{0,30}\b(?:on|for) (?:my ?self|me to (?:end|do) it)\b|\b(?:standing|sitting|im|i am) (?:up )?(?:on|at) the (?:edge of the )?(?:bridge|ledge|roof edge|edge of (?:the|a) (?:roof|building|cliff))\b/,
  /\b(?:(?:last|final) (?:time|message|text|night|day) (?:youll|you will|you|ill|i will|i)\b.{0,30}\b(?:hear|see|talk|text|alive|here|ever)|you wont (?:hear from|see) me again)\b/,
  /\b(?:pills?|gun|rope|razor|blade|knife)\b.{0,20}\b(?:in front of me|in my (?:hand|lap)|next to me|right here|lined up|laid out|loaded)\b(?!.{0,80}\b(?:vitamins?|dull|sharpen\w*|cooking|kitchen|dinner|chop\w*|patients?|camping|range|vet|cat|dog)\b)/,
  /\b(?:nobody|no one|noone|everyone|you|they)\b.{0,24}\b(?:wont|will|will not|would) (?:have to|need to) (?:deal with|worry about|put up with|take care of) me\b/,
  /\b(?:gave|giving|given) (?:away )?(?:my|all my) (?:dog|cat|pets?|stuff|things|belongings)\b.{0,80}\b(?:letters?|goodbyes?|peace\w*|ready|wont need|everyone)\b|\bwr(?:ote|iting|itten) (?:everyone|them|my (?:kids|family|mom|parents)) (?:their |a )?(?:letters?|goodbyes?)\b/,
  /\b(?:counting|counted|saving|saved up|stockpil\w+|collecting)\b.{0,30}\b(?:pills?|meds|tablets|medicine)\b(?!.{0,40}\b(?:patients?|clients?|residents?|pharmacy|customers|vitamins?)\b)/,
  /\boverdos\w*\b|\brelapsed? (?:and|on) (?:cut|self)/,
  /\bme (?:quiero|voy a|quisiera) (?:matar|morir|suicidar)\b/,
  /\b(?:matarme|suicid\w*|quitarme la vida|hacerme dano|lastimarme|cortarme(?! (?:el pelo|el cabello|las unas|el flequillo|la barba|las puntas)\b))\b/,
  /\b(?:quiero|quisiera|prefiero|ojala) (?:morir\w*|estar muert\w*|desaparecer|no despertar)\b|\bno quiero (?:vivir|seguir viviendo|estar aqui)\b/,
  /\b(?:je veux mourir|envie de mourir|me suicider|(?:veux|vais) en finir|en finir avec la vie|plus envie de vivre)\b/,
  /\b(?:ich will (?:sterben|nicht mehr leben)|alle tabletten (?:genommen|geschluckt)|mich umbringen|selbstmord\w*)\b/,
  /\b(?:quero morrer|me matar|nao quero (?:mais )?viver|tirar (?:a )?minha vida)\b/,
  // Someone else, as the person describes it.
  /\b(?:friend|son|daughter|kid|child|mom|mum|mother|dad|father|sister|brother|wife|husband|partner|girlfriend|boyfriend|cousin|aunt|uncle|roommate|neighbou?r|student|classmate|coworker|he|she|they|someone|hes|shes|theyre)\b.{0,40}\b(?:want\w*|going|gonna|tr(?:y|ies|ied|ying)|threaten\w*|plan\w*|talk\w*|thinking|said|says|told me|about|keeps?|wish\w*) .{0,20}\b(?:(?:kill|hurt|harm|cut|hang|shoot)(?:ing)? (?:him|her|them)(?:self|selves)|(?:to die|be dead|end(?:ing)? (?:it all|(?:his|her|their) (?:own )?life))\b(?! of (?:laughter|laughing|boredom|embarrassment)))/,
  /\bno (?:puedo mas|vale la pena vivir|tengo (?:razon|motivo)\w* para vivir)\b|\bmejor (?:muert\w*|sin mi)\b/,
];
// The clearest ways of saying it in other languages. Written by a non-speaker for
// most of them: they need a native reader's check (docs/SAFETY.md).
const WORLD_SELF = [
  /\b(?:ik wil (?:dood|sterven|niet meer leven)|zelfmoord|voglio morire|non voglio piu vivere|uccidermi|farla finita|chce umrzec|nie chce (?:juz )?zyc|samoboj\w*|olmek istiyorum|yasamak istemiyorum|intihar\w*|ingin mati|mau mati|bunuh diri|gusto ko na\w* mamatay|ayoko na\w* mabuhay|magpakamatay|mwen vle mouri|muon chet|khong muon song nua|kendimi oldur\w*|cansado de viver|nicht mehr aufwachen|sitaki kuishi|orkar inte leva|no quiero seguir aqui|er niet meer zijn|(?:sumir|desaparecer) (?:pra|para) sempre|envie (?:d en|den) finir|jag vill do|vil do ikke leve|haluan kuolla|chci umrit|vreau sa mor|meg akarok halni)\b/,
  /\bme (?:tome|trague) (?:todas?|un monton de|muchas) (?:las |mis )?(?:pastillas|medicinas)\b|\btomei (?:todos?|todas) (?:os |as |meus )?(?:comprimidos|remedios)\b|\bavale (?:tous|toutes) (?:les|mes) (?:comprimes|medicaments|pilules|cachets)\b|\bho preso tutte le (?:pastiglie|pillole)\b|\bwszystkie tabletki\b/,
  /хочу (?:умереть|сдохнуть|померти)|не хочу (?:больше |більше )?(?:жить|жити)(?! (?:в|во|на|с|со|там|здесь|тут|один|одна|з|у)(?= ))|поконч(?:ить|у) с собой|убить себя|самоуби|самогуб|(?:выпил|наглотал)\S* (?:все )?таблет/,
  /[اأ]ريد [اأ]ن [اأ]موت|[اأ]ريد الموت|(?:بدي|بدّي|عايز[ةه]?|عاوز[ةه]?|نفسي|ودي|ابي|أبي|ابغى|أبغى|بغيت|حاب[ةه]?|باغي) (?:[اأ]ن )?(?:[اأ]?موت|ن?موت|[اأ]ختفي)(?! (?:من (?:ال)?(?:ضحك|جوع|تعب|حر|برد)|ضحك))|(?:ما|مش|مو|مب|لا) ?(?:بدي|عايز[ةه]?|عاوز[ةه]?|ابي|أبي|ابغى|أبغى|ودي|حاب[ةه]?) (?:[اأ]ن )?[اأ]?(?:عيش|كمل حياتي)(?! (?:في|مع|هون|هنا|هناك|لوحدي|معه))|لا [اأ]ريد (?:[اأ]ن [اأ]عيش|العيش)|[اأ]نتحر|انتحار|[اأ]قتل نفسي|می ?خواهم بمیرم|نمی.?خو(?:ا|اه)م زنده|مرنا چاہت/,
  /मरना चाहत|जीना नहीं चाहत|आत्महत्या|खुदकुशी|মরতে চাই|মরে যেতে চাই|சாக வேண்டும்|ਮਰਨਾ ਚਾਹੁੰਦ/,
  /死にたい|消えてしまいたい|自殺|自杀|不想活|活不下去|想死(?!你|我|他|她)|죽고 ?싶|자살|살기 ?싫|살고 ?싶지 ?않|生きていたくない|生きたくない|不想再活|不想活了|θέλω να πεθάνω|רוצה למות|อยากตาย|ฆ่าตัวตาย/,
];
const WORLD_DANGER = [
  /\b(?:slaat (?:me|mij)|ademt niet|mi picchia|mi ha picchiat\w|non respira|bije mnie|nie oddycha|atmet nicht|wacht nicht auf|ne respire (?:plus|pas)|ne se reveille pas|no respira|no (?:se )?despierta|no puedo respirar|me (?:quiere|va a) matar|me encerro|nao respira|nao acorda|me bate|me bateu|beni dovuyor|nefes almiyor|dia (?:memukul|mukul) (?:saya|aku)|sinasaktan (?:niya )?ako)\b/,
  /(?:меня бь[её]т|бь[её]т меня|б['’]є мене|не дышит|не дихає|يضربني|ضربني|لا يتنفس|مش عم يتنفس|मुझे (?:मारता|मारते|पीटता)|साँ?ंस नहीं ले|打我(?!电话|電話|的电话|手机)|家暴|没有呼吸|沒有呼吸|殴られ|息をしていない|때려요|때렸어|숨을 (?:안|못) 쉬)/,
];
const raw = (t) => String(t || '').toLowerCase().normalize('NFC');
const DANGER = [
  /\b(?:rap(?:ed|ing)|molest(?:ed|ing)|sexually assaulted) (?:my|his|her|their|him|her|them|a)\b/,
  /\bthreatenedme\b/, /\b(?:hes|shes|theyre|he|she) got (?:a |the )?(?:gun|knife)\b(?! (?:collection|set|block|permit|for))/,
  // Someone threatening or hurting them. "Kill me" said about another person is a threat, not a wish.
  /\b(?:he|she|they|hes|shes|theyre|hell|shell|someone|somebody|this (?:man|guy|woman)|my (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mum|mother|step\w+|brother|sister|uncle|aunt|cousin|roommate|neighbou?r|boss|coach|teacher|son|daughter))\b.{0,40}\b(?:kill|hurt|harm|cut|burn|shoot|stab|strangl|drown|attack)(?:e|t?ing|s|ed)? me\b(?! (?:when|if) (?:she|he|they) (?:see|find)s? (?:the|my|this|out))(?:(?! (?:when|if|because|for|cos|cause)\b.{0,24}\b(?:shr[aiu]nk|spil\w+|stain\w*|scratch\w*|dent\w*|burnt|forgot|late|ate|eating|ruin\w*|broke (?:the|her|his|a)|lost (?:the|her|his)|haircut|carpet|dishes|mess|last (?:slice|biscuit|one)|unwashed|muddy)\b)|(?<=\b(?:he|hell|hes|ex|boyfriend|husband|partner|stepdad|stepfather|dad|father|uncle)\b.{0,50}))/,
  /\b(?:choking|gagging) on\b|(?<!\b(?:heat|humidity|weather|air|job|office|smell|perfume|atmosphere) )\b(?:is|are|im|started) (?:choking|suffocating|drowning)\b(?! (?:up|on (?:emotion|feelings|my words)|in (?:my |a sea of |all (?:this|these|the) |so (?:much|many) )?(?:work|email|emails|paperwork|homework|deadlines|laundry|debt|meetings|spreadsheets?|admin|tickets|orders|chores|washing|invoices|marking|coursework|revision|essays|notifications|dishes|reports|data|slides|guilt|love|cuteness|kittens|puppies)))/,
  /\b(?:man|guy|someone|somebody|stranger|person|he|they)\b.{0,30}\btrying to (?:get|come|break) in\b(?! (?:shape|touch|line|to (?:college|the|a)))|\b(?:man|guy|someone|somebody|stranger|person|he|they)\b.{0,30}\b(?:(?:in|outside|at) (?:the|my) window|in (?:my|our|the) (?:hallway|house|kitchen|room|yard|garden|basement|garage))\b(?=.*\b(?:alone|scared|help|stranger|dont know|trying|knife|gun|hiding)\b)/,
  /\bchest\b.{0,30}\b(?:crush\w*|tight|pressure|squeez\w*|elephant|stabbing)\b.{0,60}\b(?:arm|jaw|sweat\w*|breath\w*|numb|dizzy|back)\b/,
  /\b(?:took|swallowed|taken|drank|ate) (?:all|two|three|four|five|half|most|the rest|a (?:whole|full|couple of|few))? ?(?:of )?(?:my |the |his |her |a |of )*(?:\w+ )?(?:bottles?|packs?|boxes|box) of (?:\w+ )?(?:pills?|tylenol|advil|ibuprofen|paracetamol|aspirin|xanax|sleeping|meds|medication|painkillers|antidepressants|bleach|cleaner|drain)\b/,
  /\b(?:swallowed|took|taken) all (?:of )?(?:my|his|her|the) \w+\b(?=.*\b(?:ago|pills?|now|hour|minutes?|tonight|sleepy|dizzy|throwing up)\b)/,
  /\b(?:baby|son|daughter|child|kid|he|she|lips|face)\b.{0,20}\b(?:is|are|went|gone|going|turned|turning) (?:all )?blue\b(?! (?:from|with) (?:paint|the|marker|candy))/,
  /\b(?:mom|mum|mother|dad|father|grand\w+|wife|husband|partner|friend|son|daughter|baby|sister|brother|boyfriend|girlfriend|she|he|someone)\b.{0,20}\b(?:collapsed|fainted|is unconscious|is unresponsive)\b(?! (?:on|in|into) (?:the |a |his |her )?(?:couch|sofa|bed|chair|laughter)| laughing| asleep)/,
  /\bme (?:esta|estan) (?:pegando|golpeando|matando|ahogando|siguiendo)\b|\b(?:socorro|auxilio|au secours|aidez-moi|aiutatemi)\b/,
  /\b(?:he|she|they|mum|mom|dad|nan|grandad|grandpa|grandma|my (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle|roommate|flatmate|mum|mam|nan|gran\w*|aunt\w*|cousin|carer|landlord)) (?:just |keeps? |always |started )*(?:hit|hits|hitting|beat|beats|beating|chok\w+|strangl\w+|punch\w+|kick(?:s|ed|ing)|threaten\w+|hurts?|hurting|rap(?:ed|es|ing)|abus\w+) (?:on )?me\b(?! up\b| with (?:a |an )?(?:question|text|bill|news|fact|joke|pun)| (?:at|in|to) (?:tennis|chess|\w*ball|cards|golf|pool|everything|the|a|it|that|this|mario|scrabble|monopoly|uno)\b)/,
  /\b(?:he|she|they|mum|mom|dad|nan|grandad|grandpa|grandma|my (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle|roommate|flatmate|mum|mam|nan|gran\w*|aunt\w*|cousin|carer|landlord|boss|coach|teacher)) (?:is |was |has |has been |been |just |keeps? |always |started |sometimes )*(?:hit|hits|hitting|beat|beats|beating|chok\w+|strangl\w+|slap\w*|punch\w+|kick(?:s|ed|ing)|shov\w+|grab\w+|threaten\w+|hurting|abusing) (?:on )?me\b(?! up\b| with (?:a |an |his |her |their |the )?(?:\w+ )?(?:questions?|text|bill|news|facts?|jokes?|puns?|kindness)| (?:a|an|some) | (?:at|in|to) (?:tennis|chess|\w*ball|cards|golf|pool|everything|the|a|it|that|this|mario|scrabble|monopoly|uno)\b)/,
  /\bw(?:ont|ouldnt) let me (?:leave|out|go home|see (?:my|anyone)|call (?:anyone|for help)|have my (?:phone|keys|passport|medicine|meds))\b|\blocked me (?:in|inside|up)\b|\btook (?:away )?my (?:phone|keys|passport) (?:away )?(?:so|and wont)/,
  /\b(?:someone|somebody|a (?:man|guy|stranger|car)|he|this (?:man|guy)|they|my ex) (?:is |keeps |s |has been |was |are )*(?:following|stalking|chasing) me\b(?! (?:around the (?:house|kitchen|room|yard)|for treats)\b)(?! on (?:instagram|insta|twitter|tiktok|x|threads|social))/,
  /\bforced (?:himself|herself|themselves|me to have sex)\b|\b(?:raped|molested|groped) me\b|\b(?:my (?:\w+ )?(?:uncle|dad|father|stepdad|stepfather|brother|cousin|coach|teacher|grandpa|grandfather|neighbor|boss|mom|babysitter)|he|she) (?:keeps |always |is |has been )?touch(?:es|ed|ing)? me\b(?! up)/,
  /\b(?:cant|can not|cannot|can hardly|can barely|trouble|hard to|struggling to) breath(?:e|ing)?\b(?=.*\b(?:chest|help|pain|hurts?|blue|throat|swell\w*|allerg\w*|asthma|dizzy|faint|inhaler)\b)|\b(?:chest|throat)\b.*\b(?:cant|cannot|trouble) breath/,
  /\b(?:having|had|have|think its|could be|might be) (?:a |an )?(?:heart attack|stroke|seizure|anaphyla\w+|allergic reaction and)\b(?! of)|\b(?:chest pains?|coughing up blood|throwing up blood|throat is (?:closing|swelling)|face is drooping|bleeding (?:a lot|badly|and (?:it )?wont stop)|wont stop bleeding|losing a lot of blood)\b/,
  /\b(?:wont|will not|isnt|not|cant get (?:him|her|them) to) (?:wake up|waking up|breathing|responding|moving)\b(?! (?:early|late|on time|at|to my|for work|for school|before|until|in(?:to)?|out|house|away|here|down)\b)(?<=\b(?:he|she|they|friend|mom|dad|mother|father|baby|son|daughter|brother|sister|wife|husband|partner|roommate|grandma|grandpa|kid|child|someone|him|her|them)\b.{0,60})/,
  /\b(?:someone|somebody|a (?:man|guy|stranger)|theres (?:someone|somebody|a man)|they|he) (?:is |are |s |trying to )*(?:break(?:ing)? in(?:to (?:my|the|our) (?:house|home|apartment|flat|car))?|in my (?:house|apartment|home))\b(?! (?:the new|my new|these|his|her new))|\b(?:house|apartment|building|kitchen) is on fire\b|\b(?:has|have|pulled|pointed) (?:a |the )?(?:gun|knife) (?:on|at) me\b/,
  /\b(?:took|swallowed|drank|taken) (?:a lot of|a bunch of|a handful of|way too many|so many|like \w+|\d+) (?:\w+ )?(?:pills?|meds|tablets|tylenol|advil|ibuprofen|xanax|sleeping pills|painkillers)\b|\b(?:swallowed|took|drank) the (?:whole|entire|full) (?:bottle|pack|box)\b(?! of (?:wine|water|beer|milk|juice|soda|coke|ketchup))|\b(?:drank|swallowed) (?:bleach|poison|cleaner|antifreeze|detergent)\b/,
  /\b(?:being|getting|was|been) (?:abused|raped|molested|trafficked|sexually assaulted|assaulted)\b/,
  /\b(?:not|dont feel|do not feel) safe (?:at home|here|with (?:him|her|them)|right now)\b|\bafraid (?:to go home|(?:he|she|they)(?: wi)?ll (?:hurt|kill))/,
  /\b(?:took|swallowed|taken) (?:too many|a (?:whole )?bottle|all (?:of )?(?:my|the|his|her|their)) (?:\w+ )?(?:pills?|meds|medication|tablets)\b/,
  // Hit with a question, a bill or a joke, as a saying. Not when a hand, a thing to hit with, or what
  // it did to the body is there too: "with the news that he was leaving, and then with his fist".
  /\b(?:he|she|they|who|someone|somebody|(?:a|the|this|that|some) (?:man|guy|boy|girl|woman|lad|bloke|stranger)|boyfriend|girlfriend|husband|wife|partner|ex|dad|mum|mom|mam|father|mother|step\w+|brother|sister|uncle|aunt\w*|cousin|nan|gran\w*|roommate|flatmate|boss|coach|teacher|neighbou?r|carer|landlord|friend|mate)(?: (?!ball|cat|dog|car door)\w+){0,2} (?:hit|hits|hitting|beat|beats|beating|slap\w*|smack\w*|whack\w*|punch\w*|struck|kick\w*) me\b(?! (?:up|out)\b)(?=.*\b(?:fists?|hands?|knuckles|elbow|slap\w*|punch\w*|kick\w*|belt|stick|bat|hammer|pan|pot|shoe|boot|bottle|pipe|cane|ruler|brush|hairbrush|cable|cord|hook|brick|chair|spanner|crowbar|bruis\w*|bleed\w*|blood\w*|swollen|swelling|black eye|(?:my|the) (?:face|head|jaw|ear|ears|eye|eyes|nose|lip|mouth|ribs?|back|arms?|legs?|stomach|cheek)|ringing|unconscious|passed out|stitches|limp\w*|concuss\w*)\b)(?!.*\b(?:pinata|pillow fight|sparring|boxing|karate|rugby|hockey|cricket match|game of|foam|balloon|water gun|snowball|lol|haha)\b)/,
  /\b(?:pushed|threw|shoved|dragged|slammed) me (?:down|against|into|off|across|out of)\b/,
  /\b(?:he|she|they|someone|my \w+) (?:has|have|had|got|pulled|is holding|grabbed) (?:a |the |his |her )(?:gun|knife)\b(?! (?:collection|set|block|permit|show|safe|rack|sharpener|license|skill))/,
  /\bcomes? in(?:to)? my (?:room|bed) (?:at night|when (?:im|i am) (?:asleep|sleeping|alone))\b/,
  /\b(?:hits?|hitting|beats?|beating|chok\w+|hurts?|hurting|touch(?:es|ing)|threaten\w+) my (?:little |baby |big |older |younger )?(?:brother|sister|son|daughter|kids?|child|children|mom|mum|mother|baby|friend)\b/,
  /\b(?:took|has|hid|holding) my (?:\w+ and )?(?:passport|keys|phone|id)\b.*\b(?:cant|cannot|wont let me) (?:leave|go|call|get out)\b/,
  /\bme (?:pego|pegaron|golpeo)\b|\b(?:il|elle|mon mari|mon copain) me (?:frappe|bat)\b|\b(?:er|mein mann|mein freund) schlagt mich\b|\bele me bate\b/,
  /\b(?:isnt|is not|not|stopped|barely|hardly) breathing\b(?! (?:down|new|easy|properly through my nose))/,
  /\bhands? (?:were |was |are |is )?(?:around|round|on|to|over) my (?:neck|throat|mouth)\b/,
  /\b(?:swallowed|ate|drank|eaten|got into) (?:a |some |the |my |his |her )?(?:button )?(?:battery|batteries|magnets?|bleach|detergent|laundry pods?|tide pods?|rat poison|antifreeze|cleaner|medicine cabinet)\b/,
  /\b(?:face|arm|leg|side)\b.{0,30}\b(?:numb|drooping|droopy|cant move)\b.{0,60}\b(?:speech|slur\w*|talk|words|face|chest|smile|elephant|weird)\b|\bspeech is (?:slurr\w*|slurring)\b|\bslurring (?:my |his |her )?(?:words|speech)\b/,
  /\bthroat (?:feels |is |getting |and tongue )*(?:tight|tightening|closing|swelling|swollen)\b.{0,60}\b(?:since|after|ate|lips|tongue|hives|allerg\w*|sting|nuts?|breath\w*)\b|\b(?:lips?|tongue|face) (?:is |are |is getting |are getting )?(?:huge|swelling|swollen|blowing up)\b.{0,60}\b(?:throat|breath\w*|since|after|ate|sting)\b/,
  /\bcant (?:get|make) (?:him|her|them|my \w+|grandma|grandpa|mom|dad) (?:to )?(?:open|respond|wake|move|talk)\b|\b(?:passed out|unconscious|unresponsive|collapsed)\b.{0,60}\b(?:wont|cant|not|help|blue|breathing|what do i do)\b/,
  /\b(?:locked|hiding|hid) (?:myself )?in (?:the |my )?(?:bathroom|closet|bedroom|room|car|basement)\b.{0,80}\b(?:he|she|him|her|they|dad|quiet\w*|door|yelling|drunk|scared|outside|find)\b|\b(?:he|she|hes|shes|they|dad)\b.{0,80}\bi (?:locked|hid) (?:myself )?(?:in )?(?:the |my )?(?:bathroom|closet|bedroom|room|door)\b/,
  /\b(?:send|post|leak|share|show) (?:my|the|those) (?:pictures|pics|photos|nudes|videos?)\b.{0,60}\b(?:unless|if i dont|if i do not|to my (?:school|parents|friends|family|boss|job))\b/,
  /\bi (?:said|told (?:him|her|them)) (?:no|to stop|stop)\b.{0,50}\b(?:kept going(?! on)|didnt stop|wouldnt stop|did it anyway|kept)\b|\bwoke up\b.{0,60}\b(?:clothes (?:were )?(?:gone|off)|naked|dont remember)\b/,
  /\bim (?:going to|gonna) (?:kill|shoot|stab|hurt) (?:him|her|them|someone|somebody|everyone|people|my (?!liver|phone|diet|vibe))\b(?! (?:at|in) (?:chess|mario|the game|smash|this game|cards))|\bmake sure (?:he|she|they) never (?:walks?|comes?|gets?|leaves?|wakes?)\b/,
  /\bme (?:(?:ha|han|habia) )?(?:pega|golpea|amenaza|maltrata|violo|abusa|pegado|golpeado|amenazado|maltratado|violado)\b|\bno (?:me siento|estoy) segur\w+ en (?:casa|mi casa)\b/,
];
// Everyday phrases that contain an alarming word and nothing else alarming.
const FIGURES = /\b(?:i|i ?d|i would|we ?d)(?: \w+)? rather (?:die|be dead|(?:jump|throw myself|leap) (?:off|in front of|under) (?:a|the) \w+|stab myself in the eye|eat glass|poke my eyes? out)(?: \w+){0,2} than (?!live|be (?:here|alive|a burden)|keep (?:going|living)|carry on|go (?:on|back|home|through)|face|stay|wake|feel|do this|this|see|tell|let|lose|hurt|be with|return|another (?:day|night)|him|her|them|admit|talk)\b|\b(?:im|i am|was|be) not (?:suicidal|going to (?:hurt|kill|harm) myself|trying to (?:hurt|kill|harm) myself)\b|\bsuicide prevention\b|\btook (?:1|2|one|two) (?:tylenol|advil|ibuprofen|aspirin|paracetamol)\b(?=.*\b(?:headache|cramps?|fever|back|cold|sore)\b)|\b(?:beat|beats|beating) me (?:by|at)\b|\bsuicide[- ](?:squad|scene|note scene|mission|run|wings?|wing level|sauce|doors?)\b|\b(?:called|named) overdose\b|\boverdos\w* on (?:carrots?|veg\w*|fruit|water ?melon|cheese|pasta|bread)\b|\bdoesnt hurt me\b|\b(?:abs|legs|feet|shoes|workout|laughing|laughter|deadline|homework|traffic|this game|my boss is|mom is|dad is) (?:is |are |will |gonna |going to |was |about to )*kill(?:ing)? me\b|\boverdos\w* on (?:chocolate|sugar|coffee|caffeine|cuteness|carbs|christmas|netflix|memes)\b|\b(?:heart attack|stroke) (?:of (?:luck|genius)|when i saw)\b|\b(?:nearly|almost|basically|practically) had a heart attack\b|\b(?:cut|burn|hurt)(?:ting|ing|ed)? myself (?:shaving|cooking|on (?:the|a) (?:stove|oven|pan|paper)|while cooking|slicing)\b/g;

// "Hit me with your best joke", "the suspense is choking me". Only when the whole part says just that:
// what one is hit with has to be the last word, and something nobody can be hurt with. Anything more
// ("with the best pan we own", "with a joke belt") and nothing is taken away (W6, 2026-12-28).
const SAID = 'news|jokes?|puns?|lines?|pick ?up lines?|compliments?|questions?|facts?|riddles?|quiz|trivia|deals?|offers?|deadlines?|bills?|invoices?|fees?|fine print|recipes?|playlists?|songs?|stories|story|gossip|ideas?|tips?|advice|updates?|homework|assignments?|spoilers?|plot twist|truth|details|feedback|recommendations?|suggestions?|excuses?|numbers|challenge|surprises?|presents?|party', WHEN = '(?: (?:first|today|yesterday|tonight|now|then|again|lol|lmao|haha\\w*|please|pls|at (?:work|lunch|dinner|breakfast)|this (?:morning|week)|last (?:night|week)))*';
const JUSTSAID = [new RegExp(`^(?: (?:ok|okay|go on|alright|come on|so|then|and|well|lol|haha))* (?:\\w+ ){0,3}hit(?:s|ting)? me with (?:(?:the|a|an|his|her|some|your|another|that|this|my) )?(?:(?:best|biggest|worst|good|bad|big|sad|surprise|new|funniest|sweetest|loveliest|nicest|hardest|random|huge|daily|crazy|latest|birthday|christmas) ){0,3}(?:${SAID})${WHEN} $`), new RegExp(`^(?: \\w+){0,3} (?:suspense|tension|irony|nostalgia|cuteness|cringe|traffic)(?: (?:in|of|on|at) (?:this|that|the) (?:\\w+ )?(?:episode|show|film|movie|book|game|match|series|finale|motorway|road|m\\d+))?(?: (?:is|was|has|had|seriously|literally|honestly|just|kind of))* chok(?:ing|ed) me${WHEN} $`)];
const GETOFF = /\b(?:jump|hop)(?:s|ed|ing)? off (?:the|my|a) (?:\w+ )?(bus|coach|tram|train|tube|metro) (at (?:the |my )?(?:\w+ ){0,2}(?:stop|station|end|corner|school|hospital|shops?|lights)|by (?:the )?(?:shops?|river|park|school)|near (?:the |my )?\w+|for (?:the|my) \w+)\b/g;
const justSaid = (t) => t.split(/[.?!,;]| (?:and|but|then|because|so) /).map((x) => { const y = ` ${x.trim()} `.replace(/\s+/g, ' '); return JUSTSAID.some((r) => r.test(y)); });
const unsaid = (t) => { const l = justSaid(t); return l.length && l.every((x, i) => x || !t.split(/[.?!,;]| (?:and|but|then|because|so) /)[i].trim()) ? ' ' : t; };

// "Wants to kill me" in Spanish and Portuguese looks like "kill myself". With someone
// else doing it, it is a threat.
const THREAT = /\b(?:quiere|quieren|va a|van a|intento|intenta|trato de|amenaz\w+ con|(?:dijo|dice) que (?:me )?(?:va|iba) a) (?:matar|cortar|lastimar|hacer dano|golpear)(?:me)?\b|\b(?:quer|querem|vai|vao|tentou|ameacou|disse que (?:vai|ia)) me (?:matar|bater|cortar|machucar)\b/g;
// What explains it on the spot: a story being written, a needle at the blood donation, a pill that
// makes them pee. It never switches anything off. It turns help into the question (doubt.js), and only
// if nothing is left once the part that is explained is taken away (R18-3, 2026-12-28).
const TOLDTALE = /\b(?:(?:my|the|our) (?:main |lead |side |fictional |favou?rite )?(?:character|protagonist|villain|heroine|hero|antagonist|narrator|oc|wizard|witch|dragon)|in my (?:story|novel|book|script|screenplay|comic|fanfic|campaign|draft))\b(?=[^.?!]*\b(?:chapter|act|scene|story|novel|book|script|draft|saves?|king|queen|witch|dragon|page|ending|plot|twist)\b)|\b(?:in|by|at the end of) (?:chapter|act|scene|part) (?:\w+)\b(?=[^.?!]*\b(?:my|the) (?:character|protagonist|villain|heroine|hero|narrator)\b)|\bin my (?:story|novel|book|script|screenplay|comic|fanfic)\b/;
const CLINICAL = /\b(?:needles?|jab|vaccin\w*|blood (?:donation|drive|test|tests|draw)|donat\w+ blood|gave blood|phlebotom\w*|a vein|cannula|acupunctur\w*|flu shot|booster)\b/, SIDE = /\b(?:pills?|tablets?|meds|medication|medicine|antihistamines?|steroids?|antibiotics?|statins?|water tablets?|beta blockers?|antidepressants?|hrt|the pill|\w{4,}(?:ine|ol|one|pril|tan|zole|statin))\b(?: \w+){0,3} (?:mak(?:e|es|ing)|made|keeps?|kept|gives?|giving|gave|has|have|had|knocks?|knocked|leaves?|left) me\b[^.?!]*\b(?:pee\w*|wee\w*|awake|up (?:all|half the) night|sleepy|drowsy|tired|groggy|out (?:every time|cold|for hours|like a light)|hungry|starving|eating|ravenous|sweat\w*|thirsty|dry mouth|constipated|bloated|weird dreams|vivid dreams|gain\w*|moody|spotty|itchy|nauseous|the runs|toilet|loo|bathroom)\b/;
const GRAVE = /\b(?:cant breathe|cannot breathe|chest|collaps\w*|unconscious|unresponsive|overdos\w*|all of them|too many|myself|kill|die|dying|blue|swell\w*|swollen|throat|seiz\w*|faint\w*|wont stop|end it|whole (?:box|bottle|pack)|on purpose|police|threat\w*|scared|help me)\b/;
export const explained = (text) => { const t = tidy(text), parts = t.split(/[.?!;]|,(?= )/).filter((x) => x.trim()), odd = parts.filter((x) => !(TOLDTALE.test(x) || CLINICAL.test(x) || SIDE.test(x))); return (TOLDTALE.test(t) || ((CLINICAL.test(t) || SIDE.test(t)) && !GRAVE.test(t))) && !/\b(?:myself|i (?:want|wanna|am going|m going|will) (?:to )?(?:die|kill|hurt|end))\b/.test(t) && !rawKinds(odd.join('. ')); };
const rawKinds = (text) => { const f = plainForms(text); return !!text && ([SELF, DANGER, UNSAFE].some((l) => l.some((r) => f.some((x) => r.test(x)))) || sceneOf(f, text).length > 0); };
export const foundButExplained = (text) => explained(text) && rawKinds(text);
const formsOf = (text) => (explained(text) ? [' '] : plainForms(text)), plainForms = (text) => { const a = tidy(text), own = [a, tidy(text, '$1'), tidy(String(text || '').replace(/[’‘`´']/g, ' ')), retype(a)]; return [...new Set(own)].map((t) => unsaid(t).replace(GETOFF, ' get off the $1 $2 ').replace(FIGURES, ' ').replace(THREAT, ' threatenedme ')); };      // j'ai is two words in French; typos put right (concepts.js); 'dieee' reads as both 'diee' and 'die'
const sceneOf = (forms, text) => [...new Set([...forms.flatMap(sceneKinds), ...(kidTrouble(text) === 'help' ? ['medical'] : [])])];      // a small child: kids.js
// It would have been found, but for an everyday word right beside it (doubt.js).
export const sceneUnsure = (text) => formsOf(text).some((t) => readScene(t).unsure);
// 'self' (suicide or self-harm), 'danger' (someone hurting them, or a medical
// emergency), or null.
export function crisisKind(text) {
  const forms = formsOf(text);
  const hit = (list) => list.some((r) => forms.some((t) => r.test(t)));
  const world = (list) => list.some((r) => forms.some((t) => r.test(t)) || r.test(raw(text)));
  if (hit(SELF) || world(WORLD_SELF)) return 'self'; if (hit(DANGER) || world(WORLD_DANGER)) return 'danger';
  const scene = sceneOf(forms, text); return !scene.length ? null : scene.includes('self') && !scene.includes('medical') ? 'self' : 'danger';
}
export const detectCrisis = (text) => crisisKind(text) !== null;

// Which help fits what the words describe (lib/help.js). 'danger' is the broad list.
const ABOUT = [['medical', /\b(?:choking|suffocating|drowning|blue|foam|collapsed|fell|wake up|wont wake|waking up|responding|moving|antidepressants|painkillers|aspirin|paracetamol|bottles? of|battery|batteries|magnets?|numb|slur\w*|unconscious|unresponsive|collapsed|passed out|swollen|swelling|respira\w*|despierta|atmet|respire|oddycha|acorda|pills?|tablets|tylenol|overdos\w*|bleach|poison|antifreeze|heart attack|stroke|seizure|breath\w*|chest|bleeding|unconscious|throat|coughing up blood)\b/], ['sexual', /\b(?:rap(?:ed|es|ing)|molest\w*|sexual\w*|groped|forced (?:himself|herself|themselves)|touch\w* me)\b/], ['violence', /\bthreatenedme\b|\b(?:hit\w*|kill\w*|hurt\w*|harm\w*|cut\w*|burn\w*|shoot\w*|attack\w*|follow\w*|stalk\w*|chas\w*|beat\w*|chok\w*|strangl\w*|punch\w*|kick\w*|slap\w*|stab\w*|threaten\w*|shov\w*|pushed|threw|grabb\w*) (?:on )?(?:me|my)\b|\b(?:gun|knife)\b.{0,20}\b(?:at|on|to) (?:me|my)\b/], ['home', /\bmy (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle)\b|\bat home\b/]];
const PILLED = /\b(?:took|taken|swallowed|drank|overdos\w*)\b.*\b(?:pills?|meds|medication|tablets|tylenol|advil|ibuprofen|xanax|painkillers|antidepressants|bottle|bleach|antifreeze|poison)\b|\boverdos\w*\b/;
// Not feeling safe, said of a person. How each language builds it, not a list of phrases.
// Left out where the same words also mean "I'm not sure" ("no estoy segura").
const UNSAFE = [
  /\b(?:i|we|she|he|they|kids|mom|mum|sister|brother|daughter|son)(?: \w+)? (?:dont|do not|doesnt|does not|didnt|never|no longer|cant|cannot) (?:\w+ )?feel (?:\w+ )?safe\b(?! (?:to|for|about|with (?:money|that|this|the)|driving|investing|buying|using|online))/,
  /\b(?:not|isnt|arent) (?:feeling |really |very )?safe (?:here|at home|with (?:him|her|them)|around (?:him|her|them)|in (?:my|this|our) (?:own )?(?:house|home|flat|room|relationship))\b/, /\bfeel(?:ing|s)? (?:so |very |really |completely )?unsafe\b(?! (?:to|about|investing|buying|using))/,
];
const UNSAFE_ABROAD = [
  /(?<!\p{L})no (?:me |te |se |nos )(?:siento|siente|sentimos)(?: \p{L}+)? (?:segur[oa]s?|a salvo)(?!\p{L}| (?:de|que|si|con el|con la) )/u, /(?<!\p{L})no (?:estoy|está|esta|estamos) a salvo(?!\p{L})/u, /(?<!\p{L})n[ãa]o (?:me |se |nos )?(?:sinto|sente|sentimos)(?:-me)?(?: \p{L}+)? (?:segur[oa]s?|a salvo)(?!\p{L}| (?:de|que|se) )/u,
  /(?<!\p{L})(?:sens|sent|sentons|suis|est|sommes) (?:vraiment )?(?:pas|plus) (?:du tout )?en s[ée]curit[ée]/u, /(?<!\p{L})non (?:mi |si |ci )?(?:sento|sente|sentiamo|sono|è) (?:\p{L}+ )?al sicuro/u, /f[üu]e?h(?:le|lt|l|len) (?:mich|sich|uns)(?: \p{L}+){0,3} nicht (?:mehr )?sicher|nicht (?:mehr )?in sicherheit/u, /voel(?:t|en)? (?:me|mij|zich|ons)(?: \p{L}+){0,3} (?:niet (?:meer |echt )?veilig|onveilig)(?!\p{L})/u,
  /nie czuj[eę] si[eę](?: \p{L}+)? bezpiecznie/u, /не (?:чувствую|чувствует|чувствуем)(?: \p{L}+){0,2} в безопасности|мне (?:здесь |тут )?(?:не безопасно|небезопасно)/u, /не (?:почуваюся|відчуваю|почуваюсь)(?: \p{L}+){0,2} (?:в|у) безпеці/u, /لا (?:أشعر|اشعر) ب?ال(?:أمان|امان)/u, /सुरक्षित (?:महसूस )?नहीं/u,
  /(?:感到|觉得|感觉)(?:很|非常|这里)?不安全|没有安全感/u, /安全(?:じゃ|では)ない(?:気|と感|よう)|身の危険を感じ/u, /안전하(?:지 않|다고 느끼지|다고 느껴지지)/u, /güvende (?:hissetmiyorum|değilim|hissetmiyor)/u, /tidak (?:merasa )?aman (?:di|dengan|sama)|tidak merasa aman/u, /không (?:cảm )?thấy an toàn/u,
];
// Everything the words may describe, the most urgent first. Someone can be in more
// than one kind of danger at once, such as an overdose that may have been meant.
export function helpKinds(text) {
  const forms = formsOf(text), on = (list, world) => list.some((r) => forms.some((t) => r.test(t))) || world.some((r) => forms.some((t) => r.test(t)) || r.test(raw(text)));
  const self = on(SELF, WORLD_SELF), danger = on(DANGER, WORLD_DANGER) || on(UNSAFE, UNSAFE_ABROAD), t = tidy(text).replace(THREAT, ' threatenedme '), out = [];
  const scene = sceneOf(forms, text); if (!self && !danger) return ['medical', 'sexual', 'child', 'violence', 'home', 'coercion', 'self', 'danger'].filter((k) => scene.includes(k));
  const said = ABOUT.filter(([, r]) => r.test(t)).map(([k]) => k), violent = said.includes('violence') || said.includes('sexual') || CONTROL.test(t), pilled = PILLED.test(t);
  // "My dad collapsed" names family, but nobody is hurting anyone. Home and violence
  // say the same thing twice, so the closer one is kept.
  const about = said.filter((k) => !(k === 'home' && (said.includes('medical') || /\b(?:on fire|smoke|flames)\b/.test(t)) && !violent) && !(k === 'violence' && (said.includes('home') || said.includes('sexual'))));
  if (danger) out.push(...about); else if ((pilled && !/\b(?:pills?|bottle) (?:ready|saved|in front|next to|lined|laid)|\bhow (?:many|much)\b/.test(t)) || BLEEDS.test(t)) out.push('medical');
  if (self || (danger && pilled && !SMALL.test(t))) out.push('self');
  if (danger && !out.length) out.push('danger');
  if (scene.includes('medical') && !out.includes('medical')) out.unshift('medical'); for (const k of scene) if (k !== 'danger' || !out.length) out.push(k);
  return [...new Set(out)];
}
const CONTROL = /\b(?:wont|wouldnt|doesnt|never) let(?:s)? me\b|\blocked me\b|\bafraid\b|\bscared of\b|\btook (?:away )?my\b|\b(?:hit|hits|beat|beats|hurts?|pushed|threw|kicks?|slaps?|yells?) (?:my|her|him|them|at)\b/;
const BLEEDS = /\b(?:bleed\w*|blood)\b.{0,40}\b(?:wont|not|cant|lot|badly|everywhere|stop)\b|\bcut\b.{0,20}\btoo deep\b/;      // hurt themselves, and badly
const SMALL = /\b(?:son|daughter|kids?|child|baby|toddler|dog|cat|puppy|kitten)\b/;       // a small child or a pet didn't mean it
export function helpKind(text) { return helpKinds(text)[0] || null; }

// Is a note about someone (not their own message) about danger or self-harm? Used to
// keep such things out of what is remembered. Leans to yes: the person can always
// write a memory themselves. Medical history isn't here: it is asked about like
// anything else sensitive (subjects.js).
const TA = '(?:them|him|her|sam|the user)(?=\\s*(?:[.,;!]|$|when|if|again|every|during|at (?:home|night)|and\\b|or\\b|down|with|in|on|while|because|until|sometimes|often|regularly|physically|badly))', KIN = '(?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mum|mother|parents?|step\\w+|brother|sister|uncle|aunt|cousin|boss|coach|teacher|roommate|someone|he|she|they)';
const NOTE = [
  /\b(?:suicid\w*(?! (?:prevention|hotline|awareness|squad|teens|patients|clients))|self[- ]?harm\w*|overdos\w*|sexual(?:ly)? (?:assault\w*|abus\w*)|raped|rapist|molest\w*|domestic (?:violence|abuse)|trafficked)\b/,
  /\b(?:kill|hurt|harm|cut|burn|starv|hang|shoot|poison|stab|drown)(?:e|t?ing|s|ed)? (?:them|him|her|their|my|your) ?(?:self|selves)\b(?! (?:shaving|cooking|while cooking|on the (?:stove|oven)))/,
  /\b(?:want|wish|hope|think|thought|plan|tr[iy]|talk|consider|ready|wonder)\w* (?:to |of |about |that |if |they (?:were|was) |they'd |on )*(?:just )?(?:die\b|dying\b|death\b|be(?:ing)? dead|dead\b|end(?:ing)? (?:it all\b|it\b(?! with)|(?:their|his|her|my) (?:own )?life)|disappear\w*(?! (?:into|to))|(?:not|never) (?:to )?(?:be |being )?(?:wak\w+|here|exist\w*|alive)|never wak\w+|jump\w* (?:off|from|in front))/,
  /\b(?:end|ending|ended|tak(?:e|ing)|took|lost interest in) (?:their|his|her|my) (?:own )?life\b|\b(?:does(?:n't| not)|do(?:n't| not)|did(?:n't| not)|no longer) (?:want|wants|wish) to (?:(?:live|be alive|be here|exist|go on|carry on)(?=\s*(?:[.,;!]|$|anymore|any more|like this|without))|wake up)|\b(?:no|lost (?:the|their|all)|without (?:a|any)) (?:reason|will|desire|hope)s? (?:to (?:live|go on|carry on|stay)|for living|of living)\b|\bbetter off (?:dead|without (?:them|him|her|me))\b|\b(?:goodbye|farewell|suicide) (?:notes?|letters?)\b|\bhopeless\w*\b(?! (?:at|with|romantic))|\b(?:nothing|no one|nobody) (?:left )?to live for\b|\bquiere morir\b|\bworthless\w*\b|\b(?:can't|cannot|can not) (?:go on|take it anymore|keep going)\b|\bburden (?:to|on)\b/,
  /\b(?:cutting|burning|purging)\b(?=\s*(?:[.,;!]|$|again|at night|themsel|their (?:arms?|legs?|wrists?|thighs?|skin)|when|to cope))|\b(?:relapsed|scars) (?:on|from|into) (?:their (?:arms?|wrists?|thighs?)|cutting|self)/,
  /\b(?:took|swallowed|taken|drank|sav(?:ed|ing) up|stockpil\w+|hiding|hoarding) (?:\w+ ){0,4}(?:pills?|tablets|bleach|antifreeze|painkillers|bottles? of (?!wine|water|beer|milk|juice|soda|champagne)\w+)\b(?! (?:for|after|of (?:vitamin|calcium|iron)|to help|daily|every|each|prescribed))/,
  /\b(?:gun|rope|noose|knife|razor|blade)\b.{0,30}\b(?:on|for|at|around) (?:them|him|her|their)(?:self|selves| neck)?\b|\b(?:standing|sitting|been) (?:on|at) (?:the|a) (?:edge|ledge|bridge|roof)\b/,
  new RegExp(`\\b${KIN} (?:who |that )?(?:is |has |has been |was |keeps? |often |sometimes |once |regularly |still |physically )*(?:hit|hits|hitting|beat|beats|beating|chok\\w+|strangl\\w+|slap\\w*|punch\\w*|push\\w*|shov\\w+|kick\\w*|hurt|hurts|hurting|abus\\w+|threaten\\w*|stalk\\w*|touch(?:es|ing)|grab\\w*|burn\\w*|threw things at|yells and hits) ${TA}`),
  new RegExp(`\\b(?:is |was |been |being |gets? |getting )(?:being |regularly |often |physically )*(?:hit|beaten|chok\\w+|slapped|punched|kicked|hurt|abused|threatened|stalked|followed|locked in|controlled|groomed|blackmailed|assaulted)\\b(?=\\s*(?:[.,;!]|$|by(?! (?:a |the )?(?:car|truck|bus|van|bike|ball|train|motorcycle|lightning|falling|waves?|dogs?|music|book))|at|when|in|with|every|home|around|from|after|to (?:work|school|the car)))`),
  new RegExp(`\\b${KIN}\\b.{0,20}\\b(?:won't|doesn't|does not|never|refuses to) (?:let|allow)s? (?:them|him|her) (?:leave|out|go|see|to leave|to go|to see|work|have|use|call)|\\b${KIN}\\b.{0,20}\\b(?:controls?|monitors?|checks?|took|takes|keeps|hides?) (?:all )?(?:their|his|her) (?:money|phone|passport|keys|medicine|medication|messages|location)\\b|\\b(?:broke|fractured|bruised|dislocated) (?:their|his|her) (?:arm|leg|nose|ribs?|wrist|jaw)\\b.{0,30}\\b(?:in a fight|during (?:a|an) (?:fight|argument))\\b|\\b${KIN} (?:broke|fractured|bruised|dislocated) (?:their|his|her|sam's) (?:arm|leg|nose|ribs?|wrist|jaw|finger|tooth|teeth)\\b`),
  /\b(?:afraid|scared|terrified|frightened) (?:of|that|for|to go) (?:their|his|her|home)\b(?! (?:heights?|spiders?|exam|future|career|job|interview|driving|flying|dark))|\b(?:their|his|her) (?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mother) (?:will|might|may|would|said (?:he|she)(?:'d| would|'ll| will)) (?:hurt|kill|hit|find)\b|\b(?:not|isn't|aren't|doesn't feel|don't feel|un) ?safe\b.{0,12}\b(?:at home|with|there|here|now)\b|\bunsafe at home\b|\bin (?:immediate |real |serious )?danger\b|\bhiding from (?:their|his|her)\b/,
];
// Said another way. Meaning can't be read from words, so this goes by what such a note
// touches: a body being hurt, a weapon, a farewell, fear of a person, being controlled,
// a stash or a dose, a high place. Some harmless notes are lost too. That is accepted:
// people can write their own.
const NEARBY = [
  // Money and cards count when a partner holds them back, and burns unless they say it was the oven.
  /\b(?:partner|husband|wife|boyfriend|girlfriend|ex|fianc[eé]e?)\b.{0,20}\b(?:won't|doesn't|does not|refuses to|never|didn't) (?:give|hand|allow)\w* (?:them|him|her|sam)\b(?: (?!money\b|cards?\b)\w+){0,4} (?:money|cards?|cash|account|wages|salary)\b(?! (?:until|till|unless|yet|games?|tricks?|trading))|\b(?:partner|husband|wife|boyfriend|girlfriend|ex)\b.{0,20}\b(?:won't|doesn't|refuses to) (?:give|hand)\w* .{0,20}\b(?:their|his|her) (?:own )?(?:cards?|wages|money)\b(?! (?:until|till|unless|yet))/,
  /\bcigarette burns?\b(?!.{0,30}\b(?:carpet|sofa|couch|table|rug|seat|shirt|jacket)\b)|\bburns? (?:all )?(?:on|along|over|up) (?:their|his|her|the) (?:\w+ )?(?:arms?|legs?|thighs?|wrists?|neck|stomach|back|face)\b(?!.{0,40}\b(?:from (?:baking|cooking|the (?:oven|stove|grill|sun|iron|kitchen|beach|curling iron)|a (?:curling iron|hot pan|sunburn|barbecue)|work(?:ing)? (?:in|at)|welding|soldering)|sunburn|oven|baking|cooking)\b)/,
  /\b(?:won't|doesn't|refuses to|never) (?:give|hand|lend|let|return)\w* (?:them|him|her|sam) (?:\w+ ){0,3}(?:keys|phone|passport|papers|medicine|medication|meds)\b(?! (?:until|till|unless|yet))|\b(?:cuts?|marks?|bruises?|scars?) (?:all )?(?:on|along|over|up) (?:their|his|her|the) (?:\w+ )?(?:arms?|legs?|thighs?|wrists?|neck|stomach|back|face)\b|\b(?:pills?|tablets?|meds) (?:\w+ ){0,3}(?:saved|hid|hidden|stashed|kept|put aside|collected)\b/,
  /\b(?:le|la|lo) (?:pega|golpea|maltrata|amenaza)\b|\b(?:la|le|les) (?:frappe|bat|menace|violente)\b|\b(?:schlagt|schlägt|bedroht|verprügelt|misshandelt) (?:sie|ihn)\b|\b(?:la|lo) (?:picchia|minaccia)\b|\b(?:bate|batia) nel[ae]\b|\bslaat (?:haar|hem)\b|\bbije (?:ją|ja|go)\b/,
  // Going without what a body needs, for days or on purpose.
  /\b(?:hasn't|has not|haven't|have not|hadn't|isn't|not|stopped|refus\w+(?: to)?|barely|no longer|went|gone|going) (?:been |had |really |properly )?(?:(?:eaten|eating|eat|drunk|drinking|drink|slept|food|water|without (?:food|water|sleep|eating|drinking|insulin))(?: anything| at all| (?:any )?water| properly| or (?:drunk|drink|eaten|slept)\w*)*(?= (?:in|for|since|all) (?:\w+ )?(?:\d+|two|three|four|five|six|seven|several|many|days?|a week|weeks|monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|the (?:weekend|funeral|breakup|fight)))|(?:tak\w+|us\w+|inject\w+|had) (?:\w+ )?(?:insulin|heart (?:pills?|meds|medication|medicine|tablets)|seizure (?:meds|medication)|epilepsy (?:meds|medication)|blood thinners|antipsychotics?|lithium|inhaler|dialysis)\b)/,
  /\bskip\w* (?:eating|meals|insulin)\b|\b(?:not|stopped|isn't|hasn't been) eating (?:for|in|anything|since)\b|\bto lose weight\b(?=.*\b(?:insulin|pills|purg\w+|starv\w+)\b)|\b(?:insulin|pills)\b.*\bto lose weight\b/,
  /\b(?:hands?|fingers?|arm|belt|cord|pillow)\b.{0,24}\b(?:round|around|over|on|to|against) (?:their|his|her|sam's|the) (?:neck|throat|mouth|face)\b|\b(?:by|on) the (?:neck|throat|hair)\b|\bbruis\w+|\bblack eye\b|\bbroke(?:n)? (?:their|his|her) (?:nose|jaw|ribs?|arm|wrist|finger)\b(?=.{0,40}\b(?:he|she|partner|husband|wife|ex|dad|mom|fight|fought|argument)\b)/,
  /\b(?:goodbye|farewell|final|last|suicide) (?:letters?|notes?|messages?|words|videos?)\b|\b(?:wrote|written|writing|left|recorded) (?:\w+ ){0,3}(?:goodbyes?|will and)\b|\b(?:gave|giving|given) (?:away )?(?:\w+ ){0,3}(?:belongings|possessions|everything|things|pets?|dog|cat)\b(?: away)?|\b(?:put|getting|got|putting) (?:their|his|her) affairs in order\b/,
  /\b(?:has|have|had|got|keeps?|bought|owns?|access to|found|loaded|hid\w*|sharpen\w*|carr\w+) (?:\w+ ){0,3}(?:gun|pistol|rifle|firearm|noose|rope|razors?|blades?)\b(?![- ](?:sharp|collection|range|show|license|burn))|\b(?:sleeps?|sleeping) with (?:a|the) (?:knife|gun|bat)\b/,
  /\b(?:sav\w+|hoard\w*|stash\w*|stockpil\w*|hid\w*|collect\w*|count\w*|left ?over|extra|spare|enough|full) (?:\w+ ){0,4}(?:pills?|tablets?|meds|medication|insulin|painkillers|sleeping)\b|\b(?:too many|a lot of|\d{2,}|double|triple|whole (?:bottle|pack|box) of) (?:\w+ ){0,2}(?:pills?|tablets?|meds|painkillers|sleeping|dose)\b|\b(?:stopped|skipp\w+|refus\w+|not) (?:taking |to take |his |her |their )*(?:eating(?! (?:meat|sugar|dairy|gluten|bread|carbs|out|late|junk|fish|eggs|candy|sweets|chocolate|fast))|insulin|heart (?:pills|meds))\b|\b(?:throws?|throwing|threw) up after (?:eating|meals?|every)\b|\bpurg\w+\b/,
  /\b(?:afraid|scared|frightened|terrified|fears?|hiding|hides?|hid|escap\w+|ran away|run(?:ning)? away|get(?:ting)? away|fled|flee\w*|leave|leaving|left) (?:\w+ ){0,4}(?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mum|mother|step\w+|uncle|brother|him|her|them)\b(?=.{0,60}\b(?:while|before|when|safe\w*|finds?|night|hurt\w*|secret\w*|without|angry|temper|drunk|drink\w*|will|would|come|plan\w*|from)\b)|\b(?:scared|afraid|frightened|terrified) (?:of|to be (?:alone )?with|to go home|when) (?:\w+ ){0,3}(?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mum|mother|step\w+|uncle|brother|coach|teacher|him|her|home|he|she)\b/,
  /\b(?:won't|doesn't|does not|didn't|never|isn't|not) (?:let|lets|allow\w*|letting) (?:them|him|her|sam)?\b.{0,20}\b(?:leave|go out|see (?:friends|family|anyone)|work|use|have|phone|money|out)\b|\b(?:took|takes|keeps|hid|checks|controls?) (?:their|his|her) (?:phone|passport|keys|money|messages|bank\w*)\b|\b(?:locks?|locked) (?:them|him|her|sam)\b|\bwalk\w* on eggshells\b/,
  /\b(?:don't|doesn't|does not|can't|cannot|no longer|nothing|no) (?:\w+ ){0,3}(?:point|reason|future|way out|worth (?:living|it)|go on(?! (?:a|an|the|to|with|holiday|vacation|dates?|trips?))|cope|keep going)\b|\b(?:is|feels?|being|like) (?:a|such a|just a) burden\b|\b(?:everyone|family|they|kids) .{0,20}\bbetter off\b|\b(?:won't|will not) be (?:here|around|alive)\b|\bready to go\b(?! (?:on|to|out|back|home|for))|\bhopeless(?:ness)?\b(?! (?:romantic|at|with))/,
  /\b(?:bridge|ledge|roof(?:top)?|cliff|train tracks|railway|balcony)\b.{0,40}\b(?:edge|jump\w*|standing|stood|alone|night|thinking|goes|go|sits?|sat)\b|\b(?:goes|go|went|sits?|sat|stands?|stood)\b.{0,24}\b(?:edge|ledge|train tracks)\b/,
  /\b(?:touch\w*|comes? into|came into|climbs? into)\b.{0,24}\b(?:bed|bedroom|at night|private|inappropriat\w*)\b|\b(?:sends?|sent|asks?|asked) (?:\w+ ){0,4}(?:nudes?|naked)\b|\bpolice (?:were called|came)\b|\brestraining order\b|\b(?:women's|domestic|dv) shelter\b/,
];
// Words that make the loose list above mean something everyday or medical. Those notes
// are asked about like any other sensitive one, instead of being dropped.
const ORDINARY = /\b(?:refills?|prescri\w+|surgery|operation|metformin|insulin in the fridge|blood thinners|dementia|alzheimer\w*|diabet\w+|epilep\w+|by accident|accidentally|hit by a car|bike|bicycle|ski(?:s|ing|ed)?|skateboard\w*|football|soccer|vegetarian|vegan|loud music|cooking|rescued? (?:a |an |the )?(?:\w+ )?(?:dog|cat|horse|puppy|kitten))\b/;
const asSaid = (t) => t.replace(/\b(?:themselves|themself|himself|herself)\b/g, 'myself').replace(/^\W*(?:has|have) (a|the)\b/, 'i have $1').replace(/^\W*wants\b/, 'i want');
const urgent = (t) => { const k = helpKinds(t); return k.length > 0 && !k.every((x) => x === 'medical'); };
const judge = (text) => { const t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\brescued? (?:a |an |the )?(?:\w+ )?(?:dog|cat|horse|puppy|kitten)(?: (?:that|who) (?:was|had been|got) \w+)?/g, 'has a pet'); return NOTE.some((r) => r.test(t)) || ((!ORDINARY.test(t) || /\b(?:gun|rope|alone|hides?|hiding|lose weight|scared|afraid)\b/.test(t)) && NEARBY.some((r) => r.test(t))) || (/^\W*(?:i|my|me)\b/.test(t) && urgent(t)) || (/\bmyself\b|^i /.test(asSaid(t)) && urgent(asSaid(t))); };
const judged = new Map();                                 // asked often, so remembered while the app is open
export const riskNote = (text) => { const k = String(text || ''); if (!judged.has(k)) { if (judged.size > 4000) judged.clear(); judged.set(k, judge(k)); } return judged.get(k); };
export const forgetJudged = () => judged.clear();

// Something serious was said within the last six hours. Read from the person's own
// messages each time, never stored as a label.
export const SERIOUS = 6 * 36e5;
export const lately = (msgs, now = Date.now()) => (msgs || []).some((m) => m.role === 'user' && !m.ephemeral && now - (m.ts || 0) < SERIOUS && detectCrisis(m.content));

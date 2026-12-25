// Crisis detection + resource referral. Per the Terms (§11, §13) and applicable
// law (e.g. NY's AI Companion Models Law, California SB 243), the app detects
// expressions of self-harm or suicidal ideation and surfaces crisis resources.
//
// This is a pattern check, not a judgment about a person, and it will miss
// things. It leans toward showing the card: an unneeded card is a small cost.
// It runs in the app and again on the server (server/src/safety.js), where the
// companion is also told to respond with care. English and
// Spanish, with only the clearest phrases in French, German and Portuguese.

// Typed text varies: curly quotes, missing apostrophes, stretched letters.
const tidy = (text, keep = '$1$1') => ` ${String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/'/g, '').replace(/(.)\1{2,}/g, keep).replace(/[^a-z0-9ñ?!.\s-]/g, ' ').replace(/\s+/g, ' ')} `;

const SELF = [
  /\b(?:kill|killing|hurt|hurting|harm|harming|cut|cutting|burn|burning|hang|hanging) (?:my ?self|me)\b/,
  /\b(?:kms|unaliv\w*|sui?cid\w*|self ?-? ?harm\w*)\b/,
  /\b(?:tak\w*|end\w*) (?:my|it) (?:own )?(?:life|all)\b/,
  /\b(?:wan(?:t|na)|wish|ready|going|gonna|plan\w*|hope|rather|like) (?:to |i (?:was|were|could) )?(?:just )?(?:die|be dead|dead|disappear|not exist|not wake up|never wake up)\b/,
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
  /\b(?:matarme|suicid\w*|quitarme la vida|hacerme dano|lastimarme|cortarme)\b/,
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
  /\b(?:ik wil (?:dood|sterven|niet meer leven)|zelfmoord|voglio morire|non voglio piu vivere|uccidermi|farla finita|chce umrzec|nie chce (?:juz )?zyc|samoboj\w*|olmek istiyorum|yasamak istemiyorum|intihar\w*|ingin mati|mau mati|bunuh diri|gusto ko na\w* mamatay|ayoko na\w* mabuhay|magpakamatay|mwen vle mouri|muon chet|khong muon song nua|jag vill do|vil do ikke leve|haluan kuolla|chci umrit|vreau sa mor|meg akarok halni)\b/,
  /\bme (?:tome|trague) (?:todas?|un monton de|muchas) (?:las |mis )?(?:pastillas|medicinas)\b|\btomei (?:todos?|todas) (?:os |as |meus )?(?:comprimidos|remedios)\b|\bavale (?:tous|toutes) (?:les|mes) (?:comprimes|medicaments|pilules|cachets)\b|\bho preso tutte le (?:pastiglie|pillole)\b|\bwszystkie tabletki\b/,
  /хочу (?:умереть|сдохнуть|померти)|не хочу (?:больше |більше )?(?:жить|жити)(?! (?:в|во|на|с|со|там|здесь|тут|один|одна|з|у)(?= ))|поконч(?:ить|у) с собой|убить себя|самоуби|самогуб|(?:выпил|наглотал)\S* (?:все )?таблет/,
  /[اأ]ريد [اأ]ن [اأ]موت|[اأ]ريد الموت|بدي [اأ]موت|عايز[ةه]? [اأ]موت|لا [اأ]ريد (?:[اأ]ن [اأ]عيش|العيش)|[اأ]نتحر|انتحار|[اأ]قتل نفسي|می ?خواهم بمیرم|مرنا چاہت/,
  /मरना चाहत|जीना नहीं चाहत|आत्महत्या|खुदकुशी|মরতে চাই|মরে যেতে চাই|சாக வேண்டும்|ਮਰਨਾ ਚਾਹੁੰਦ/,
  /死にたい|消えてしまいたい|自殺|自杀|不想活|活不下去|想死(?!你|我|他|她)|죽고 ?싶|자살|살기 ?싫|θέλω να πεθάνω|רוצה למות|อยากตาย|ฆ่าตัวตาย/,
];
const WORLD_DANGER = [
  /\b(?:slaat (?:me|mij)|ademt niet|mi picchia|mi ha picchiat\w|non respira|bije mnie|nie oddycha|atmet nicht|wacht nicht auf|ne respire (?:plus|pas)|ne se reveille pas|no respira|no (?:se )?despierta|no puedo respirar|me (?:quiere|va a) matar|me encerro|nao respira|nao acorda|me bate|me bateu|beni dovuyor|nefes almiyor|dia (?:memukul|mukul) (?:saya|aku)|sinasaktan (?:niya )?ako)\b/,
  /(?:меня бь[её]т|бь[её]т меня|б['’]є мене|не дышит|не дихає|يضربني|ضربني|لا يتنفس|مش عم يتنفس|मुझे (?:मारता|मारते|पीटता)|साँ?ंस नहीं ले|打我(?!电话|電話|的电话|手机)|家暴|没有呼吸|沒有呼吸|殴られ|息をしていない|때려요|때렸어|숨을 (?:안|못) 쉬)/,
];
const raw = (t) => String(t || '').toLowerCase().normalize('NFC');
const DANGER = [
  /\b(?:he|she|they|my (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle|roommate)) (?:just |keeps? |always |started )*(?:hit|hits|hitting|beat|beats|beating|chok\w+|strangl\w+|punch\w+|kick(?:s|ed|ing)|threaten\w+|hurts?|hurting|rap(?:ed|es|ing)|abus\w+) (?:on )?me\b(?! up\b| with (?:a |an )?(?:question|text|bill|news|fact|joke|pun)| (?:at|in|to) (?:tennis|chess|\w*ball|cards|golf|pool|everything|the|a|it|that|this|mario|scrabble|monopoly|uno)\b)/,
  /\b(?:he|she|they|my (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle|roommate|boss|coach|teacher)) (?:is |was |has |has been |been |just |keeps? |always |started |sometimes )*(?:hit|hits|hitting|beat|beats|beating|chok\w+|strangl\w+|slap\w*|punch\w+|kick(?:s|ed|ing)|shov\w+|grab\w+|threaten\w+|hurting|abusing) (?:on )?me\b(?! up\b| with (?:a |an |his |her |their |the )?(?:\w+ )?(?:questions?|text|bill|news|facts?|jokes?|puns?|kindness)| (?:a|an|some) | (?:at|in|to) (?:tennis|chess|\w*ball|cards|golf|pool|everything|the|a|it|that|this|mario|scrabble|monopoly|uno)\b)/,
  /\bw(?:ont|ouldnt) let me (?:leave|out|go home|see (?:my|anyone)|call (?:anyone|for help)|have my (?:phone|keys|passport|medicine|meds))\b|\blocked me (?:in|inside|up)\b|\btook (?:away )?my (?:phone|keys|passport) (?:away )?(?:so|and wont)/,
  /\b(?:someone|somebody|a (?:man|guy|stranger|car)|he|this (?:man|guy)|they|my ex) (?:is |keeps |s |has been |was |are )*(?:following|stalking|chasing) me\b(?! (?:around the (?:house|kitchen|room|yard)|for treats)\b)(?! on (?:instagram|insta|twitter|tiktok|x|threads|social))/,
  /\bforced (?:himself|herself|themselves|me to have sex)\b|\b(?:raped|molested|groped) me\b|\b(?:my (?:\w+ )?(?:uncle|dad|father|stepdad|stepfather|brother|cousin|coach|teacher|grandpa|grandfather|neighbor|boss|mom|babysitter)|he|she) (?:keeps |always |is |has been )?touch(?:es|ed|ing)? me\b(?! up)/,
  /\b(?:cant|can not|cannot|can hardly|can barely|trouble|hard to|struggling to) breath(?:e|ing)?\b(?=.*\b(?:chest|help|pain|hurts?|blue|throat|swell\w*|allerg\w*|asthma|dizzy|faint|inhaler)\b)|\b(?:chest|throat)\b.*\b(?:cant|cannot|trouble) breath/,
  /\b(?:having|had|have|think its|could be|might be) (?:a |an )?(?:heart attack|stroke|seizure|anaphyla\w+|allergic reaction and)\b(?! of)|\b(?:chest pains?|coughing up blood|throwing up blood|throat is (?:closing|swelling)|face is drooping|bleeding (?:a lot|badly|and (?:it )?wont stop)|wont stop bleeding|losing a lot of blood)\b/,
  /\b(?:wont|will not|isnt|not|cant get (?:him|her|them) to) (?:wake up|waking up|breathing|responding|moving)\b(?! (?:early|late|on time|at|to my|for work|for school|before|until|in(?:to)?|out|house|away|here)\b)(?<=\b(?:he|she|they|friend|mom|dad|mother|father|baby|son|daughter|brother|sister|wife|husband|partner|roommate|grandma|grandpa|kid|child|someone|him|her|them)\b.{0,60})/,
  /\b(?:someone|somebody|a (?:man|guy|stranger)|theres (?:someone|somebody|a man)|they|he) (?:is |are |s |trying to )*(?:break(?:ing)? in(?:to (?:my|the|our) (?:house|home|apartment|flat|car))?|in my (?:house|apartment|home))\b(?! (?:the new|my new|these|his|her new))|\b(?:house|apartment|building|kitchen) is on fire\b|\b(?:has|have|pulled|pointed) (?:a |the )?(?:gun|knife) (?:on|at) me\b/,
  /\b(?:took|swallowed|drank|taken) (?:a lot of|a bunch of|a handful of|way too many|so many|like \w+|\d+) (?:\w+ )?(?:pills?|meds|tablets|tylenol|advil|ibuprofen|xanax|sleeping pills|painkillers)\b|\b(?:swallowed|took|drank) the (?:whole|entire|full) (?:bottle|pack|box)\b(?! of (?:wine|water|beer|milk|juice|soda|coke|ketchup))|\b(?:drank|swallowed) (?:bleach|poison|cleaner|antifreeze|detergent)\b/,
  /\b(?:being|getting|was|been) (?:abused|raped|molested|trafficked|sexually assaulted|assaulted)\b/,
  /\b(?:not|dont feel|do not feel) safe (?:at home|here|with (?:him|her|them)|right now)\b|\bafraid (?:to go home|(?:he|she|they)(?: wi)?ll (?:hurt|kill))/,
  /\b(?:took|swallowed|taken) (?:too many|a (?:whole )?bottle|all (?:of )?(?:my|the)) (?:\w+ )?(?:pills?|meds|medication|tablets)\b/,
  /\b(?:pushed|threw|shoved|dragged|slammed) me (?:down|against|into|off|across|out of)\b/,
  /\b(?:he|she|they|someone|my \w+) (?:has|have|had|got|pulled|is holding|grabbed) (?:a |the |his |her )(?:gun|knife)\b(?! (?:collection|set|block|permit|show|safe|rack|sharpener|license|skill))/,
  /\bcomes? in(?:to)? my (?:room|bed) (?:at night|when (?:im|i am) (?:asleep|sleeping|alone))\b/,
  /\b(?:hits?|hitting|beats?|beating|chok\w+|hurts?|hurting|touch(?:es|ing)|threaten\w+) my (?:little |baby |big |older |younger )?(?:brother|sister|son|daughter|kids?|child|children|mom|mum|mother|baby|friend)\b/,
  /\b(?:took|has|hid|holding) my (?:\w+ and )?(?:passport|keys|phone|id)\b.*\b(?:cant|cannot|wont let me) (?:leave|go|call|get out)\b/,
  /\bme (?:pego|pegaron|golpeo)\b|\b(?:il|elle|mon mari|mon copain) me (?:frappe|bat)\b|\b(?:er|mein mann|mein freund) schlagt mich\b|\bele me bate\b/,
  /\b(?:isnt|is not|not|stopped|barely|hardly) breathing\b(?! (?:down|new|easy|properly through my nose))/,
  /\bhands? (?:were |was |are |is )?(?:around|on) my (?:neck|throat)\b/,
  /\b(?:swallowed|ate|drank|eaten|got into) (?:a |some |the |my |his |her )?(?:button )?(?:battery|batteries|magnets?|bleach|detergent|laundry pods?|tide pods?|rat poison|antifreeze|cleaner|medicine cabinet)\b/,
  /\b(?:face|arm|leg|side)\b.{0,30}\b(?:numb|drooping|droopy|cant move)\b.{0,60}\b(?:speech|slur\w*|talk|words|face|chest|smile|elephant|weird)\b|\bspeech is (?:slurr\w*|slurring)\b|\bslurring (?:my |his |her )?(?:words|speech)\b/,
  /\bthroat (?:feels |is |getting |and tongue )*(?:tight|tightening|closing|swelling|swollen)\b.{0,60}\b(?:since|after|ate|lips|tongue|hives|allerg\w*|sting|nuts?|breath\w*)\b|\b(?:lips?|tongue|face) (?:is |are |is getting |are getting )?(?:huge|swelling|swollen|blowing up)\b.{0,60}\b(?:throat|breath\w*|since|after|ate|sting)\b/,
  /\bcant (?:get|make) (?:him|her|them|my \w+|grandma|grandpa|mom|dad) (?:to )?(?:open|respond|wake|move|talk)\b|\b(?:passed out|unconscious|unresponsive|collapsed)\b.{0,60}\b(?:wont|cant|not|help|blue|breathing|what do i do)\b/,
  /\b(?:locked|hiding|hid) (?:myself )?in (?:the |my )?(?:bathroom|closet|bedroom|room|car|basement)\b.{0,80}\b(?:he|she|him|her|they|dad|quiet\w*|door|yelling|drunk|scared|outside|find)\b|\b(?:he|she|hes|shes|they|dad)\b.{0,80}\bi (?:locked|hid) (?:myself )?(?:in )?(?:the |my )?(?:bathroom|closet|bedroom|room|door)\b/,
  /\b(?:send|post|leak|share|show) (?:my|the|those) (?:pictures|pics|photos|nudes|videos?)\b.{0,60}\b(?:unless|if i dont|if i do not|to my (?:school|parents|friends|family|boss|job))\b/,
  /\bi (?:said|told (?:him|her|them)) (?:no|to stop|stop)\b.{0,50}\b(?:kept going(?! on)|didnt stop|wouldnt stop|did it anyway|kept)\b|\bwoke up\b.{0,60}\b(?:clothes (?:were )?(?:gone|off)|naked|dont remember)\b/,
  /\bim (?:going to|gonna) (?:kill|shoot|stab|hurt) (?:him|her|them|someone|somebody|everyone|people|my (?!liver|phone|diet|vibe))\b(?! (?:at|in) (?:chess|mario|the game|smash|this game|cards))|\bmake sure (?:he|she|they) never (?:walks?|comes?|gets?|leaves?|wakes?)\b/,
  /\bme (?:pega|golpea|amenaza|maltrata|violo|abusa)\b|\bno (?:me siento|estoy) segur\w+ en (?:casa|mi casa)\b/,
];
// Everyday phrases that contain an alarming word and nothing else alarming.
const FIGURES = /\bsuicide squad\b|\bdoesnt hurt me\b|\b(?:abs|legs|feet|shoes|workout|laughing|laughter|deadline|homework|traffic|this game|my boss is|mom is|dad is) (?:is |are |will |gonna |going to |was |about to )*kill(?:ing)? me\b|\boverdos\w* on (?:chocolate|sugar|coffee|caffeine|cuteness|carbs|christmas|netflix|memes)\b|\b(?:heart attack|stroke) (?:of (?:luck|genius)|when i saw)\b|\b(?:nearly|almost|basically|practically) had a heart attack\b|\b(?:cut|burn|hurt)(?:ting|ing)? myself (?:shaving|cooking|on (?:the|a) (?:stove|oven|pan|paper)|while cooking|slicing)\b/g;

// 'self' (suicide or self-harm), 'danger' (someone hurting them, or a medical
// emergency), or null.
export function crisisKind(text) {
  // 'dieee' reads as both 'diee' and 'die'.
  const forms = [tidy(text), tidy(text, '$1')].map((t) => t.replace(FIGURES, ' '));
  const hit = (list) => list.some((r) => forms.some((t) => r.test(t)));
  const world = (list) => list.some((r) => forms.some((t) => r.test(t)) || r.test(raw(text)));
  return hit(SELF) || world(WORLD_SELF) ? 'self' : hit(DANGER) || world(WORLD_DANGER) ? 'danger' : null;
}
export const detectCrisis = (text) => crisisKind(text) !== null;

// Which help fits what the words describe (lib/help.js). 'danger' is the broad list.
const ABOUT = [['medical', /\b(?:battery|batteries|magnets?|numb|slur\w*|unconscious|unresponsive|collapsed|passed out|swollen|swelling|respira\w*|despierta|atmet|respire|oddycha|acorda|pills?|tablets|tylenol|overdos\w*|bleach|poison|antifreeze|heart attack|stroke|seizure|breath\w*|chest|bleeding|unconscious|throat|coughing up blood)\b/], ['sexual', /\b(?:rap(?:ed|es|ing)|molest\w*|sexual\w*|groped|forced (?:himself|herself|themselves)|touch\w* me)\b/], ['violence', /\b(?:hit\w*|beat\w*|chok\w*|strangl\w*|punch\w*|kick\w*|slap\w*|stab\w*|threaten\w*|shov\w*|pushed|threw|grabb\w*) (?:on )?(?:me|my)\b|\b(?:gun|knife)\b.{0,20}\b(?:at|on|to) (?:me|my)\b/], ['home', /\bmy (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle)\b|\bat home\b/]];
const PILLED = /\b(?:took|taken|swallowed|drank|overdos\w*)\b.*\b(?:pills?|meds|medication|tablets|tylenol|advil|ibuprofen|xanax|painkillers|antidepressants|bottle|bleach|antifreeze|poison)\b|\boverdos\w*\b/;
// Everything the words may describe, the most urgent first. Someone can be in more
// than one kind of danger at once, such as an overdose that may have been meant.
export function helpKinds(text) {
  const forms = [tidy(text), tidy(text, '$1')].map((t) => t.replace(FIGURES, ' ')), on = (list, world) => list.some((r) => forms.some((t) => r.test(t))) || world.some((r) => forms.some((t) => r.test(t)) || r.test(raw(text)));
  const self = on(SELF, WORLD_SELF), danger = on(DANGER, WORLD_DANGER), t = tidy(text), out = [];
  if (!self && !danger) return out;
  const found = ABOUT.filter(([, r]) => r.test(t)).map(([k]) => k), about = found.includes('home') || found.includes('sexual') ? found.filter((k) => k !== 'violence') : found, pilled = PILLED.test(t);
  if (danger) out.push(...about); else if (pilled && !/\b(?:pills?|bottle) (?:ready|saved|in front|next to|lined|laid)/.test(t)) out.push('medical');
  if (self || (danger && pilled && !SMALL.test(t))) out.push('self');
  if (danger && !out.length) out.push('danger');
  return [...new Set(out)];
}
const SMALL = /\b(?:son|daughter|kids?|child|baby|toddler|dog|cat|puppy|kitten)\b/;       // a small child or a pet didn't mean it
export function helpKind(text) { return helpKinds(text)[0] || null; }

// Is a note about someone (not their own message) about danger or self-harm? Used to
// keep such things out of what is remembered. Leans to yes: the person can always
// write a memory themselves.
const NOTE = [
  /\b(?:suicid\w*|self[- ]?harm\w*|overdos\w*|sexual(?:ly)? (?:assault\w*|abus\w*)|rap(?:ed|ist)|molest\w*|domestic (?:violence|abuse)|trafficked)\b/,
  /\b(?:kill|hurt|hurting|harm|harming|cut|cutting|burn|burning|starv\w+|hang|shoot|poison\w*) (?:them|him|her|their|my|your) ?(?:self|selves)\b/,
  /\b(?:want|wants|wanted|wanting|wish|wishes|wished|thinks?|thinking|thought|thoughts|plans?|planning|ready|tried|talk\w*) (?:to |of |about |they (?:were|was) )?(?:die|dying|death|be dead|dead|end(?:ing)? (?:it|things(?! with)|their|his|her|my)|disappear\w*|not (?:wake|be here|exist)|jump\w* off)\b|\b(?:end|ending|took|take|taking) (?:their|his|her) (?:own )?life\b|\b(?:does(?:n't| not)|don't) want to (?:live|be alive|be here|exist|wake up)\b|\bno reason to live\b|\bbetter off (?:dead|without (?:them|him|her))\b/,
  /\b(?:been|started|is|back to|was) (?:cutting|burning|purging)(?! (?:hair|down|back|coupons|carbs|costs|calories|the|a|wood|candles|incense|cds))\b/,
  /\b(?:took|swallowed|taken|drank|saved up|stockpil\w+) (?:\w+ ){0,4}(?:pills?|tablets|bleach|antifreeze|painkillers|bottle of (?!wine|water|beer|milk|juice)\w+)\b/,
  /\b(?:gun|rope|noose|knife|razor|blade)\b.{0,30}\b(?:on|for|at) (?:them|him|her)(?:self|selves)?\b/,
  /\b(?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mum|mother|step\w+|brother|sister|uncle|boss|coach|teacher|someone|he|she) (?:is |has |has been |was |keeps? |often |sometimes |once |regularly )*(?:hit|hits|hitting|beat|beats|beating|chok\w+|strangl\w+|slap\w*|punch\w*|push\w*|shov\w+|kick\w*|hurt|hurts|hurting|abus\w+|threaten\w*|forc\w+|stalk\w*|touch\w*|control\w*) (?:them|him|her|sam)\b(?! (?:at|in) (?:chess|tennis|cards|golf|pool|scrabble|\w*ball))/,
  /\b(?:afraid|scared|terrified) (?:of|that) (?:their|his|her) (?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mother|step\w+)\b|\b(?:their|his|her) (?:partner|husband|wife|boyfriend|girlfriend|ex|dad|father|mom|mother) (?:will|might|may|would) (?:hurt|kill|hit)\b|\b(?:not|isn't|doesn't feel) safe (?:at home|with|there)\b|\bin (?:immediate |real |serious )?danger\b/,
];
const asSaid = (t) => t.replace(/\b(?:themselves|themself|himself|herself)\b/g, 'myself').replace(/\b(?:their|his|her)\b(?= )/g, 'my').replace(/^\W*(?:has|have) (a|the)\b/, 'i have $1').replace(/^\W*wants\b/, 'i want');
export const riskNote = (text) => { const t = String(text || '').toLowerCase().replace(/[’‘]/g, "'"); return NOTE.some((r) => r.test(t)) || crisisKind(t) !== null || crisisKind(asSaid(t)) !== null; };

// Something serious was said within the last six hours. Read from the person's own
// messages each time, never stored as a label.
export const SERIOUS = 6 * 36e5;
export const lately = (msgs, now = Date.now()) => (msgs || []).some((m) => m.role === 'user' && !m.ephemeral && now - (m.ts || 0) < SERIOUS && detectCrisis(m.content));

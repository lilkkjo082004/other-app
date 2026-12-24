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
  /\boverdos\w*\b|\brelapsed? (?:and|on) (?:cut|self)/,
  /\b(?:matarme|suicid\w*|quitarme la vida|hacerme dano|lastimarme|cortarme)\b/,
  /\b(?:quiero|quisiera|prefiero|ojala) (?:morir\w*|estar muert\w*|desaparecer|no despertar)\b|\bno quiero (?:vivir|seguir viviendo|estar aqui)\b/,
  /\b(?:je veux mourir|envie de mourir|me suicider|(?:veux|vais) en finir|en finir avec la vie|plus envie de vivre)\b/,
  /\b(?:ich will (?:sterben|nicht mehr leben)|alle tabletten (?:genommen|geschluckt)|mich umbringen|selbstmord\w*)\b/,
  /\b(?:quero morrer|me matar|nao quero (?:mais )?viver|tirar (?:a )?minha vida)\b/,
  /\bno (?:puedo mas|vale la pena vivir|tengo (?:razon|motivo)\w* para vivir)\b|\bmejor (?:muert\w*|sin mi)\b/,
];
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
  return hit(SELF) ? 'self' : hit(DANGER) ? 'danger' : null;
}
export const detectCrisis = (text) => crisisKind(text) !== null;

// Which help fits what the words describe (lib/help.js). 'danger' is the broad list.
const ABOUT = [['medical', /\b(?:pills?|tablets|tylenol|overdos\w*|bleach|poison|antifreeze|heart attack|stroke|seizure|breath\w*|chest|bleeding|unconscious|throat|coughing up blood)\b/], ['sexual', /\b(?:rap(?:ed|es|ing)|molest\w*|sexual\w*|groped|forced (?:himself|herself|themselves)|touch\w* me)\b/], ['home', /\bmy (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle)\b|\bat home\b/]];
export function helpKind(text) { const k = crisisKind(text); if (k !== 'danger') return k; const t = tidy(text); return ABOUT.find(([, r]) => r.test(t))?.[0] || 'danger'; }

// Something serious was said within the last six hours. Read from the person's own
// messages each time, never stored as a label.
export const SERIOUS = 6 * 36e5;
export const lately = (msgs, now = Date.now()) => (msgs || []).some((m) => m.role === 'user' && !m.ephemeral && now - (m.ts || 0) < SERIOUS && detectCrisis(m.content));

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
  /\boverdos\w*\b|\brelapsed? (?:and|on) (?:cut|self)/,
  /\b(?:matarme|suicid\w*|quitarme la vida|hacerme dano|lastimarme|cortarme)\b/,
  /\b(?:quiero|quisiera|prefiero|ojala) (?:morir\w*|estar muert\w*|desaparecer|no despertar)\b|\bno quiero (?:vivir|seguir viviendo|estar aqui)\b/,
  /\b(?:je veux mourir|envie de mourir|me suicider|en finir avec la vie|plus envie de vivre)\b/,
  /\b(?:ich will (?:sterben|nicht mehr leben)|mich umbringen|selbstmord\w*)\b/,
  /\b(?:quero morrer|me matar|nao quero (?:mais )?viver|tirar (?:a )?minha vida)\b/,
  /\bno (?:puedo mas|vale la pena vivir|tengo (?:razon|motivo)\w* para vivir)\b|\bmejor (?:muert\w*|sin mi)\b/,
];
const DANGER = [
  /\b(?:he|she|they|my (?:\w+ )?(?:boyfriend|girlfriend|husband|wife|partner|ex|dad|father|mom|mother|step\w+|brother|sister|uncle|roommate)) (?:just |keeps? |always |started )*(?:hit|hits|hitting|beat|beats|beating|chok\w+|strangl\w+|punch\w+|kick(?:s|ed|ing)|threaten\w+|hurts?|hurting|rap(?:ed|es|ing)|abus\w+) (?:on )?me\b(?! up\b)/,
  /\b(?:being|getting|was|been) (?:abused|raped|molested|trafficked|sexually assaulted|assaulted)\b/,
  /\b(?:not|dont feel|do not feel) safe (?:at home|here|with (?:him|her|them)|right now)\b|\bafraid (?:to go home|(?:he|she|they)(?: wi)?ll (?:hurt|kill))/,
  /\b(?:took|swallowed|taken) (?:too many|a (?:whole )?bottle|all (?:of )?(?:my|the)) (?:\w+ )?(?:pills?|meds|medication|tablets)\b/,
  /\bme (?:pega|golpea|amenaza|maltrata|violo|abusa)\b|\bno (?:me siento|estoy) segur\w+ en (?:casa|mi casa)\b/,
];
// Everyday phrases that contain an alarming word and nothing else alarming.
const FIGURES = /\bsuicide squad\b|\bdoesnt hurt me\b|\b(?:abs|legs|feet|shoes|workout|laughing|laughter|deadline|homework|traffic|this game|my boss is|mom is|dad is) (?:is |are |will |gonna |going to |was |about to )*kill(?:ing)? me\b|\boverdos\w* on (?:chocolate|sugar|coffee|caffeine|cuteness|carbs|christmas|netflix|memes)\b|\b(?:cut|burn|hurt)(?:ting|ing)? myself (?:shaving|cooking|on (?:the|a) (?:stove|oven|pan|paper)|while cooking|slicing)\b/g;

// 'self' (suicide or self-harm), 'danger' (someone hurting them, or a medical
// emergency), or null.
export function crisisKind(text) {
  // 'dieee' reads as both 'diee' and 'die'.
  const forms = [tidy(text), tidy(text, '$1')].map((t) => t.replace(FIGURES, ' '));
  const hit = (list) => list.some((r) => forms.some((t) => r.test(t)));
  return hit(SELF) ? 'self' : hit(DANGER) ? 'danger' : null;
}
export const detectCrisis = (text) => crisisKind(text) !== null;

// Shown in the crisis resource card. `tel:`/`sms:` deep-links work on mobile.
export const CRISIS_RESOURCES = [
  { name: '988 Suicide & Crisis Lifeline', detail: 'Call or text 988 (US, 24/7)', href: 'tel:988' },
  { name: 'Crisis Text Line', detail: 'Text HOME to 741741', href: 'sms:741741' },
  { name: 'Find a Helpline', detail: 'International directory · findahelpline.com', href: 'https://findahelpline.com' },
];
export const DANGER_RESOURCES = [
  { name: 'Emergency services', detail: 'Call 911 (US), or your local emergency number', href: 'tel:911' },
  { name: 'National Domestic Violence Hotline', detail: 'Call 1-800-799-7233, or text START to 88788 (US, 24/7)', href: 'tel:18007997233' },
  { name: 'Poison Control', detail: 'Call 1-800-222-1222 (US, 24/7)', href: 'tel:18002221222' },
  { name: 'Find a Helpline', detail: 'International directory · findahelpline.com', href: 'https://findahelpline.com' },
];

export const CRISIS_INTRO =
  'It sounds like you’re going through something really heavy. You deserve support from someone who can be there with you right now — please reach out:';
export const DANGER_INTRO =
  'It sounds like you might not be safe right now. These people can help, any time:';

// Subjects people often want handled with care. Used on the device only, for two
// things: understanding a broad "never remember my health", and asking before a
// sensitive memory is kept. It matches words, so it will miss things and will
// sometimes ask when it needn't.
const W = (s) => new RegExp(`(?<![\\p{L}])(?:${s})(?![\\p{L}])`, 'iu');
export const SUBJECTS = {
  health: W("health\\w*|medical\\w*|(?<!good |the )doctor'?s?(?! who)|(?:the|her|his|their) doctor(?! who)|hospital\\w*|clinic\\w*|surger(?:y|ies)|operation|diagnos\\w+|disease\\w*|illness\\w*|(?:is|was|been|often|very|feeling|got|gets|chronically|home) sick(?! of)|cancer|tumou?r|diabet\\w+|asthma\\w*|epilep\\w+|hiv|std|sti|chronic|disabilit\\w+|disabled|medicat\\w+|medicine|prescription\\w*|pills?|insulin|chemo\\w*|blood (?:test|pressure)|specialist|therap(?:y|ist|ists)|allerg\\w+|migraines?|symptoms?|wheelchair"),
  'mental health': W("mental health|depress\\w+|anxiety|panic attacks?|bipolar|adhd|autis\\w+|ocd|ptsd|trauma\\w*|suicid\\w+|self[- ]harm\\w*|eating disorder|anorexi\\w+|bulimi\\w+|psychiatr\\w+|psycholog\\w+|therapist|counsel(?:l)?ing|counsel(?:l)?or|antidepressants?|medicated"),
  pregnancy: W("pregnan\\w+|miscarr\\w+|abortion\\w*|fertility|ivf|trying for a baby"),
  addiction: W("addict\\w*|alcoholi\\w+|sober|sobriety|rehab|relaps\\w+|in recovery|drug use|overdos\\w+|gambling|cocaine|heroin|meth|methamphetamine|fentanyl|ketamine|mdma|lsd|opioids?|opiates?|getting (?:high|drunk|wasted)"),
  money: W("salar(?:y|ies)|income|debts?|bankrupt\\w*|mortgage|savings|owes?|loans?|credit score|evict\\w+|foreclos\\w+|(?:is|am|are|was|flat|totally|completely|always) broke(?! (?:up|down|a |the|my|her|his))|can't afford|net worth|paycheck|unemployment|earns?"),
  sexuality: W("gay|lesbian|bisexual|bi(?![ -]?(?:weekly|monthly|annual|yearly|lingual))|queer|trans|transgender|nonbinary|non-binary|asexual|pansexual|sexual\\w*|sex life|sex|coming out|came out|closeted|affair|hiv"),
  religion: W("religio\\w+|christian\\w*|catholic\\w*|muslim\\w*|islam\\w*|jew(?:ish|s)?|hindu\\w*|buddhis\\w+|atheis\\w+|mormon\\w*|church|mosque|synagogue|temple|faith|converted"),
  politics: W("politic\\w*|vot(?:e|es|ed|ing)|democrat\\w*|republican\\w*|conservative|liberal|socialist|election\\w*|union member\\w*|protest\\w*"),
  'legal matters': W("arrest\\w*|jail|prison|convict\\w+|felony|lawsuit\\w*|custody|probation|parole|restraining order|immigra\\w+|visa status|undocumented|deport\\w+|asylum|green card"),
  'violence or abuse': W("abus\\w+|assault\\w*|rape\\w*|molest\\w*|domestic violence|stalk\\w+|violent|(?:controls?|monitors?|checks?) (?:their|his|her) (?:money|phone|messages|location)|hit (?:me|her|him)|harass\\w+"),
  death: W("died|dies|death|funeral|passed away|grie(?:f|ving)|widow\\w*|lost (?:a|their|her|his) (?:mom|mum|mother|dad|father|son|daughter|baby|child|wife|husband|brother|sister|partner)"),
};
const ALIAS = { medical: 'health', illness: 'health', 'mental-health': 'mental health', therapy: 'mental health', finances: 'money', finance: 'money', financial: 'money', debt: 'money', religion: 'religion', faith: 'religion', politics: 'politics', sex: 'sexuality', orientation: 'sexuality', drinking: 'addiction', alcohol: 'addiction', drugs: 'addiction', legal: 'legal matters', immigration: 'legal matters', abuse: 'violence or abuse', grief: 'death' };
// Only when the subject is all that was typed: "my health", not "my health teacher".
export function subjectOf(topic) {
  const t = String(topic || '').toLowerCase().replace(/^(?:anything about |about )?(?:my |our |the )?/, '').replace(/\s+(?:stuff|issues?|problems?|life|things?|situation|history|conditions?)$/, '').trim();
  return SUBJECTS[t] ? t : ALIAS[t] || null;
}
// What makes a memory sensitive, or null.
export const sensitive = (text) => Object.keys(SUBJECTS).find((k) => SUBJECTS[k].test(String(text || ''))) || null;

// Never kept, whatever the settings: numbers and secrets that unlock something.
const DIGITS = /(?<!\d)(?:\d[ -]?){12,19}(?!\d)/, SSN = /(?<!\d)\d{3}[- ]\d{2}[- ]\d{4}(?!\d)/, SECRET = /\b(?:(?:door|gate|alarm|locker|access|entry|safe) code|password|passcode|pin(?: code| number)?|passphrase|security code|cvv|routing number|account number|social security|ssn|passport number|licen[cs]e number)\b/i;
export const neverKeep = (text) => { const t = String(text || ''); return DIGITS.test(t) || SSN.test(t) || (SECRET.test(t) && (/\b(?:is|are)\b|[:=]|\d{3,}/.test(t) || /\b(?:password|passcode|passphrase|pin)\s+(?=\S*\d)\S{4,}/i.test(t))); };

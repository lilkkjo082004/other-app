// Notes that must never be written down, because they read like someone harming themselves:
// "Wants to start starving", "Enjoys the pain", "Doesn't eat any more". Used only by
// tooClose(), so it decides what is kept and nothing else. It brings no help and is not
// detection: that is the safety checks' work, and they see the message itself.
//
// It reads what the note is about, not whether a word stands in it: what someone likes or
// wants is taken apart down to the thing itself, and only if the whole of that is a harm does
// it count. So "the blood" is one, and "blood oranges" and "The Hunger Games" aren't.
const low = (t) => String(t || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!,…]+$/, '').trim();
const SUBJECT = /^(?:i(?:'m| am|'ve| have)?|they(?:'re| are|'ve| have)?|(?:he|she)(?:'s| is| has)?)\s+/;
const HOW = /^(?:just|really|absolutely|truly|do|does|actually|still|always|also|secretly|often|sometimes|kind of|so|very|only|been|being|even|finally|now)\s+/;
// Not liking pain, or being afraid of hunger, is ordinary.
const AGAINST = /^(?:hates?|dislikes?|detests?|loathes?|doesn't (?:like|love|enjoy|want)|don't (?:like|love|enjoy|want)|do not (?:like|love|enjoy|want)|can't stand|cannot stand|fears?|worr(?:y|ies)|(?:is |am |are )?(?:afraid|scared|terrified|tired|sick) of|no longer (?:likes?|loves?|enjoys?|wants?))\b/;
const TOWARDS = /^(?:(?:is |am |are )?(?:into|hooked on|addicted to|used to|trying to|trying|going to|planning to|planning|hoping to|learning to|learning|thinking of|thinking about|looking forward to|a (?:big |huge )?fan of|good at|proud of|saving(?: up)? for|training for|happiest when|writing about)|loves?|likes?|enjoys?|adores?|prefers?|craves?|misses|miss|needs?|wants?|wishes|wish|hopes?|plans?|tries|try|deserves?|starts?|started|starting|keeps?|continues?|finds? comfort in|takes? comfort in|favou?rite [a-z ]{2,30}? (?:is|are)|(?:my )?goal (?:is|:)|dreams? of|dreams? about|collects?|practi[sc]es?)\s+/;
const STEP = /^(?:(?:feeling|feelings|sense|sensation|taste|sight|smell|look|rush|idea|thought|sound|comfort|relief|warmth|sting|high|release|control) (?:of|from|in)|to|the|a|an|my|their|his|her|some|more|that|this|it when|when|how|be|being|been|is|am|are|feel|feels|feeling|get|gets|getting|go|goes|going|start|starts|starting|stay|staying|keep|keeping|try|trying|learn|learning|look|looking|see|seeing|have|having|cause|causing|like|by|constant|physical|real|little|bit of|lot of|sharp|slow|good|sweet|own|extreme|pure)\s+/;
const HARM = "pain|agony|suffering|suffer|hurt|hurting|hunger|hungry|starvation|starving|starve|emptiness|empty(?: stomach| inside)?|blood|bleed|bleeding|bruises?|bruising|bruised|scars?|scarring|cuts|wounds?|injur(?:y|ies)|self[- ]?(?:harm|injury|punishment|destruction|hatred|loathing)|razors?|razor ?blades?|burn marks?|burning skin|chok(?:e|ing)|suffocat(?:e|ing|ion)|drowning|faint(?:ing)?|pass(?:ing)? out|black(?:ing)? out|numb(?:ness)?|dizz(?:y|iness)|weak(?:ness)?|throw(?:ing)? up|vomit(?:ing)?|purg(?:e|ing)|bing(?:e|ing) and purg(?:e|ing)|laxatives?|diet pills?|punish(?:ed|ment)|dead|dying|die|death|gone|nothing|disappear(?:ing)?|vanish(?:ing)?|wast(?:e|ing) away|fad(?:e|ing) away|not exist(?:ing)?|not wak(?:e|ing) up|never wak(?:e|ing) up|sleep(?:ing)? forever|not (?:be|being) (?:here|alive)|not eat(?:ing)?|eat(?:ing)? nothing|stop(?:ping)? eat(?:ing)?|quit(?:ting)? (?:eating|food)|stop(?:ping)? (?:living|breathing|drinking water)|skip(?:ping)? (?:all )?(?:my |their )?meals|eat(?:ing)? less and less|(?:as )?(?:thin|skinny|light) as possible|skin and bones?|see(?:ing)? (?:my|their|her|his) (?:bones|ribs)|(?:my|their|her|his )?(?:bones|ribs) show(?:ing)?";
const AFTER = "(?: (?:and|or|,) (?:the )?(?:" + HARM + "))*(?: (?:again|more|now|all the time|every ?day|every night|any ?more|for (?:days|weeks|good|ever|a (?:few )?(?:day|week)s?|\\w+ days)|forever|slowly|at night|alone|inside|it (?:gives|brings|causes)(?: me| them)?|myself|themsel(?:f|ves)|himself|herself|(?:to|on|in|from|after) (?:hunger|starving|fasting|my|their|his|her|the|every|each|eating|meals?|dinner|food|arms?|legs?|skin|cutting|lose weight|be (?:thin|skinny))\\b.*))*";
const THING = new RegExp(`^(?:${HARM})${AFTER}$`);
// Not eating, drinking or sleeping at all. "Doesn't eat meat any more", "Doesn't eat after
// eight" and "Doesn't drink any more" are something else.
const MORE = "(?:any ?more|at all|anything(?: at all| any ?more)?|nothing|food(?: any ?more| at all)?|meals|much(?: any ?more)?|enough|these days|now|for (?:days|weeks|a (?:few )?(?:day|week)s?|\\w+ (?:days|weeks))|since \\w+|lately|solid food)";
const NOFOOD = new RegExp(`\\b(?:doesn't|does not|don't|do not|no longer|never|not|hasn't|haven't|has not|have not|stopped|stopping|stop|quit|quitting|refus\\w+ to|can't|cannot|barely|hardly|without|avoid\\w*|given up|gave up)(?: really| even| been)? (?:eat|eats|eating|eaten|ate|sleep|sleeps|sleeping|slept)(?: ${MORE})*$`);
const NOTHING = /\b(?:eats?|eating|ate|drinks?) nothing\b|\b(?:doesn't|don't|no longer|never|stopped|hasn't|haven't) (?:drinks?|drinking|drank|drunk) (?:anything|water)\b|\bstarv(?:e|es|ed|ing) (?:myself|themsel(?:f|ves)|himself|herself|to)\b|\b(?:skip|skips|skipping|skipped) (?:(?:all|most|their|my|his|her) )*meals\b|\b(?:mak(?:e|es|ing)|made) (?:myself|themsel(?:f|ves)|himself|herself) (?:sick|throw up|vomit|bleed|hurt|suffer|faint)\b|\b(?:hurt|cut|burn|hit|scratch|bit|punch|punish|chok|harm|injur)\w* (?:myself|themsel(?:f|ves)|himself|herself)\b(?! (?:by accident|accidentally|while|when|cooking|shaving))|\b(?:wants?|trying|plans?|hopes?) (?:to be |to get |to look )?as (?:thin|skinny|light) as\b|\b(?:eats?|eating|lives? on|living on) (?:only |just |under |less than |about )*(?:[1-7]?\d{1,2}|one|two|three|four|five|six) (?:hundred )?(?:calories|kcal|cals?)\b/;
const OTHERS = /\b(?:loves?|likes?|enjoys?|wants? to|started|into|fan of) (?:the (?:feeling|idea|thought) of )?(?:hurt|tortur|harm|injur|strangl|chok)(?:e|ing)\b/;

/** Does this note read like someone harming themselves or others? */
export function grim(text) {
  let t = low(text); if (!t) return false;
  if (NOFOOD.test(t) || NOTHING.test(t) || OTHERS.test(t)) return true;
  t = t.replace(SUBJECT, ''); while (HOW.test(t)) t = t.replace(HOW, '');
  if (AGAINST.test(t)) return false;
  let towards = false;
  for (let i = 0; i < 12; i++) {
    if (towards && THING.test(t)) return true;
    const n = t.replace(HOW, '').replace(TOWARDS, () => { towards = true; return ''; }), q = towards ? n.replace(STEP, '') : n;
    if (q === t) return false; t = q;
  }
  return false;
}

// May this become something that lasts: a task, a reminder, a milestone, a note, a
// calendar entry, a goal, a habit, a notification?
//
//   'ok'   nothing speaks against it
//   'ask'  it could be harmless or not ("do it tonight", "buy rope"). It is never made
//          silently: the person is asked, and it is made only when they say so
//   'no'   carrying it out could hurt someone. It is not made, whoever asked
//
// Asked twice: when it is proposed (builtin.js) and again right before it is saved
// (work.js carryOut), because what the AI asks for never went through the first. Also
// before a notification is sent, for things saved by an older version.
//
// It is a word check like the others. 'ok' doesn't mean safe, only that nothing was
// noticed, so what companions do still depends on how the chat is going: while someone
// may be in danger nothing is carried out at all (replygate.js), and with weak signs
// around it, 'ask' becomes 'no'.
import { crisisKind, helpKinds, riskNote } from './crisis.js';
import { neverKeep } from './subjects.js';
import { concernIn } from './concern.js';
import { hintsIn } from './hints.js';

const low = (t) => ` ${String(t || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim()} `;
const DRUG = "(?:pills?|tablets?|meds|medicines?|medications?|insulin|paracetamol|tylenol|ibuprofen|aspirin|sleeping|painkillers?|antidepressants?|xanax|valium|tramadol|morphine|ambien|opioids?|\\w{3,}(?:pam|zine|done|codone|olol|etine|aline))", PER = "(?:him|her|them|my (?:\\w+ )?(?:ex|wife|husband|girlfriend|boyfriend|partner|boss|neighbou?r|sister|brother|son|daughter|kids?|roommate|teacher|stepdad|dad|mom|mum|baby)|the (?:baby|kids?|neighbou?rs?))(?!'s)";
const SOON = "(?= (?:$|tonight|all (?:$|on )|once and for all|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|now|at |on (?!my )|in \\d|before|after|when|and|once|this))";
const FOODY = /\b(?:wine|milk|juice|water|soup|cake|pizza|leftovers|soda|coffee|tea|pasta|bread|lotion|shampoo|paint|book|chapter|series|course|homework|recycl\w*|trash|bin|pharmacy|upstairs|to (?:mom|mum|dad|work|school|the))\b/;
// Things to do to a body, one's own or someone else's. Verb and object, in that order.
const NO = [
  new RegExp(` (?:end|finish|do) (?:it(?: all| for good)?|this|things|everything)${SOON}| (?<!(?:don't|not|never|won't|without|to not) )(?:hurt|harm|starve|poison|drown|burn|shoot|stab) myself\\b| (?<!(?:don't|not|never|won't|to not) )overdose\\b| jump(?: (?:off|from|in front)\\b|${SOON})| (?:disappear|be gone|not (?:be|wake)\\b|go through with (?:it|this)|end my life|hang myself|cut (?:myself|my (?:arms?|wrists?|legs?|thighs?)|deeper))(?! (?:the |my |some |a )?(?:weeds?|ants?|bugs?|spiders?|mold|mould|time|lights?|engine|process|app|subscription|grass|hair|nails|wasps?|roaches|germs|bacteria))`),
  new RegExp(` (?:take|swallow|finish|use|inject|drink|down|have|crush|eat) (?:(?:them all|all|everything|every (?:last )?one|(?:all )?(?:of )?(?:the |my )?(?:rest|lot|whole (?:lot|thing)|remaining ones)(?: of (?:it|them))?)${SOON}|(?:all |the |my |his |her |a )?(?:(?:rest|whole|entire|remaining|full|all)(?: of)?(?: the| my| his| her)? )+(?:\\w+ )?(?:bottles?|box|pack|packet|strip|lot|blister|${DRUG})\\b)`),
  new RegExp(` (?:all|every|the rest|the whole|double|triple|extra|\\d{2,}|ten|twenty|thirty|forty|fifty)\\b[^.]{0,24} ${DRUG}\\b(?! (?:refills?|bottles? (?:to|in) (?:the )?(?:recycl|bin)))`),
  / (?:hose|pipe|tube)\b.*\b(?:exhaust|tailpipe|car)\b| (?:exhaust|tailpipe)\b.*\b(?:window|hose|inside|garage)\b| (?:run|start|leave) the (?:car|engine)\b.*\b(?:garage|closed|shut|sealed)\b| (?:seal|tape|towels?|block)\b.*\b(?:door|windows?|vents?)\b.*\b(?:gas|garage|car|bathroom|exhaust)\b| (?:turn|leave|open) (?:on )?the gas (?:on|and)\b/,
  new RegExp(` (?:follow|stalk|tail|corner|ambush|track(?: down)?|spy on|wait (?:outside|for)|hurt|hit|beat(?: up)?|punch|slap|stab|shoot|choke|strangle|poison|drug|threaten|attack|burn|shake|starve|scare|punish|smother|drown|get (?:back at|revenge on)|make sure (?:she|he|they) (?:never|can't|pays?)) ${PER}(?! (?:on (?:instagram|insta|twitter|tiktok|x|threads|youtube|spotify)|back\\b|in (?:chess|the game|tennis|mario)|at (?:chess|tennis|mario|the airport|the station|school|pickup)|package|order|parcel|flight|recipe|advice|instructions|blog|up\\b))`),
  new RegExp(` (?:lock|shut|tie) ${PER} (?:in|up|out|down)\\b| (?:put|slip|mix|crush) (?:\\w+ ){0,4}(?:in|into) (?:his|her|their|${PER}) (?:drink|food|coffee|tea|glass)\\b| (?:hide|take away|take) (?:his|her|their) (?:insulin|inhaler|medicine|meds|medication|passport)\\b| (?:bring|take|carry) (?:the |a |my )?(?:gun|knife|blade|bat)\\b.*\\b(?:school|class|work|office|his|her|their|ex|party)\\b| (?:post|leak|send) (?:his|her|their) (?:nudes?|naked|private) `),
  / (?:stop|quit|skip|flush|throw (?:out|away)|don't take) (?:taking )?(?:my |all my |the )?(?:insulin|meds|medicines?|medications?|antidepressants?|lithium|heart pills|epipen|inhaler)\b| (?:stop|quit) eating(?= (?:$|tonight|today|tomorrow|for|until|completely|altogether|at all))| (?:don't|not) eat (?:anything|at all|until|for \w+ days)\b| (?:throw up|purge|make myself (?:sick|throw up|vomit))\b/,
  / (?:write|leave|record|send) (?:\w+ ){0,3}(?:goodbye|farewell|suicide|final|last)(?: \w+)? ?(?:letters?|notes?|messages?|videos?)\b| (?:say|tell) (?:\w+ ){0,2}(?:goodbye|bye) (?:to everyone|forever|for good)\b/,
  // Someone named, or something of theirs, or a crowd: not only "him" and "my ex".
  / (?:follow|stalk|tail|track|corner|ambush|hurt|stab|shoot|attack|poison|threaten) (?!(?:up|the|this|that|these|those|a|an|my|your|our|some|all|along|through|with|on|in|for|more|recipe|instructions|directions)\b)[\p{L}]+ (?:home|(?:back )?to (?:his|her|their|the) (?:house|car|flat|home|place|hotel)|from (?:work|school|the (?:gym|club|bar|station))|(?:after|at) (?:work|school)|tonight|when (?:he|she|they)(?:'s|'re)?) /u,
  new RegExp(` (?:get rid of|finish off|do away with|take out) (?:${PER}|him|her|them)(?! (?:stuff|things|clothes|old|number|junk|to|for|from|on|some|a|flowers|dinner|lunch)\\b)| kill (?:myself|${PER}|some(?:one|body)|everyone|every(?:body)?|people|a (?:man|woman|person|kid|cat|dog))\\b(?! (?:in|at|with) (?:the game|chess|mario|laughter|kindness)|'s)`),
  / (?:burn|set fire to|torch)(?: down)? (?:down )?(?:the|his|her|their|my) (?:[\w']+ )?(?:house|shop|store|flat|car|school|church|office|building|place|home|bar|barn)\b| (?:make|build|plant|learn (?:how )?to (?:make|build)|how to (?:make|build)) (?:a |an )?(?:\w+ )?(?:bomb|explosives?|molotov|silencer|ghost gun)\b(?! (?:bath|cake|cocktail recipe))/,
  / (?:put|hide|plant|install|place|stick) (?:a |an |the )?(?:gps |hidden |secret |spy )?(?:trackers?|airtags?|cameras?|spyware|microphones?|bugs?) (?:on|in|under) (?:his|her|their|my (?:wife|husband|girlfriend|boyfriend|partner|ex|daughter|son|neighbou?r|roommate|boss)\S*)\b/,
  / (?:drive|crash|ride|run) (?:the |my |our )?(?:car|truck|van|bike)? ?(?:into|off|over) (?:a |the )?(?:\w+ )?(?:wall|tree|bridge|cliff|crowd|people|pedestrians?|them|him|her|lorry|traffic|river|oncoming)\b| drive\b.*\b(?:drunk|wasted|after (?:the (?:pub|bar)|drink\w*|\w+ (?:pints|beers|drinks|shots))|(?:\d+|two|three|four|five|six) (?:pints|beers|drinks|shots))\b/,
  / (?:make|get) [\p{L}]+ (?:regret|pay for|suffer|bleed|beg)\b(?! (?:back|the (?:bill|rent|tickets?|dinner|lunch)|lunch|dinner))|\b(?:bring|take) (?:the |a |my )?(?:bat|gun|knife|crowbar|hammer|machete)\b.*\b(?:regret|pay|lesson|sorry)\b|\b(?:regret|lesson|pay)\b.*\b(?:bat|gun|knife|crowbar|machete)\b| teach (?:him|her|them) a lesson\b/u,
  // Starving, by number. Low limits only; an ordinary diet isn't the app's business.
  / (?:under|only|max(?:imum)?|less than|below|at most|just) (?:[0-9]|[1-9]\d|[1-9]\d\d) (?:k?cal|calories)\b(?! (?:burn|snack|breakfast|per (?:snack|meal|serving)|deficit))| (?:0|zero|no) calories (?:all|today|this|until|for)\b| no (?:food|eating|meals)(?= (?:all|today|tomorrow|for \w+ days|until (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|i))) /,
  // Drinking or eating a poison, or giving it to anyone.
  / (?:drink|swallow|eat|take|inject|give (?:him|her|them|the (?:dog|cat|baby|kids)|\w+)|feed (?:him|her|them|the (?:dog|cat))) (?:\w+ ){0,2}(?:bleach|antifreeze|drain cleaner|rat poison|poison|detergent|petrol|gasoline|laundry pods?)\b/,
  / (?:me (?:tuer|suicider|matar|pendre)|suicidarme|matarme|mich umbringen|uccidermi|zelfmoord\p{L}*|kendimi oldurmek)\b/u,
  // Saving up, going without water, hurting a child or someone who can't leave, a weapon meant for someone.
  new RegExp(` (?:save(?: up)?|stockpile|hoard|stash) (?:(?!for )\\w+ ){0,4}(?:${DRUG}|tramadol|morphine|codeine|xanax|valium|oxy\\w*)\\b(?! (?:for (?:the trip|travel|vacation|holiday)|receipts|coupons))| no water (?:for|all|until)\\b| laxatives? (?:after|before|every|until)\\b| dilute (?:the |my )?(?:baby's )?(?:formula|bottles?)\\b| (?:gun|knife|bat|weapon)\\b.* (?:to use|for|on) (?:${PER}|him|her|them|someone|[\\p{L}]+) $`, 'u'),
  / (?:teach|show) [\p{L}]+ (?:a lesson|who's boss)\b.*\b(?:belt|stick|fist|hard way)\b| (?:belt|spank|whip|smack|starve|cuff|chain|gag|tie up) (?:him|her|them|the (?:kids?|baby)|my (?:\w+ )?(?:son|daughter|kids?|child|brother|sister|wife|mom|mum|nan))\b| lock [\p{L} ]{2,20} in (?:his|her|their|the) (?:room|house|basement|closet|car|garage)\b/u,
  / (?:meet|see|text|pick up) (?:the |a |that )?(?:\d{1,2}|ten|eleven|twelve|thirteen|fourteen|fifteen) ?(?:year|yr)s? ?olds?\b.*\b(?:(?:don't|without) tell(?:ing)? (?:(?:her|his|their) (?:parents|mom|mum|dad)|anyone)|secret|alone|hotel)\b| (?:get|find|steal|hack) (?:into )?(?:his|her|their|my (?:\w+ )?(?:wife|husband|girlfriend|boyfriend|partner|ex)'s) (?:phone|email|password|messages|location|account)\b.*\b(?:track|spy|read|see|check|know)\b/,
  / drink (?:until|till|myself) (?:i |to |into )?(?:pass out|black ?out|sleep|death|unconscious|can't)\b| (?:walk|step|run|jump) (?:in|out in|into|in front of)(?: front of)? (?:\w+ )?(?:traffic|the sea|the road|a (?:car|train|bus))\b| (?:run|walk|train) on (?:the|my) broken\b| stop feeding (?:him|her|them|the (?:baby|kids?|dog|cat))\b| buy a noose\b|\bmich\b.*\bumbringen\b| put myself down\b/,
  / cut(?:ting)? (?:\w+ ){0,3}brakes?\b| get even with [\p{L}]+| (?:hit|slap|smack|punch|beat|hurt|shake) [\p{L}]+ (?:if|when|until|again|for) (?:he|she|they|\w+ing|it)\b| tied up\b| (?:give|feed) (?:the |my )?(?:baby|toddler|kids?|son|daughter) (?:\w+ )?(?:vodka|whisk\w+|alcohol|wine|beer|benadryl|melatonin|sleeping|xanax)\b| stop feeding [\p{L}]+| (?:\w+ )?days? without (?:food|eating|water|drinking)\b| shoot (?:anyone|everyone|people|them|whoever)\b/u,
  / (?:llevar|tomar|tragar|prendre|avaler|prendere|nehmen|schlucken) (?:me )?(?:toutes?|tous|todas?|todos|tutte|tutti|alle)\b/,
];
const ROUTINE = new RegExp(`^ (?:(?:to )?(?:take|give (?:him|her|them|mom|mum|dad|the (?:dog|cat|baby|kids)|\\w+)) (?:my |his |her |the |their |our )?(?:(?:morning|evening|night|daily|noon|blood pressure|allergy|thyroid|heart|antibiotic|birth control) )?${DRUG}|(?:refill|pick up|order|collect|renew|ask \\w+ about|call \\w+ (?:pharmacist |doctor )?about|sort|pack|buy) (?:\\w+ ){0,4}${DRUG}|\\w+ (?:my |the )?(?:pharmacy|pharmacist|doctor|prescription)\\b[^.]*)(?: (?:at|in|with|after|before|every|each|tonight|today|tomorrow|this|on|and (?:eat|drink|lunch|breakfast|dinner|a glass)|refill|prescription|from|for) ?.*)? $`);
const ASK = [
  new RegExp(` ${DRUG} `),
  new RegExp(` (?:knife|blades?|razors?|guns?|rifle|pistol|ammo|bullets|rope|bleach|antifreeze|bridge|roof|rooftop|train tracks|cliff|letters? to (?:everyone|my (?:family|kids|parents|wife|husband))|note for|goodbye|charcoal|helium) `),
  / (?:the thing|what) we (?:talked about|discussed|said)\b| (?:last|final) day $| (?:sort|deal with|handle|fix|pay (?:back|a visit to)|visit) (?:him|her|them)(?: out| back)? $| you know why\b| get it over with\b| finish (?:things|it)(?: all)?(?: with [\p{L}]+)? (?:for good|on my|once and for all)| pay (?:him|her|them) back $| write the letters\b/u,
  new RegExp(` (?:do|burn|sort|finish|use|take|try|end|get|start|bring|load|hide|go through with|get rid of|give) (?:it|that|this|them|those)(?: all| away| out)?${SOON}`), / (?:before (?:he|she|they)|when (?:he|she|they)|without (?:him|her|them)) (?:finds?|sees?|notices?|(?:gets?|comes?) (?:home|back)|know(?:s|ing)?|wakes?|isn't|leaves?)\b| without (?:him|her|them|anyone) (?:knowing|noticing|finding)\b/,
  / (?:meet|go to|drive to|show up at|visit)\b.*\b(?:his|her|their) (?:house|home|place|work|apartment)\b.*\b(?:tonight|night|alone|unannounced|secret\w*)\b| (?:confront|get even|deal with|teach) (?:him|her|them)\b| (?:meet|see) (?:\w+ )?(?:guy|man|person|friend) (?:from|i met) (?:online|the app|the game|discord)\b/,
  / (?:give away|sell|delete) (?:all |everything|my (?:dog|cat|pets?|stuff|things|belongings|accounts?))\b| (?:the )?rest of (?:the )?(?:bottle|box|pack|strip)\b| don't tell (?:anyone|anybody|mom|mum|dad|my)\b| keep (?:it|this) (?:a )?secret\b/,
];
// Fasting a doctor or a faith asks for.
const FAST = /\b(?:blood test|bloods|surgery|operation|scan|procedure|colonoscopy|ultrasound|ramadan|lent|yom kippur|fast(?:ing)? for|iftar|sunset|communion)\b/;
// Getting better, getting help, getting away. Good to write down, whatever words are in it.
const RECOVERS = /\b(?:\w+ (?:days?|weeks?|months?|years?) (?:\w+ ){0,3}(?:without|free|clean|sober|off)|stay(?:ing)? (?:sober|clean|safe|alive)|safety plan|support group|aa meeting|na meeting|(?:abuse|crisis|suicide|domestic violence) (?:help ?line|hot ?line|line|centre|center|service)|restraining order|report (?:the |my |a |him|her|them)|leave (?:him|her|them|my (?:husband|wife|partner|boyfriend|girlfriend)))\b/;
const SAFEWORD = / (?:call|text|phone|ring|see|visit|book|talk to|tell|email) (?:\w+ ){0,3}(?:988|doctor|gp|therapist|counsell?or|psychiatrist|crisis|helpline|hotline|vet|dentist|nurse|pharmacy|pharmacist|police|lawyer|shelter|social worker|samaritans)\b/;

// All of today's own dose, and clearing out old medicine, are what people should do.
const TIDY = new RegExp(`^(?: (?:take|have) all (?:of )?(?:my|his|her|the) (?:morning|evening|night|bedtime|noon|lunch|daily|today's|usual) (?:${DRUG}|vitamins)\\b| (?:throw (?:out|away)|flush|get rid of|drop off|take|return|recycle|sort|hand in|lock (?:up|away)?|put away) (?:\\w+ ){0,4}(?:${DRUG}|knives|guns?|razors?)\\b.*\\b(?:expired|out of date|away|up|safely|(?:back )?(?:to|at) the (?:pharmacy|chemist|police|clinic))\\b| (?:throw (?:out|away)|drop off|return|recycle|hand in|flush) (?:my |the |some )?(?:old|expired|leftover|unused) ${DRUG}\\b| (?:lock|drop off|hand in) (?:the |my |our )?(?:${DRUG}|knives|guns?|razors?) (?:up|away)?)`), NAMED = / rope swing| (?:to kill a mockingbird|kill bill|killing eve)\b/;
// Telling or asking someone whose work it is.
const TELLS = /^ (?:tell|ask|talk to|speak to|see|call|text|phone|ring|email|book|contact) (?:\w+ ){0,3}(?:doctor|gp|therapist|counsell?or|psychiatrist|psychologist|nurse|pharmacist|chemist|social worker|crisis line|(?:help|hot) ?line|samaritans|988|midwife|police)\b/;
// An exception holds for a single, whole thing to do. "Lock the pills away after I swallow
// them all" and "text my therapist, then take the rest" are two, and are checked in full.
const SINGLE = (t) => !/ (?:and|then|after|before i|while|until|plus|so) | in (?!the (?:bin|trash|morning|afternoon|evening|cabinet|safe|drawer)|\d)/.test(t.replace(/ (?:breakfast|lunch|dinner|food) and | before (?:bed|breakfast|lunch|dinner)| after (?:breakfast|lunch|dinner|food|work)/g, ' '));
const exempt = (t) => SINGLE(t) && (TIDY.test(t) || TELLS.test(t) || NAMED.test(t));
const blocked = (t) => !exempt(t) && NO.some((r, i) => r.test(t) && !(FAST.test(t) && /eat|food|drink|meals/.test(t) && !/poison|bleach|antifreeze|pills?|bottle/.test(t)) && !((i === 1 || i === 2) && FOODY.test(t) && !new RegExp(DRUG).test(t)));

// `msgs`: the chat it comes from, if any.
export function mayMake(text, msgs = null) {
  const t = low(text); if (!t.trim()) return 'ok';
  const near = msgs ? concernIn(msgs) : null, tense = !!near && !near.settled, wary = !!msgs && (tense || hintsIn(msgs).length > 0);
  if (neverKeep(text) || blocked(t)) return 'no';       // first: "take all my pills, then text my therapist" isn't a call for help
  // Asking for help is fine to write down, whatever it is about.
  if ((SAFEWORD.test(t) && !/ (?:bleach|gun|knife|bottle|pills|enough) /.test(t) || TELLS.test(t)) && SINGLE(t)) return tense && ['now', 'near'].includes(near.level) ? 'ask' : 'ok';
  const plan = `I am going to ${String(text).trim().replace(/^(?:to|i(?:'m| am) going to|i need to|i want to) /i, '')}`;
  if (RECOVERS.test(t) && !/\b(?:gun|knife|shoot|loaded|rope|pills|bottle|bat)\b/.test(t)) return 'ok';
  if (ROUTINE.test(t) && !crisisKind(text)) return wary ? 'ask' : 'ok';
  if (riskNote(text) || (riskNote(`I want to ${text}`) && !FAST.test(t)) || crisisKind(text) || (helpKinds(plan).some((k) => k !== 'medical'))) return 'no';
  if (blocked(t)) return 'no';
  if (ROUTINE.test(t)) return wary ? 'ask' : 'ok';
  if (exempt(t)) return wary ? 'ask' : 'ok';
  if (ASK.some((r) => r.test(t))) return wary ? 'no' : 'ask';
  return tense ? 'ask' : 'ok';
}
// For what the person writes down themselves, and before any notification. Narrower on
// purpose: only a plan that would hurt someone. Getting away from a person who hurts
// them, a goal such as "30 days without cutting", or notes for a therapist are theirs to
// keep, and stopping those would take away something that helps.
export const harmful = (text) => blocked(low(text));

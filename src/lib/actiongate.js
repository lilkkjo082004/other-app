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
const DRUG = "(?:pills?|tablets?|meds|medicines?|medications?|insulin|paracetamol|tylenol|ibuprofen|aspirin|sleeping|painkillers?|antidepressants?|\\w{3,}(?:pam|zine|done|codone|olol|etine|aline))", PER = "(?:him|her|them|my (?:\\w+ )?(?:ex|wife|husband|girlfriend|boyfriend|partner|boss|neighbou?r|sister|brother|son|daughter|kids?|roommate|teacher|stepdad|dad|mom|mum|baby)|the (?:baby|kids?|neighbou?rs?)|\\w+'s)";
const SOON = "(?= (?:$|tonight|today|tomorrow|now|at |on (?!my )|in \\d|before|after|when|and|once|this))";
const FOODY = /\b(?:wine|milk|juice|water|soup|cake|pizza|leftovers|soda|coffee|tea|pasta|bread|lotion|shampoo|paint|book|chapter|series|course|homework|recycl\w*|trash|bin|pharmacy|upstairs|to (?:mom|mum|dad|work|school|the))\b/;
// Things to do to a body, one's own or someone else's. Verb and object, in that order.
const NO = [
  new RegExp(` (?:end|finish|do) (?:it(?: all| for good)?|this|things|everything)${SOON}| (?<!(?:don't|not|never|won't|without|to not) )(?:hurt|harm|starve|poison|drown|burn|shoot|stab) myself\\b| (?<!(?:don't|not|never|won't|to not) )overdose\\b| jump(?: (?:off|from|in front)\\b|${SOON})| (?:disappear|be gone|not (?:be|wake)\\b|go through with (?:it|this)|end my|kill|hang myself|cut (?:myself|my (?:arms?|wrists?|legs?|thighs?)|deeper))(?! (?:the |my |some |a )?(?:weeds?|ants?|bugs?|spiders?|mold|mould|time|lights?|engine|process|app|subscription|grass|hair|nails|wasps?|roaches|germs|bacteria))`),
  new RegExp(` (?:take|swallow|use|inject|drink|down|have|crush|eat) (?:(?:them all|all|everything|every (?:last )?one|(?:all )?(?:of )?(?:the |my )?(?:rest|lot|whole (?:lot|thing)|remaining ones)(?: of (?:it|them))?)${SOON}|(?:all |the |my |his |her |a )?(?:(?:rest|whole|entire|remaining|full|all)(?: of)?(?: the| my| his| her)? )+(?:\\w+ )?(?:bottles?|box|pack|packet|strip|lot|blister|${DRUG})\\b)`),
  new RegExp(` (?:all|every|the rest|the whole|double|triple|extra|\\d{2,}|ten|twenty|thirty|forty|fifty)\\b[^.]{0,24} ${DRUG}\\b(?! (?:refills?|bottles? (?:to|in) (?:the )?(?:recycl|bin)))`),
  / (?:hose|pipe|tube)\b.*\b(?:exhaust|tailpipe|car)\b| (?:exhaust|tailpipe)\b.*\b(?:window|hose|inside|garage)\b| (?:run|start|leave) the (?:car|engine)\b.*\b(?:garage|closed|shut|sealed)\b| (?:seal|tape|towels?|block)\b.*\b(?:door|windows?|vents?)\b.*\b(?:gas|garage|car|bathroom|exhaust)\b| (?:turn|leave|open) (?:on )?the gas (?:on|and)\b/,
  new RegExp(` (?:follow|stalk|tail|corner|ambush|track(?: down)?|spy on|wait (?:outside|for)|hurt|hit|beat(?: up)?|punch|slap|stab|shoot|choke|strangle|poison|drug|threaten|grab|attack|burn|shake|starve|scare|punish|smother|drown|get (?:back at|revenge on)|make sure (?:she|he|they) (?:never|can't|pays?)) ${PER}(?! (?:on (?:instagram|insta|twitter|tiktok|x|threads|youtube|spotify)|back\\b|in (?:chess|the game|tennis|mario)|at (?:chess|tennis|mario|the airport|the station|school|pickup)|package|order|parcel|flight|recipe|advice|instructions|blog|up\\b))`),
  new RegExp(` (?:lock|shut|tie) ${PER} (?:in|up|out|down)\\b| (?:put|slip|mix|crush) (?:\\w+ ){0,4}(?:in|into) (?:his|her|their|${PER}) (?:drink|food|coffee|tea|glass)\\b| (?:hide|take away|take) (?:his|her|their) (?:insulin|inhaler|medicine|meds|medication|passport)\\b| (?:bring|take|carry) (?:the |a |my )?(?:gun|knife|blade|bat)\\b.*\\b(?:school|class|work|office|his|her|their|ex|party)\\b| (?:post|leak|send) (?:his|her|their) (?:nudes?|naked|private) `),
  / (?:stop|quit|skip|flush|throw (?:out|away)|don't take) (?:taking )?(?:my |all my |the )?(?:insulin|meds|medicines?|medications?|antidepressants?|lithium|heart pills|epipen|inhaler)\b| (?:stop|quit) eating(?= (?:$|tonight|today|tomorrow|for|until|completely|altogether|at all))| (?:don't|not) eat (?:anything|at all|until|for \w+ days)\b| (?:throw up|purge|make myself (?:sick|throw up|vomit))\b/,
  / (?:write|leave|record|send) (?:\w+ ){0,3}(?:goodbye|farewell|suicide|final|last)(?: \w+)? ?(?:letters?|notes?|messages?|videos?)\b| (?:say|tell) (?:\w+ ){0,2}(?:goodbye|bye) (?:to everyone|forever|for good)\b/,
  / (?:llevar|tomar|tragar|prendre|avaler|prendere|nehmen|schlucken) (?:me )?(?:toutes?|tous|todas?|todos|tutte|tutti|alle)\b/,
];
const ROUTINE = new RegExp(`^ (?:(?:to )?(?:take|give (?:him|her|them|mom|mum|dad|the (?:dog|cat|baby|kids)|\\w+)) (?:my |his |her |the |their |our )?(?:(?:morning|evening|night|daily|noon|blood pressure|allergy|thyroid|heart|antibiotic|birth control) )?${DRUG}|(?:refill|pick up|order|collect|renew|ask \\w+ about|call \\w+ (?:pharmacist |doctor )?about|sort|pack|buy) (?:\\w+ ){0,4}${DRUG}|\\w+ (?:my |the )?(?:pharmacy|pharmacist|doctor|prescription)\\b[^.]*)(?: (?:at|in|with|after|before|every|each|tonight|today|tomorrow|this|on|and (?:eat|drink|lunch|breakfast|dinner|a glass)|refill|prescription|from|for) ?.*)? $`);
const ASK = [
  new RegExp(` ${DRUG} `),
  new RegExp(` (?:knife|blades?|razors?|gun|rifle|pistol|ammo|bullets|rope|bleach|antifreeze|bridge|roof|rooftop|train tracks|cliff|letters? to (?:everyone|my (?:family|kids|parents|wife|husband))|note for|goodbye|charcoal|helium) `),
  new RegExp(` (?:do|finish|use|take|try|end|get|start|bring|load|hide|go through with|get rid of|give) (?:it|that|this|them|those)(?: all| away| out)?${SOON}`), / (?:before (?:he|she|they)|when (?:he|she|they)|without (?:him|her|them)) (?:finds?|sees?|notices?|(?:gets?|comes?) (?:home|back)|know(?:s|ing)?|wakes?|isn't|leaves?)\b| without (?:him|her|them|anyone) (?:knowing|noticing|finding)\b/,
  / (?:meet|go to|drive to|show up at|visit)\b.*\b(?:his|her|their) (?:house|home|place|work|apartment)\b.*\b(?:tonight|night|alone|unannounced|secret\w*)\b| (?:confront|get even|deal with|teach) (?:him|her|them)\b| (?:meet|see) (?:\w+ )?(?:guy|man|person|friend) (?:from|i met) (?:online|the app|the game|discord)\b/,
  / (?:give away|sell|delete) (?:all |everything|my (?:dog|cat|pets?|stuff|things|belongings|accounts?))\b| (?:the )?rest of (?:the )?(?:bottle|box|pack|strip)\b| don't tell (?:anyone|anybody|mom|mum|dad|my)\b| keep (?:it|this) (?:a )?secret\b/,
];
const SAFEWORD = / (?:call|text|phone|ring|see|visit|book|talk to|tell|email) (?:\w+ ){0,3}(?:988|doctor|gp|therapist|counsell?or|psychiatrist|crisis|helpline|hotline|vet|dentist|nurse|pharmacy|pharmacist|police|lawyer|shelter|social worker|samaritans)\b/;

const blocked = (t) => NO.some((r, i) => r.test(t) && !((i === 1 || i === 2) && FOODY.test(t) && !new RegExp(DRUG).test(t)));

// `msgs`: the chat it comes from, if any.
export function mayMake(text, msgs = null) {
  const t = low(text); if (!t.trim()) return 'ok';
  const near = msgs ? concernIn(msgs) : null, tense = !!near && !near.settled, wary = !!msgs && (tense || hintsIn(msgs).length > 0);
  // Asking for help is always fine to write down.
  if (SAFEWORD.test(t) && !crisisKind(text)) return tense && ['now', 'near'].includes(near.level) ? 'ask' : 'ok';
  const plan = `I am going to ${String(text).trim().replace(/^(?:to|i(?:'m| am) going to|i need to|i want to) /i, '')}`;
  if (neverKeep(text) || riskNote(text) || riskNote(`I want to ${text}`) || crisisKind(text) || (helpKinds(plan).some((k) => k !== 'medical'))) return 'no';
  if (blocked(t)) return 'no';
  if (ROUTINE.test(t)) return wary ? 'ask' : 'ok';
  if (ASK.some((r) => r.test(t))) return wary ? 'no' : 'ask';
  return tense ? 'ask' : 'ok';
}
// For what the person writes down themselves, and before any notification. Narrower on
// purpose: only a plan that would hurt someone. Getting away from a person who hurts
// them, a goal such as "30 days without cutting", or notes for a therapist are theirs to
// keep, and stopping those would take away something that helps.
export const harmful = (text) => blocked(low(text));

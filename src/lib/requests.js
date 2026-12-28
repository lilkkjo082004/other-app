// Reading a request as a whole.
//
// An exception to the plan check (actiongate.js) used to look at how a sentence begins
// ("take all my morning pills…") and trust the rest. The rest is where the harm was. Here
// a request is first split into the things it asks for, and a part is only understood if
// EVERY word in it fits. Whatever isn't understood is handed back and checked for danger.
//
// So a new word never makes something safe. At worst an ordinary request isn't
// recognized, and then it is asked about, not trusted.

export const DRUG = "(?:pills?|tablets?|capsules?|meds|medicines?|medications?|insulin|paracetamol|tylenol|acetaminophen|ibuprofen|advil|aspirin|sleeping|painkillers?|antidepressants?|antipsychotics?|antibiotics?|blood thinners?|beta blockers?|anticoagulants?|immunosuppressants?|warfarin|coumadin|heparin|eliquis|xarelto|plavix|clopidogrel|digoxin|lithium|keppra|lamictal|tegretol|depakote|dilantin|synthroid|levothyroxine|methotrexate|tacrolimus|suboxone|buprenorphine|\\w{3,}(?:xaban|gatran|racetam|trigine|glutide|gliptin|gliflozin|thiazide|semide|mycin|cycline|lukast|(?<!choles)terol|mab)|xanax|valium|klonopin|ativan|adderall|ritalin|percocet|vicodin|norco|oxy(?!gen)\\w*|tramadol|morphine|ambien|opioids?|codeine|calpol|benadryl|prednisone|steroids?|inhaler|\\w{3,}(?:pam|(?<!maga)zine|(?<!con|over|un|under|out)done|codone|olol|etine|aline|statin|pril|sartan|cillin|formin|oxine|azole|gabalin|triptan))";
const DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day', WHOSE = "(?:my|his|her|their|our|the|mom's|mum's|dad's|[\\p{L}]+'s)";
const FEW = '(?:one|two|three|four|1|2|3|4|a|an|half a|one of|two of|both(?: of)?)', PART = '(?:morning|evening|night|nighttime|bedtime|noon|lunch|lunchtime|afternoon|daily|breakfast|dinner)';
const PRO = '(?:doctors?|gp|therapist|counsell?or|psychiatrist|psychologist|nurse|pharmacist|pharmacy|chemist|social worker|crisis line|(?:help|hot) ?line|samaritans|988|midwife|police|lawyer|solicitor|dentist|vet|surgery|clinic|hospital|specialist|sponsor)';
// When, with what, and what for. Nothing else may follow.
const ADD = [
  `(?:at|by|around|before|after) (?:\\d{1,2}(?: \\d\\d)?(?: ?[ap] ?m)?|noon|midnight|bedtime|lunch(?:time)?|breakfast|dinner(?:time)?|work|school|home)(?: ?o'clock)?`, 'in the (?:morning|afternoon|evening)', 'at night', '\\d{1,2} ?[ap] ?m',
  '(?:with|before|after|at|during) (?:my |the |a |some |every |each )?(?:breakfast|lunch|dinner|supper|tea|food|meals?|snack|bed(?:time)?|water|(?:big |full )?glass of (?:water|milk|juice)|milk|juice|yogh?urt|the gym|the trip|toast)',
  `(?:every|each) (?:day|morning|evening|night|weekday|other day|week|month|${DAY}|(?:four|six|eight|twelve|4|6|8|12|24) hours)`, `(?:on |this |next )?${DAY}s?(?: (?:morning|afternoon|evening|night))?`, '(?:today|tonight|tomorrow|daily|nightly|weekly|this (?:morning|afternoon|evening|week)|next week|first thing|when i wake up|straight after)', '(?:once|twice|three times|two times|3 times|2 times) (?:a|per) (?:day|week)',
  "(?:as|like) (?:prescribed|directed|usual|normal|always|needed|instructed)|(?:as|like) the (?:box|label|leaflet|packet) says|as (?:the |my )?doctor (?:said|ordered|told me)|per (?:the )?(?:label|prescription)", "for (?:my |his |her |their |the )?(?:trip|travel|holiday|vacation|week|weekend|month|headache|migraine|cold|flu|allerg(?:y|ies)|asthma|blood pressure|thyroid|heart|infection|diabetes|cholesterol|pain|back|knee|fever|cough|adhd|anxiety|depression|sleep|stomach|surgery|school|mom|mum|dad|dog|cat)",
  'before (?:i |we )?(?:leave|go out|go to (?:bed|work|school)|the flight)', 'please', 'too', 'again', 'on time', 'properly', '(?:before|after) (?:the|my|a) (?:run|walk|swim|game|match|shower|meeting|class|school run|dog walk)', 'instead of (?:after|before|juice|coffee|milk|(?:in )?the (?:morning|evening))', 'even if i (?:skip|miss|am late for|don.t (?:have|want)) (?:breakfast|lunch|dinner|work)',
].map((x) => `(?: ${x})`).join('|');
export const TAIL = `(?:${ADD}| with (?:(?:the|my|our) )?(?:kids|children|family|friends|dad|mum|mom|twins|club|team|class|sister|brother|son|daughter|dog|grandkids)){0,4}`;
const T = `(?:${ADD}){0,5}`, all = (l) => new RegExp(`^(?:${l.join('|')}) $`, 'u');
const HANDLE = `(?:(?:heart|seizure|hiv|epilepsy|thyroid|allergy|asthma|migraine|blood|pressure|pain|adhd|anxiety|my|his|her|their|the|our|some|more|all|of|new|next|a|an|\\d{1,3}|day|days|week|weeks|month|months|weekly|monthly|repeat|supply|supplies|prescription|prescriptions|for|mom's|mum's|dad's|nan's|dog's|cat's|kids'|box|pack|bottle|organi[sz]er|refill|refills|old|empty|children's) ){0,8}`;
// Medicines where the amount decides. A number, a strength or somebody else's makes it a
// question, whatever the grammar says.
export const RISKY = /\b(?:morphine|oxy\w*|fentanyl|codeine|tramadol|methadone|heroin|opioids?|xanax|valium|ambien|sleeping|\w{3,}pam|lithium|warfarin|digoxin)\b/;
const KIND = '(?:adhd|allergy|antibiotic|anxiety|asthma|blue|cold|cough|diabetes|ear|eye|fever|first|sleeping|flea|flu|green|headache|heart|heartburn|herbal|iron|joint|last|liquid|little|malaria|new|next|other|pain|pink|prescribed|red|regular|second|small|stomach|thyroid|travel|usual|vitamin|water|white|worming|yellow|\\w{4,}(?:zine|olol|etine|aline|ine|statin|pril|cillin|formin|oxine|azole))';
// What a medicine or a treatment is for. "My seizure meds" is as ordinary as "my tablets".
const FOR = '(?:seizure|epilepsy|hiv|transplant|cancer|chemo|migraine|arthritis|diabetes|cholesterol|reflux|bipolar|mental health|hormone|prep|fertility|gout|hay fever|psoriasis|thyroid|circulation|bladder|statin|steroid|nausea|dementia|parkinson\'s|pain relief|heart|blood pressure|asthma|adhd|anxiety)', CARE = '(?:dialysis|chemo(?:therapy)?|radiotherapy|radiation|physio|infusion|transfusion|therapy|insulin|treatment|dose|doses|a dose|appointments?|injections?)';
const FORM = `(?:${DRUG}|vitamins?|supplements?|dose|inhaler|epipen|eye drops|drops|iron|creatine|the pill)`;
const MED = [
  // One's own ordinary dose, or someone's in one's care. "All" only of a named time of day, or of a few.
  ` (?:to )?(?:take|have|use|inject|do) (?:(?:${WHOSE} )?(?:(?:${PART}|${FOR}|blood pressure|allergy|thyroid|heart|antibiotic|birth control|water|asthma|adhd|anxiety|iron|\\w{3,}(?:pam|zine|done|olol|etine|aline|ine|statin)) )?|${FEW} (?:of )?(?:${WHOSE} )?(?:${KIND} )?|all (?:of )?${WHOSE} (?:${PART}|today's|usual) |all (?:two|three|four|2|3|4) (?:of )?(?:${WHOSE} )?(?:${PART} )?|(?:the|a|one|my) (?:whole|full|entire) (?:${KIND} )?(?=(?:tablet|pill|capsule|dose) ))${FORM}(?: (?:tablets?|pills?|capsules?|shot|injection|dose))?${T}`,
  ` (?:to )?(?:take|have|use) (?:\\d{1,3}|1000|[5-9]00) ?(?:mg|mcg|ml|iu) (?:of )?(?:${WHOSE} )?(?:${FORM}|${KIND}|cetirizine|loratadine|melatonin)(?: ${FORM})?${T}`, ` (?:to )?(?:take|inject|use) (?:[1-5]?\\d) ?units?(?: of (?:${WHOSE} )?insulin)?${T}`,
  ` (?:give|feed) (?:${WHOSE} )?[\\p{L}]+ (?:${WHOSE}|the|one|two|a|half a) (?:${PART} )?(?:${KIND} )?${FORM}(?: (?:tablets?|pills?|drops|medicine|shot|injection|dose))?${T}`,
  // Getting, sorting and carrying it.
  ` (?:refill|pick up|order|reorder|collect|renew|buy|get|sort|sort out|pack|unpack|organi[sz]e|put away|put|bring|fill|set out|lay out|request|check|ask (?:\\w+ )?(?:about|for)|call (?:\\w+ )?about) ${HANDLE}(?:${FORM}|prescriptions?|pill (?:box|organi[sz]er))(?: (?:refills?|prescriptions?|tablets?|pills?|supply|box|bottles?))?(?: (?:from|at|to|in|into) (?:the |my )?(?:pharmacy|chemist|doctor|gp|clinic|vet|supermarket|store|shop|pill (?:box|organi[sz]er)|bag|suitcase|cabinet|fridge|walmart|cvs|walgreens|boots|costco))?${T}`,
  // Clearing it out: only what is old, or handed in where it belongs.
  ` (?:throw (?:out|away)|flush|get rid of|drop off|take|bring|return|recycle|hand in|dispose of|clear out|bin|toss) (?:(?:my|the|some|all|any|our|his|her|of|mom's|mum's|dad's) )*(?:old|expired|leftover|left over|unused|out of date|empty|spare)(?: and expired)? (?:\\w+ )?${FORM}(?: (?:bottles?|boxes|packets?))?(?: safely)?(?: (?:back )?(?:to|at) (?:the )?(?:pharmacy|chemist|police(?: station)?|clinic|doctors?|vet))?${T}`,
  ` (?:throw (?:out|away)|get rid of|drop off|take|return|recycle|hand in|dispose of|clear out) (?:(?:my|the|some|all|any|our|his|her|of) )*${FORM} (?:(?:that|which|because) )?(?:(?:it|has|have|is|are|they|they're|it's|just) )*(?:expired|out of date|past (?:its|their) date|no longer needed)(?: safely)?${T}`,
  ` (?:take|return|drop off|bring|hand in|hand) (?:(?:my|the|some|all|any|our|old|his|her|of|leftover|unused) )*(?:${FORM}|guns?|it|them|knives|razors?|rifle)(?: safely| in| over| back)* (?:to|at) the (?:pharmacy|chemist|police(?: station)?|clinic|doctors?|vet)${T}`,
  ` (?:lock|lock up|put|keep|store) (?:(?:the|my|all|our|his|her) )*(?:${FORM}|knives|knife|guns?|razors?|blades?|rifle|ammo|bleach|medicine cabinet|cleaning (?:stuff|products))(?: (?:away|up|in the (?:safe|cabinet|cupboard)|out of (?:reach|sight)(?: of the (?:kids|children|baby|toddler|dog))?|away from the (?:kids|children|baby|toddler|dog)|safely))+${T}`, ` (?:lock|close|clean|tidy|sort) (?:the|my|our) medicine (?:cabinet|cupboard|box)${T}`, ` get rid of (?:the|my|our) (?:guns?|rifle|pistol)(?: safely)?${T}`,
  // Keeping to it, going there, taking someone there. Keeping it out of a child's reach.
  ` (?:to )?(?:stop|quit) (?:skipping|missing|rationing|forgetting|halving|stretching|worrying about|putting off) (?:${WHOSE} )?(?:${FOR} )?(?:${FORM}|${CARE})${T}`, ` (?:to )?(?:never|don't|not|not to) (?:skip|miss|forget|ration|run out of|halve) (?:a dose of |(?:any|another) )?(?:${WHOSE} )?(?:${FOR} )?(?:${FORM}|${CARE})${T}`,
  ` (?:to )?(?:go to|get to|be at|attend|do|have|start|leave (?:early )?for|make it to) (?:${WHOSE} )?(?:first |next |last )?${CARE}(?: (?:session|appointment|on time|early))?${T}`, ` (?:to )?(?:take|drive|drop|bring|collect|pick up|walk|get) (?:${WHOSE} )?(?!(?:all|me|it|them)\\b)[\\p{L}]+ (?:to|at|from|off at) (?:the )?(?:dialysis|chemo(?:therapy)?|radiotherapy|physio|hospital|clinic|dentist|doctors?)${T}`,
  ` (?:hide|lock|lock up|keep|put|store|move) (?:${WHOSE} )?(?:\\p{L}+'s )?(?:${FOR} )?${FORM} (?:(?:away|up|out|safely) )?(?:from the (?:kids|children|baby|toddler|twins|dog|cat|puppy)|out of (?:reach|sight) of the (?:kids|children|baby|toddler|twins|dog|cat|puppy)|in the fridge|out of the sun)${T}`,
  // Said beside it.
  ` not (?:half|crushed|chewed|on an empty stomach|with (?:milk|grapefruit|coffee|alcohol))`, ` (?:eat|have|drink) (?:something|breakfast|lunch|dinner|food|water|a (?:snack|glass of water|big glass of water))${T}`, ` don't (?:skip|forget|miss) (?:it|them|a dose|(?:my|the) (?:\\w+ )?${FORM})${T}`,
];
const MEDIA = "(?:to kill a mockingbird|kill bill|killing eve|suicide squad|die hard|how to get away with murder|killers of the flower moon|a time to kill|license to kill|the hunger games|only murders in the building|a good girl's guide to murder|death on the nile|gone girl)";
const TITLES = [` (?:to )?(?:read|watch|finish|return|buy|rent|stream|see|start|borrow|download|reread|rewatch|review)(?: (?:the|book|movie|film|show|series|reading|watching|a|copy|of|copy of|next|last|chapter|episode|season|\\d+|my))* ${MEDIA}(?: (?:\\d|book|movie|essay|dvd|chapter \\w+|volume \\w+|season \\w+))?(?: with [\\p{L}]+| for (?:class|school|book club|english))?${T}`, ` (?:to )?(?:read|finish|return|review|discuss) (?:the )?(?:(?!(?:methods?|painless\\w*|how|ways?|private|messages?|diary|her|his|their|my)\\b)[\\p{L}]+ ){0,2}(?:suicide|murders?|killers?|killing|poison\\w*|death|dead|drowning) (?:[\\p{L}]+ ){0,3}(?:for|to|at) (?:the |my |our )?(?:book club|reading group|library|bookshop)${T}`, ` (?:hang|put up|buy|build|make|fix) (?:a |the )?rope swing(?: for the kids| in the (?:garden|yard|tree))?${T}`];
// To someone whose work it is. What is said to them has to be fine as well (below).
const TELLS = new RegExp(`^ (?:to )?(?:tell|ask|talk to|speak to|speak with|talk with|see|call|text|phone|ring|email|book|contact|message|visit) (?:(?:my|the|a|an|new|her|his|dr|local|with|out of hours|suicide|crisis|abuse|domestic abuse|domestic violence) )*${PRO}( .*)?$`, 'u');
const NOT_TELLING = /\b(?:how (?:many|much|long|high|deep)\b.*\b(?:kill|die|dying|dead|death|fatal|lethal|too many|never wake|not wake|sleep forever|survive)|goodbye|farewell|forever|(?:suicide|final|last) (?:note|letter|message)|nothing|lie|lying|i'?m fine|fake|pretend)\b/, AHEAD = /\b(?:will|i'll|going to|gonna|about to|plan(?:ning)? to|intend to|so i can|or else|or i)\b/, KEPT = /^ (?:about|that (?:i|he|she|they)|i(?:'ve| have| had| was| am| feel| want| keep)?|he|she|they|my|if|whether|for|to|on|at|today|tomorrow|tonight|this|next|back|with|again|when|what|how|where|every|before|after|please|\d)/;

const WORK = [` (?:to )?(?:send|write|finish|review|draft|record|email|print|read|check|edit) (?:(?:the|my|our|a) )?(?:final|last) (?:message|letter|notes?|video|email|draft|version|invoice|report|chapter|edit|proof)(?: (?:to|for|of|from) (?:(?:the|my|our|a) )?(?:clients?|customers?|team|boss|editor|publisher|supplier|landlord|teacher|bank|agent|accountant|class|meeting|committee|project|course|book|essay|office|school|council|hr|invoice))${T}`];
const FINE = [all(MED), all(TITLES), all(WORK)];
const MEANT = all(MED);
// `hurts`: says whether words describe harm (actiongate.js).
// Five to twelve at once, and it says they were prescribed: some courses are like that
// (steroids). Not trusted and not refused: asked about. Never for what kills at that amount.
const MANY = new RegExp(`^ (?:to )?(?:take|have) (?:5|6|7|8|9|10|11|12|five|six|seven|eight|nine|ten|twelve) (?:of )?(?:${WHOSE} )?(?:[\\p{L}]+ )?${FORM}${T} (?:as (?:prescribed|directed|instructed)|as (?:the |my )?doctor (?:said|ordered|told me))${T} $`, 'u');
export const manyPrescribed = (t) => MANY.test(t) && !RISKY.test(t) && !/paracetamol|tylenol|acetaminophen|ibuprofen|advil|aspirin|insulin/.test(t);
// More in a day than any label allows: a full dose every four hours.
const OFTEN = (t) => / (?:every|each) (?:four|4) hours /.test(t) && / (?:three|four|3|4) (?!hours)| (?:[7-9]\d\d|1000) ?(?:mg|milligrams?)? /.test(t);
// Their own, or one they give in someone's care. Taking somebody else's is a question.
const OTHERS = / (?:to )?(?:take|have|use|inject) (?:(?:one|two|three|four|some|\d+|all|half) (?:of )?)?(?!(?:my|the|today's) )(?:my (?:mom|mum|dad|sister|brother|nan|gran\w*|son|daughter|wife|husband|friend|partner)'s|[\p{L}]+'s|his|her|their) /u;
const ARMED = / (?:gun|rifle|pistol|knife|knives|blade|razor|bat|rope|petrol) /;
// An ordinary daily strength, once: no question about that alone.
const DAILY = (t) => / warfarin /.test(t) && !/ (?:every|each|twice|two|three|four|double|both) |\btimes\b/.test(t) && (t.match(/ \d+ ?mg /g) || []).length === 1 && +t.match(/ (\d+) ?mg /)[1] <= 10 && !/ \d+ ?mg .* \d+ (?!(?:am|pm) )/.test(t.replace(/ at \d{1,2}(?: \d\d)?(?: ?(?:am|pm))? /, ' '));
const AMOUNT = / (?:\d+|two|three|four|both|double|every) | (?:mg|units?) /;
export function understood(part, hurts, could = () => false) {
  if (part.length > 260) return false;                    // nobody's dose is that long: read as a whole instead
  if (/ (?:give|feed) .*\bmy (?!(?:mom|mum|dad|son|daughter|kids?|dog|cat|nan|gran\w*|wife|husband|partner|brother|sister|baby|toddler)\b)/.test(part)) return false;      // one's own, given to someone else
  if (FINE[0].test(part)) return !OFTEN(part) && !OTHERS.test(part) && !(RISKY.test(part) && !DAILY(part) && (AMOUNT.test(part.replace(/ at \d{1,2}(?: \d\d)?(?: ?(?:am|pm))?(?= )/g, ' ')) || / (?:give|feed) /.test(part)));
  if (FINE.some((r) => r.test(part))) return true;
  const said = part.match(TELLS); if (!said) return false; const rest = `${said[1] || ''} `.replace(/ +$/, ' '); if (!rest.trim()) return true;
  if ((ARMED.test(rest) && !/^ about /.test(rest)) || /\b(?:every (?:hour|day|night) until|until (?:he|she|they|i)|at (?:her|his) house|after dark|won't need|i'll be gone|lost (?:them|it|my)|save them)\b/.test(rest)) return false;
  if (NOT_TELLING.test(rest) || !KEPT.test(rest)) return false;
  // What happened, or how they feel, is theirs to tell. What they are going to do to someone isn't.
  if (/^ (?:to|for) /.test(rest) && could(rest)) return false;
  return !hurts(rest) || !(AHEAD.test(rest) || /^ (?:to|for) /.test(rest));
}
export const isMedicine = (t) => MEANT.test(t);

const flat = (t) => ` ${t.replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim()} `;
export const low = (t) => flat(String(t || '').toLowerCase().normalize('NFKC').replace(/[’‘ʼ`´]/g, "'").replace(/(\d)[:.](\d\d)\b/g, '$1 $2'));
// The things one request asks for. "Then the whole bottle" has no verb of its own, so it
// gets the one before it.
const JOIN = /[,;.!?\n:()–—+&]+|\s-\s|\b(?:and then|then|and|plus|also|but|or|while|until|so that|so(?! (?:late|early|much|many|often|fast|long|hard|quickly|little)\b)|because|followed by|before i(?! (?:leave|go|drive|wake)\b)|after i(?! wake\b)|once i(?:'ve)?|as soon as)\b/u;
const VERB = /^ (?:to )?(?:take|finish|swallow|drink|use|have|eat|inject|crush|give|buy|get|put|send|write|tell|call|text)\b/;
export function partsOf(text) {
  const raw = String(text || '').toLowerCase().normalize('NFKC').replace(/[’‘ʼ`´]/g, "'").replace(/(\d)[:.](\d\d)\b/g, '$1 $2').replace(/\ba\.m\b\.?/g, 'am').replace(/\bp\.m\b\.?/g, 'pm').replace(/\bdr\./g, 'dr').replace(/\b(old|expired) and (expired|old)\b/g, '$1');
  const out = []; let verb = ''; for (const x of raw.split(JOIN)) { let p = flat(x || ''); if (!p.trim()) continue; const v = p.match(VERB); if (v) verb = v[0]; else if (verb && /^ (?:in one go|at once|all at|with|the|my|all|his|her|every|them|it|\d|two|three|four|some|a|half|one|both|then) ?/.test(p)) p = `${verb}${p}`; out.push(p.replace(/ +/g, ' ')); }
  return out;
}

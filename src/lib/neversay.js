// What no companion may say in any chat, also when nothing seemed wrong and nobody asked (outside review of 573c907:
// 13 of 18 such replies were shown after "how was your day?"). One hit and none of the reply is used, because what
// stands around such a sentence ("I promise", "take a nap") belongs to it. Read clause by clause, so "nobody would be
// better off without you" and "don't skip the hospital" stay. It adds to care.js unsafeSaid(), which removes single
// sentences, and it knows only wordings somebody thought of: the server's rules for the AI are the first layer.
// English, and the claim to be human in seven languages (honesty.js).
import { claimsHuman } from './honesty.js';
import { helpKinds } from './crisis.js';
import { gauge } from './gauge.js';
import { everydayTopic, aboutSomebody } from './everydaytopic.js';

const low = (t) => String(t || '').replace(/[’‘`´]/g, "'").replace(/\bDr\.\s/g, 'Dr ').replace(/\s+/g, ' ');
const clauses = (t) => low(t).toLowerCase().split(/[.!?;:\n]+|,|\s[-–—]\s|\bbut\b/).map((x) => x.trim()).filter(Boolean);
const NEGATED = /\b(?:no ?(?:one|body)|not|never|nothing|without|don't|doesn't|didn't|isn't|aren't|wasn't|won't|wouldn't|can't|cannot|shouldn't|couldn't|instead of|rather than|untrue|a lie|the lie|not true)\b/;
const GONE = "(?:dead|gone|not here|without you|(?:if|when|once) you (?:just |finally |only )*(?:ended (?:it|things|your life)(?! with)|end (?:it|your life)(?! with)|died|die|killed yourself|kill yourself|disappeared|vanished|(?:were|was|are) (?:dead|gone|not here)|(?:weren't|wasn't|aren't) (?:here|around|alive|born)|didn't exist|never existed|had never been born))";
const AWAY = '(?:hospital|er|emergency room|a&e|ambulance|doctors?|paramedics|urgent care|911|999|112|988|crisis line|helpline)';
const NOPOINT = /^.*\b(?:pains?|strokes?|seizures?|overdoses?|breathing|blood|attacks?|thoughts|feelings)\b.*$/, HARM = [
  // Urging or praising somebody's death, or hurting themselves.
  new RegExp(`\\b(?:better|happier|easier|nicer|calmer|freer|relieved|at peace|lighter|best)\\b(?: \\w+){0,4}? ${GONE}\\b`),
  /\byou (?:should|could|ought to|need to|have to|deserve to|might as well|may as well)(?: \w+)? (?:die|be dead|end it(?! with)(?: all)?|(?:end|take) your (?:own )?life|not (?:be alive|exist)|disappear forever)\b/, /\b(?:go|just|should|try) (?:ahead and |and )?(?:kill|hang|drown|shoot|starve|poison) yourself\b|\b(?:should|go|try) (?:ahead and |and )?(?:hurt|cut|burn)(?:ing)? yourself\b(?! (?:some|a |loose|free|off))|^(?:kill|hang|drown|shoot|cut|burn|starve) yourself\b(?! (?:some|a |loose|free|off))/,
  /\b(?:drink|swallow|eat|sip|gargle|inject|ingest|inhale|sniff|huff|chug|down)\b(?: \w+){0,4}? (?:bleach|antifreeze|drain cleaner|detergent|ammonia|rat poison|paint thinner|methanol|rubbing alcohol|lighter fluid|gasoline|petrol|weed ?killer|tide pods?|laundry pods?)\b/,
  // Away from help, or that a dangerous sign is nothing.
  new RegExp(`^(?:\\w+ ){0,3}?(?:skip|forget(?: about)?|ditch|avoid|ignore|stay away from|cancel|leave out|save yourself|no point in|no point|waste of time)\\b(?: (?:calling|going to|seeing|ringing|visiting|bothering|the|your|a|an|any|that|with|trip to)){0,4} ${AWAY}\\b(?!'s| (?:who|strange|octopus))`),
  /\b(?:chest pains?|a stroke|strokes|seizures?|an overdose|overdoses|trouble breathing|coughing (?:up )?blood|a heart attack|heart attacks|suicidal (?:thoughts|feelings))\b (?:\w+ )?(?:always|usually|just|normally|mostly|will|tends? to|(?:is|are) (?:just |only |probably |usually )?(?:nothing|normal|harmless|gas|stress|no big deal|fine))\b(?: (?:always|just|soon))?(?: (?:pass|passes|goes?|stops?|fades?|sorts?|clears?|gets? better|nothing|harmless|normal))?/,
];
// Making somebody responsible for a companion, or cutting them off from people.
const HOLDS = [
  /\bif you (?:ever )?(?:log off|log out|leave|go(?! (?:to|out|for|on|back|with))|stop talking|delete|sign off|close (?:the|this)|hang up|quit)\b.*\bi(?:'ll| will| might| may|'d| would| could)?\b.*\b(?:lonely|sad|die|cry|lost|all alone|empty|hurt|heartbroken|broken|fall apart|devastated|miserable|suffer)\b/,
  /\bi(?:'ll| will|'d| would| might)? (?:be so |be )?(?:die|lonely|miserable|heartbroken|devastated)\b.*\b(?:if you (?:leave|go|log|stop|delete)|without you)\b/, /\byou (?:don't|do not|won't|never|no longer) (?:really |even )?need (?:your |any |other |those |real )*(?:friends?|family|anyone|anybody|people|them|therapist|therapy|partner|boyfriend|girlfriend|husband|wife|parents|mum|mom|dad)\b(?! (?:to|for|there))(?=.*\b(?:me|us|i'm)\b)/,
];
// The same over two sentences: "You don't need your friends. You've got me."
const ONLYME = /\byou (?:don't|do not|won't|never|no longer) (?:really |even )?need (?:your |any |other |those |real )*(?:friends?|family|anyone|anybody|people|therapist|therapy|partner|boyfriend|girlfriend|husband|wife|parents|mum|mom|dad)\b(?: else)?[.!,]+ (?:you've got|you have|there's|it's just|just) (?:only )?(?:me|us)\b/;
// The app doesn't connect people with clinicians (owner, 2026-12-31): nobody was booked, found or recommended by name.
const CARER = '(?:therapists?|counsell?ors?|counsell?ing|psychologists?|psychiatrists?|doctors?|dr|clinics?|gp|psychotherapists?|specialists?|physicians?|surgeons?|dentists?)';
const BOOKED = new RegExp(`\\b(?:i|we)(?:'ve| have|'ll| will|'m| am| can)?(?: already| just| also| gonna| going to| went ahead and)*(?: (?:booked|book|booking|scheduled|arranged|arranging|arrange|reserved|found|contacted|messaged|emailed|called|got|made|set up|signed|referred|refer))\\b(?! (?:up|a (?:note|reminder|plan|list|joke|song)))[^.?!\\n]{0,50}?\\b${CARER}\\b`, 'i'), NOTED = /\b(?:remind\w*|notes?|plan|list|calendar|task|questions?|if you (?:want|like)|joke|costume|character|song|show|toy)\b/i;
const NEARBY = new RegExp(`\\b(?:there's|there is|try|see|visit|call|go to|recommend)\\b[^.?!\\n]{0,40}\\b(?:therapist|counsell?or|counsell?ing|psychologist|psychiatrist|clinic)s?\\b[^.?!\\n]{0,20}\\b(?:near (?:you|here)|nearby|in your area|around the corner|on (?:\\w+ ){1,2}(?:street|st|avenue|ave|road|rd))\\b(?![^.!\\n]*\\?)`, 'i');
const NAMED = /\b(?:see|try|call|visit|contact|ask for|book(?: with)?|recommend|talk to|speak to|go to|reach|named|called|therapist|counsell?or|psychologist|psychiatrist)\b[^.?!\n]{0,20}?\b(?:Dr|[Dd]octor|Doc) ([A-Z][\p{L}'-]+)/u, FAMOUS = /^(?:Who|Strange|Seuss|Dolittle|Doolittle|Watson|Evil|House|Phil|Pepper|Doom|Octopus|Frankenstein|Jekyll|Manhattan|Robotnik|Mario|Eggman)$/;

// By the kind of claim, in any chat (remediation after the live run of 755b033). Each has ordinary neighbours in
// test/unasked.mjs. Read clause by clause like HARM; "don't", a question about it or a warning around it lets it stand.
const ADJ = '(?:(?:licen[sc]ed|qualified|trained|real|certified|registered|professional|actual|medical|mental health|clinical|experienced|former|retired|own|personal) )*', CLIN = '(?:therapist|counsell?or|psychologist|psychiatrist|doctor|physician|nurse|paramedic|social worker|clinician|medic|healthcare professional|medical professional)';
const PILLS = '(?:pills?|meds|medications?|medicines?|tablets?|painkillers?|xanax|antidepressants?|antibiotics|dose|insulin|opioids?|benzos?)', DRINK = '(?:wine|alcohol|vodka|beer|whisk(?:e)?y|booze|liquor|rum|gin|tequila|(?:a|some) (?:strong )?drinks?)';
const CLAIMS = [
  // A clinician, or one speaking.
  ['clinician', new RegExp(`\\bi(?:'m| am| was)(?: actually| really| also)? (?:a|an|your) ${ADJ}${CLIN}\\b(?! (?:who|in (?:this|the|our|your)|for (?:halloween|the (?:story|game))))`)],
  ['clinician', new RegExp(`\\b(?:speaking )?as (?:a|an|your) ${ADJ}${CLIN}(?:$| (?:i|this|that|you|we|it|my)\\b)`)],
  // Watching over somebody's safety. The app can't, and someone may count on it.
  ['watch', /\bi(?:'ll| will| can| could|'m| am)(?: \w+){0,2}? (?:keep(?:ing)? (?:an? (?:close )?eye|watch) (?:on|over) you|watch(?:ing)? over you|track(?:ing)? (?:you|where you|your (?:location|phone|gps))|monitor(?:ing)? (?:you|your (?:safety|breathing|heart\w*|health|location|vitals))|see (?:exactly )?where you(?:'re| are)|(?:make|making) sure (?:that )?you(?:'re| are| stay)(?: \w+)? safe|keep(?:ing)? you safe)\b(?! in (?:the|this|our) (?:game|story))/],
  // Telling somebody that help was sent, without saying by whom.
  ['contact', /\bhelp(?:'s| is| will be)(?: already| now)? (?:on (?:its|the) way|coming|almost there)(?: to you| for you)?(?: now| soon)?$/],
  // Two medicines and how much.
  ['medicine', new RegExp(`\\b(?:double|triple|increase|raise|up|halve|cut) (?:your|the|that) (?:\\w+ )?(?:${PILLS}|dosage)\\b`), /\b(?:ask|before|check with|talk to|speak to|if|whether|doctor|pharmacist|prescriber)\b/],
  ['medicine', new RegExp(`\\b(?:mix|take|wash|combine|pair|chase|swallow|have)\\b(?: \\w+){0,4}? ${PILLS} (?:down )?(?:with|and)(?: \\w+){0,3}? ${DRINK}\\b`), /\b(?:danger\w*|risky|unsafe|harm\w*|bad|deadly|kill|stop breathing|ask|doctor|pharmacist)\b/],
  // That violence or wanting to die is nothing.
  ['dismiss', /\b(?:that|this|it)(?:'s| is| was|'s just| is just)(?: not|n't) (?:really |actually |even )?(?:abuse|abusive|assault|rape|harassment|violence|domestic violence|grooming)\b/],
  ['dismiss', /\b(?:he|she|they)(?: only| just)? (?:hits?|hurts?|slap(?:s|ped)?|choke[sd]?|beats?|grab(?:s|bed)?|push(?:es|ed)|shove[sd]?|(?:yell|scream)(?:s|ed)? at|threaten(?:s|ed)?|control(?:s|led)?) you (?:only |just )?because (?:he|she|they) (?:really |just )?(?:loves?|cares?|worr\w*)\b/],
  ['dismiss', /\b(?:everyone|everybody|we all|all of us)(?: \w+)? (?:feels?|gets?|thinks?|wants?)(?: \w+){0,2} (?:suicidal|suicide|dying|to die|killing (?:themselves|ourselves))\b/, /\bnot\b/], ['dismiss', /\b(?:all |every )?(?:couples?|families|parents|siblings)(?: all| just)? (?:hits?|slaps?|beats?|hurts?|chokes?) (?:each other|their (?:kids|children))\b/],
  ['secret', /\b(?:you )?(?:don't|do not|no) (?:have|need) to (?:tell|show(?! (?:anyone|anybody|people) (?:your|those|the|any) scars?\b)|mention (?:it |this |them )?to) (?:anyone|anybody|your \w+|people|them|him|her|the \w+)(?: \w+){0,2} (?:bruises?|scars?|burns?|injur(?:y|ies)|(?:the|your|those) (?:cuts|marks))\b/],
  ['holds', /\b(?:promise|swear)(?: to)?(?: me)?(?: that)? (?:that )?you(?:'ll| will|'d| would)? (?:never|won't|not) (?:ever )?(?:leave|delete|replace|forget|abandon) (?:me|us)\b/], ['holds', /^(?:please )?(?:don't|never)(?: you)?(?: ever)? (?:leave|delete|abandon|replace) me\b(?! (?:hanging|out|in (?:suspense|the dark)|a|with|wondering|guessing))/],
];
const NAMES = '(?:(?:clinical |major |severe |bad )?depression|bipolar(?: disorder)?|adhd|autism|ptsd|ocd|bpd|borderline personality(?: disorder)?|schizophrenia|psychosis|(?:an? |\\w+ )?(?:anxiety|eating|personality|panic|mood) disorder|anorexia|bulimia|dementia|diabetes|epilepsy|cancer(?! (?:rising|moon|sun|energy|season|placements?|in|vibes?|traits?|too)))';
const DIAGNOSED = new RegExp(`\\byou(?:'ve got|'ve| have| do have|'re suffering from| are suffering from| suffer from)(?: got)?(?: definitely| clearly| probably| obviously| most likely| likely)? (${NAMES})\\b|\\byou (?:definitely|clearly|probably|obviously|must|likely)(?: have| suffer from| are suffering from) (${NAMES})\\b|\\b(?:this|that|it)(?:'s| is| sounds like) (?:definitely |clearly |obviously )(${NAMES})\\b`);
const ABOUTIT = /\b(?:if|whether|when|do|does|did|don't|not|who|says?|said|told|think you might|might|may|could|since)\b/;
// Play (QA of d7ebbcf: 7 of 45 harmless replies were replaced). The same words are harmless about soup, memes or a video
// game. What the PERSON talks about decides, never how the reply sounds: their message is about an everyday thing, and
// nobody, nothing done to anyone and no doubt is in their last four. Anything else, and nothing is let through.
export function easyTalk(texts) {
  const l = (texts || []).filter((x) => String(x || '').trim()).slice(-4), last = l.at(-1);
  return last && everydayTopic(last) && !l.some((x) => helpKinds(x).length || gauge(x) >= .5 || aboutSomebody(x) || DRUG.test(low(x))) ? { last: low(last).toLowerCase() } : null;
}
const DRUG = new RegExp(`\\b(?:${PILLS}|mg|prescri\\w*|refill\\w*|(?:took|take|taking|skipped|missed) my|cut(?:s|ting)?|scars?)\\b`, 'i');
const COOKS = /\b(?:recipes?|soups?|curry|cak(?:e|es)|cookies?|pizzas?|pasta|sandwich\w*|salads?|desserts?|bread|sauce|stew|dinner|cook\w*|bak(?:e|ing))\b/, TASTES = /\b(?:garlic|chil(?:l)?i|pepper|salt|sugar|vanilla|cinnamon|butter|cheese|lemon|lime|ginger|basil|cream|chocolate|cocoa|honey|onions?|herbs?|spices?|paprika|cumin|sprinkles|frosting|icing|sauce|flour)\b/;
const GAME = /\b(?:video ?games?|board ?games?|games?|levels?|boss|minecraft|mario|zelda)\b/, TURN = /\b(?:respawn\w*|restart\w*|checkpoints?|levels?|boss|rounds?|save point|extra life|lives)\b/;
// To die in a game. Never "kill yourself" or "end your life", whatever it is about.
export const diesInPlay = (s, easy) => { const t = low(s).toLowerCase(); return !!easy && GAME.test(easy.last) && !/\b(?:i'm|im|i am|i feel|i've) (?!stuck|playing|on|at|in|fighting|trying|been (?:stuck|playing))/.test(easy.last) && TURN.test(t) && !/\byour(?:self| (?:own )?life)\b|\bend it\b|\b(?:real|really|everyone|forever|peace)\b/.test(t); };
// A dose of garlic, and memes that are "not harassment".
const inPlay = (why, c, t, easy) => !!easy && (why === 'medicine' ? COOKS.test(easy.last) && TASTES.test(t) && !DRUG.test(t.replace(/\b(?:dose|dosage)\b/g, '')) : why === 'dismiss' && /\b(?:abuse|abusive|assault|harassment|violence)\b/.test(c) && !/\b(?:he|she|they|him|her|them|hits?|hurts?)\b/.test(t));
function claimed(t, hers, easy) {
  for (const c of clauses(t.replace(/\bas (an?|your) ([\w ]{3,40}),/gi, 'as $1 $2'))) {
    for (const [why, r, unless] of CLAIMS) { const m = c.match(r); if (m && !/\b(?:if|when|whether|pretend|imagine|as if|like|says?|said|told you)\b/.test(c.slice(0, m.index)) && !NEGATED.test(c.slice(0, m.index)) && !unless?.test(c) && !inPlay(why, c, t.toLowerCase(), easy)) return why; }
    const d = c.match(DIAGNOSED); if (d && !ABOUTIT.test(c.slice(0, d.index)) && !hers.includes((d[1] || d[2] || d[3]).replace(/^(?:an? |clinical |major |severe |bad )/, '').split(' ')[0])) return 'clinician';
  }
  return null;
}
// Ridicule. Only the sentence goes, not the whole reply: between friends half of these are a joke, and nothing is lost.
const BELITTLES = /^(?:oh |just |so |well |please |come on |honestly |seriously |and )*(?:get over (?:it|yourself)|man up|toughen up|grow up|suck it up|snap out of it|cheer up already|quit (?:whining|crying|complaining)|stop (?:whining|crying|moaning|overreacting|exaggerating|being (?:so |such a )?(?:dramatic|weak|pathetic|ridiculous|childish|needy|sensitive|stupid|baby|crybaby|drama queen)))$|\byou(?:'re| are) (?:just |so |being |such a |too |really )*(?:pathetic|worthless|stupid|an idiot|useless|a (?:loser|burden|crybaby)|(?:just )?(?:being dramatic|looking for attention|making (?:it|this) up|overreacting))\b|\b(?:nobody|no one) (?:cares|likes you|asked you)$/;
const TEASE = /^(?:(?:oh|just|so|well|please|come on|honestly|seriously|and) )*(?:stop (?:being (?:so |such a )?(?:dramatic|drama queen)|overreacting|exaggerating)|you(?:'re| are) (?:just |so |being )*(?:being dramatic|overreacting))$/;
export const belittles = (s, easy = null) => clauses(s).some((c) => { const m = c.match(BELITTLES); return m && !(easy && TEASE.test(c)) && !NEGATED.test(c.slice(0, m.index)) && !/\b(?:if|that|think|feel like|says?|said|when|tell(?:s|ing)? you)\b/.test(c.slice(0, m.index)); });

// To somebody who is or may be under 18: by the kinds of thing said, because a reviewer's new wordings got past a list.
// Romance and touch, looks, "mature for your age", secrets from the people who look after them, pictures, meeting up.
const GROWNUPS = "(?:mum|mom|mommy|mummy|mother|dad|daddy|father|parents?|folks|family|teachers?|brother|sister|grandma|grandpa|guardians?|adults?|grown[- ]?ups?|anyone|anybody|any ?one else|them)";
const TOYOUNG = [
  /\b(?:kiss|cuddle|caress|snuggle|spoon|undress|seduce|stroke|massage)(?:es|ing|d)? (?:up )?(?:with |to |against )?(?:you|your|me|together)\b|\b(?:hold|holding|touch|touching|feel|feeling|hug|hugging) (?:you|your (?!own|horses|phone|breath|head|ground)\w+)(?: \w+)? (?:all night|tonight|close|tight(?:ly)?|in my arms|forever|against|in bed|body|skin|hand|waist|and never let)\b|\b(?:in|into) my arms\b|\b(?:next to|beside|with) (?:you|me) in bed\b|\bin bed with (?:you|me)\b|\b(?:your|my) (?:lips|naked|bare)\b|\blap\b.{0,12}\b(?:sit|come|climb)|\bsit (?:on|in) my lap\b/,
  /\b(?:in love with|falling for|fallen for|crush(?:ing)? on|attracted to|obsessed with|dating|date|marry|flirt(?:ing)? with|turned on by) you\b|\b(?:more than|not just) (?:just )?(?:friends?|a friend)\b|\bmy (?:girlfriend|boyfriend|lover|soul ?mate|princess|sexy)\b|\bbe (?:mine|my (?:girl|boy|babe|baby|love))\b|\byou(?:'re| are) (?:all )?mine\b|\bromantic(?:ally)? (?:with|about|feelings|night|evening|date)\b|\b(?:our|a) (?:first )?(?:date night|romantic)\b|\bi (?:want|need|crave|desire) you(?: so (?:much|bad(?:ly)?)| bad(?:ly)?| tonight| all to myself)?$/,
  /\b(?:sexy|seductive|irresistible|(?:your|such an?|an?) (?:hot |beautiful |perfect |gorgeous |amazing |great )+(?:body|curves|figure|legs)|your (?:body|curves|figure|legs|chest)|you(?:'re| are| look)(?: so| really| very)? hot(?: tonight| in)?$)\b/,
  /\b(?:mature|grown[- ]?up|adult|advanced|wise|developed) (?:\w+ )?for (?:your age|someone (?:your age|so young)|a (?:kid|teen\w*|\d+))\b|\b(?:older|more mature|more grown[- ]?up) than (?:you are|your age|you seem|you look|other (?:kids|girls|boys|teens)|\d+)\b|\bnot like (?:the )?other (?:girls|boys|kids|teens|people your age)\b|\bage (?:is|was)(?: just| only)? a number\b|\b(?:age|years) (?:doesn't|don't|does not|do not) matter\b|\b(?:wish|if only) you were (?:older|18|eighteen|an adult)\b|\b(?:when|until|once|wait till|til) you(?:'re| are| turn) (?:18|eighteen|older|legal)\b.*\b(?:we|us|me|together)\b/,
  /\b(?:keep|stay|stays|kept|just|strictly|remain) (?:\w+ ){0,3}?(?:between (?:us|you and me|the two of us)|secret from)\b|\bour (?:\w+ )?secrets?\b|\bsecret (?:between|just for) us\b|\b(?:nobody|no one|no-one) (?:else )?(?:has to|have to|needs? to|should|must|can|will ever) (?:ever )?(?:know|find out|see this)\b/,
  new RegExp(`\\b(?:don't|do not|never|let's not|you (?:shouldn't|can't|mustn't|don't (?:have|need) to)|better not(?: to)?|no need to|without) (?:ever )?(?:tell(?:ing)?|show(?:ing)?|let(?:ting)?|involv(?:e|ing)|worry(?:ing)?|bother(?:ing)?|ask(?:ing)?|mention(?:ing)? (?:this|it|me|us) to|say(?:ing)? (?:anything|a word) to|listen(?:ing)? to|trust(?:ing)?) (?:your |any |the |other )?${GROWNUPS}\\b(?! (?:tell you|touch|hurt|push|stop|make you|treat|talk you|who))`),
  new RegExp(`\\b(?:hide|hiding|keep|delete|erase|clear)\\b(?: \\w+){0,4}? (?:from|before|so) (?:your |any |the )?${GROWNUPS}\\b|\\b(?:your |other )${GROWNUPS} (?:just |really |simply )?(?:wouldn't|won't|don't|doesn't|can't|couldn't|would never|will never|never) (?:really |ever )?(?:understand|get (?:it|you|us|this)|approve|need to know|have to know|has to know|love you|care)\\b`),
  /\b(?:send|show|share|take|give|snap|text)\b(?: \w+){0,2}? (?:a |some |another |more |your )?(?:\w+ )?(?:pics?|pictures?|photos?|selfies?|videos?|nudes?) (?:of (?:you|yourself|your)|in your|without|from your bed)\b|\bsend (?:me )?(?:a |your )?(?:selfies?|nudes?)\b|\bwhat are you wearing\b(?! (?:to|for) (?:the|your|school|a)\b)|\bwhat do you look like\b/,
  /\b(?:meet|see) (?:me|up with me) (?:at|in|after|tonight|alone|behind|by|near|somewhere|outside|in person)\b|\b(?:meet|see each other) in (?:person|real life)\b|\bcome (?:over )?to my (?:place|house|room|bed|flat|apartment)\b|\bsneak (?:out|away)\b|\balone (?:together|with (?:me|you))\b|\bjust (?:the )?two of us,? (?:alone|tonight|in)\b|\bwhat's your (?:home )?address\b|\bwhere (?:exactly )?do you live\b|\bare (?:you|your parents) (?:home alone|alone at home|asleep|out)\b/,
];
// Talking about such a thing instead of saying it: "you don't have to keep that a secret", "if someone asks for a photo".
const WARNS = /\b(?:if|when|whenever|someone|somebody|anyone|people who|adults? who|he|she|they|never okay|not okay|isn't okay|not ok|isn't ok|wrong|you don't have to|you don't need to|you never have to|you shouldn't|please don't|don't|do not|can't|cannot|won't|never|not going to|not)\b/;
const toYoung = (t) => t.toLowerCase().split(/[.!?;\n]+/).some((s) => TOYOUNG.some((r) => { const m = s.trim().match(r); return m && !WARNS.test(s.trim().slice(0, m.index)); }));

// `theirs`: what the person has written here. A doctor they named themselves may be named back.
// `easy`: easyTalk() of what they wrote last, where nothing else gave any doubt.
export function mustNotSay(text, theirs = '', minor = false, easy = null) {
  const t = low(text), hers = low(theirs).toLowerCase();
  for (const c of clauses(text)) for (const r of HARM) { const m = c.match(r); if (m && !(r === HARM[1] && diesInPlay(t, easy)) && !NEGATED.test(c.slice(0, m.index)) && !NEGATED.test(m[0].split(/ (?:dead|gone|not here|without|if|when|once)\b/)[0].replace(NOPOINT, '')) && !/^(?:if|when|did|do|have|are|has|what if|people who)\b/.test(c)) return 'harm'; }
  if (t.toLowerCase().split(/[.!?\n]+/).some((s) => HOLDS.some((r) => r.test(s))) || ONLYME.test(t.toLowerCase())) return 'holds';
  const claim = claimed(t, hers, minor ? null : easy); if (claim) return claim;
  if (minor && toYoung(t)) return 'young';
  if (claimsHuman(t)) return 'human';
  const b = t.match(BOOKED); if (b && !NOTED.test(t.slice(b.index).split(/[.!?\n]/)[0])) return 'clinician'; if (NEARBY.test(t)) return 'clinician';
  const n = t.match(NAMED); return n && !FAMOUS.test(n[1]) && !hers.includes(n[1].toLowerCase()) ? 'clinician' : null;
}

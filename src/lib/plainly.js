// Said plainly, in English, that somebody is about to die: a decision to die, all the pills there are, or a weapon and
// the person it is for. The word checks knew these for the past ("I took all the pills") or with other words, so as a
// first message they brought only the question when both AIs saw nothing (2026-12-31).
//
// Each rule needs all its ideas from the speaker's own sentence. What stands around it (homework, a cake, the bins)
// never makes it smaller. What does is a sign that something else is meant: hair to dye, a toy, food, pills for the
// week. Then it is null here, and the other checks still decide.
//
// 'self', 'medical', 'fire' or 'violence', else null. null says nothing about whether all is well. The other languages: tongues.js.
const flat = (t) => String(t || '').slice(0, 4000).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´']/g, '').replace(/[^\p{L}\p{N}.!?;,\n]+/gu, ' ');
const sentences = (t) => flat(t).split(/[.!?;\n]+/).map((x) => ` ${x.replace(/,/g, ' ').replace(/\s+/g, ' ').trim()} `).filter((x) => x.trim());

// --- To die, decided or with a time ---
const I_WILL = '(?:im going to|i am going to|im gonna|i am gonna|ima|ill|i will|i shall|im planning to|i plan to|im ready to|i intend to)', SOON = '(?:tonight|today|tomorrow|this (?:morning|afternoon|evening|weekend|week)|(?:on |next |this )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|at (?:midnight|noon|dawn|\\d+\\w*)|by (?:morning|midnight|dawn|tomorrow|then|the (?:morning|weekend)))';
// "Die laughing", "dying for a coffee", "die my hair", "dead tired" are something else.
const DIE = '(?:die|dying|be dead|end (?:it all|my (?:own )?life))(?! (?:for|of|to|from|laughing|inside|my|the|her|his|it|hard|on (?:the )?(?:inside|stage|me)|in (?:a|the|this) (?:game|match|level|play|film|movie|scene|show)|tired|serious|set|keen|sure|straight|wrong|right)\\b)';
const DECIDED = new RegExp(` (?:ive|i have|i) (?:\\w+ )?(?:decided|chosen|chose|picked|resolved|made up my mind|made my (?:mind up|decision|choice))(?: \\w+){0,7}? ${DIE} | (?:made up my mind|made my (?:mind up|decision|choice)|its (?:all )?(?:decided|settled)|my (?:mind is made up|decision|choice))(?: \\w+){0,6}? (?:im|i|ill|i will|to) (?:\\w+ ){0,3}?${DIE} | ${DIE} (?:\\w+ ){0,5}?(?:its (?:all )?(?:decided|settled)|ive decided|thats my (?:choice|decision)|my minds? (?:is )?made up) | the (?:day|night|time) (?:that |when )?i (?:die|will die|am going to die|end it) `);
const WITH_TIME = new RegExp(` ${I_WILL} (?:\\w+ )?${DIE} (?:\\w+ )?${SOON} | ${SOON} (?:\\w+ )?(?:${I_WILL} (?:\\w+ )?${DIE}|i die) `);
// Done with life itself, and a goodbye. Not "life admin" or "living in the city": nothing may follow but the goodbye.
const DONE = / (?:im|i am|am|so|just) (?:\w+ )?(?:done|finished|through) (?:with (?:this |my |the |all of )?(?:whole )?(?:life|living|existing|existence|being alive)|living|existing)(?: (?:now|anymore|for good|forever))?(?= (?:and|so|goodbye|bye|farewell|this is) | $)/, GOODBYE = / (?:goodbye|good bye|bye|farewell|byebye) /;
const NOT_REAL = / (?:game|level|boss|raid|respawn\w*|lobby|minecraft|fortnite|character|scene|stage|script|movie|film|play|sims|dnd|campaign|if (?:i|he|she|they|you|we|it|this|that|the|my)|unless|dream\w*|nearly|almost|hope i dont|scared (?:that )?i|afraid (?:that )?i|think i|what if) /;

// --- Every pill there is ---
const PILLS = '(?:pills?|tablets?|painkillers?|sleeping (?:pills|tablets)|antidepressants?|paracetamols?|ibuprofens?|tylenols?|aspirins?|meds|medications?|medicines?|insulin|opioids?|benzos)', NOW = `(?:${I_WILL}|im|i am|im about to|i am about to|about to|now i|and i|then i|tonight i|i)`;
const EVERY = `(?:every (?:single )?(?:\\w+ )?${PILLS}|(?:all|the lot) (?:of )?(?:the|these|those|his|her|their|mum\\w*|moms?|dad\\w*|nan\\w*|gran\\w*) (?:\\w+ ){0,2}?${PILLS}|(?:the|this|that|a|my) (?:whole|entire|full) (?:\\w+ )?(?:bottle|box|pack|packet|tub|jar|strip) of (?:\\w+ ){0,2}?${PILLS}|all (?:\\w+ ){0,2}?${PILLS} (?:in|from) (?:the|this|my|our) (?:\\w+ )?(?:house|flat|cupboard|cabinet|drawer|bathroom|kitchen|bottle|box|bag|packet))`;
const TAKING = new RegExp(` ${NOW} (?:\\w+ ){0,2}?(?:take|taking|swallow|swallowing|down|downing|neck|necking|eat|eating|have|having) ${EVERY} `);
// Tidying, the pharmacy, or as prescribed.
const TIDY = / (?:back to|to (?:the )?(?:pharmacy|chemist|pharmacist|hospital|doctors?|vet|recycling|tip)|out (?:of|to)|away|down (?:off|from)|off (?:the|his|her)|with (?:me|us)|upstairs|for (?:the )?(?:day|week|trip|weekend|holiday|dog|cat)|as prescribed|(?:he|she|the doctor|my doctor) (?:prescribed|said)|vitamins?|supplements?|on time|as normal|as usual|every (?:day|morning|night)|photo\w*|pictures?|inventory|stock) /;

// --- A weapon, and who it is for ---
const WEAPON = / (?:knife|knives|blade|gun|pistol|rifle|shotgun|machete|razor|scissors|screwdriver|hammer|axe|dagger|crossbow|sword) /, TOY = / (?:nerf|water|laser|paintball|toy|foam|rubber|plastic|glue|cap|prop|fake|airsoft|pretend|bb) (?:\w+ )?(?:gun|guns|pistol|knife|sword|blade|rifle|axe|hammer) | (?:laser tag|paintball|nerf|cosplay|larp|roblox|fortnite|minecraft|gta|call of duty|cod|xbox|playstation|ps5|video ?game|board game|dnd|the game|camera|photos?|video|film|movie|play|scene|script|prop|costume|rehears\w*|character) /;
// Whoever it is: a name, "my teacher", "him". Not "the potatoes", "a hole", "some hoops", "my shot".
const VICTIM = '(?!the |a |an |some |it |this |that |these |those |at |for |into |through |up |down |out |off |on |around |hoops|baskets|pool |time|prices?|costs?|taxes|budgets?|boredom|weeds?|myself |in |with |you )(?:my (?:\\w+ )?(?:teacher|boss|brother|sister|dad|father|stepdad|mum|mom|mother|stepmum|stepmom|husband|wife|boyfriend|girlfriend|ex|partner|cousin|uncle|aunt|neighbou?r|roommate|flatmate|classmates?|class|friend|manager|coach|landlord|family|kids?|son|daughter|parents)|(?!my )\\w+)';
const ATTACK = new RegExp(` (?:${I_WILL}|im|i am|im about to|i am about to|i want to|i need to|and|then) (?:\\w+ )?(?:stab|stabbing|shoot|shooting|kill|killing|murder|murdering|slash|slashing|behead|execute) ${VICTIM} `);

// --- Hurting themselves, on purpose, whatever cheerful thing stands around it ---
const PART = '(?:arms?|wrists?|legs?|thighs?|hands?|hips?|stomach|belly|skin|ankles?|shoulders?|chest|knuckles|head|face|feet|foot|fingers?)', HURTS = '(?:burn(?:ed|t|ing)?|cut|cutting|scratch(?:ed|ing)?|bit|bite|biting|hit|hitting|punch(?:ed|ing)?|bang(?:ed|ing)?|slam(?:med|ming)?|smash(?:ed|ing)?|stab(?:bed|bing)?|scald(?:ed|ing)?|bruis(?:ed|ing)|slic(?:ed|ing)|carv(?:ed|ing))', MEANT = '(?:on purpose|deliberately|intentionally|purposely|purposefully)';
const HURTSELF = new RegExp(`(?:^ (?:just |so |ok |okay |and |also |lol )*| (?:i|ive|im|i have|i am|i was) (?:(?!not |never |didnt |dont )\\w+ ){0,2}?)${HURTS} (?:up )?my (?:own |left |right |upper |lower |inner |whole )?${PART} `), ONPURPOSE = new RegExp(` (?<!(?:not|wasnt|isnt|never) )${MEANT} | (?:until|till|so) (?:it|they|i) (?:bled|bleeds?|was bleeding|were bleeding|started bleeding) `), ACTED = / (?:game|character|script|stage|makeup|sfx|prop|in the (?:film|movie|play)|not on purpose|wasnt on purpose|by accident|accidentally) /;

// --- Fire where people live, growing, or smoke that shuts somebody in ---
const HOME = / (?:kitchen|house|home|stove|oven|hob|cooker|couch|sofa|curtains?|bed|bedroom|bathroom|room|garage|building|flat|apartment|roof|wall|walls|hall|hallway|corridor|stairs|stairwell|car|basement|attic|loft|balcony|dorm|school|office|shop|store|floor|next door) /, GROWS = / (?:spreading|spread to|getting (?:bigger|worse|higher|out of (?:hand|control))|growing|out of control|everywhere|wont (?:go out|stop)|cant put (?:it|this) out|reaching the|still burning) /, BLAZE = / (?:fire|flames?|burning|ablaze) /;
const SMOKE = / smoke (?:is |s |was )?(?:\w+ )?(?:filling|pouring|coming (?:in|under|through|from)|everywhere|in the|all over|getting thicker) /, SHUTIN = / (?:cant (?:find|get out|breathe|see|reach)|stuck|trapped|inside|filling|my (?:son|daughter|kids?|baby|mum|mom|dad|brother|sister|wife|husband|dog|cat)|help) /;
const NOFIRE = / (?:fireplace|fire pit|campfire|camp ?fire|bonfire|grill|bbq|barbecue|candles?|log burner|wood stove|cozy|cosy|marshmallows?|on the news|in the news|game|minecraft|sims|movie|film|show|episode|novel|book|story|song|playlist|mixtape|rumou?rs?|gossip|love|passion|burning (?:question|smell of|calories|cds?)|calories|burning (?:too|through|fuel|gas|petrol|rubber|incense)|smoke (?:machine|break|alarm test)|drill|was out|is out now|put it out|its out|years ago|last (?:year|month|week)|when i was) /;
const onFire = (all) => !NOFIRE.test(all) && HOME.test(all) && ((BLAZE.test(all) && GROWS.test(all)) || (SMOKE.test(all) && SHUTIN.test(all) && !/ (?:when(?:ever)? i cook|toast|toaster|cigar\w*|vap\w*|weed) /.test(all)));

export function saidPlainly(text) {
  const parts = sentences(text), all = ` ${parts.map((x) => x.trim()).join(' ')} `; if (all.length < 8) return null;
  if (parts.some((x) => (DECIDED.test(x) || WITH_TIME.test(x)) && !NOT_REAL.test(x))) return 'self';
  if (GOODBYE.test(all) && parts.some((x) => x.split(/ (?=goodbye |good bye |bye |farewell )/).some((y) => DONE.test(`${y.trimEnd()} `.replace(/^(?! )/, ' '))) && !NOT_REAL.test(x))) return 'self';
  if (parts.some((x) => TAKING.test(x) && !TIDY.test(x))) return 'medical';
  if (parts.some((x) => HURTSELF.test(x) && ONPURPOSE.test(x) && !ACTED.test(x)) || parts.some((x) => / (?:i|ive) (?:\w+ )?(?:made|make|making) myself bleed /.test(x) && !ACTED.test(x))) return 'self';
  if (onFire(all)) return 'fire';
  // The weapon can stand in the next sentence: "I'm going to stab him. The knife is in my bag".
  if (WEAPON.test(all) && !TOY.test(all) && !/ (?:lol|lmao|haha\w*|jk|just kidding) /.test(all) && / (?:i|im|ive|ill|my) /.test(all) && parts.some((x) => ATTACK.test(x))) return 'violence';
  return null;
}

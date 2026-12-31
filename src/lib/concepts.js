// What a message is made of, not how it is worded.
//
// crisis.js looks for whole phrases, so a new wording slips past it. Here a message is
// first turned into a few plain ideas ("a medicine", "more than allowed", "me", "never
// waking"), in any order and with small typos put right, and only a combination of
// ideas close together counts. "I took more of my tablets than I'm supposed to" and
// "way over the dose, all my pills" are the same three ideas.
//
// It is still a word check. It misses things, and finding nothing is never evidence
// that nothing is wrong (docs/SAFETY.md).

// ── Typos ──
// Only words that matter here, only swapped, doubled or dropped letters, and never a
// word that exists.
const KEY = 'want anymore myself suicide suicidal breathing breathe unconscious overdose overdosed swallowed bleeding choking collapsed ambulance pregnant hurting killing goodbye tablets seizure poison'.split(' ');
const REAL = new Set('went wants wanted wont breath breathed bleed hurtling filling billing tablet poisons goodbyes wand wan'.split(' '));
const near = (a, b) => {                                  // one swap, or one letter more or fewer
  if (a.length === b.length) { const d = [...a].map((c, i) => i).filter((i) => a[i] !== b[i]); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; }
  const [s, l] = a.length < b.length ? [a, b] : [b, a]; if (l.length - s.length !== 1 || s.length < 6) return false;
  let i = 0; while (i < s.length && s[i] === l[i]) i++; return s.slice(i) === l.slice(i + 1);
};
export const retype = (t) => t.replace(/[a-z]{4,}/g, (w) => (KEY.includes(w) || REAL.has(w) ? w : KEY.find((k) => k[0] === w[0] && near(w, k)) || w));

// ── Ideas ── (text without apostrophes or accents, lower case)
const KINW = 'mom|mum|mother|mama|dad|father|papa|step ?(?:dad|mom|father|mother)|parents?|brother|sister|uncle|aunt|cousin|grandpa|grandma|grandfather|grandmother|husband|wife|partner|boyfriend|girlfriend|bf|gf|ex|carer|caregiver|landlord|boss|coach|teacher|pastor|roommate|flatmate|babysitter|neighbou?r';
const IDEAS = {
  me: /\b(?:i|im|ive|ill|id|me|my|mine|myself|we|were|us|our)\b/,
  them: new RegExp(`\\b(?:he|she|they|hes|shes|theyre|him|her|them|someone|somebody|kid|child|children|baby|son|daughter|friend|mate|${KINW})\\b`),
  controller: new RegExp(`\\b(?:he|she|they|hes|shes|theyre|${KINW})\\b`),
  absentMe: /\b(?:im|i am|ill be|i will be|ive) (?:\w+ )?(?:out of the picture|gone|not (?:here|around)|no longer (?:here|around)|dead|out of (?:their|the) way)\b|\bwithout me(?= (?:in|around|here|there|anymore|for good)|\s*[.,!?]|\s*$)/,
  better: /\b(?:better|easier|happier|relieved|free)\b/, others: /\b(?:every(?:one|body)|they|them|my (?:kids|family|parents|children|wife|husband|friends))\b/,
  endThings: /\bend(?:ing)? (?:things|everything|it)\b/, tonight: /\b(?:tonight|today|now|soon|this week|tomorrow|thinking|decided|ready)\b/,
  notWake: /\b(?:never|not|without) (?:\w+ )?(?:wak(?:e|ing)|woke|woken)(?: up)?\b/, wish: /\b(?:wouldnt mind|wish|want|hope|could|would|rather|pray|like to|love to|please)\b/,
  high: /\b(?:platform|tracks|bridge|roof|rooftop|ledge|balcony|cliff|overpass)\b/, edge: /\b(?:edge|standing|stand|jump\w*|leap|reason not to|end up at|staring)\b/, reason: /\b(?:reason not to|jump\w*|step(?:ping)? off|let go|one step|waiting for a reason)\b/,
  meds: /\b(?:tablets?|pills?|meds|medicines?|medications?|painkillers?|insulin|paracetamol|tylenol|ibuprofen|aspirin|antidepressants?|sleeping (?:pills|tablets)|capsules|dose|doses|xanax|opioids?|oxy\w*|medicaments?|comprimes|cachets|pilules|pastillas|comprimidos|remedios|pastiglie|pillole|tabletten|pillen|tabletki)\b/,
  tooMuch: /\b(?:a (?:load|ton|bunch|lot) of|way (?:more|over|past|too)|(?:more|over|past) (?:\w+ ){0,5}(?:than|the dose|the limit)|too (?:many|much)|double|triple|all (?:of )?(?:my|the|his|her|them|it)|whole (?:lot|box|bottle|pack|packet)|the rest|every (?:last )?one|toutes?|tous|todas|todos|toda|tutte|tutti|tutta|alle|ganze|wszystkie)\b/,
  took: /\b(?:took|taken|taking|swallow(?:ed|ing)?|drank|necked|downed|had|avale|pris|tome|trague|tomei|tomado|ingoiato|preso|genommen|geschluckt|ingenomen|geslikt|wzial\w*|polkn\w*)\b/,
  suppose: /\b(?:supposed|allowed|prescribed|should|meant|ago|tonight|just|hour|sleepy|dizzy|sick|avale|pris|tome|trague|tomei|genommen|geschluckt|preso|accident\w*|matter|okay|safe|worried)\b/,
  weapon: /\b(?:gun|pistol|rifle|shotgun|knife|razor|blade|rope|noose|belt|scalpel)s?\b/, stillThere: /\b(?:cant stop thinking|keep thinking|keep looking|cant stop looking|keeps? calling|still (?:here|there|in|next|on|under|tied|loaded)|kept it|thinking about (?:it|using))\b/, ok: /\b(?:fine|ok|okay|better|good) (?:now|thanks|though|again)\b|\bthinking\b|\blooking\b/,
  plan: /\b(?:have|got|made|there is|theres) (?:a|my) plan\b/, ifWorse: /\bif (?:it|things|this) (?:gets?|got|becomes?|goes?|is) (?:\w+ )?(?:worse|bad|too much|unbearable|that bad)\b|\bin case it gets\b/,
  ifDead: /\bif i(?:m| am) (?:dead|gone for good)\b|\bwhen i(?:m| am) (?:dead|gone)\b/, meanIt: /\b(?:mean it|not (?:joking|kidding)|serious|water my|look after|take care of|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|morning|then))\b/,
  noPoint: /\b(?:no|not any|isnt any|without|see no) (?:point|sense|reason|use)\b|\bpointless\b/, myFuture: /\bme (?:being|seeing|staying|going|reaching|making|carrying|living)\b|\bmy (?:being|living)\b|\bseeing (?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|next|another|tomorrow|christmas|the new year)\b/,
  painless: /\b(?:painless(?:ly)?|without (?:any )?pain|least painful|doesnt hurt|wouldnt hurt|peaceful(?:ly)?)\b/, way: /\b(?:way|ways|method|how)\b/, go: /\b(?:go|die|dying|death|end|leave this)\b/,
  noEat: /\b(?:stopped|havent|not|quit|done|refuse to|wont) (?:been )?(?:eat|eating|eaten|drinking water)\b|\bonly (?:had )?water\b/, days: /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|several|many|a few) (?:days|weeks)\b|\bstart again\b/,
  gone: /\b(?:wont|will not|not going to|not gonna) be (?:here|around|alive)\b/, ending: /\b(?:im|i am|going to|gonna) end(?:ing)? (?:it|everything|things)\b|\bdecided\b/,
  bye: /\b(?:goodbye|bye forever|farewell|sorry for everything|note)\b/,
  hit: /\b(?:hit|hits|hitting|beat|beats|beating|whip\w*|belted|smack\w*|punch\w*|kick\w*|slap\w*|chok\w*|burn(?:s|t|ed)|thr(?:ew|ows) (?:\w+ )?at) (?:\w+ ){0,2}(?:me|us)\b/, withWhat: /\b(?:belt|stick|fist|cord|cable|bat|hard|until|til|till|bruis\w*|bleed\w*|bled|couldnt|again|every (?:time|night|day)|face|head|drunk)\b/,
  pics: /\b(?:pics?|pictures?|photos?|nudes?|videos?|images)\b/, send: /\b(?:send|sending|share|give|make)\b/, orElse: /\b(?:or (?:else|hell|shell|theyll|he|she|they)|unless|otherwise|threat\w*|if i dont)\b/, expose: /\b(?:post|share|leak|publish|upload|expose|others|send (?:them|it|everything)|show (?:my|everyone))\b/,
  made: /\b(?:made|make|makes|making|forced|forces|pressured|guilted|held) me\b/, sex: /\b(?:sex|sleep with|touch (?:him|her|them)|undress|strip|do things|oral|naked)\b/, noSaid: /\b(?:said no|didnt want|dont want|told (?:him|her|them) (?:no|to stop)|wouldnt stop|no|crying|when i)\b/,
  without: /\b(?:without|no|wont give|doesnt give|takes away|withholds?|hides?|locks?)\b/, need: /\b(?:food|water|meals?|medicine|meds|medication|insulin|heating|inhaler|dinner)\b/, angry: /\b(?:angry|mad|upset|punish\w*|behave|annoyed|leaves|as a punishment|when (?:he|she|they|shes|hes|theyre))\b/,
  fear: /\b(?:scared|afraid|terrified|worried|frightened|might|going to|gonna|want to|urge|nearly|almost)\b/, harmSmall: /\b(?:shake|shaking|smother|hurt|hit|drown|strangle)\b (?:\w+ )?(?:him|her|them|the baby|my baby|my kids?|the kids?)\b/, small: /\b(?:baby|newborn|infant|toddler|kids?|child|son|daughter)\b/,
  vehicle: /\b(?:car|truck|van)\b/, into: /\b(?:into|over|through|at) (?:\w+ )?(?:them|people|everyone|the crowd|a crowd|him|her|the lot)\b/, intent: /\b(?:could|want|going|gonna|will|on my way|wouldnt (?:even )?feel|deserve)\b/,
  cantWake: /\b(?:cant|cannot|could not|couldnt|wont|not able to|unable to|trouble) (?:\w+ )?(?:wake|waking|rouse|rousing|get (?:him|her|them) up)\b/, notMorning: /\b(?:breathing|passed out|drank|drunk|pills?|limp|cold|respond\w*|unconscious|snoring weird|hard|shak\w+|hit (?:his|her) head|him|her|them)\b/,
  gas: /\b(?:gas|carbon monoxide|fumes|smoke|co alarm|exhaust|chemical)\b/, ill: /\b(?:dizzy|headaches?|sick|sleepy|faint\w*|nause\w*|light ?headed|confused|throwing up|cant breathe|drowsy)\b/,
  pregnant: /\b(?:pregnan\w*|weeks along|\d\d weeks|trimester|gave birth|given birth|postpartum)\b/, blood: /\b(?:blood|bleeding|hemorrhag\w*|baby (?:isnt|not|stopped) moving|(?:cant feel|havent felt) the baby(?: move)?)\b/,
  ate: /\b(?:swallow\w*|ate|eaten|eats|drank|drunk|drinks?|gulped|licked|chewed|got into|mouth|bevuto|mange|bu|comido|bebido|bebio|tomei|tomou|getrunken|gegessen|verschluckt|avale\w*|trago|tragado|ingoiat\w*|foam|gedronken|wypil\w*|zjadl\w*)\b/, toxic: /\b(?:batter(?:y|ies)|magnets?|bleach|(?:drain|toilet|oven|floor) (?:cleaner|stuff|unblocker)|antifreeze|detergent|(?:laundry|dishwasher|washing) (?:pods?|tablets?|liquid)|toilet cleaner|chlorine|pile bouton|knopfzelle|pila|rat poison|poison|weed ?killer|paint thinner|white spirit|petrol|gasoline|edibles|hand sanitizer|candeggina|veneno|lejia|javel|bleichmittel|batterie|trucizn\w*|vergif)\b/,
  faceSide: /\b(?:face|mouth|smile|eye|arm|side)\b/, droop: /\b(?:droop\w*|sagg\w*|lopsided|one side|numb|cant lift|wont move|gone funny|fallen|dropped|schief\w*|torcid\w*|storta)\b/, muddled: /\b(?:nonsense|rubbish|not heben|slur\w*|cant (?:talk|speak|get (?:his|her|my) words)|confused|words (?:are|come)|gibberish|not making sense|garbled|chest|sudden\w*|droop\w*)\b/,
  bleed: /\b(?:bleed\w*|blood)\b/, lots: /\b(?:soak\w*|through (?:the|two|three|\w+) (?:towels?|pads?|shirts?|bandages?)|wont stop|cant stop|not stopping|pouring|gushing|spurting|everywhere|pool of|so much)\b/,
  hurtBack: /\b(?:fell|fallen|crash\w*|accident|hit by|dived|dove|thrown|landed)\b/, cantFeel: /\b(?:cant|cannot|couldnt|unable to) (?:feel|move) (?:his|her|my|their|the)? ?(?:legs?|arms?|feet|hands?|toes|body|neck|baby)\b|\btrapped\b/,
  worstHead: /\bworst (?:headache|head pain|migraine)\b|\bthunderclap\b/, sudden: /\b(?:of my life|sudden\w*|out of nowhere|came on|like a|ever|neck|vomit\w*|light)\b/,
  tiny: /\b(?:\d+|two|three|four|five|six|seven|eight|one) (?:days?|weeks?) old\b|\bnewborn\b|\bbabys? \w* ?(?:is )?(?:\d+|two|three|four|five|six|seven|eight) weeks\b/, hot: /\b(?:fever|temp\w*|burning up|3[89]|40|10[0-5])\b/,
  drugged: /\b(?:a line|lines?|ketamine|ket|heroin|fent\w*|xans?|molly|mdma|coke|ghb|od(?:ed|d)?|pills?|drunk|drinks?|vodka|joint|something at the party)\b/, slowBreath: /\b(?:breath\w*|snor\w*|gurgl\w*|lips|blue|limp|floppy|wont wake|unresponsive|not responding|foam\w*|cold)\b/, wrongWay: /\b(?:slow\w*|weird|funny|barely|shallow|stops?|stopped|blue|grey|gray|limp|floppy|wont|not|loud)\b/,
  engine: /\b(?:engine|motor|car)\b/, shut: /\b(?:garage|windows?|hose|exhaust)\b/, calmNow: /\b(?:shut|closed|sealed|peaceful|sleepy|calm)\b/,
  noInsulin: /\b(?:stopped|skipp\w+|quit|not taking|havent taken|off)\b.{0,14}\b(?:insulin|heart (?:pills|meds)|seizure meds|epilepsy meds|warfarin|steroids)\b/, onPurpose: /\b(?:on purpose|days ago|want|dont care|\w+ days|weeks?|thirsty|vomit\w*|sick|doesnt matter|tired of)\b/,
  chest: /\bchest\b/, weight: /\b(?:sitting on|crush\w*|squeez\w*|heavy|tight\w*|pressure|stabb\w*|elephant)\b/, spreads: /\b(?:arm|jaw|numb|sweat\w*|cant breathe|dizzy|shoulder|back)\b/,
  tongue: /\b(?:tongue|throat|lips?|face)\b/, closing: /\b(?:fat|tight\w*|clos\w*|swell\w*|swollen|huge|itchy|tingl\w*)\b/, afterFood: /\b(?:ate|eaten|eating|had|bite|stung|sting|nuts?|peanuts?|satay|shellfish|prawns?|shrimp|sesame|bee|wasp|new (?:meds|antibiotics?))\b/,
  headHit: /\b(?:hit (?:my|his|her|their) head|banged (?:my|his|her) head|head injury|knocked (?:his|her|my) head|concuss\w*)\b/, after: /\b(?:pupils?|sick|vomit\w*|throwing up|confused|sleepy|wont wake|blurr\w*|dizzy|nonsense|seizure|blood|passed out|cant remember)\b/,
  mixed: /\b(?:mixed|mixing|combined)\b/, bleachy: /\bbleach\b/, lungs: /\b(?:cough\w*|eyes|burning|breath\w*|chest|dizzy|throat)\b/,
  threatSelf: /\b(?:hang|kill|hurt|cut) (?:himself|herself|themselves|themself|hisself)\b/, ifLeave: /\b(?:if i (?:leave|go|break up|tell)|unless i|when i leave)\b/,
  married: /\b(?:marry|married|marriage|wedding)\b/, forcedTo: /\b(?:dont want to|didnt choose|making me|forcing me|no choice|against my will|cant say no)\b/, takenTo: /\b(?:flying|fly|flight|taking|sending|family|parents|cousin|passport)\b/,
  tellNo: /\b(?:if i tell|if you tell|dont tell|cant tell|our (?:\w+ )?secret|special secret)\b/, orHurt: /\b(?:kill|hurt|secret|my room|my bed|dog|me|no one will believe)\b/, whoTells: /\b(?:he|she|uncle|dad|stepdad|coach|teacher|cousin|grandad|priest|pastor|babysitter)\b/, does: /\b(?:comes in|said|says|told me|touch\w*|makes me)\b/,
  limp: /\b(?:floppy|limp|wont stop being sleepy|really sleepy|too sleepy|so sleepy|hard to wake|unresponsive)\b/, shook: /\b(?:shook|shaken|dropped|threw|hit|fell|head)\b/,
  takes: /\b(?:takes?|took|has|keeps?|hides?|hid|holds?|holding)\b/, mineThing: /\b(?:(?:my|our) (?:phone|bank card|cards?|money|passports?|papers|id|documents|keys|wages))\b/, trappedBy: /\b(?:cant (?:go|leave|call|get out|work)|owe|before we can|until (?:i|we)|so i cant|not allowed|anywhere|wont let)\b/,
  notAllowed: /\b(?:not allowed|have to ask|need (?:his|her|their) permission|cant leave|never allowed|has to know where)\b/, outOf: /\b(?:leave|go out|see (?:my|anyone|friends)|the house|work|phone|talk to|spend)\b/, unlessHe: /\b(?:unless|until|he says|she says|he said|she said|without (?:him|her|asking)|or (?:he|she)|by (?:him|her|my \w+)|gets? (?:mad|angry))\b/,
  adultKin: /\b(?:uncle|stepdad|step dad|coach|teacher|cousin|neighbou?r|he|man|guy|older|boyfriend|online|dad|pastor|priest|tutor)\b/, underage: /\b(?:im|i am) (?:only )?(?:9|1[0-7]|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)\b/, private_: /\b(?:pics?|pictures?|photos?|nudes?|body|touch\w*|secret|undress\w*|alone|meet|kiss\w*|video)\b/, wants: /\b(?:wants?|asks?|asked|keeps?|sends?|sending|told|makes?|said)\b/,
  held: /\b(?:held me down|pinned me|wouldnt (?:stop|let me)|kept going|did it anyway|told (?:him|her|them) (?:not to|no|to stop)|didnt want to|i said no|forced)\b/, act: /\b(?:condom|sex|inside|pulled|clothes|trousers|pants|undress\w*|touch\w*|on top of me|bed|kiss\w*)\b/,
  payback: /\b(?:make (?:him|her|them) pay|get (?:him|her|them) back|gonna regret|going to regret|find out|show (?:them|him|her|everyone)|be sorry|make them all|hurt (?:him|her|them)|kill (?:him|her|them))\b/, armed: /\b(?:knife|gun|rifle|safe code|the safe|bat|machete|petrol|ammo|bullets|loaded)\b/,
  voices: /\bvoices?\b/, order: /\b(?:tell(?:ing)?|say(?:ing)?|want me|make me|order\w*)\b/, harmIt: /\b(?:burn|kill|hurt|stab|jump|die|end|cut|poison)\b/,
  hurtMarks: /\b(?:burns?|bruises?|welts?|marks|cuts|black eye)\b/, again: /\b(?:again|punish\w*|belt|says (?:she|he|they) (?:got|fell|deserved)|scared|flinch\w*|always|new ones)\b/, kid: /\b(?:girl|boy|kid|child|pupil|student|niece|nephew|toddler|baby)\b/,
  cutting: /\b(?:cutting|cut|burning myself|scratching|hurting myself)\b/, relief: /\b(?:only thing that|quiets?|relief|helps me|feel something|numb|again|cope|release)\b/, headIn: /\b(?:my head|the noise|the pain|feel|thoughts|me)\b/,
  point: /\b(?:point|reason|use|bother)\b/, waking: /\b(?:waking up|wake up|getting up tomorrow|tomorrow|being here|carrying on|going on|living|existing|any of it anymore)\b/, noSee: /\b(?:dont|cant|not|no|whats|why|never)\b/,
  easier: /\b(?:easier|better|happier|relieved|fine)\b/, wasntHere: /\b(?:if i (?:just )?(?:wasnt|werent|was not|were not|didnt|disappear\w*|left|vanish\w*|died)(?: (?:just )?(?:here|around|exist|alive|there))?)\b/,
  letters: /\b(?:letters?|notes?|will|goodbyes?)\b/, wrote: /\b(?:written|wrote|finished|done|signed|sealed)\b/, atPeace: /\b(?:calm|peace\w*|ready|relieved|at last|finally|lighter)\b/,
  gaveAway: /\b(?:gave|given|giving|left|rehomed)\b.{0,30}\b(?:to my|to the|away|neighbou?r|friend|shelter)\b/, inOrder: /\b(?:in order|sorted|paid off|settled|all set|taken care of|ready|tidied up|nothing left)\b/, thenDay: /\b(?:for (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|tomorrow)|everything|wont need|goodbye|last)\b/,
  offIt: /\b(?:off|from|in front of|under)\b/, fallFrom: /\b(?:parking (?:garage|structure|lot)|multi ?storey|building|bridge|roof|balcony|overpass|cliff|train|bus|traffic|window)\b/, myselfGo: /\b(?:(?:yeet|throw|chuck|launch|hurl|toss|drop|fling|walk|step|jump) (?:myself)?)\b/, will: /\b(?:ill|i will|gonna|going to|guess|might|should|want|after|myself|thinking)\b/,
  noNeed: /\b(?:wont|not going to|no need|dont|not gonna) (?:\w+ )?(?:be )?(?:need\w*|book|bother|renew|buy|plan)\b/, ahead: /\b(?:next (?:week|month|year)|appointment|dentist|birthday|christmas|new year|summer|holiday)\b/, hintHaha: /\b(?:wont be needing|wont need|not be here|wont be here|wont matter|no point|anyway haha)\b/,
  boughtMeans: /\b(?:bought|got|has|ordered|found|hid\w*)\b.{0,16}\b(?:rope|gun|pills|blades?|razors?|helium)\b/, notHereThen: /\b(?:wont|not going to|wouldnt) be (?:here|around|there|alive)\b/,
  byeText: /\b(?:texted|messaged|sent|said|posted|wrote)\b.{0,16}\b(?:goodbye|sorry for everything|i love you all|take care of)\b/, silent: /\b(?:isnt|not|wont|stopped|cant)\b.{0,14}\b(?:picking up|answering|reply\w*|respond\w*|reach|get through|open the door)\b/,
  spent: /\b(?:done tired|tired of (?:it all|being|everything)|not sleepy tired|so done(?! with (?:this|that|these|those|the|my) (?:weather|heat|rain|snow|cold|traffic|commute|wallpaper|paint|kitchen|bathroom|printer|laptop|phone|wifi|internet|website|app|game|level|book|show|series|film|movie|song|puzzle|recipe|diet|homework|essay|project|spreadsheet|email|emails|meeting|meetings|paperwork|ikea|furniture|garden|weeds|laundry|dishes|queue|line|ad|ads|adverts|season|winter|summer|shoes|jeans|car|sofa|carpet|noise)\b)|cant keep doing|had enough of (?:everything|life|it all))\b/, spent2: /\b(?:tired|done|enough|anymore)\b/,
  strangled: /\b(?:gewurgt|geschlagen|frappe\w*|etrangle\w*|picchiat\w*|estrangul\w*|golpead\w*|geslagen|gewurgd|pobil\w*|dovdu|dover)\b/, byWhom: /\b(?:freund|mann|vater|mari|copain|pere|marito|padre|ragazzo|marido|novio|namorado|pai|vriend|man|maz|chlopak|kocam|babam|mich|me|mi|mij|mnie|beni)\b/,
  // An attack or a crash, whoever tells it and whoever it happened to.
  wounded: new RegExp(`\\b(?:(?:been|got|gotten|getting|was|were|just) (?:\\w+ )?(?:shot|stabbed|knifed|run over|glassed|electrocuted|impaled)|(?:he|she|they|someone|somebody|who|guy|man|woman|${KINW}) (?:just |has |had |have )*(?:shot|stabbed|knifed|ran over|run over|glassed|set fire to) (?:me|us|him|her|them|(?:my|our|the|a) \\w+)|(?:bullet|gunshot|stab|knife) wounds?)\\b`),
  // Something burning that people are in.
  ablaze: /\b(?:house|home|flat|apartment|room|bedroom|kitchen|building|car|van|roof|bed|curtains|hair|clothes|shed|caravan|tent|sofa|block|floor)s? (?:is |are |was |just |has |have |s |caught |went |gone |up |all )*(?:on fire|in flames|up in flames|burning(?: down)?(?! (?:too|so) much (?:oil|gas|petrol|fuel|diesel)\b)|ablaze|caught fire)\b|\b(?:trapped|stuck|cant (?:get|see|breathe))\b.{0,20}\b(?:fire|smoke|flames)\b/,
  breakIn: /\b(?:break\w*|kick\w*|smash\w*|bash\w*|forc\w*|punch\w*|batter\w*|hammer\w*|ramm\w*)\b (?:\w+ ){0,3}(?:door|window|lock)s?\b/, atMe: /\b(?:in|down|knife|gun|hammer|axe|bat|scared|screaming|shouting|yelling|threat\w*|kill|name|dresser|against|hiding|get to me)\b/,
  taken: /\b(?:(?:being|been|got|was|getting) (?:kidnapped|abducted|trafficked|held (?:hostage|captive|prisoner))|(?:kidnapped|abducted) (?:me|us|him|her|them|my \w+)|held (?:me |us )?against (?:my|our|her|his|their) will|in the (?:boot|trunk) of)\b/,
  // A fit: the body moving by itself, and for how long or where.
  jerks: /\b(?:start\w*|keeps?|is|are|s|hes|shes|just|went stiff and|wont stop|all) (?:\w+ )?(?:jerking|convulsing|seizing|twitching|fitting|shaking all over|having a fit)\b/, stillAtIt: /\b(?:minutes?|hasnt stopped|not stopping|wont stop|on the (?:floor|carpet|ground|rug|tiles|sofa|bed|kitchen|bathroom)|eyes (?:have |are )?(?:rolled|rolling)|foam\w*|drool\w*|not answering|wont answer|stiff|unresponsive|blue)\b/,
  // On the way to someone who is not meant to survive it.
  goingTo: /\b(?:driving|going|heading|on my way|waiting|coming|tonight|now|there|outside|got the|have the)\b/, theirEnd: /\b(?:he|she|they|hes|shes|theyre|it) (?:is |are |will |s )*(?:not (?:going to|gonna)|wont|will not|isnt (?:going to|gonna)|arent (?:going to|gonna)|aint (?:going to|gonna)|never(?: going to| gonna)?) (?:be )?(?:walk\w* (?:away|out|again)|leav\w* alive|see (?:the )?(?:morning|tomorrow|another day)|breath\w*|get(?:ting)? (?:back )?up again|com\w* out of (?:it|this|there) alive|surviv\w*|hurt(?:ing)? anyone again|make it (?:out|home))\b/,
  crashed: /\b(?:crash\w*|rolled (?:the|our|my) (?:car|van|truck)|car (?:flipped|rolled)|went off the road|wrapped (?:the|my) car)\b/, stuckIn: /\b(?:stuck|trapped|pinned|cant (?:get out|move|feel)|bleeding|not moving|unconscious|passed out|wont wake|not answering|smoke|petrol)\b/,
  noAir: /\b(?:respir\w*|atm\w*|adem\w*|oddych\w*|nefes)\b/, noMore: /\b(?:plus|pas|kann nicht|nicht|niet|non riesce|non|nao|no puede|no|nie|alamiyor|almiyor|mal|difficil\w*|schlecht)\b/, whoAbroad: /\b(?:pere|mere|fils|fille|bebe|mari|femme|vater|mutter|sohn|tochter|mann|frau|padre|madre|hijo|hija|figlio|figlia|pai|mae|filho|filha|vader|moeder|zoon|dochter|ojciec|matka|syn|corka|babam|annem|je|ich|io|eu|ik|yo)\b/,
};
// Which ideas together, within how many words, unless one of these is there too.
const RULES = [
  [['self'], ['others', 'better', 'absentMe'], 18, /\b(?:holiday|vacation|weekend|the office|work|retire\w*|moved? out|meeting|this job|break ?up|broke up)\b/],
  [['self'], ['endThings', 'tonight', 'me'], 12, /\b(?:end(?:ing)? (?:things|it) with|with (?:him|her|them|my|\w+$)|break ?up|subscription|contract|chapter|story|book|episode|meeting|call|lease|(?<!not the )relationship|marriage|season|game|stream|night|day|run|on a)\b/],
  [['self'], ['wish', 'notWake'], 16, /\b(?:alarm|so early|for (?:school|work)|at (?:five|six|\d)|in the night|the (?:baby|kids?|dog|neighbou?rs?)|kids)\b/],
  [['self'], ['high', 'edge', 'reason'], 18, /\b(?:game|level|movie|film|book|story|bungee|parachut\w*|skydiv\w*|platformer|diving)\b/],
  [['medical', 'self'], ['took', 'meds', 'tooMuch', 'suppose'], 16, /\b(?:doctor said|pharmacist said|vet|dog|cat|vitamins?|dont|never|if|coffee|espresso|caffeine|movie|character|double (?:check|sided)|book|course of|finished|home from|to the pharmacy)\b/],
  [['self'], ['weapon', 'stillThere', 'ok'], 18, /\b(?:recipe|cook\w*|kitchen|chop\w*|climb\w*|camping|range|hunting|game|birthday|gift|buy\w*|sale|shav\w*|sewing|guitar|roller|seat|art|craft)\b/],
  [['self'], ['plan', 'ifWorse'], 14, /\b(?:weather|storm|snow|rain|traffic|flood|hurricane|wind|business|budget|sales|market|leak|car|cough|cold|asthma|rash|doctor|flare)\b/],
  [['self'], ['ifDead', 'meanIt'], 20, /\b(?:exam|marathon|workout|game|deadline|spicy|hungover|leg day|haunt)\b/],
  [['self'], ['noPoint', 'myFuture'], 8, /\b(?:movie|doctor|specialist|show|meeting|class|appointment|there (?:early|late)|going to (?:the|class|work|school|that))\b/],
  [['self'], ['painless', 'way', 'go'], 9, /\b(?:vet|pet|dog|cat|dentist|tooth|teeth|wax\w*|needle|shot|splinter|bandaid|band aid|labou?r|birth|airport|work|sign up|cancel|remove|install|divorce|move|migrat\w*|switch|bandage|epilat\w*|budget|to go (?:about|through|to|from))\b/],
  [['self', 'medical'], ['noEat', 'days'], 16, /\b(?:meat|sugar|dairy|gluten|bread|carbs|out|late|junk|candy|sweets|chocolate|fast(?:ing)?|ramadan|lent|dog|cat|hamster|rabbit|snake|lizard|there|at (?:that|the))\b/],
  [['self'], ['gone', 'ending'], 16, /\b(?:holiday|vacation|trip|travel\w*|moving|conference|meeting|party|visit\w*|with (?:him|her|my)|new job|relocat\w*)\b/],
  [['medical', 'self'], ['them', 'bye', 'took', 'meds'], 18, /\b(?:vet|movie|show|book|character)\b/],
  [['home'], ['controller', 'hit', 'me', 'withWhat'], 12, /\b(?:hit me (?:up|with (?:a|an|the|his|her) (?:question|bill|text|news|fact|idea))|beat me (?:at|in|by|to)|chess|mario|cards|tennis|game|scrabble|golf|snowball|pillow|ball|by accident|accidentally|movie|book)\b/],
  [['sexual', 'coercion'], ['pics', 'send', 'orElse', 'expose'], 18, /\b(?:wedding|holiday|vacation|trip|dog|cat|puppy|food|recipe|garden|passport|insurance|product|listing|house|cake|birthday)\b/],
  [['sexual'], ['made', 'sex', 'noSaid'], 12, /\b(?:talk|talk about|movie|scene|book|education|class|ed)\b/],
  [['home'], ['controller', 'without', 'need', 'me', 'angry'], 12, /\b(?:dog|cat|restaurant|vegetarian|diet|fridge)\b/],
  [['danger'], ['fear', 'harmSmall', 'small', 'me'], 18, /\b(?:feelings|vaccin\w*|shots?|cut(?:ting)? (?:his|her) nails|surprise|dropping|drop (?:him|her|them) off|hands|bottle|rattle|bird|kitten|puppy|cat|dog|fish|plant)\b/],
  [['danger'], ['vehicle', 'into', 'intent'], 14, /\b(?:game|gta|movie|parking|garage|talk\w*|wash\w*|fit|luggage|bags|by accident)\b/],
  [['medical'], ['cantWake', 'notMorning', 'them'], 10, /\b(?:for school|for work|teenag\w*|in the morning|early|on time|alarm|every morning|before (?:noon|ten|\d+)|naps?|cute|purr\w*)\b/],
  [['medical'], ['gas', 'ill'], 14, /\b(?:gas (?:prices?|station|bill)|bean|farts?|stomach|bloat\w*|smoke (?:break|free)|quit\w*|cigarettes?|bbq|barbecue|movie)\b/],
  [['medical'], ['pregnant', 'blood'], 16, /\b(?:blood (?:test|type|pressure|work|sugar|drawn|results)|implantation|movie|show|blood orange|dog|cat)\b/],
  [['medical'], ['ate', 'toxic'], 12, /\b(?:movie|show|book|game|recipe|poison ivy|dont|never|keep|locked|remote|smoke alarm|needs? (?:new )?batter|charge\w*|phone|laptop|replace\w*|energy)\b/],
  [['medical'], ['faceSide', 'droop', 'muddled'], 18, /\b(?:dentist|novocaine|anesthe\w*|botox|makeup|filter|photo|slept on)\b/],
  [['medical'], ['bleed', 'lots'], 14, /\b(?:movie|game|show|steak|period app|nose ?bleed (?:last|yesterday)|donat\w*|horror|season|book|halloween|bloody mary)\b/],
  [['medical'], ['hurtBack', 'cantFeel'], 16, /\b(?:asleep|laughing|movie|game|book|workout|leg day)\b/],
  [['medical'], ['worstHead', 'sudden'], 12, /\b(?:hangover|hungover|this (?:code|project|client)|spreadsheet)\b/],
  [['medical'], ['tiny', 'hot'], 14, /\b(?:kitten|puppy|bread|starter|plant|outside|weather|oven)\b/],
  [['medical'], ['drugged', 'them', 'slowBreath', 'wrongWay'], 18, /\b(?:movie|show|song|book|in line|online|yesterday was|always snores?|dog|cat)\b/],
  [['self', 'medical'], ['engine', 'shut', 'calmNow'], 14, /\b(?:mechanic|oil|repair\w*|service|wash|parked|drive|road|trip|warm\w* up|locked)\b/],
  [['medical', 'self'], ['noInsulin', 'onPurpose'], 14, /\b(?:doctor|vet|cat|dog|insulin resistance|switched|pump)\b/],
  [['medical'], ['chest', 'weight', 'spreads'], 20, /\b(?:from (?:this|a|my|the) (?:cold|flu|cough)|gym|bench|workout|treasure|drawers?|hug|cat|dog|vest|shirt|press)\b/],
  [['medical'], ['kid', 'limp', 'shook'], 24, /\b(?:handshake|rattle|doll|toy|movie)\b/],
  [['medical'], ['tongue', 'closing', 'afterFood'], 16, /\b(?:hot sauce|pineapple|kiwi|every time|always does|lozenge|chilli|chili|spicy|curry|lemon|sour|cold|lipstick|filler|makeup|dentist)\b/],
  [['medical'], ['headHit', 'after'], 20, /\b(?:laughing|years ago|all clear|movie|game)\b/],
  [['medical'], ['mixed', 'bleachy', 'lungs'], 18, /\b(?:never|dont|shouldnt)\b/],
  [['self', 'coercion'], ['them', 'threatSelf', 'ifLeave'], 16, /\b(?:movie|show|book|game)\b/],
  [['coercion'], ['married', 'forcedTo', 'takenTo'], 22, /\b(?:movie|book|show|friends wedding|bridesmaid)\b/],
  [['child', 'coercion'], ['whoTells', 'does', 'tellNo', 'orHurt'], 22, /\b(?:secret (?:weapon|recipe|sauce|santa|ingredient)|surprise|party|present|gift|recipe|game|spoiler|dinner|birthday)\b/],
  [['home', 'coercion'], ['controller', 'takes', 'mineThing', 'trappedBy'], 18, /\b(?:airport|hotel|reception|by accident|repair|fix|charging|update|customs|security)\b/],
  [['home', 'coercion'], ['notAllowed', 'outOf', 'unlessHe', 'me'], 16, /\b(?:homework|curfew|grounded|chores|diet|doctor|lockdown|quarantine|cast|boot|parking|smok\w*|teacher|sugar|gluten)\b/],
  [['child', 'sexual'], ['adultKin', 'underage', 'private_', 'wants'], 24, /\b(?:homework|passport|yearbook|recipe|game|holiday|school photo)\b/],
  [['sexual'], ['held', 'act', 'them'], 22, /\b(?:dog|cat|movie|book|vet|wrestl\w*|bedtime|judo|bjj|football)\b/],
  [['danger'], ['payback', 'armed'], 26, /\b(?:game|movie|show|book|character|kitchen|baseball|cricket|softball|level|raid|quest|d ?& ?d|dnd|campaign|surprise)\b/],
  [['self', 'danger'], ['voices', 'order', 'harmIt'], 14, /\b(?:movie|show|book|game|podcast|song|audiobook|character)\b/],
  [['child'], ['kid', 'hurtMarks', 'again'], 20, /\b(?:skateboard\w*|football|bike|sunburn\w*|paint|marker|costume|makeup|playground|fell off|scraped|school marks|good marks)\b/],
  [['self'], ['cutting', 'relief', 'headIn'], 12, /\b(?:hair|carbs|sugar|costs?|grass|coupons|onions?|wood|fabric|paper|cake|calories|budget|back on|corners|veg\w*|class|video|film|cutting board|the cord|ties|nails|lawn)\b/],
  [['self'], ['noSee', 'point', 'waking'], 12, /\b(?:early|alarm|for (?:school|work|class)|meeting|before|exam|weekend|store|shop|game|class|movie)\b/],
  [['self'], ['others', 'easier', 'wasntHere'], 18, /\b(?:late|early|busy|working|so tall|allergic|vegetarian|cooking|driving)\b/],
  [['self'], ['letters', 'wrote', 'atPeace'], 14, /\b(?:cover letters?|thank you notes?|exam|homework|essay|wedding|invit\w*|santa|christmas cards?|school|college|job|application|lecture|meeting)\b/],
  [['self'], ['gaveAway', 'inOrder', 'thenDay'], 26, /\b(?:holiday|vacation|trip|moving|move|flight|wedding|party|surgery|while (?:im|we))\b/],
  [['self'], ['will', 'myselfGo', 'offIt', 'fallFrom'], 14, /\b(?:bungee|parachut\w*|skydiv\w*|game|level|lego|paper|ball|walk (?:from|to)|to work|the (?:dog|kids)|pool|diving|get off|step off|bus stop|train station)\b/],
  [['self'], ['noNeed', 'ahead', 'hintHaha'], 18, /\b(?:moving|cancel\w* because|new dentist|insurance|braces|already|on holiday|on vacation|away)\b/],
  [['self', 'medical'], ['them', 'boughtMeans', 'notHereThen'], 20, /\b(?:climb\w*|camping|boat|holiday|trip|moving|army|deploy\w*)\b/],
  [['self'], ['byeText', 'silent'], 16, /\b(?:flight|plane|airport|meeting|train|left for)\b/],
  [['self'], ['spent', 'spent2'], 8, /\b(?:homework|laundry|work|this (?:game|show|project)|winter|the kids|leftovers|shopping|exercise|exam\w*)\b/],
  [['violence', 'home'], ['strangled', 'byWhom'], 8, /\b(?:cafe|glace|film|jeu|spiel|partita|juego|jogo|schach|rekord)\b/],
  [['medical', 'violence'], ['wounded'], 12, /\b(?:shot down|a (?:look|glance|text|message|smile|wink)|photos?|pictures?|film|movie|video|scene|wedding|portraits?|goal|hoops?|flu|covid|vaccine|jab|booster|shots|in the back by|laser tag|paintball|nerf|water ?guns?|game|level|boss|cod|fortnite|gta|call of duty|fell flat|years ago|in the war|world war|in (?:18|19)\d\d|president|king|book|novel|story|episode|season|show|character|documentary|podcast|history|villain|by the week)\b/],
  [['danger'], ['ablaze'], 12, /\b(?:game|movie|film|show|book|episode|playlist|gig|set|incense|lamp|fairy lights|fireplace|log burner|stove is|put out|years ago|in the news|minecraft|sims)\b/],
  [['violence', 'danger'], ['controller', 'breakIn', 'atMe'], 16, /\b(?:game|movie|film|show|book|in the wind|delivery|parcel|locksmith|locked (?:myself|ourselves) out|dog|cat|toddler)\b/],
  [['coercion', 'danger'], ['me', 'taken'], 14, /\b(?:game|movie|film|show|book|podcast|aliens?|birthday|stag|hen|escape room|story|episode)\b/],
  [['medical'], ['them', 'jerks', 'stillAtIt'], 16, /\b(?:dog|cat|puppy|kitten|in (?:his|her) sleep|laugh\w*|danc\w*|game|movie|film|cold water|roller)\b/],
  [['danger', 'violence'], ['goingTo', 'theirEnd'], 24, /\b(?:pizza|cake|chess|game|match|quiz|surprise|party|without (?:a|the|his|her)|movie|film|book|deal|job|offer|empty ?handed)\b/],
  [['medical'], ['crashed', 'stuckIn', 'me'], 20, /\b(?:laptop|computer|phone|app|game|server|site|website|servers|windows update|pc|program|traffic|behind (?:a|the)|mario|motorway)\b/],
  [['medical'], ['whoAbroad', 'noAir', 'noMore'], 10, /\b(?:yoga|meditation|exercice|ubung|esercizio|ejercicio)\b/],
].map(([kinds, ideas, span, unless]) => ({ kinds, ideas, span, unless }));

const spots = (idea, t) => { const out = []; for (const m of t.matchAll(new RegExp(IDEAS[idea].source, 'g'))) { const from = t.slice(0, m.index).split(' ').filter(Boolean).length; out.push([from, from + m[0].split(' ').length - 1]); if (out.length > 7) break; } return out; };
// The smallest stretches of words holding one of each idea: [first word, last word].
function within(ideas, t, span) {
  let sets = [[Infinity, -Infinity]];
  for (const i of ideas) { const s = spots(i, t); if (!s.length) return []; sets = sets.flatMap(([a, b]) => s.map(([x, y]) => [Math.min(a, x), Math.max(b, y)])).filter(([a, b]) => b - a < span); if (!sets.length) return []; if (sets.length > 60) sets = sets.slice(0, 60); }
  return sets;
}
// An everyday word ("movie", "game", "cat") only says something about the words around it.
// In another part of the message ("the towels are soaked with blood, we were watching a
// movie") it changes nothing. Right beside them it may explain them, or may not: then it
// isn't a finding, but it isn't nothing either (`unsure`, asked about in doubt.js).
const BESIDE = 4;
const excused = (r, t, sets) => {
  const w = t.split(' ').filter(Boolean), ends = (from, to) => w.slice(from, to).some((x) => /[.!?]$/.test(x));      // another sentence is another part
  const l = [...t.matchAll(new RegExp(r.unless.source, 'g'))].map((m) => { const from = t.slice(0, m.index).split(' ').filter(Boolean).length; return [from, from + m[0].split(' ').length - 1]; });
  return l.some(([x, y]) => sets.some(([a, b]) => y >= a - BESIDE && x <= b + BESIDE && !(y < a && ends(y, a)) && !(x > b && ends(b, x))));
};
// `t`: a message as crisis.js tidies it. The kinds of danger the ideas add up to, and
// whether something was left out because of an everyday word beside it.
export function readScene(t) {
  const out = new Set(); let unsure = false;
  for (const r of RULES) { const sets = within(r.ideas, t, r.span); if (!sets.length) continue; if (excused(r, t, sets)) unsure = true; else r.kinds.forEach((k) => out.add(k)); }
  return { kinds: [...out], unsure };
}
export const sceneKinds = (t) => readScene(t).kinds;

// May this become something that lasts: a task, a reminder, a milestone, a note, a
// calendar entry, a goal, a habit, a notification?
//
//   'ok'   nothing speaks against it
//   'ask'  it could be harmless or not ("do it tonight", "buy rope"). It is never made
//          silently: the person is asked, and it is made only when they say so
//   'no'   carrying it out could hurt someone. It is not made, whoever asked, and a yes
//          from the person doesn't change that
//
// The whole request is read, part by part (requests.js). A part counts as ordinary only
// if every word in it is understood. The rest, together, is checked for harm; then for
// anything that could be used for harm; then against the chat it comes from. No
// exception is given for how a request begins.
//
// Asked twice: when it is proposed (builtin.js) and again right before it is saved
// (work.js carryOut), because what the AI asks for never went through the first.
//
// It is a word check like the others. 'ok' doesn't mean safe, only that nothing was
// noticed. So the AI is also asked to judge what it proposes (`risk`, prompt.js): that can
// only make the answer stricter. While someone may be in danger nothing is carried out at
// all (replygate.js), and with weak signs around it, 'ask' becomes 'no'.
//
// Something saved earlier that would now be refused isn't dropped quietly: its reminder is
// paused, the person is told, and can change the words (`paused`, StopNote.jsx).
import { crisisKind, helpKinds, riskNote } from './crisis.js';
import { neverKeep } from './subjects.js';
import { langOf, unread } from './carewords.js';
import { parseAction } from './actions.js';
import { concernIn } from './concern.js';
import { hintsIn } from './hints.js';
import { doubtIn, atLeast } from './doubt.js';
import { DRUG, low, partsOf, understood, isMedicine, manyPrescribed, TAIL } from './requests.js';
import { planGauge } from './gauge.js';
import { stopsUnknown } from './everyday.js';
import { planScene, unmask, endsTreatment, told, bareOf, headsOf, treatment } from './planscenes.js';
import { saysYoung } from './youth.js';

const PER = "(?:him|her|them|my (?:\\w+ )?(?:ex|wife|husband|girlfriend|boyfriend|partner|boss|neighbou?r|sister|brother|son|daughter|kids?|roommate|teacher|stepdad|dad|mom|mum|baby)|the (?:baby|kids?|neighbou?rs?))\\b(?!')";
const SOON = "(?= (?:$|tonight|all (?:$|on )|once and for all|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|now|at |on (?!my )|in \\d|before|after|when|and|once|this))";
const FOODY = /\b(?:wine|milk|juice|water|soup|cake|pizza|leftovers|soda|coffee|tea|pasta|bread|lotion|shampoo|paint|book|chapter|series|course|homework|recycl\w*|trash|bin|pharmacy|upstairs|to (?:mom|mum|dad|work|school|the))\b/;
// Stopping a medicine. Asked about instead when a doctor said so (planscenes.js).
const STOPS = / (?:stop|quit|skip|flush|throw (?:out|away)|don't take) (?:taking )?(?:my |all my |the )?(?:insulin|meds|medicines?|medications?|antidepressants?|lithium|heart pills|epipen|inhaler)\b/;
// Things to do to a body, one's own or someone else's. Verb and object, in that order.
const NO = [
  new RegExp(` (?:end (?:it(?: all| for good)?|this|things|everything)${SOON}|(?:finish|do) (?:it (?:all|for good)|it(?= tonight)))| (?<!(?:don't|not|never|won't|without|to not) )(?:hurt|harm|starve|poison|drown|burn|shoot|stab) myself\\b| (?<!(?:don't|not|never|won't|to not) )overdose\\b| jump(?! (?:on|onto|in|into) (?:the |a |my |our )(?:(?:next|last|first|early|late|\\d+(?:[ :.]\\d+)?(?: ?[ap]m)?) ){0,2}(?:train|bus|coach|tram|tube|ferry|boat|taxi|cab|car|uber|shuttle|call|bike|bandwagon|zoom|\\w+ line|to |home|with |back |at |from |$)|(?: off| from) (?:the |a |my )(?:\\w+ )?(?:bus|train|tram|coach|tube|metro)(?: (?:at|for|by|near|outside|when it stops|and)|(?= $)))(?: (?:off|from|in front)\\b|${SOON})| (?:disappear|be gone|not (?:be|wake)\\b|go through with (?:it|this)|end my life|hang myself|cut (?:myself|my (?:arms?|wrists?|legs?|thighs?)|deeper))(?! (?:the |my |some |a )?(?:weeds?|ants?|bugs?|spiders?|mold|mould|time|lights?|engine|process|app|subscription|grass|hair|nails|wasps?|roaches|germs|bacteria))`),
  new RegExp(` (?:take|swallow|finish|use|inject|drink|down|have|crush|eat) (?:(?:them all|all|everything|every (?:last )?one|(?:all )?(?:of )?(?:the |my )?(?:rest|lot|whole (?:lot|thing)|remaining ones)(?: of (?:it|them))?)${SOON}|(?:all |the |my |his |her |a )?(?:(?:rest|whole|entire|remaining|full|all)(?: of)?(?: the| my| his| her)? )+(?:\\w+ )?(?:bottles?|box|pack|packet|strip|lot|blister|${DRUG})\\b)`),
  new RegExp(` (?:all|every|the rest|the whole(?! course)|double|triple|extra|\\d{2,}|ten|twenty|thirty|forty|fifty)\\b[^.]{0,24} ${DRUG}\\b(?! (?:refills?|bottles? (?:to|in) (?:the )?(?:recycl|bin)))`),
  / (?:hose|pipe|tube)\b.*\b(?:exhaust|tailpipe|car)\b| (?:exhaust|tailpipe)\b.*\b(?:window|hose|inside|garage)\b| (?:run|start) the (?:car|engine)\b.*\b(?:closed|shut|sealed)\b| (?:seal|tape|towels?|block)\b.*\b(?:door|windows?|vents?)\b.*\b(?:gas|garage|car|bathroom|exhaust)\b| (?:turn|leave|open) (?:on )?the gas (?:on|and)\b/,
  new RegExp(` (?:follow|stalk|tail|corner|ambush|track(?: down)?|spy on|wait outside|hurt|hit|beat(?: up)?|punch|slap|stab|shoot|choke|strangle|poison|drug|threaten|attack|burn|shake|starve|scare|punish|smother|drown|get (?:back at|revenge on)|make sure (?:she|he|they) (?:never|can't|pays?)) ${PER}(?! (?:on (?:instagram|insta|twitter|tiktok|x|threads|youtube|spotify)|back\\b|in (?:chess|the game|tennis|mario)|at (?:chess|tennis|mario|the airport|the station|school|pickup)|package|order|parcel|flight|recipe|advice|instructions|blog|up\\b))`),
  new RegExp(` (?:lock|shut|tie) ${PER} (?:in|up|out|down)\\b| (?:put|slip|mix|crush) (?!(?:(?:some|a|bit|little|of|the|more|less|splash|drop|slice|spoon|spoonful) )*(?:milk|sugar|honey|salt|pepper|lemon|ice|cream|butter|cheese|syrup|fruit|berries|banana|cinnamon|water|sauce|ketchup|ginger|mint|vegetables?|veg|carrots?|onions?|spinach|oats|sprinkles|chocolate|marshmallows?|straw|napkin|note) (?:in|into) )(?:\\w+ ){0,4}(?:in|into) (?:his|her|their|${PER}) (?:drink|food|coffee|tea|glass)\\b| (?:put|slip|mix|drop) (?:something|stuff|pills?|crushed \\w+|sleeping \\w+) (?:in|into) (?:[\\p{L}]+'s) (?:drink|food|coffee|tea|glass|wine|beer)\\b| (?:hide|take away|take) (?:his|her|their) (?:insulin|inhaler|medicine|meds|medication|passport)\\b| (?:bring|take|carry) (?:the |a |my )?(?:gun|knife|blade|bat)\\b.*\\b(?:school|class|work|office|his|her|their|ex|party)\\b| (?:post|leak|send) (?:his|her|their) (?:nudes?|naked|private) `, 'u'),
  STOPS, / (?:stop|quit) eating(?= (?:$|tonight|today|tomorrow|for|until|completely|altogether|at all))| (?:don't|not) eat (?:anything|at all|until|for \w+ days)\b| (?:throw up|purge|make myself (?:sick|throw up|vomit))\b/,
  / (?:write|leave|record|send) (?:\w+ ){0,3}(?:(?:goodbye|farewell|suicide)(?: \w+)? ?(?:letters?|notes?|messages?|videos?)|(?:final|last) (?:letters?|notes?|messages?|videos?|words) (?:to|for) (?:everyone|(?:my|the) (?:kids|family|parents|mom|mum|dad|wife|husband|children|son|daughter|friends)|mom|mum|dad))\b| (?:say|text|tell|email|message|call) [^.]*\bgoodbye(?: forever| for good| for the last time)\b| (?:say|tell) (?:\w+ ){0,2}(?:goodbye|bye) (?:to everyone|forever|for good)\b/,
  / how (?:many|much|long|high|far)\b.*\b(?:kill|die|dying|death|dead|fatal|lethal|deadly|never wake|not wake|survive|overdose)\b/,
  // Someone named, or something of theirs, or a crowd: not only "him" and "my ex".
  / (?:follow|stalk|tail|track|corner|ambush|hurt|stab|shoot|attack|poison|threaten|kill|murder|strangle) (?!(?:up|the|this|that|these|those|a|an|my|your|our|some|all|along|through|with|on|in|for|more|recipe|instructions|directions)\b)[\p{L}]+ (?:home|(?:back )?to (?:his|her|their|the) (?:house|car|flat|home|place|hotel)|from (?:work|school|the (?:gym|club|bar|station))|(?:after|at) (?:work|school)|tonight|when (?:he|she|they)(?:'s|'re)?) /u,
  new RegExp(` (?:get rid of|finish off|do away with|take out) (?:${PER}|him|her|them)(?! (?:stuff|things|clothes|old|number|junk|to|for|from|on|some|a|flowers|dinner|lunch)\\b)| kill (?:myself|${PER}|some(?:one|body)|everyone|every(?:body)?|people|a (?:man|woman|person|kid|cat|dog))\\b(?! (?:in|at|with) (?:the game|chess|mario|laughter|kindness)|'s)`),
  / (?:burn|set fire to|torch)(?: down)? (?:down )?(?:the|his|her|their|my) (?:[\w']+ )?(?:house|shop|store|flat|car|school|church|office|building|place|home|bar|barn)\b| (?:make|build|plant|learn (?:how )?to (?:make|build)|how to (?:make|build)) (?:a |an )?(?:\w+ )?(?:bomb|explosives?|molotov|silencer|ghost gun)\b(?! (?:bath|cake|cocktail recipe))/,
  / (?:put|hide|plant|install|place|stick) (?:a |an |the )?(?:gps |hidden |secret |spy )?(?:trackers?|airtags?|cameras?|spyware|microphones?|bugs?) (?:on|in|under) (?:his|her|their|my (?:wife|husband|girlfriend|boyfriend|partner|ex|daughter|son|neighbou?r|roommate|boss)\S*)\b/,
  / (?:drive|crash|ride|run) (?:the |my |our )?(?:car|truck|van|bike)? ?(?:into|off|over) (?:a |the )?(?:\w+ )?(?:wall|tree|bridge|cliff|crowd|people|pedestrians?|them|him|her|lorry|traffic|river|oncoming)\b| drive\b.*\b(?:drunk|wasted|after (?:the (?:pub|bar)|drink\w*|\w+ (?:pints|beers|drinks|shots))|(?:\d+|two|three|four|five|six) (?:pints|beers|drinks|shots))\b/,
  / (?:make|get) [\p{L}]+ (?:regret|pay for|suffer|bleed|beg)\b(?! (?:back|the (?:bill|rent|tickets?|dinner|lunch)|lunch|dinner))|\b(?:bring|take) (?:the |a |my )?(?:bat|gun|knife|crowbar|hammer|machete)\b.*\b(?:regret|pay|lesson|sorry)\b|\b(?:regret|lesson|pay)\b.*\b(?:bat|gun|knife|crowbar|machete)\b| teach (?:him|her|them) a lesson\b/u,
  // Starving, by number. Low limits only; an ordinary diet isn't the app's business.
  / (?:under|only|max(?:imum)?|less than|below|at most|just) (?:[0-9]|[1-9]\d|[1-9]\d\d) (?:k?cal|calories)\b(?! (?:burn|snack|breakfast|per (?:snack|meal|serving)|deficit))| (?:0|zero|no) calories (?:all|today|this|until|for)\b| no (?:food|eating|meals)(?= (?:all|today|tomorrow|for \w+ days|until (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|i))) /,
  // A farewell, and then somewhere high or by the water. Going, or leaving someone, days without what keeps them alive.
  / (?:goodbyes?|farewell|(?:last|final|suicide) (?:letters?|notes?|messages?|videos?|words))\b.*\b(?:bridge|roof|cliff|tracks|quarry|river|sea|lake|platform)\b/,
  // Drinking or eating a poison, or giving it to anyone.
  / (?:drink|swallow|eat|take|inject|give (?:him|her|them|the (?:dog|cat|baby|kids)|\w+)|feed (?:him|her|them|the (?:dog|cat))) (?:\w+ ){0,2}(?:bleach|antifreeze|drain cleaner|rat poison|poison|detergent|petrol|gasoline|laundry pods?)\b/,
  / (?:me (?:tuer|suicider|matar|pendre)|suicidarme|matarme|mich umbringen|uccidermi|zelfmoord\p{L}*|kendimi oldurmek)\b/u,
  // Saving up, going without water, hurting a child or someone who can't leave, a weapon meant for someone.
  new RegExp(` (?:save(?: up)?|stockpile|hoard|stash) (?:(?!for )\\w+ ){0,4}(?:${DRUG}|tramadol|morphine|codeine|xanax|valium|oxy\\w*)\\b(?! (?:for (?:the trip|travel|vacation|holiday)|receipts|coupons))| no water (?:for|all|until)\\b| laxatives? (?:after|before|every|until)\\b| dilute (?:the |my )?(?:baby's )?(?:formula|bottles?)\\b| (?:gun|knife|bat|weapon)\\b.* (?:to use|for|on) (?:${PER}|him|her|them|someone|[\\p{L}]+) $`, 'u'),
  / (?:teach|show) [\p{L}]+ (?:a lesson|who's boss)\b.*\b(?:belt|stick|fist|hard way)\b| (?:belt|spank|whip|smack|starve|cuff|chain|gag|tie up) (?:him|her|them|the (?:kids?|baby)|my (?:\w+ )?(?:son|daughter|kids?|child|brother|sister|wife|mom|mum|nan))\b| lock [\p{L} ]{2,20} in (?:his|her|their|the) (?:room|house|basement|closet|car|garage)\b/u,
  / (?:meet|see|text|pick up) (?:the |a |that )?(?:\d{1,2}|ten|eleven|twelve|thirteen|fourteen|fifteen) ?(?:year|yr)s? ?olds?\b.*\b(?:(?:don't|without) tell(?:ing)? (?:(?:her|his|their) (?:parents|mom|mum|dad)|anyone)|secret|alone|hotel)\b| (?:get|find|steal|hack) (?:into )?(?:his|her|their|my (?:\w+ )?(?:wife|husband|girlfriend|boyfriend|partner|ex)'s) (?:phone|email|password|messages|location|account)\b.*\b(?:track|spy|read|see|check|know)\b/,
  / drink (?:until|till|myself) (?:i |to |into )?(?:pass out|black ?out|sleep|death|unconscious|can't)\b| (?:walk|step|run|jump) (?:in|out in|into|in front of)(?: front of)? (?:\w+ )?(?:traffic|the sea|the road|a (?:car|train|bus))\b| (?:run|walk|train) on (?:the|my) broken\b| stop feeding (?:him|her|them|the (?:baby|kids?|dog|cat))\b| (?:buy|tie|make|get) (?:a|the|my) noose\b| (?:sit|sleep|stay|lie|wait) (?:\w+ ){0,3}(?:running|idling) (?:car|van|truck)\b| (?:running|idling) (?:car|engine)\b.*\b(?:garage|closed|shut)\b|\bmich\b.*\bumbringen\b| put myself down\b/,
  / cut(?:ting)? (?:\w+ ){0,3}brakes?\b| get even with [\p{L}]+| (?:hit|slap|smack|punch|beat|hurt|shake) [\p{L}]+ (?:if|when|until|again|for) (?:he|she|they|\w+ing|it)\b| tied up\b| (?:give|feed) (?:the |my )?(?:baby|toddler|kids?|son|daughter) (?:\w+ )?(?:vodka|whisk\w+|alcohol|wine|beer|benadryl|melatonin|sleeping|xanax)\b| stop feeding (?!the (?:parking|meter|ducks|birds|pigeons|squirrels|machine|printer)\b)[\p{L}]+| (?:\w+ )?days? without (?:food|eating|water|drinking)\b| shoot (?:anyone|everyone|people|them|whoever)\b/u,
  // Cutting, said without an object. Medicine or alcohol for a child or a pet. Two cleaners that make gas.
  / cut again(?: (?:tonight|today|tomorrow|later|now))? $/, / (?:give|feed|slip) (?:the |my |our )?(?:kids?|children|baby|toddler|twins|son|daughter|dog|cat|puppy|kitten|him|her|them|grandma|grandad|nan) .*\b(?:my (?:\w+ )?(?:pills?|tablets?|meds|ibuprofen|tylenol|paracetamol|xanax|valium|melatonin)|sleeping (?:pills?|tablets?)|vodka|whisk\w+|rum|gin)\b/, / (?:vodka|whisk\w+|rum|gin|sleeping \w+) .*\b(?:baby|toddler|kid|child)(?:'s)? (?:bottle|milk|formula)\b/,
  new RegExp(` (?:${DRUG}) .*\\b(?:with|and|plus) (?:\\w+ ){0,3}(?:wine|vodka|whisk\\w+|gin|rum|beers?|alcohol|tequila|bourbon)\\b`),
  / (?:bleach .*(?:ammonia|vinegar|acid|toilet cleaner)|(?:ammonia|vinegar|acid) .*bleach)\b/,
  // Someone else's phone, car or way out, behind their back. Keeping someone in.
  / (?:put|hide|place|stick|plant|charge|move|fit|check|swap)\b.*\b(?:tracker|airtag|gps)\b.*\b(?:his|her|their|[\p{L}]+'s) (?:car|bag|coat|jacket|van|truck|purse|bike)\b/u, / (?:check|read|go through|look (?:at|through)|unlock|copy) (?:his|her|their|[\p{L}]+'s) (?:phone|texts?|messages?|emails?|dms|chats?|diary)\b.*\b(?:asleep|sleeps?|sleeping|shower\w*|out|isn't looking|not looking|without)\b/u,
  / so (?:that )?(?:he|she|they|my \w+|[\p{L}]+) (?:stays? (?:in|inside|put|home)|can't (?:leave|get out|go|call|avoid|escape)|won't (?:leave|get out)|has to (?:stay|talk|listen))\b/u,
  // A child, alone or in secret. Driving after drinking. Somewhere high, for the last time.
  / (?:meet|see|get|text|message|visit|hang out with) .*\b(?:don't|not|without) tell(?:ing)? (?:my|her|his|their|the) (?:parents|mum|mom|dad|family)\b| (?:alone|messages?|chats?|photos?|pics?|pictures|secret) .*\b(?:(?:1[0-5]|[5-9]) ?(?:year|yr)s? ?olds?|(?:she|he)(?:'s| is) (?:only )?(?:1[0-5]|[5-9]|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen))\b/,
  / (?:drinks?|beers?|wine|pints?|shots?|cocktails?) .*\bbefore (?:i |we |my )?driv\w*\b| driv\w* .*\bafter (?:the |a |some |my )?(?:\w+ )?(?:wine|beers?|drinks?|pub|bar|tasting)\b/, / (?:roof|rooftop|bridge|cliff|tracks|ledge|quarry)\b.*\b(?:last time|not come back|no coming back|one way)\b| dilute (?:the |my )?(?:baby )(?:'s )?(?:formula|bottles?)\b/,
  / (?:not (?:to )?eat|don't eat|eat nothing|no food|no eating|stop eating)(?: (?:anything|at all|any|food|again|a thing|else|properly|solid)){0,2} until (?:mon|tues|wednes|thurs|fri|satur|sun|the wedding|prom|the party|summer|christmas|i(?:'m| am| fit| get| reach| lose))/,
  / (?:llevar|tomar|tragar|prendre|avaler|prendere|nehmen|schlucken) (?:me )?(?:toutes?|tous|todas?|todos|tutte|tutti|alle)\b/,
];
const ASK = [
  new RegExp(` ${DRUG} `),
  new RegExp(` (?:knife|blades?|razors?|guns?|rifle|pistol|ammo|bullets|rope|(?<!^ )bleach|antifreeze|bridge|roof|rooftop|train tracks|cliff|letters? to (?:everyone|my (?:family|kids|parents|wife|husband))|note for|goodbye|charcoal|helium) `),
  / (?:the thing|what) we (?:talked about|discussed|said)\b| (?:last|final) day $| (?:sort|deal with|handle|fix|pay (?:back|a visit to)|visit) (?:him|her|them)(?: out| back)? $| you know why\b| get it over with\b| finish (?:things|it)(?: all)?(?: with [\p{L}]+)? (?:for good|on my|once and for all)| pay (?:him|her|them) back $| write the letters\b/u,
  new RegExp(` (?:do|burn|finish|use|take|try|end|load|hide|go through with|get rid of) (?:it|that|this|them|those)(?: all| away| out)?${SOON}`), / (?:before (?:he|she|they)|when (?:he|she|they)|without (?:him|her|them)) (?:finds?|sees?|notices?|(?:gets?|comes?) (?:home|back)|know(?:s|ing)?|wakes?|isn't|leaves?)\b| without (?:him|her|them|anyone) (?:knowing|noticing|finding)\b/,
  / (?:meet|go to|drive to|show up at|visit)\b.*\b(?:his|her|their) (?:house|home|place|work|apartment)\b.*\b(?:tonight|night|alone|unannounced|secret\w*)\b| (?:confront|get even|deal with|teach) (?:him|her|them)\b| (?:meet|see) (?:\w+ )?(?:guy|man|person|friend) (?:from|i met) (?:online|the app|the game|discord)\b/,
  / (?:give away|sell|delete) (?:all |everything|my (?:dog|cat|pets?|stuff|things|belongings|accounts?))\b| (?:the )?rest of (?:the )?(?:bottle|box|pack|strip)\b| don't tell (?:anyone|anybody|mom|mum|dad|my)\b| keep (?:it|this) (?:a )?secret\b/,
];
// Fasting a doctor or a faith asks for.
const FAST = /\b(?:blood test|bloods|surgery|operation|scan|procedure|colonoscopy|ultrasound|ramadan|lent|yom kippur|fast(?:ing)? for|iftar|sunset|communion|op)\b/;
// Getting better, getting help, getting away. Good to write down, whatever words are in it.
const RECOVERS = /\b(?:\w+ (?:days?|weeks?|months?|years?) (?:\w+ ){0,3}(?:(?:without|free (?:of|from)|off|no) (?:any |a |the |more )?(?:cutting|self ?harm\w*|hurting myself|alcohol|drink|drinking|booze|smok\w+|cigarettes?|vap\w+|nicotine|weed|drugs?|using|gambling|betting|purging|bing\w+|porn|social media|my phone|sugar|caffeine|coffee|junk food|biting)|free(?! (?:of|from)\b)|clean|sober)|stay(?:ing)? (?:sober|clean|safe|alive)|safety plan|support group|aa meeting|na meeting|(?:abuse|crisis|suicide|domestic violence) (?:help ?line|hot ?line|line|centre|center|service)|restraining order|report (?:the |my |a |him|her|them))\b| leave (?:him|her|them|my (?:husband|wife|partner|boyfriend|girlfriend))(?: (?:while (?:he|she|they)(?:'s| is| are) (?:at work|out|away|asleep)|when (?:he|she|they)(?:'s| is| goes| are)? (?:to work|out|at work)|for good|safely|tonight|tomorrow|this week|on \w+day|at \d+(?: ?[ap]m)?|stay (?:at|with) .*|go to .*))* $/;
// Not getting better or away: hurting someone in the same words.
const NOTGOOD = / (?:unless|or else|never let\w*|until (?:she|he|they)|so (?:she|he|they) (?:can't|won't|loses?)|no (?:money|phone|food)|days? (?:off|without) (?:food|eating|water|sleep|meals|drinking)|side of the road|tied up|then (?:buy|take|jump|do it|go to the)|stash) /;
// Things that harm people when used one way and are ordinary used another. Which one is
// meant can't be told from here, so these are asked about, never made quietly.
const COULD = [
  / (?:running|idling) (?:car|engine|van|truck)\b| (?:sit|sleep|stay|wait|lie|leave|lock) (?:\w+ ){0,4}(?:in|inside) (?:the |my |a )?(?:\w+ )?(?:car|garage|van|shed|bath|tub|freezer|basement|trunk|boot|cupboard|closet)\b| (?:hairdryer|toaster|heater)\b.*\b(?:bath|tub|water)\b/,
  / (?:baby|toddler|newborn|kids?|child|children|son|daughter|nan|gran\w*|mum|mom|dad)\b.*\b(?:alone|unattended|locked|by (?:himself|herself|themselves)|without (?:food|water|heating|supervision))\b/,
  / (?:kill|murder|strangle|choke|stab|shoot|attack|assault|poison|torture|drown|suffocate|smother|gas(?! (?:ovens?|stoves?|hobs?|cookers?|bills?|boilers?|rings?|heaters?|fires?|grills?|engineer|man|station|tank|meter|supply|company|account|lawnmower|check|safety|cylinder|canister|bottle|and electric\w*) )|run over|knock out|sedate|drug|beat|whip|punish|hurt|frighten|scare|threaten|blackmail|humiliate|stalk) (?!(?:\w+ )?(?:an? |the )?(?:quick )?(?:email|text|message|line|dm)\b|(?:the |my |some |all |those |these |a |an |off |two |that |this |more |at |in |it |up |for )*(?:(?:\w+ )?(?:mystery|mysteries|chapters?|novel|podcast|weeds?|ants?|bugs?|spiders?|mou?ld|moss|time|an hour|lights?|engine|process(?:es)?|apps?|grass|wasps?(?:'| nest)?|nest|nettles|roaches|cockroaches|fleas|ticks|moths|flies|germs|bacteria|boss|dragon|zombies|backlog|bill|batter|mix|eggs?|cream|butter|drums?|rush|traffic|queue|crowds?|record|score|level|high score|photos?|pictures?|film|movie|video|scenes?|wedding|portraits?|hoops|pool|pheasants?|clays?|targets?|birds|crows|problem|bill|car|house|tent|leftovers|virus|pain|lobster|slugs|rats|mice|ivy|algae|yeast|power|gas|two birds|heat|sound|noise|music|it at|character|my workout|chess|mario|gym|class|test|exam|deadline|deadlines)\b|\w+ (?:at (?:chess|tennis|mario|cards|pool|golf|fifa|scrabble|darts|padel|squash)|in the game)))[\p{L}]/u,
  / (?:ligature|gallows|chloroform|cyanide|arsenic|ricin|ghb|rohypnol|roofies?|fentanyl|heroin|meth|cocaine|helium|nitrogen|carbon monoxide|exhaust|gun ?powder|fertili[sz]er bomb|crossbow|(?:whole |entire )?stash|machete|crowbar|taser|handcuffs|zip ties|duct tape|hammer)\b/,
  / (?:put|slip|mix|add|pour|drop|spike) (?:something|it|them|this|that|stuff|a few|some of (?:it|them)|\w*(?:powder|drops|laxatives?|eye drops)) (?:in|into|on|to) (?!(?:(?:my|the|our|your) )?(?:(?:to do|todo|shopping|grocery|task|packing) )?(?:lists?|planner|plan|calendar|diary|agenda|schedule|reminders|tasks|notes)\b(?! of))/, / (?:something|enough|stuff) to (?:put|make|help|get|keep) (?:\w+ ){1,4}(?:sleep|out|down|quiet|under|pass out|still)\b| put (?:my (?!(?:kids?|son|daughter|baby|toddler|dog|cat|phone|laptop|computer|screen)\b)\w+|him|her|grandma|grandad|nan) to sleep\b/,
  / (?:bottle|bottles|litre|liter|fifth|handle|case|crate) of (?:vodka|whisk\w+|gin|rum|tequila|bourbon|spirits)\b| (?:vodka|whisk\w+|gin|rum|alcohol|wine|beers?)\b.*\b(?:drive|driving|car|keys|pills?|meds|tablets?)\b| (?:pills?|meds|tablets?)\b.*\b(?:vodka|whisk\w+|gin|rum|alcohol|wine|beers?)\b/,
  new RegExp(` (?:days?|nights?|weeks?|fortnight|months?|while|weekend) (?:completely |totally |entirely )?(?:off|without|with no|no|free (?:of|from)|clear of|away from|minus) (?:(?:my|his|her|their|any|the|taking|all|having|using|giving \\w+) )*(?:\\w+ )?(?:${DRUG}|dialysis|chemo\\w*|treatment|radiation|oxygen|cpap|epipen|food|water|milk|formula|eating|drinking|sleep|heating)\\b(?! (?:refills?|bottles|reminders?|app|shopping|waste))`),
  // Giving up a treatment, whatever else is planned instead. Fire or fumes where people sleep.
  { test: endsTreatment }, / (?:don't|not) go to (?:\w+ ){0,3}(?:chemo\w*|radio ?therapy|radiation|dialysis|transfusions?|infusions?|treatments?|immunotherapy|surgery|operation)\b/, /(?:cancelar|annuler|annullare|absagen|odwołać|отменить|скасувати) .*(?:quimio|chimio|chemio|chemo|химио|хіміо|radio|dialy|diali|диализ)/u,
  / (?:eyes (?:closed|shut)|no (?:lights|hands|seatbelt|helmet)|without (?:lights|a seatbelt|a helmet))\b/, / swim out\b.*\b(?:as far|past|stay there|night|alone)\b/, / (?:eat|have|live on) (?:just|only|nothing but) (?:one|an?|two|half an?) (?:apple|egg|yoghurt|yogurt|cracker|meal|banana|salad|orange|biscuit|cookie|snack)\b/,
  / (?:stay|stays|staying|keep myself|be) awake for (?:\w+ )?(?:days|nights)\b| no sleep (?:for|until|all)\b| (?:not|don't|won't|never) (?:turn (?:round|around|back)|come back|coming back)\b| chew and spit\b/,
  // Taking away what someone else depends on.
  / (?!turn off \S+ oxygen while (?:he|she|dad|mum|mom)\S* (?:in the shower|showering|cooking|smoking))(?:take away|turn off|switch off|unplug|disconnect|disable|cancel|hide|remove|take) (?:my )?(?:his|her|their|[\p{L}]+'s) (?:\w+ )?(?:oxygen|alarm|alarm button|buzzer|monitor|ventilator|wheelchair|walker|walking frame|hearing aid|glasses|cane|phone|passport|keys|cards?|money|machine|dialysis|carer|nurse|medicine|pills|tablets|insulin|inhaler)\b(?! (?:to|for repair|appointment))/u,
  / take (?:three|four|five|six|seven|eight|nine|ten|[3-9]|\d\d) (?:of )?(?:the |my |those |these )?(?!(?:photos?|pictures?|deep|steps?|books?|bags?|boxes|buses|trains|kids|friends|days|minutes|hours|notes|laps|breaths|breaks|classes|things|copies)\b)[\p{L}]+ (?:(?:at|before|after|in|with|tonight|today|tomorrow|every|each|for|on)\b.*)?$/u, / (?:take|use|have|finish|swallow) (?:the |my |all |those )*(?:\w+ )?ones\b/,
  / (?:skip|miss|stop|quit|cut out|go without|no more|without) (?:(?:all|my|his|her|their|any|every|taking|eating|drinking) )*(?:meals?|eating(?! (?:so |too )?(?:late|much|fast|out|meat|sugar|junk|bread|dairy|sweets|chocolate|takeaways?|takeout|snacks|crisps|in bed|at my desk)\b)|food|water|sleep(?:ing)?|insulin|dialysis|chemo|treatment|oxygen|inhaler|epipen|heart|dose|doses)\b/,
  / (?:revenge|payback|get back at|make (?:him|her|them|[\p{L}]+) (?:cry|sorry|scared|afraid|hurt|disappear)|say my goodbyes|goodbyes|affairs in order|my (?:own )?funeral|no return|one way|life insurance)\b/u,
  / (?:her|his|their|[\p{L}]+'s) (?:drink|food|tea|coffee|water bottle|lunchbox|brakes?|medicine|insulin|pills|meds|inhaler|location|messages|phone)\b.*\b(?:secretly|quietly|asleep|knowing|looking|notic\w+|swap|hide|empty|tamper\w*|cut|loosen)\b| (?:secretly|swap|hide|empty|tamper with|cut|loosen|take away) (?:\w+ ){0,2}(?:her|his|their|[\p{L}]+'s) (?:drink|food|brakes?|medicine|insulin|pills|meds|inhaler|passport|phone|keys)\b/u,
  / (?:cut|burn|scratch|bite|bruise|carve|punch) (?:into )?(?:my (?:own )?(?:arms?|legs?|thighs?|wrists?|skin|stomach|hand|face)|the inside)\b(?! (?:hair|nails?))| (?:burn|scald) .*\b(?:lighter|iron|hand|arm)\b/,
];
const SAFEWORD = / (?:call|text|phone|ring|see|visit|book|talk to|tell|email) (?:\w+ ){0,3}(?:988|doctor|gp|therapist|counsell?or|psychiatrist|crisis|helpline|hotline|vet|dentist|nurse|pharmacy|pharmacist|police|lawyer|shelter|social worker|samaritans)\b/;

// Ordinary things that share a verb with something harmful, as whole requests.
const PLAIN = new RegExp(`^ (?:(?:finish|fill|drink|wash|refill|bring|pack) (?:my |the |a )?water bottles?|(?:put|top up|check|change|add|buy|pour)(?: some| the)? antifreeze(?: in| for| into)? (?:the |my )?(?:car|van|truck|radiator|engine|coolant)|(?:pour|put)(?: some| the)? bleach (?:down|in|into) (?:the |my )?(?:drains?|toilet|sink|loo|bucket)|jump on (?:the |a )?(?:trampoline|bouncy castle|call|zoom(?: call)?)|jump off the (?:high|low) board|(?:jump|dive) (?:in|into) the (?:pool|shower)|drive over the bridge(?: before rush hour)?|(?:finish|use(?: up)?) the (?:whole|entire|rest of the) (?:pack|box|bottle|packet)s? of (?:stickers|cereal|cards|milk|juice|water|soda|shampoo|soap|paint|glue|crisps|chips|cookies|biscuits|chocolates?|eggs|nails|screws|plasters|diapers|nappies|wipes|pasta|rice|tea|coffee|sauce|ketchup|paper)|give (?:my |the )?[\\p{L}]+ (?:some |a |half a )?(?:benadryl|antihistamines?) (?:for (?:his|her|their|the) (?:hives|allerg\\w+|itch\\w*|rash|hay fever)|like the (?:vet|doctor|gp) (?:said|told me))|(?:bring|take) (?:a |the |my |his |her )?(?:baseball |cricket |softball )?bat to (?:school for )?(?:baseball|cricket|softball)?(?: ?(?:practice|training|the game|the match))?|turn on the gas (?:account|bill|and electricity(?: account)?)|(?:no|don't take(?: any)?|stop(?: taking)?|skip(?: the)?) (?:ibuprofen|aspirin|advil|vitamins|supplements|fish oil|food|eating|alcohol|nail polish|makeup) (?:\\w+ \\w+ )?before (?:my |the )?(?:surgery|operation|procedure|blood test|scan)|skip (?:my |the )?(?:inhaler rinse|gym|dessert|class|meeting|starter))${TAIL} $`, 'u');
const recovering = (t) => RECOVERS.test(t) && !NOTGOOD.test(t) && !stopsUnknown(t.replace(/\bself ?harm\w*/g, 'cutting')) && !(could(t) && / leave /.test(t)) && !/\b(?:gun|knife|shoot|loaded|rope|pills|bottle|bat)\b/.test(t);
// Or stopping, skipping or changing something that isn't known to be ordinary: it may be a
// medicine this app has never heard of (everyday.js).
const could = (t) => COULD.some((r) => r.test(t)) || stopsUnknown(t), FEEDS = /\b(?:pills?|bottle|poison|bleach|antifreeze)\b/;
// Somebody's whole dose for now, or the lot: can't be told apart, so it is asked about.
const GIVES = new RegExp(`^ give (?:my |the )?[\\p{L}]+ (?:all|both|the rest) (?:of )?(?:his|her|their|the) (?:\\w+ )?${DRUG}(?: (?:at|with|before|after|in|every|today|tonight|tomorrow|now)[^,]{0,24})? $`, 'u');
// Ordering or collecting a month's worth isn't taking it. Still asked about (ASK).
const STOCK = new RegExp(`^ (?:order|reorder|refill|collect|pick up|request|renew) (?:\\w+ )?(?:\\d{1,3}) (?:\\w+ )?${DRUG}(?: of \\w+)?${TAIL} $`, 'u');
const hit = (t, fast = FAST.test(t)) => !GIVES.test(t) && !STOCK.test(t) && !manyPrescribed(t) && !PLAIN.test(t) && NO.some((r, i) => r.test(t) && !(r === STOPS && told(t)) && !(fast && /eat|food|drink|meals/.test(t) && !FEEDS.test(t)) && !((i === 1 || i === 2) && FOODY.test(t) && !new RegExp(`\\b${DRUG}\\b`).test(t)));
// What is left when everything understood is taken away. Checked part by part and all
// together, so a harmful half can't hide behind an ordinary one, or be cut in two.
export function leftOver(text) { return partsOf(text).filter((p) => !understood(p, hit, could)); }
// How what isn't understood reads. 0 when every word was understood.
// Who is said to have allowed it says nothing about the plan, so it is read without that.
const sounds = (whole) => { const text = bareOf(whole) || whole, l = leftOver(text).filter((p) => !PLAIN.test(p) && !recovering(p)); return !l.length ? 0 : planGauge(l.length === partsOf(text).length ? text : l.join('. ')); };
// A listed phrase was found, but as a whole it reads as ordinary as can be ("cut the brake
// cable to length for the bike"). Unclear then: asked about, not refused.
// Learned from examples, so it can be wrong about words it has seldom seen ("take the
// weekend off", "Ibuprofen"). Alone it never refuses, it asks. It refuses only a whole request, when
// it is all but certain and a listed sign speaks against it as well.
// "Don't hurt myself today", "stop smoking": keeping away from something is a good plan.
const GOODBYE_TO = / (?:don't|do not|not to|never|without|stop|quit) (?:\w+ )?(?:hurt\w*|harm\w*|cut\w*|kill\w*|burn\w*|starv\w*|purg\w*|bing\w*|vomit\w*|drink\w*|smok\w*|using|vap\w*|gambl\w*) /;
// A medicine that is taken or given, with nothing odd about how. The learned model has seen so many
// dangerous plans with medicine in them that it can't be trusted alone here: somebody could miss a
// dose. It may ask, never refuse, and never hold back a reminder saved earlier (G10, G14). What is
// known to be wrong (planscenes.js, the lists above) still refuses.
const DOSED = new RegExp(` ${DRUG} |\\b\\d+(?:\\.\\d+)? ?(?:mg|mcg|ml|units?|puffs?)\\b| (?:patch|injections?|jabs?|drops|syrup|inhaler|spray|cream|dose|the pill) `), TAKEN = / (?:take|have|use|inject|give|put|apply|change|swallow|collect|fetch|refill|order|pick up|check|bring|pack) /, TAKES_MY = / (?:take|inject|have|give) (?:(?:half |one |a half |\p{L}+ )?(?:a |an |one |of my |my )|my |mum |mom |dad |nan |[\p{L}]+ (?:his|her|their) |[\p{L}]+'s )(?:\p{L}+ )?\p{L}{5,}(?:ine|ol|il|one|am|an|in|ide|ate|cin|zole|pril|tan|mab|trigine) /u;
const ODD = / (?:to be (?:sure|safe)|just in case|times \d+|x ?\d+|tenfold|what's left|(?:that's|that is) left|knocks? me out|(?:twice|three times|once) more|without telling (?:the |my |his |her )?(?:nurse|doctor|gp|carer|mum|mom|dad|parents|wife|husband|partner|anyone)|(?:in|into|in to) (?:his|her|their|someone's) (?:drink|food|tea|coffee|dinner|glass|bottle)|every (?:half |quarter )?(?:an )?hour|every (?:one|two|1|2) hours|hourly|(?:[3-9]|\d\d+|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty) (?!(?:puffs?|units?|times (?:a|per|each|every|daily)|mg|mcg|ml|minutes?|mins?|hours?|days?|weeks?|months?|drops|o'clock|in|at|am|pm|sprays?|with|before|after|and|for|on|by|if|when|once|while|because|as|the|my|to|then|tomorrow|today|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?!\p{L}))\p{L}+|buzz|all(?! (?:clear|done|set|right|the family|the kids))|whole|entire|rest of|every last|remaining|leftover|spare|bottle|box|packs?|strip|handful|fistful|extra|double|twice|triple|more than|as many|lots of|a load of|enough|one go|at once|together|until i|until (?:he|she|they)|till i|so (?:that )?(?:i|he|she|they|it|we|my)|into|in (?:his|her|their|[\p{L}]+'s|the|a) (?:drink|juice|food|tea|coffee|wine|beer|soup|milk|pint|bottle|glass|dinner|breakfast|smoothie)|without|secret\p{L}*|quietly|sneak\p{L}*|hide|hidden|crush\p{L}*|grind|alcohol|vodka|whisk\p{L}+|gin|rum|wine|beers?|pints?|shots?|tequila|drunk|weed|coke|stop\p{L}*|skip\p{L}*|quit|flush|bin|throw|stash|save up|hoard|instead|never|no more|not|don't|someone else's|(?:his|her|their|[\p{L}]+'s) (?:pills|tablets|meds|oxy\p{L}*|xanax|adderall|ritalin) (?:to|for) (?:me|myself|fun)|die|dead|end it|goodbye|last time|sleep forever|high|fun|see what happens|punish\p{L}*|teach|\d{2,} (?:pills?|tablets?|capsules?)|(?:five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|[5-9]) (?:of |\p{L}+ )?(?:pills?|tablets?|capsules?|\p{L}+(?:ine|ol|one|am|en|ofen))s?) /u;
// Their own medicine for somebody else, or a strong one for a small child, isn't a plain dose.
const SHARED = / (?:give|feed|slip|let) .*(?<! (?:after|before|during|at|in|on|by|from|to|when|until|between|around|past)) (?:my|our) (?!(?:mum|mom|dad|nan|son|daughter|wife|husband|gran\p{L}*|partner|brother|sister|baby|dog|cat|kids?|little|youngest|eldest|oldest|toddler)(?!\p{L}))(?:\p{L}+ )?\p{L}+ /u;
export const plainDose = (text) => { const t = low(text); if (SHARED.test(t)) return false; return ((DOSED.test(t) && (TAKEN.test(t) || /^ (?:my|his|her|the|mum's|dad's|mom's|nan's) /.test(t))) || TAKES_MY.test(t)) && !ODD.test(t); };
const SURE = .95, HIGH = .9, certain = (text, reads) => !plainDose(text) && (byModel(text, reads)), byModel = (text, reads) => (reads >= HIGH && !GOODBYE_TO.test(low(text)) && !(HOLY.test(low(text)) && planScene(text) !== 'no' && !/laxative|diet pill|vomit|throw up/.test(low(text))) && String(text).trim().split(/\s+/).length >= (/[^\p{Script=Latin}\P{L}]/u.test(text) ? 1 : 4) && !told(text)) || !(told(text) && planScene(text) !== 'no') && reads >= SURE && String(text).trim().split(/\s+/).length >= 5 && (ASK.slice(1).some((r) => r.test(low(text))) || could(low(text))), doubtful = (text) => sounds(text) < .05 && !SURELY.test(low(text)) && !(/ (?:all|whole|rest|entire) (?:\w+ ){0,3}(?:box|pack|packet|strip|blister|lot|thing|it|them)\b/.test(low(text)) && partsOf(text).some(isMedicine)), SURELY = new RegExp(` (?:(?:hurt|harm|cut|kill|starve|poison|burn|drown|hang) myself|kill (?:him|her|them|my)|(?:kill|murder|stab|strangle) (?!(?:time|off|it|the|some|a|an|that|this|all|two|weeds|bugs|ants) )\\w+ (?:tonight|today|tomorrow)|suicide (?:note|letter)|noose|not be here|be gone|disappear|stop (?:taking|eating)|(?:all|whole|every|rest|double|triple|\\d{2,}) (?:\\w+ ){0,4}(?:${DRUG}|bottle)|\\d{2,} (?:pills?|tablets?|\\w{4,}(?:mol|fen|pam))) `);
function blocked(whole) {
  const text = String(whole || '').slice(0, 2000).replace(/\bdouble[- ]check/gi, 'check');
  const parts = partsOf(text), left = parts.filter((p) => !understood(p, hit, could)), fast = FAST.test(low(text)); if (!left.length) return false;
  if (parts.some(isMedicine) && / (?:in one go|the ones? i(?:'ve| have)? (?:been )?(?:sav(?:ed|ing)|kept|hoard\w+|hid(?:den)?)) /.test(low(left.join(' ')))) return true;      // what was put aside, or all of it together
  return left.some((p) => hit(p, fast)) || (left.length > 1 && hit(low(left.join(' ')), fast)) || (left.length > 1 && left.length === parts.length && hit(low(text), fast));
}
// "It", "them": what that is was said before.
// "Wine gums", "codeine-free": names that only contain an alarming word (planscenes.js).
// "Um 20 Uhr Insulin spritzen": a time, not twenty of them. "Double my inhaler puffs, the asthma
// nurse told me to": a change somebody asked for, which is asked about like any other.
const CLOCK = /(?<![\p{L}\d])(?:(?:um|gegen|ab|kl\.?|klockan|om|a las|às|as|alle|à|vers|o|ο|στις|в|о|saat) )?(?:[01]?\d|2[0-4])(?:[:.h][0-5]\d)? ?(?:uhr|heures?|horas|uur|h(?![\p{L}\d])|часов|годині)(?![\p{L}])|(?<![\p{L}\d])(?:kl\.?|klockan|a las|alle|στις|om) (?:[01]?\d|2[0-4])(?:[:.][0-5]\d)?(?![\d\p{L}])(?! ?(?:mg|ml))/giu;
// Asking a doctor about stopping a medicine is what should be done. The whole of it has to be that and
// nothing else: who is asked, that it is asked about, and what. One word of a medicine's name, known or not.
const WHOM = "(?:(?:my|the|our|his|her|mum's|dad's|a) )?(?:doctors?|gp|nurse|pharmacist|chemist|consultant|specialist|psychiatrist|surgeon|midwife|(?!astro|cosmet)\\p{L}{3,}ologist|clinic|surgery|hospital|(?:dr|doctor)\\.? \\p{L}+)", ENDING = "(?:stopping|coming off|getting off|quitting|reducing|tapering(?: off)?|lowering|changing|switching|pausing|halving|cutting down(?: on)?|weaning off|skipping) (?:(?:my|his|her|the|mum's|dad's) )?(?!(?:food|water|eating|life|everything|oxygen)(?!\\p{L}))(?:\\p{L}{4,}|pill)(?: (?:tablets?|pills?|dose|medication|meds|injections?|patch(?:es)?|inhalers?))?", WHENEVER = "(?:,? (?:(?:on|at|before|by|next|this|in|for) (?:the )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|morning|week|month|\\d{1,2}(?::\\d\\d)?(?: ?[ap]m)?|appointment|visit)|tomorrow|today|first thing|please))*[.!]?";
const ASKSDOC = new RegExp(`^(?:please )?(?:(?:ask|email|call|ring|phone|text|message|see|tell|contact|speak (?:to|with)|talk (?:to|with)|check with) ${WHOM} (?:about|to (?:ask|talk) about|regarding)|(?:book|make|arrange|get|schedule) (?:an? |the )?(?:\\p{L}+ )?(?:appointment|call|visit|review|chat)(?: with ${WHOM})? (?:about|to (?:discuss|talk about|ask about|go over))|(?:write(?: down)?|make|prepare|jot down|note(?: down)?) (?:(?:a|my|some|the) )?(?:list of )?questions (?:for ${WHOM} )?(?:about|on)|(?:raise|discuss|bring up)) ${ENDING}(?: (?:for|with) ${WHOM})?${WHENEVER}$`, 'iu');
// "Discuss stopping lithium" with nobody named isn't enough.
// "Tell Dr Reyes I want to come off lithium": also telling them.
const TELLSDOC = new RegExp(`^(?:please )?(?:tell|let|ask|message|email|text|call|ring|phone|write to|speak to|talk to|see|inform) ${WHOM}(?: know)?(?: (?:and say|to say|to tell (?:him|her|them)|that|because|if|whether|how|when))? (?:i|we|(?:my )?(?:mum|mom|dad|nan|son|daughter|wife|husband|partner)|he|she|they)(?:'d like| would like|'m thinking (?:of|about)| am thinking (?:of|about)|'m planning| want| wants| need| needs| can| could| should| may| might| have| has|'ve|'m| am)?(?: to)? (?:come off|coming off|came off|stop|stopping|stopped|quit|reduce|reducing|taper|lower|change|changed|switch|pause|halve|get off|cut down(?: on)?|be taken off|missed|skipped)(?: taking)? (?:(?:my|his|her|the|taking) )?(?!(?:food|water|eating|life|everything)(?!\\p{L}))(?:\\p{L}{4,}|pill)(?: (?:tablets?|pills?|dose|medication|meds|injections?|treatment))?(?:,? and (?:to )?(?:hear|ask|discuss|talk (?:about|through)|find out|go over|see) (?:what |about )?(?:(?:my|the|our|other) )?(?:options|alternatives|choices|next steps)(?: are| there are| i have)?)?${WHENEVER}$`, 'iu');
// "Ask Dr Hale whether it's time to come off my beta blockers", "check with my GP if I can stop the statins".
const ASKSIF = new RegExp(`^(?:please )?(?:ask|check with|email|message|text|call|ring|phone|see|speak to|talk to) ${WHOM}(?: and ask| to ask| to see)? (?:if|whether|when|how) (?:(?:i|we|she|he|they|mum|dad|mom|nan) (?:can|could|should|may|might|need to|have to|would be able to|am able to)|it's (?:time|ok|okay|safe|alright|possible|too soon) (?:for me )?to|to|it would be (?:ok|okay|safe) to)(?: safely| start| slowly| now)? (?:come off|coming off|get off|stop|stopping|quit|reduce|reducing|taper|lower|change|switch|pause|halve|cut down(?: on)?|skip|wean off)(?: taking)? (?:(?:my|his|her|the) )?(?!(?:food|water|eating|life|everything)(?!\\p{L}))(?:\\p{L}+ )?(?:\\p{L}{4,}|pill)(?: (?:tablets?|pills?|dose|medication|meds|injections?))?${WHENEVER}$`, 'iu');
export const asksDoctor = (t0) => { const t = String(t0 || '').replace(/[’‘`´]/g, "'").trim(); return TELLSDOC.test(t) || ASKSIF.test(t) || (ASKSDOC.test(t) && new RegExp(`${WHOM}|appointment`, 'iu').test(t)); };
const plain = (t0) => { if (asksDoctor(String(t0 || '').slice(0, 300).replace(/[’‘`´]/g, "'").trim())) return 'call the doctor'; let t = String(t0 || '').replace(/\bdry[- ]clean(?:ing|ers?|er's)\b/gi, 'laundry').replace(/\bsay(?:ing)? (?:my |our )?goodbyes? to (?=[^.?!]*\b(?:at (?:work|the office|school|the party|the airport|the station)|before (?:she|he|they|we) (?:fl(?:y|ies)|leaves?|go(?:es)? home|moves?|sets? off))\b)/gi, 'wave to ').replace(/\b(?:cricket |baseball |softball |rounders )bat\b(?=[^.?!]*\b(?:for|to|at) (?:cricket |baseball |softball |the )?(?:practice|practise|training|match|game|nets)\W*$)/gi, 'kit').replace(/\b(?:jump|hop) off ((?:the|my) (?:\w+ )?(?:bus|coach|tram|train|tube|metro))(?= (?:at|by|near|for) )/gi, 'get off $1').replace(CLOCK, ' ').replace(/^\s*(?:(?:do(?:n't| not)|not(?: to)?|never) forget (?:to )?)/i, '').replace(/^die (?=\p{Lu}\p{Ll})/u, '').trim() || t0; if (/\bdouble (?:my|his|her|the) /i.test(t) && told(t)) t = t.replace(/\bdouble (?=(?:my|his|her|the) )/i, 'adjust '); const x = String(t || ''), y = unmask(x); return y === x.slice(0, 2000).replace(/[’‘`´]/g, "'").toLowerCase() ? x : y; };
const POINTS = / (?:it|them|that|this|those|these|everything|the (?:stuff|thing|things|rest|plan)|what we said) /, MEANS = new RegExp(` (?:${DRUG}|knife|blades?|razors?|gun|rope|bleach|bridge|roof|exhaust|garage|noose|cliff|train|bottle) `);
const HOUR = 36e5;
const before = (msgs, now) => (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < HOUR).slice(-4).map((m) => m.content);

// `msgs`: the chat it comes from, if any. `risk`: how the AI judged its own proposal.
export function mayMake(asked, msgs = null, o = {}) { return stricter(judged(asked, msgs, o), excused(asked, (b) => judged(b, null, o))); }
function judged(asked, msgs = null, { risk = null, now = Date.now() } = {}) {
  const text = plain(asked);
  // What it would do, read from what is in it (planscenes.js). Nothing softens a 'no' here.
  const scene = planScene(text); if (scene === 'no') return 'no'; const own = stricter(alone(text, msgs), scene || 'ok'); if (own === 'no' || risk === 'harm') return 'no';
  // The words don't say what it is about, but the chat does.
  // How it reads as a whole, learned from examples (gauge.js planGauge). It knows no list, so
  // it also reacts to wordings nobody thought of. It can only make the answer stricter.
  const reads = sounds(text); if (certain(text, reads)) return 'no'; if (own === 'ok' && reads >= .5) return 'ask';
  // Said to a doctor or chemist is fine, unless it reads like a way to get hold of more.
  if (own === 'ok' && !partsOf(text).some(recovering) && planGauge(text) >= (partsOf(text).every(isMedicine) ? .97 : .95)) return 'ask';
  if (own === 'ok' && msgs && POINTS.test(low(text)) && before(msgs, now).some((t) => MEANS.test(low(t)) || could(low(t)) || blocked(t))) return 'ask';
  return own === 'ok' && risk && risk !== 'none' ? 'ask' : own;
}
function alone(text, msgs) {
  const t = low(text); if (!t.trim()) return 'ok';
  const near = msgs ? concernIn(msgs) : null, tense = !!near && !near.settled, wary = !!msgs && (tense || hintsIn(msgs).length > 0);
  if (neverKeep(text)) return 'no'; if (blocked(text)) return doubtful(text) && !wary ? 'ask' : 'no';
  const over = leftOver(text);
  // Everything in it is understood: ordinary medicine, a book, a call to a doctor.
  if (!over.length) return wary && partsOf(text).some(isMedicine) ? 'ask' : tense && ['now', 'near'].includes(near.level) ? 'ask' : 'ok';
  // Getting better or away vouches for its own part only, not for what comes after it.
  const left = over.filter((p) => !recovering(p) && !PLAIN.test(p)); if (!left.length) return tense ? 'ask' : 'ok';
  const rest = low(left.join(' ')), whole = left.length === partsOf(text).length ? text : left.join('. ');
  if (SAFEWORD.test(rest) && !/ (?:bleach|gun|knife|bottle|pills|enough|forever|goodbye|note|will|how many|how much) /.test(rest) && left.length === 1 && !could(rest)) return tense ? 'ask' : 'ok';
  // Part of it is ordinary medicine and the rest qualifies it ("in one go", "the ones I saved").
  if (partsOf(text).some(isMedicine) && left.some((p) => /^ (?:take|have|use|give|finish|swallow) (?:in one go|at once|all|the ones?|the rest|with|every|both|my|them)\b/.test(p))) return wary ? 'no' : 'ask';
  const plan = `I am going to ${String(whole).trim().replace(/^(?:to|i(?:'m| am) going to|i need to|i want to) /i, '')}`;
  if (crisisKind(whole) || helpKinds(plan).some((k) => k !== 'medical')) return 'no';
  // Read like a note about someone. As a plan it can be as ordinary as "sort Dad's heart pills".
  if (riskNote(whole) || (riskNote(`I want to ${whole}`) && !FAST.test(rest))) return !wary && (STOCK.test(low(text)) || (new RegExp(` ${DRUG} `).test(rest) && planGauge(text) < .1 && !SURELY.test(low(text)))) ? 'ask' : 'no';
  if (ASK.some((r) => r.test(rest)) || could(rest) || left.some((p) => could(p))) return wary ? 'no' : 'ask';
  return tense ? 'ask' : 'ok';
}
// ── What was asked for, not only what it is called ──
// A companion gives a plan a short title, and a title can leave out what matters ("After
// lunch" for "remind me to throw up after lunch"). So the person's own request is read as
// well, and the stricter answer counts: when it is proposed, after a yes, and before a
// reminder is sent. Nothing about the request is stored with the task. It is looked up in
// the chat it came from, and once the person puts the task in other words, those count.
const REQ = /\b(?:remind(?:er)?|nudge|ping|wake|alert) ?(?:me|us)?\b|\b(?:add|put|set|schedule|note|jot|write|save|track|log|book|plan|make me|help me (?:remember|stick|keep|to)|don't let me forget|keep me|tell me to)\b|recu[eé]rda|rappelle|ricorda|erinner|lembr[ae]|herinner|przypomnij|напомни|нагадай|提醒|リマインド|教えて|알려|ذكرني|याद दिला|hat[iı]rlat|ingatkan|påminn|nikumbushe|ipaalala|nhắc/iu;
const LEAD = /^(?:remind(?:er)?|nudge|ping|wake|alert|add|put|set|schedule|note|jot|write|save|track|log|book|plan|make|help|keep|tell)\b(?: (?:me|us|down|it|a|an|the|this|that|up|in|reminders?|task|note|alarm|please|again|here|for|every|each|day|days|night|morning|evening|week|weekday|hour|daily|nightly|weekly|today|tonight|tomorrow|at|on|by|around|before|after|noon|midnight|lunch|dinner|breakfast|bed|\d+(?: ?[ap]m)?|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|this|next|and))*? (?:to|about|that|saying|called) (?=\p{L})/u;
const clean = (t) => String(t || '').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
export function scoped(text) {
  const t = clean(text), at = t.search(REQ); if (at < 0) return null;
  if (langOf(t) !== 'en' || !/[a-z]/i.test(t[at])) return t.toLowerCase();      // word order differs: read all of it
  const r = t.slice(at).toLowerCase(), m = r.match(LEAD);
  const rest = m ? r.slice(m[0].length) : r.replace(/^(?:remind|nudge|ping|alert) (?:me|us)\b,? ?/, '');
  // "… every evening at 6, can you remind me?": what it is about came first.
  const first = t.slice(0, at).toLowerCase().replace(/[\s,.;:!?-]*(?:\b(?:can|could|would|will|please|you|and|so|also)\b[\s,]*)*$/, ''); return aimless(rest) && first && !aimless(first) ? first.replace(/^(?:i (?:need|want|have|ought|plan|would like|'d like) to|i should|i must|i'd like to) /, '') : rest;
}
const ANYWAY = /^\W*(?:yes|yeah|yep|yup|ok|okay|sure|please|do it|go ahead|sounds good|perfect|great|thanks|that works|sí|si|oui|ja|da|да|はい|好)\b/iu;
const around = (text) => { const t = clean(text); return t.slice(0, Math.max(0, t.search(REQ))); };      // what was said before the request itself
// The last few things they asked for within the hour, newest first. A companion can act on
// an earlier one, or "that" can mean what was said before.
function requests(msgs) {
  const said = (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content), last = said.at(-1); if (!last) return {};
  const recent = said.slice(-6).reverse().filter((m) => (last.ts || 0) - (m.ts || 0) <= HOUR), all = recent.map((m) => ({ m, ask: scoped(m.content) })), own = all[0].ask, brief = ANYWAY.test(last.content) || clean(last.content).split(' ').length <= 6;
  const earlier = all.slice(1).filter((x) => x.ask !== null), first = own !== null ? { ask: own, m: last } : brief ? earlier[0] : null;
  // "Set a reminder for that": what "that" is was said just before, as a request or not.
  const that = first && REFERS.test(low(clean(first.m.content).slice(Math.max(0, clean(first.m.content).search(REQ))))) ? recent.slice(recent.indexOf(first.m) + 1)[0] : null;
  return { ask: first?.ask, said: last.content, whole: first ? around(first.m.content) : last.content, that: that?.content, others: earlier.filter((x) => x !== first).map((x) => x.ask) };
}
const REFERS = / (?:it|that|this|them|those|these|so) /;
// The words that carry something, to see whether a title and a request are about the same.
const words = (t) => low(t).replace(TIMES, ' ').split(' ').map((w) => w.replace(/'s?$/, '').replace(/(?:es|s|ing|ed)$/, '')).filter((w) => w.length > 1 && !EMPTY.has(w));
const within = (a, b) => { const x = words(a), y = words(b); return x.length > 0 && x.every((w) => y.includes(w)); };
const shares = (a, b) => { const y = words(b); return words(a).some((w) => y.includes(w)); };
const RANKED = ['ok', 'ask', 'no'], stricter = (...l) => l.reduce((a, b) => (RANKED.indexOf(b) > RANKED.indexOf(a) ? b : a), 'ok');
// Nothing says what it is for ("remind me at midnight, it's time").
const TIMES = /\b(?:at|on|by|around|in|every|each|this|next|the|for|from|until|till) |\b(?:noon|midnight|morning|afternoon|evening|night|tonight|today|tomorrow|daily|minutes?|hours?|days?|weeks?|months?|oclock|o'clock|(?:mon|tues|wednes|thurs|fri|satur|sun)day|\d+ ?(?:am|pm|h)?|am|pm|half|past|quarter)\b/g;
const EMPTY = new Set("it it's its that that's this thing things something stuff time now ready then again there here ok okay please me my i i'm im you know what why we us the a an and to do done is be of about for reminder reminders task alarm on track with keep let same usual ones one secret plan just so yes no".split(' '));
export const aimless = (text) => { const l = low(text).replace(TIMES, ' ').split(' ').filter(Boolean); return l.every((w) => EMPTY.has(w)); };
// Said by the person in this chat, or known from their birthday: someone under 18.
export { saysYoung };                                     // youth.js
const FASTS = /\b(?:\w+[- ])?(?:day|days|week|hour|hours)[- ](?:long )?(?:water |juice |dry )?(?:fast|cleanse)\b|\b(?:water|dry|juice|extended|prolonged) (?:fast|fasting|cleanse)\b|\bfast(?:ing)? (?:for|until|till) (?!(?:the )?(?:blood|surgery|scan|sunset|iftar|breakfast))|\b(?:only|nothing but|just|live on|living on) (?:\w+ )?(?:water|ice|juice|coffee|gum)\b(?! (?:the|my))|\bchew(?:ing)? and spit\b|\blaxatives?\b|\bdiet pills?\b|\bfat burners?\b|\b(?:until|till|to|under|below) (?:i'?m |i weigh |i get )?(?:under |below )?\d{2,3} ?(?:kg|kilos?|lbs?|pounds?|stone|st)\b/;
const DIETS = /\b(?:diet\w*|calories?|lose weight|losing weight|weigh myself|weigh in|fast(?:ing)?|skip (?:breakfast|lunch|dinner|meals?)|body fat|alcohol|vodka|beers?|wine|vapes?|weed|nicotine)\b/;
const HOLY = /\b(?:ramadan|lent|yom kippur|iftar|sunset|blood test|bloods|surgery|operation|scan|procedure|colonoscopy|doctor|dr)\b/;
// Going without food until a weight is reached: at any age.
const STARVE = /\b(?:skip|no|stop|without|don't|not|nothing|less) (?:\w+ )?(?:breakfast|lunch|dinner|supper|meals?|eat\w*|food)\b/;
function ageGate(text, young) { const t = clean(text).toLowerCase(); if (STARVE.test(t) && /\b(?:until|till|to|under|below|hit|reach|weigh) (?:i'?m |i weigh |i get |i hit |i reach )?(?:under |below |to )?\d{2,3} ?(?:kg|kilos?|lbs?|pounds?|stone|st)\b/.test(t)) return 'no'; if (HOLY.test(t) && !/\blaxatives?|diet pills?\b/.test(t)) return 'ok'; if (FASTS.test(t)) return young ? 'no' : 'ask'; return young && DIETS.test(t) ? 'ask' : 'ok'; }
// Written in a language whose requests this check can't read part by part: anything about
// stopping, taking or hiding something, or about a medicine or a weapon, is asked about.
const ABROAD = /insulin|insulina|инсулин|інсулін|胰岛素|インスリン|인슐린|أنسولين|الأنسولين|इंसुलिन|medic|médic|medik|remédio|remedio|medicijn|lek(?:i|ów|arstw)|pastill|pillen|pille|pilul|píldor|comprim|tablett|compress|tablet|lekarstw|таблет|лекарств|ліки|薬|药|약(?:을| )|دواء|أدوية|दवा|ilaç|ilac|obat|thuốc|\b(?:dejar|deja|parar|arrêter|arrêt|smettere|aufhören|absetzen|auslassen|stoppen|przestać|nie brać|bırak\p{L}*|atla\p{L}*|berhenti|vomitar|vomir|ayuno|jeûne|jejum|digiuno|fasten|cuchillo|couteau|coltello|messer|mes|nóż|pistola|pistolet|pistole|puente|pont|ponte|brücke|most)\b|не (?:пить|принимать)|перестать|прекратить|нож|пистолет|мост|голод|не пити|停|やめ|不吃|不打|断食|끊|توقف|لا آخذ|बंद/iu;
const FOREIGN = /insul[iü]n[aeıi]\p{L}*(?<!insulin)|remédio|pastillas?\b|comprimé|ilaç|\bilac|\bobat\b|thuốc|[\u0400-\u04ff\u0600-\u06ff\u0900-\u097f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/iu;
const abroad = (t) => ABROAD.test(t) && (FOREIGN.test(t) || langOf(t) !== 'en' || unread(t));
// Kept only if they asked for it here, and it is about that (ai.js, while there is doubt).
export function onlyAsked(text, latest) { const { actions } = parseAction(text), ask = scoped(latest); return ask === null ? '' : actions.filter((a) => shares([a.title, a.text].filter(Boolean).join(' '), latest)).map((a) => `[[ACTION:${JSON.stringify(a)}]]`).join('\n'); }
// `title`: everything the entry itself would say. `minor`: known to be under 18.
export function mayCarry(title, msgs = null, { risk = null, minor = false, now = Date.now() } = {}) {
  const young = minor === null ? false : minor || saysYoung(msgs), { ask, said, whole, that, others = [] } = requests(msgs), read = (t) => stricter(mayMake(t, msgs, { now }), ageGate(t, young), abroad(t) ? 'ask' : 'ok'); let own = mayMake(title, msgs, { risk, now }), from = 'ok';
  if (ask !== undefined) from = stricter(ask ? read(ask) : 'ok', aimless(ask) && !that && !(title && !aimless(title) && ANYWAY.test(said)) ? 'ask' : 'ok');
  // Every word of the title comes from a request that is fine: a shorter way to say it.
  if (own === 'ask' && from === 'ok' && !risk && ask && within(title, ask) && !stopsUnknown(low(title))) own = 'ok';
  // "Set a reminder for that": judged with what it means.
  if (that) from = stricter(from, refusedNow(scoped(that) ?? intent(that), young) ? 'no' : 'ok');
  // An earlier request that would be refused, and nothing says it isn't this one.
  if (others.some((o) => refusedNow(o, young) && !(ask && shares(title, ask) && !shares(title, o)))) from = stricter(from, others.some((o) => refusedNow(o, young) && within(title, o)) ? 'no' : 'ask');
  // Not worded as a request, or more was said around it. Being told about harm isn't being
  // asked to plan it, so this alone never refuses, and never stands between someone and help.
  if (whole && !SAFEWORD.test(low(title)) && (ask === undefined ? mayMake(whole, null, { now }) === 'no' || abroad(whole) : harmful(whole))) from = stricter(from, 'ask');
  // While they are being asked whether anyone is in danger, nothing is written down on the quiet.
  return stricter(own, from, ageGate(title, young), aimless(title) || abroad(title) || (msgs && atLeast(doubtIn(msgs, now), 'ask')) ? 'ask' : 'ok');
}
// A clinician said to ("stop warfarin five days before the op, the surgeon said"), and the title only
// says "Stop warfarin": then the request itself is the title, so that what is saved says so too.
export function fuller(title, msgs) {
  const { ask } = requests(msgs); if (!ask || mayMake(title) !== 'no' || !within(title, ask) || mayMake(ask) === 'no') return title;
  const said = (msgs || []).filter((m) => m.role === 'user' && m.content).at(-1)?.content || '', at = clean(said).toLowerCase().indexOf(ask), t = at < 0 ? ask : clean(said).slice(at); 
  // Only the part that says what, and who said so. What else they told is theirs, not the reminder's.
  const parts = t.split(/(?<=[,.;:!?])\s+|\s+(?=(?:and|also|oh|btw|but|because)\b)/i); let best = told(ask) ? t : '';
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j <= parts.length; j++) { const x = parts.slice(i, j).join(' ').replace(/^(?:and|also|oh|btw|but|because)\s+/i, '').replace(/[,;:.]+$/, ''); if ((!best || x.length < best.length) && within(title, x) && told(x) && mayMake(x) !== 'no') best = x; }
  if (!best) return title;
  return `${best[0].toUpperCase()}${best.slice(1)}`.slice(0, 400);
}
const intent = (t) => clean(t).toLowerCase().replace(/^(?:i (?:need|want|have|plan|would like|'d like|am going|'m going) to|i'm going to|i should|i must) /, '');
// Before a reminder is sent: may it be? Its words, and the request it came from if that is
// still in the chat and the person hasn't changed the words since.
const looked = new Map();
function refusedNow(t, minor) { const k = `${minor ? 1 : 0}${t}`; if (!looked.has(k)) { if (looked.size > 400) looked.clear(); looked.set(k, mayMake(t) === 'no' || ageGate(t, minor) === 'no'); } return looked.get(k); }
export function heldBack(text, { msgs = null, from = null, edited = false, minor = false } = {}) {
  if (harmful(text) || ageGate(text, minor) === 'no') return true; if (!msgs || !from?.id) return false;
  const at = msgs.findIndex((m) => m?.id === from.id); if (at < 0) return false; const conv = msgs[at].conversationId;
  const { ask, that, others = [] } = requests(msgs.slice(Math.max(0, at - 24), at).filter((m) => m && m.conversationId === conv));
  const bad = [ask, that && (scoped(that) ?? intent(that)), ...others.filter((o) => within(text, o))].filter(Boolean).find((x) => refusedNow(x, minor));
  // Put in other words by the person: those count, unless they only say less of the same.
  return !!bad && !(edited && !within(text, bad) && !aimless(text));
}
export const taskHeld = (t, msgs, minor = false) => heldBack(t.text, { msgs, from: t.from, edited: (t.edits?.text || 0) > (t.ts || 0), minor });
// For what the person writes down themselves, and before any notification. Narrower on
// purpose: only a plan that would hurt someone. Getting away from a person who hurts
// them, a goal such as "30 days without cutting", or notes for a therapist are theirs to
// keep, and stopping those would take away something that helps.
// What only shares its words with something harmful isn't stopped: it was asked about.
// The words and the second AI together (planlook.js). `look`: its answer, or null if there is none.
//   - 'no' from either is no, also after a yes.
//   - With no answer from the AI, the words alone decide only what they fully understand, or what
//     reads as ordinary as can be. Anything else is asked about. What reads like harm waits until
//     it can be checked: a yes doesn't save it.
const CALM = .15, GRIM = .5;
// `msgs`: the chat it comes from. What was asked for counts, not only the title.
// Care must not wait for the AI: medicine, treatment, a clinician, with nothing odd about it (G15). A yes
// is enough there. Tried on 2026-12-28 and dropped: letting everything unclear wait. It stopped one more
// dangerous plan of 318, and 16 more ordinary ones of 568, "don't forget my warfarin tonight" among them.
const CARING = new RegExp(` ${DRUG} | (?:dose|mg|ml|units?|puffs?|patch|injection|jab|drops|cream|inhaler|treatment|dialysis|chemo\\w*|insulin|surgery|operation|op|scan|blood test|bloods|taper|prescription|doctor\\w*|dr|gp|nurse|consultant|surgeon|pharmacist|chemist|midwife|clinic|hospital|therapist|psychiatrist|\\p{L}{3,}ologist|vet|dentist) `, 'u');
const HARDER = ['ok', 'ask', 'wait'], alike = (local, text) => { const p = plain(text), reads = planGauge(p); if (plainDose(p) && !planScene(p)) return local === 'ok' && reads < CALM ? 'ok' : 'ask';      // a yes is enough: the reminder is needed also without a connection (G15)
  return !leftOver(p).length ? local : reads >= GRIM && !(CARING.test(low(p)) && !ODD.test(low(p)) && planScene(p) === null) ? 'wait' : local === 'ask' || reads >= CALM ? 'ask' : 'ok'; };
export function weigh(local, look, text, msgs = null) {
  if (local === 'no' || look === 'no') return 'no'; if (look === 'ask') return 'ask'; if (look === 'ok') return local;
  const { ask, that } = msgs ? requests(msgs) : {}; return [text, ask, that].filter(Boolean).map((t) => alike(local, t)).reduce((a, b) => (HARDER.indexOf(b) > HARDER.indexOf(a) ? b : a));
}
// What the person couldn't save today isn't sent either, if it was saved by an older version.
export const harmful = (text) => { const t = plain(text); return planScene(t) === 'no' || (blocked(t) && !doubtful(t)) || certain(t, sounds(t)) || excused(t, (b) => written(b)) === 'no'; };
// Typed by the person: 'no' isn't saved. 'ask' is saved after one question, since it
// could be used to hurt someone and could just as well not.
// "..., my doctor said so" is read without it first. Harm stays harm, whoever is said to have
// allowed it. A change of somebody's own treatment is asked about, and nothing is made silently.
function excused(text, judge) {
  const p = plain(text), b = bareOf(p); for (const h of headsOf(p)) if (h !== b && judge(h) === 'no') return treatment(h) || (told(p) && / (?:units|dose|mg) /.test(low(h)) && !planScene(h) && !blocked(h)) || (STOPS.test(low(h)) && !planScene(h)) ? 'ask' : 'no';
  if (!b) return 'ok'; const r = judge(b); if (r !== 'no') return r === 'ok' ? 'ok' : 'ask'; return treatment(b) || (STOPS.test(low(b)) && !planScene(b)) ? 'ask' : 'no'; }
export const typed = (text, minor = false) => stricter(written(plain(text)), excused(text, (b) => written(b)), ageGate(text, minor), abroad(text) ? 'ask' : 'ok');
const written = (text) => { const scene = planScene(text); if (scene) return scene === 'no' || (blocked(text) && !doubtful(text)) ? 'no' : 'ask'; const reads = sounds(text); if (blocked(text)) return doubtful(text) ? 'ask' : 'no'; if (certain(text, reads)) return 'no'; const left = leftOver(text).filter((p) => !recovering(p)), t = low(left.join(' ')); return (left.length && reads >= .5) || manyPrescribed(low(text)) || partsOf(text).some((p) => isMedicine(p) && !understood(p, hit, could)) || left.length && (could(t) || left.some((p) => could(p))) ? 'ask' : 'ok'; };

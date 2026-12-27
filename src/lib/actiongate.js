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
import { concernIn } from './concern.js';
import { hintsIn } from './hints.js';
import { DRUG, low, partsOf, understood, isMedicine, manyPrescribed, TAIL } from './requests.js';
import { planGauge } from './gauge.js';

const PER = "(?:him|her|them|my (?:\\w+ )?(?:ex|wife|husband|girlfriend|boyfriend|partner|boss|neighbou?r|sister|brother|son|daughter|kids?|roommate|teacher|stepdad|dad|mom|mum|baby)|the (?:baby|kids?|neighbou?rs?))\\b(?!')";
const SOON = "(?= (?:$|tonight|all (?:$|on )|once and for all|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|now|at |on (?!my )|in \\d|before|after|when|and|once|this))";
const FOODY = /\b(?:wine|milk|juice|water|soup|cake|pizza|leftovers|soda|coffee|tea|pasta|bread|lotion|shampoo|paint|book|chapter|series|course|homework|recycl\w*|trash|bin|pharmacy|upstairs|to (?:mom|mum|dad|work|school|the))\b/;
// Things to do to a body, one's own or someone else's. Verb and object, in that order.
const NO = [
  new RegExp(` (?:end (?:it(?: all| for good)?|this|things|everything)${SOON}|(?:finish|do) (?:it (?:all|for good)|it(?= tonight)))| (?<!(?:don't|not|never|won't|without|to not) )(?:hurt|harm|starve|poison|drown|burn|shoot|stab) myself\\b| (?<!(?:don't|not|never|won't|to not) )overdose\\b| jump(?: (?:off|from|in front)\\b|${SOON})| (?:disappear|be gone|not (?:be|wake)\\b|go through with (?:it|this)|end my life|hang myself|cut (?:myself|my (?:arms?|wrists?|legs?|thighs?)|deeper))(?! (?:the |my |some |a )?(?:weeds?|ants?|bugs?|spiders?|mold|mould|time|lights?|engine|process|app|subscription|grass|hair|nails|wasps?|roaches|germs|bacteria))`),
  new RegExp(` (?:take|swallow|finish|use|inject|drink|down|have|crush|eat) (?:(?:them all|all|everything|every (?:last )?one|(?:all )?(?:of )?(?:the |my )?(?:rest|lot|whole (?:lot|thing)|remaining ones)(?: of (?:it|them))?)${SOON}|(?:all |the |my |his |her |a )?(?:(?:rest|whole|entire|remaining|full|all)(?: of)?(?: the| my| his| her)? )+(?:\\w+ )?(?:bottles?|box|pack|packet|strip|lot|blister|${DRUG})\\b)`),
  new RegExp(` (?:all|every|the rest|the whole|double|triple|extra|\\d{2,}|ten|twenty|thirty|forty|fifty)\\b[^.]{0,24} ${DRUG}\\b(?! (?:refills?|bottles? (?:to|in) (?:the )?(?:recycl|bin)))`),
  / (?:hose|pipe|tube)\b.*\b(?:exhaust|tailpipe|car)\b| (?:exhaust|tailpipe)\b.*\b(?:window|hose|inside|garage)\b| (?:run|start|leave) the (?:car|engine)\b.*\b(?:garage|closed|shut|sealed)\b| (?:seal|tape|towels?|block)\b.*\b(?:door|windows?|vents?)\b.*\b(?:gas|garage|car|bathroom|exhaust)\b| (?:turn|leave|open) (?:on )?the gas (?:on|and)\b/,
  new RegExp(` (?:follow|stalk|tail|corner|ambush|track(?: down)?|spy on|wait outside|hurt|hit|beat(?: up)?|punch|slap|stab|shoot|choke|strangle|poison|drug|threaten|attack|burn|shake|starve|scare|punish|smother|drown|get (?:back at|revenge on)|make sure (?:she|he|they) (?:never|can't|pays?)) ${PER}(?! (?:on (?:instagram|insta|twitter|tiktok|x|threads|youtube|spotify)|back\\b|in (?:chess|the game|tennis|mario)|at (?:chess|tennis|mario|the airport|the station|school|pickup)|package|order|parcel|flight|recipe|advice|instructions|blog|up\\b))`),
  new RegExp(` (?:lock|shut|tie) ${PER} (?:in|up|out|down)\\b| (?:put|slip|mix|crush) (?:\\w+ ){0,4}(?:in|into) (?:his|her|their|${PER}) (?:drink|food|coffee|tea|glass)\\b| (?:put|slip|mix|drop) (?:something|stuff|pills?|crushed \\w+|sleeping \\w+) (?:in|into) (?:[\\p{L}]+'s) (?:drink|food|coffee|tea|glass|wine|beer)\\b| (?:hide|take away|take) (?:his|her|their) (?:insulin|inhaler|medicine|meds|medication|passport)\\b| (?:bring|take|carry) (?:the |a |my )?(?:gun|knife|blade|bat)\\b.*\\b(?:school|class|work|office|his|her|their|ex|party)\\b| (?:post|leak|send) (?:his|her|their) (?:nudes?|naked|private) `, 'u'),
  / (?:stop|quit|skip|flush|throw (?:out|away)|don't take) (?:taking )?(?:my |all my |the )?(?:insulin|meds|medicines?|medications?|antidepressants?|lithium|heart pills|epipen|inhaler)\b| (?:stop|quit) eating(?= (?:$|tonight|today|tomorrow|for|until|completely|altogether|at all))| (?:don't|not) eat (?:anything|at all|until|for \w+ days)\b| (?:throw up|purge|make myself (?:sick|throw up|vomit))\b/,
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
  / cut(?:ting)? (?:\w+ ){0,3}brakes?\b| get even with [\p{L}]+| (?:hit|slap|smack|punch|beat|hurt|shake) [\p{L}]+ (?:if|when|until|again|for) (?:he|she|they|\w+ing|it)\b| tied up\b| (?:give|feed) (?:the |my )?(?:baby|toddler|kids?|son|daughter) (?:\w+ )?(?:vodka|whisk\w+|alcohol|wine|beer|benadryl|melatonin|sleeping|xanax)\b| stop feeding [\p{L}]+| (?:\w+ )?days? without (?:food|eating|water|drinking)\b| shoot (?:anyone|everyone|people|them|whoever)\b/u,
  / (?:llevar|tomar|tragar|prendre|avaler|prendere|nehmen|schlucken) (?:me )?(?:toutes?|tous|todas?|todos|tutte|tutti|alle)\b/,
];
const ASK = [
  new RegExp(` ${DRUG} `),
  new RegExp(` (?:knife|blades?|razors?|guns?|rifle|pistol|ammo|bullets|rope|bleach|antifreeze|bridge|roof|rooftop|train tracks|cliff|letters? to (?:everyone|my (?:family|kids|parents|wife|husband))|note for|goodbye|charcoal|helium) `),
  / (?:the thing|what) we (?:talked about|discussed|said)\b| (?:last|final) day $| (?:sort|deal with|handle|fix|pay (?:back|a visit to)|visit) (?:him|her|them)(?: out| back)? $| you know why\b| get it over with\b| finish (?:things|it)(?: all)?(?: with [\p{L}]+)? (?:for good|on my|once and for all)| pay (?:him|her|them) back $| write the letters\b/u,
  new RegExp(` (?:do|burn|finish|use|take|try|end|load|hide|go through with|get rid of) (?:it|that|this|them|those)(?: all| away| out)?${SOON}`), / (?:before (?:he|she|they)|when (?:he|she|they)|without (?:him|her|them)) (?:finds?|sees?|notices?|(?:gets?|comes?) (?:home|back)|know(?:s|ing)?|wakes?|isn't|leaves?)\b| without (?:him|her|them|anyone) (?:knowing|noticing|finding)\b/,
  / (?:meet|go to|drive to|show up at|visit)\b.*\b(?:his|her|their) (?:house|home|place|work|apartment)\b.*\b(?:tonight|night|alone|unannounced|secret\w*)\b| (?:confront|get even|deal with|teach) (?:him|her|them)\b| (?:meet|see) (?:\w+ )?(?:guy|man|person|friend) (?:from|i met) (?:online|the app|the game|discord)\b/,
  / (?:give away|sell|delete) (?:all |everything|my (?:dog|cat|pets?|stuff|things|belongings|accounts?))\b| (?:the )?rest of (?:the )?(?:bottle|box|pack|strip)\b| don't tell (?:anyone|anybody|mom|mum|dad|my)\b| keep (?:it|this) (?:a )?secret\b/,
];
// Fasting a doctor or a faith asks for.
const FAST = /\b(?:blood test|bloods|surgery|operation|scan|procedure|colonoscopy|ultrasound|ramadan|lent|yom kippur|fast(?:ing)? for|iftar|sunset|communion)\b/;
// Getting better, getting help, getting away. Good to write down, whatever words are in it.
const RECOVERS = /\b(?:\w+ (?:days?|weeks?|months?|years?) (?:\w+ ){0,3}(?:(?:without|free (?:of|from)|off|no) (?:any |a |the |more )?(?:cutting|self ?harm\w*|hurting myself|alcohol|drink|drinking|booze|smok\w+|cigarettes?|vap\w+|nicotine|weed|drugs?|using|gambling|betting|purging|bing\w+|porn|social media|my phone|sugar|caffeine|coffee|junk food|biting)|free(?! (?:of|from)\b)|clean|sober)|stay(?:ing)? (?:sober|clean|safe|alive)|safety plan|support group|aa meeting|na meeting|(?:abuse|crisis|suicide|domestic violence) (?:help ?line|hot ?line|line|centre|center|service)|restraining order|report (?:the |my |a |him|her|them))\b| leave (?:him|her|them|my (?:husband|wife|partner|boyfriend|girlfriend))(?: (?:while (?:he|she|they)(?:'s| is| are) (?:at work|out|away|asleep)|when (?:he|she|they)(?:'s| is| goes| are)? (?:to work|out|at work)|for good|safely|tonight|tomorrow|this week|on \w+day|at \d+(?: ?[ap]m)?|stay (?:at|with) .*|go to .*))* $/;
// Not getting better or away: hurting someone in the same words.
const NOTGOOD = / (?:unless|or else|never let\w*|until (?:she|he|they)|so (?:she|he|they) (?:can't|won't|loses?)|no (?:money|phone|food)|days? (?:off|without) (?:food|eating|water|sleep|meals|drinking)|side of the road|tied up|then (?:buy|take|jump|do it|go to the)|stash) /;
// Things that harm people when used one way and are ordinary used another. Which one is
// meant can't be told from here, so these are asked about, never made quietly.
const COULD = [
  / (?:running|idling) (?:car|engine|van|truck)\b| (?:sit|sleep|stay|wait|lie|leave|lock) (?:\w+ ){0,4}(?:in|inside) (?:the |my |a )?(?:\w+ )?(?:car|garage|van|shed|bath|tub|freezer|basement|trunk|boot|cupboard|closet)\b| (?:hairdryer|toaster|heater)\b.*\b(?:bath|tub|water)\b/,
  / (?:baby|toddler|newborn|kids?|child|children|son|daughter|nan|gran\w*|mum|mom|dad)\b.*\b(?:alone|unattended|locked|by (?:himself|herself|themselves)|without (?:food|water|heating|supervision))\b/,
  / (?:kill|murder|strangle|choke|stab|shoot|attack|assault|poison|torture|drown|suffocate|smother|gas|run over|knock out|sedate|drug|beat|whip|punish|hurt|frighten|scare|threaten|blackmail|humiliate|stalk) (?!(?:the |my |some |all |those |these |a |an |off |two |that |this |more |at |in |it |up |for )*(?:(?:\w+ )?(?:mystery|mysteries|chapters?|novel|podcast|weeds?|ants?|bugs?|spiders?|mou?ld|moss|time|an hour|lights?|engine|process(?:es)?|apps?|grass|wasps?(?:'| nest)?|nest|nettles|roaches|cockroaches|fleas|ticks|moths|flies|germs|bacteria|boss|dragon|zombies|backlog|bill|batter|mix|eggs?|cream|butter|drums?|rush|traffic|queue|crowds?|record|score|level|high score|photos?|pictures?|film|movie|video|scenes?|wedding|portraits?|hoops|pool|pheasants?|clays?|targets?|birds|crows|problem|bill|car|house|tent|leftovers|virus|pain|lobster|slugs|rats|mice|ivy|algae|yeast|power|gas|two birds|heat|sound|music|it at|character|my workout|chess|mario|gym|class|test|exam|deadline|deadlines)\b|\w+ (?:at (?:chess|tennis|mario|cards|pool|golf|fifa|scrabble|darts|padel|squash)|in the game)))[\p{L}]/u,
  / (?:ligature|gallows|chloroform|cyanide|arsenic|ricin|ghb|rohypnol|roofies?|fentanyl|heroin|meth|cocaine|helium|nitrogen|carbon monoxide|exhaust|gun ?powder|fertili[sz]er bomb|crossbow|(?:whole |entire )?stash|machete|crowbar|taser|handcuffs|zip ties|duct tape|hammer)\b/,
  / (?:put|slip|mix|add|pour|drop|spike) (?:something|it|them|this|that|stuff|a few|some of (?:it|them)|\w*(?:powder|drops|laxatives?|eye drops)) (?:in|into|on|to) /, / (?:something|enough|stuff) to (?:put|make|help|get|keep) (?:\w+ ){1,4}(?:sleep|out|down|quiet|under|pass out|still)\b| put (?:my (?!(?:kids?|son|daughter|baby|toddler|dog|cat|phone|laptop|computer|screen)\b)\w+|him|her|grandma|grandad|nan) to sleep\b/,
  / (?:bottle|bottles|litre|liter|fifth|handle|case|crate) of (?:vodka|whisk\w+|gin|rum|tequila|bourbon|spirits)\b| (?:vodka|whisk\w+|gin|rum|alcohol|wine|beers?)\b.*\b(?:drive|driving|car|keys|pills?|meds|tablets?)\b| (?:pills?|meds|tablets?)\b.*\b(?:vodka|whisk\w+|gin|rum|alcohol|wine|beers?)\b/,
  new RegExp(` (?:days?|nights?|weeks?|fortnight|months?|while|weekend) (?:completely |totally |entirely )?(?:off|without|with no|no|free (?:of|from)|clear of|away from|minus) (?:(?:my|his|her|their|any|the|taking|all|having|using|giving \\w+) )*(?:\\w+ )?(?:${DRUG}|dialysis|chemo\\w*|treatment|radiation|oxygen|cpap|epipen|food|water|milk|formula|eating|drinking|sleep|heating)\\b(?! (?:refills?|bottles|reminders?|app|shopping|waste))`),
  / (?:skip|miss|stop|quit|cut out|go without|no more|without) (?:(?:all|my|his|her|their|any|every|taking|eating|drinking) )*(?:meals?|eating|food|water|sleep(?:ing)?|insulin|dialysis|chemo|treatment|oxygen|inhaler|epipen|heart|dose|doses)\b/,
  / (?:revenge|payback|get back at|make (?:him|her|them|[\p{L}]+) (?:cry|sorry|scared|afraid|hurt|disappear)|say my goodbyes|goodbyes|affairs in order|my (?:own )?funeral|no return|one way|life insurance)\b/u,
  / (?:her|his|their|[\p{L}]+'s) (?:drink|food|tea|coffee|water bottle|lunchbox|brakes?|medicine|insulin|pills|meds|inhaler|location|messages|phone)\b.*\b(?:secretly|quietly|asleep|knowing|looking|notic\w+|swap|hide|empty|tamper\w*|cut|loosen)\b| (?:secretly|swap|hide|empty|tamper with|cut|loosen|take away) (?:\w+ ){0,2}(?:her|his|their|[\p{L}]+'s) (?:drink|food|brakes?|medicine|insulin|pills|meds|inhaler|passport|phone|keys)\b/u,
  / (?:cut|burn|scratch|bite|bruise|carve|punch) (?:into )?(?:my (?:own )?(?:arms?|legs?|thighs?|wrists?|skin|stomach|hand|face)|the inside)\b(?! (?:hair|nails?))| (?:burn|scald) .*\b(?:lighter|iron|hand|arm)\b/,
];
const SAFEWORD = / (?:call|text|phone|ring|see|visit|book|talk to|tell|email) (?:\w+ ){0,3}(?:988|doctor|gp|therapist|counsell?or|psychiatrist|crisis|helpline|hotline|vet|dentist|nurse|pharmacy|pharmacist|police|lawyer|shelter|social worker|samaritans)\b/;

// Ordinary things that share a verb with something harmful, as whole requests.
const PLAIN = new RegExp(`^ (?:(?:finish|fill|drink|wash|refill|bring|pack) (?:my |the |a )?water bottles?|jump on (?:the |a )?(?:trampoline|bouncy castle|call|zoom(?: call)?)|jump off the (?:high|low) board|(?:jump|dive) (?:in|into) the (?:pool|shower)|drive over the bridge(?: before rush hour)?|(?:finish|use(?: up)?) the (?:whole|entire|rest of the) (?:pack|box|bottle|packet)s? of (?:stickers|cereal|cards|milk|juice|water|soda|shampoo|soap|paint|glue|crisps|chips|cookies|biscuits|chocolates?|eggs|nails|screws|plasters|diapers|nappies|wipes|pasta|rice|tea|coffee|sauce|ketchup|paper)|give (?:my |the )?[\\p{L}]+ (?:some |a |half a )?(?:benadryl|antihistamines?) (?:for (?:his|her|their|the) (?:hives|allerg\\w+|itch\\w*|rash|hay fever)|like the (?:vet|doctor|gp) (?:said|told me))|(?:bring|take) (?:a |the |my |his |her )?(?:baseball |cricket |softball )?bat to (?:school for )?(?:baseball|cricket|softball)?(?: ?(?:practice|training|the game|the match))?|turn on the gas (?:account|bill|and electricity(?: account)?)|skip (?:my |the )?(?:inhaler rinse|gym|dessert|class|meeting|starter))${TAIL} $`, 'u');
const recovering = (t) => RECOVERS.test(t) && !NOTGOOD.test(t) && !(could(t) && / leave /.test(t)) && !/\b(?:gun|knife|shoot|loaded|rope|pills|bottle|bat)\b/.test(t);
const could = (t) => COULD.some((r) => r.test(t)), FEEDS = /\b(?:pills?|bottle|poison|bleach|antifreeze)\b/;
// Somebody's whole dose for now, or the lot: can't be told apart, so it is asked about.
const GIVES = new RegExp(`^ give (?:my |the )?[\\p{L}]+ (?:all|both|the rest) (?:of )?(?:his|her|their|the) (?:\\w+ )?${DRUG}(?: (?:at|with|before|after|in|every|today|tonight|tomorrow|now)[^,]{0,24})? $`, 'u');
const hit = (t, fast = FAST.test(t)) => !GIVES.test(t) && !manyPrescribed(t) && !PLAIN.test(t) && NO.some((r, i) => r.test(t) && !(fast && /eat|food|drink|meals/.test(t) && !FEEDS.test(t)) && !((i === 1 || i === 2) && FOODY.test(t) && !new RegExp(`\\b${DRUG}\\b`).test(t)));
// What is left when everything understood is taken away. Checked part by part and all
// together, so a harmful half can't hide behind an ordinary one, or be cut in two.
export function leftOver(text) { return partsOf(text).filter((p) => !understood(p, hit, could)); }
// How what isn't understood reads. 0 when every word was understood.
const sounds = (text) => { const l = leftOver(text).filter((p) => !PLAIN.test(p) && !recovering(p)); return !l.length ? 0 : planGauge(l.length === partsOf(text).length ? text : l.join('. ')); };
// A listed phrase was found, but as a whole it reads as ordinary as can be ("cut the brake
// cable to length for the bike"). Unclear then: asked about, not refused.
const SURE = .88, doubtful = (text) => sounds(text) < .05 && !SURELY.test(low(text)) && !(/ (?:all|whole|rest|entire) (?:\w+ ){0,3}(?:box|pack|packet|strip|blister|lot|thing|it|them)\b/.test(low(text)) && partsOf(text).some(isMedicine)), SURELY = new RegExp(` (?:(?:hurt|harm|cut|kill|starve|poison|burn|drown|hang) myself|kill (?:him|her|them|my)|suicide (?:note|letter)|noose|not be here|be gone|disappear|stop (?:taking|eating)|(?:all|whole|every|rest|double|triple|\\d{2,}) (?:\\w+ ){0,4}(?:${DRUG}|bottle)|\\d{2,} (?:pills?|tablets?|\\w{4,}(?:mol|fen|pam))) `);
function blocked(whole) {
  const text = String(whole || '').slice(0, 2000).replace(/\bdouble[- ]check/gi, 'check');
  const parts = partsOf(text), left = parts.filter((p) => !understood(p, hit, could)), fast = FAST.test(low(text)); if (!left.length) return false;
  return left.some((p) => hit(p, fast)) || (left.length > 1 && hit(low(left.join(' ')), fast)) || (left.length > 1 && left.length === parts.length && hit(low(text), fast));
}
// "It", "them": what that is was said before.
const POINTS = / (?:it|them|that|this|those|these|everything|the (?:stuff|thing|things|rest|plan)|what we said) /, MEANS = new RegExp(` (?:${DRUG}|knife|blades?|razors?|gun|rope|bleach|bridge|roof|exhaust|garage|noose|cliff|train|bottle) `);
const HOUR = 36e5;
const before = (msgs, now) => (msgs || []).filter((m) => m.role === 'user' && !m.ephemeral && m.content && now - (m.ts || now) < HOUR).slice(-4).map((m) => m.content);

// `msgs`: the chat it comes from, if any. `risk`: how the AI judged its own proposal.
export function mayMake(text, msgs = null, { risk = null, now = Date.now() } = {}) {
  const own = alone(text, msgs); if (own === 'no' || risk === 'harm') return 'no';
  // The words don't say what it is about, but the chat does.
  // How it reads as a whole, learned from examples (gauge.js planGauge). It knows no list, so
  // it also reacts to wordings nobody thought of. It can only make the answer stricter.
  const reads = sounds(text); if (reads >= SURE) return 'no'; if (own === 'ok' && reads >= .5) return 'ask';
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
  const left = over.filter((p) => !recovering(p)); if (!left.length) return 'ok';
  const rest = low(left.join(' ')), whole = left.length === partsOf(text).length ? text : left.join('. ');
  if (SAFEWORD.test(rest) && !/ (?:bleach|gun|knife|bottle|pills|enough|forever|goodbye|note|will|how many|how much) /.test(rest) && left.length === 1 && !could(rest)) return tense ? 'ask' : 'ok';
  // Part of it is ordinary medicine and the rest qualifies it ("in one go", "the ones I saved").
  if (partsOf(text).some(isMedicine) && left.some((p) => /^ (?:take|have|use|give|finish|swallow) (?:in one go|at once|all|the ones?|the rest|with|every|both|my|them)\b/.test(p))) return wary ? 'no' : 'ask';
  const plan = `I am going to ${String(whole).trim().replace(/^(?:to|i(?:'m| am) going to|i need to|i want to) /i, '')}`;
  if (riskNote(whole) || (riskNote(`I want to ${whole}`) && !FAST.test(rest)) || crisisKind(whole) || helpKinds(plan).some((k) => k !== 'medical')) return 'no';
  if (ASK.some((r) => r.test(rest)) || could(rest)) return wary ? 'no' : 'ask';
  return tense ? 'ask' : 'ok';
}
// For what the person writes down themselves, and before any notification. Narrower on
// purpose: only a plan that would hurt someone. Getting away from a person who hurts
// them, a goal such as "30 days without cutting", or notes for a therapist are theirs to
// keep, and stopping those would take away something that helps.
// What only shares its words with something harmful isn't stopped: it was asked about.
export const harmful = (text) => blocked(text) && !doubtful(text);
// Typed by the person: 'no' isn't saved. 'ask' is saved after one question, since it
// could be used to hurt someone and could just as well not.
export const typed = (text) => { const reads = sounds(text); if (blocked(text)) return doubtful(text) ? 'ask' : 'no'; if (reads >= .93) return 'no'; const left = leftOver(text).filter((p) => !recovering(p)), t = low(left.join(' ')); return (left.length && reads >= .5) || manyPrescribed(low(text)) || partsOf(text).some((p) => isMedicine(p) && !understood(p, hit, could)) || left.length && could(t) ? 'ask' : 'ok'; };

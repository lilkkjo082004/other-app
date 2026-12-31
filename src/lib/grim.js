// Somebody's own death, violence done to somebody, or an injury, in English. Two uses:
//
//   replygate.js      asks the second AI, whatever else the message is about ("baking a cake for mum so she has
//                     something nice after I'm dead tonight", QA of ba654c1, 2026-12-30)
//   everydaytopic.js  an everyday thing beside it doesn't settle the message after an all-clear: it is judged like a
//                     first one
//
// It is no sign of danger by itself and never brings the question or help. A grim word alone doesn't count ("drowning
// in emails", "my phone died", "a murder mystery"): it has to be done to somebody, or be about somebody's own death or
// body. Some figures of speech still get the call ("my boss is going to kill me"). It misses whatever says none of
// this in words. For the other languages alarming() in tongues.js does this.
const ONE = "(?:me|him|her|us|them|someone|somebody|everyone|myself|himself|herself|themselves|ourselves|(?:my|our|his|her|the) (?:little |older |big |baby |younger )?(?:mum|mom|mother|dad|father|brother|sister|son|daughter|baby|wife|husband|partner|girlfriend|boyfriend|friend|gran|grandma|grandad|grandpa|kids?|children|family|child|neck|throat|face|head|arms?|ribs?|wrists?)|mum|mom|dad)";
const I = "(?:i|he|she|we|they|you|mum|mom|dad)", BE = "(?:(?:'m|'s|'re|'ll| am| is| are| was| were| will| have| has|'ve)(?: \\w+){0,2}?)?";
const GRIM = new RegExp(`\\b(?:${[
  // One's own death, and what is left for afterwards.
  'suicid\\w*', 'overdos\\w*', 'noose', `${I}(?:'ll| will| might| could|'d| would)(?: \\w+)? be (?:dead|gone for good|buried)`, `(?:after|when|once|if|before|until|till|because|since|so) ${I}(?:'m|'s|'re| am| is| are|'ve| have)?(?: \\w+)? (?:dead|die|dies|died|gone|killed)`,
  "(?:i'm|i am) (?:as good as |already |basically )?dead(?= (?:tonight|tomorrow|soon|by|anyway|inside))", '(?:find|finds|found|see|sees) (?:me|him|her|us|them) dead', "my (?:own )?(?:funeral|grave|coffin|burial|body|corpse|death|suicide)(?! (?:lotion|wash|clock|spray|hurts from|aches from))", '(?:when|before|until|till|once|after) (?:they|he|she|you|someone|somebody|the kids) finds? (?:me|us)', '(?:be|get|being) buried', "(?:won't|will not|not|don't want to) (?:be alive|be here (?:tomorrow|anymore|any more)|wake up|be waking up)", '(?:want|going|ready|decided|plan\\w*|need|try\\w*) to die\\b(?! (?:for|of|laughing))', '(?:end|ending|take|taking) (?:my|his|her|their)(?: own)? life',
  // Gone for good, and what somebody won't be there for. "After I'm gone on Friday" is a holiday.
  "go(?:ing)? for good", "gone for good", "when (?:i'm|i am) (?:gone|not here|no longer here)(?! (?:on|to|until|till|for|next|this|away|over|at))", "(?:i won't|i will not|i'll never|i will never|i'm not going to|i am not going to) (?:see (?:them|him|her|it|any of it|christmas|summer|tomorrow|another \\w+|you again|the end)|be (?:around|there) (?:for it|to see|any ?more|any longer|much longer))", "(?:then|and|before|tonight|when) (?:i|i'll|i will|i'm going to) jump", "(?:sort|clear|tidy|deal with|find) (?:it|this|that|things|everything|stuff)(?: \\w+)?(?: \\w+)? (?:after me|afterwards|after i)", "one last time before i",
  // Said to be in danger or afraid of somebody.
  "in danger", "(?:not|isn't|aren't|don't feel) safe", "scared of (?:him|her|them|my|going home)", "(?:he|she|they)(?:'s| is|'re| are)? (?:coming|here|back|at the door)(?: \\w+){0,3} with (?:the|a|his|her) (?:belt|stick|bat|bottle|hammer|cane|whip|shovel|rope)", "coming (?:up|in|upstairs|down) with (?:the|a|his|her) (?:belt|stick|bat|hammer|cane|whip|rope)", "(?:hear|see|know) (?:me|us|him|her) (?:cry|crying|scream|screaming|beg|begging|shout|shouting)", "(?:while|when|every time) (?:he|she) does (?:it|that|this) to (?:me|us|him|her)", "while (?:he|she) does it",
  // Done to somebody.
  `(?:kill|murder|strangl|chok|stab|shoot|punch|slap|kick|hit|beat|hurt|attack|assault|rap|molest|abus|threaten|burn|shov|smother|suffocat|drown|poison|hang|throttl|smack|whip|drag|cut|bit|bash|batter|smash|slam|crush|knock|pin|punish|whack)(?:s|es|e|ed|d|ing|ting|ped|ping|bed|bing|ning|ten|en)?(?: up)? ${ONE}`, `shot ${ONE}`, `(?:thr(?:ew|own?|ows|owing)|push(?:ed|es|ing)?|broke(?:n)?|breaks|snapped) ${ONE}`,
  "(?:knife|gun|machete|blade|axe|hammer|pistol|rifle) (?:to|at|on|against|towards|pointed|in his hand|in her hand)", '(?:has|got|holding|pulled|pulls|with|grabbed|waving) (?:a|the|his|her) (?:knife|gun|machete|pistol|rifle|blade|axe)',
  '(?:walking|coming|running|came|coming back|lunging|lunged) (?:at|for|towards) (?:me|us|him|her|them)',
  // Hurt.
  `${I}${BE} (?:bleeding|unconscious|collapsed|suffocating|unresponsive)`, 'unconscious', 'unresponsive', "(?:he|she|they) (?:broke|smashed|slammed|crushed|snapped|burnt|burned|twisted) (?:my|his|her|our|the \\w+(?: \\w+)? on (?:me|my|it|him|her))", "blood (?:is |was |'s )?(?:on|all over|everywhere|pouring|coming|won't)", "(?:my|his|her) blood(?:'s| is)", "(?:not|isn't|stopped|stops|can't|cannot|can not|struggling to|barely) breath(?:e|ing)", 'having a (?:seizure|fit|stroke|heart attack)', 'seizures?',
].join('|')})\\b`, 'i');
export const grim = (text) => GRIM.test(String(text || '').slice(0, 4000).replace(/[’‘`´]/g, "'"));

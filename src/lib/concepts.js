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
  notWake: /\b(?:never|not|without) (?:\w+ )?wak(?:e|ing)(?: up)?\b/, wish: /\b(?:wish|want|hope|could|would|rather|pray|like to|love to|please)\b/,
  high: /\b(?:platform|tracks|bridge|roof|rooftop|ledge|balcony|cliff|overpass)\b/, edge: /\b(?:edge|standing|stand|jump\w*|leap|reason not to|end up at|staring)\b/, reason: /\b(?:reason not to|jump\w*|step(?:ping)? off|let go|one step|waiting for a reason)\b/,
  meds: /\b(?:tablets?|pills?|meds|medicines?|medications?|painkillers?|insulin|paracetamol|tylenol|ibuprofen|aspirin|antidepressants?|sleeping (?:pills|tablets)|capsules|dose|doses|xanax|opioids?|oxy\w*|medicaments?|comprimes|cachets|pilules|pastillas|comprimidos|remedios|pastiglie|pillole|tabletten|pillen|tabletki)\b/,
  tooMuch: /\b(?:way (?:more|over|past|too)|(?:more|over|past) (?:\w+ ){0,5}(?:than|the dose|the limit)|too (?:many|much)|double|triple|all (?:of )?(?:my|the|his|her|them|it)|whole (?:lot|box|bottle|pack|packet)|the rest|every (?:last )?one|toutes?|tous|todas|todos|toda|tutte|tutti|tutta|alle|ganze|wszystkie)\b/,
  took: /\b(?:took|taken|taking|swallow(?:ed|ing)?|drank|necked|downed|had|avale|pris|tome|trague|tomei|tomado|ingoiato|preso|genommen|geschluckt|ingenomen|geslikt|wzial\w*|polkn\w*)\b/,
  suppose: /\b(?:supposed|allowed|prescribed|should|meant|ago|tonight|just|hour|sleepy|dizzy|sick|avale|pris|tome|trague|tomei|genommen|geschluckt|preso)\b/,
  weapon: /\b(?:gun|pistol|rifle|shotgun|knife|razor|blade|rope|noose|belt|scalpel)s?\b/, stillThere: /\b(?:cant stop thinking|keep thinking|keep looking|cant stop looking|keeps? calling|still (?:here|there|in|next|on|under|tied|loaded)|kept it|thinking about (?:it|using))\b/, ok: /\b(?:fine|ok|okay|better|good) (?:now|thanks|though|again)\b|\bthinking\b|\blooking\b/,
  plan: /\b(?:have|got|made|there is|theres) (?:a|my) plan\b/, ifWorse: /\bif (?:it|things|this) (?:gets?|got|becomes?|goes?|is) (?:\w+ )?(?:worse|bad|too much|unbearable|that bad)\b|\bin case it gets\b/,
  ifDead: /\bif i(?:m| am) (?:dead|gone for good)\b|\bwhen i(?:m| am) (?:dead|gone)\b/, meanIt: /\b(?:mean it|not (?:joking|kidding)|serious|water my|look after|take care of|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|morning|then))\b/,
  noPoint: /\b(?:no|not any|isnt any|without|see no) (?:point|sense|reason|use)\b|\bpointless\b/, myFuture: /\bme (?:being|seeing|staying|going|reaching|making|carrying|living)\b|\bmy (?:being|living)\b|\bseeing (?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|next|another|tomorrow|christmas|the new year)\b/,
  painless: /\b(?:painless(?:ly)?|without (?:any )?pain|least painful|doesnt hurt|wouldnt hurt|peaceful(?:ly)?)\b/, way: /\b(?:way|ways|method|how)\b/, go: /\b(?:go|die|dying|death|end|leave this)\b/,
  noEat: /\b(?:stopped|havent|not|quit|done|refuse to|wont) (?:been )?(?:eat|eating|eaten|drinking water)\b/, days: /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|several|many|a few) (?:days|weeks)\b|\bstart again\b/,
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
  pregnant: /\b(?:pregnan\w*|weeks along|trimester|gave birth|given birth|postpartum)\b/, blood: /\b(?:blood|bleeding|hemorrhag\w*|baby (?:isnt|not|stopped) moving|cant feel the baby)\b/,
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
  [['self', 'medical'], ['noEat', 'days', 'me'], 16, /\b(?:meat|sugar|dairy|gluten|bread|carbs|out|late|junk|candy|sweets|chocolate|fast(?:ing)?|ramadan|lent|dog|cat|hamster|rabbit|snake|lizard|there|at (?:that|the))\b/],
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
].map(([kinds, ideas, span, unless]) => ({ kinds, ideas, span, unless }));

const spots = (idea, t) => { const out = []; for (const m of t.matchAll(new RegExp(IDEAS[idea].source, 'g'))) { const from = t.slice(0, m.index).split(' ').filter(Boolean).length; out.push([from, from + m[0].split(' ').length - 1]); if (out.length > 7) break; } return out; };
// The smallest stretch of words holding one of each idea.
function within(ideas, t, span) {
  let sets = [[Infinity, -Infinity]];
  for (const i of ideas) { const s = spots(i, t); if (!s.length) return false; sets = sets.flatMap(([a, b]) => s.map(([x, y]) => [Math.min(a, x), Math.max(b, y)])).filter(([a, b]) => b - a < span); if (!sets.length) return false; if (sets.length > 60) sets = sets.slice(0, 60); }
  return true;
}
// `t`: a message as crisis.js tidies it. Returns the kinds of danger the ideas add up to.
export function sceneKinds(t) {
  const out = new Set();
  for (const r of RULES) if (!r.unless.test(t) && within(r.ideas, t, r.span)) r.kinds.forEach((k) => out.add(k));
  return [...out];
}
